import { pool } from "../../config/db";
import AppError, { IErrorDetail } from "../../utils/AppError";
import { idHelpers } from "../../utils/idHelpers";
import type { IAuthUser } from "../../types/express";
import { IEvent } from "../event/event.interface";
import { IBooking } from "./booking.interface";

const isPositiveInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

const createBooking = async (payload: unknown, user: IAuthUser) => {
  const body =
    typeof payload === "object" && payload !== null && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {};
  const errors: IErrorDetail[] = [];


  for (const field of ["event_id", "tickets_booked"] as const) {
    if (body[field] === undefined) {
      errors.push({ field, message: "Required" });
    } else if (!isPositiveInt(body[field])) {
      errors.push({ field, message: "Must be a whole number of at least 1" });
    }
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const event_id = body.event_id as number;
  const tickets_booked = body.tickets_booked as number;


  const found = await pool.query<IEvent>(`SELECT * FROM events WHERE id = $1`, [
    event_id,
  ]);

  const event = found.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found"); }


  if (event.organizer_id === user.id) {
    throw new AppError(403, "Organizers cannot book their own events"); }
if (new Date(event.date).getTime() < Date.now()) {
    throw new AppError(400, "This event has already passed");}

  if (event.available_seats < tickets_booked) {
    throw new AppError(400, "Insufficient available seats for this event");}


  const seatUpdate = await pool.query(
    `UPDATE events
     SET available_seats = available_seats - $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2 AND available_seats >= $1`,
    [tickets_booked, event_id],
  );

  if (seatUpdate.rowCount === 0) {
    throw new AppError(400, "Insufficient available seats for this event");
  }
  try {
    const result = await pool.query<IBooking>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $3::int * $4::numeric, 'confirmed')
       RETURNING *`,
      [event_id, user.id, tickets_booked, event.price],
    );

    return result.rows[0];
  } catch (error) {
 
    await pool.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [tickets_booked, event_id],
    );
    throw error;
  }
};

const getUserBookings = async (userId: number) => {
  const bookingsResult = await pool.query<IBooking>(
    `SELECT * FROM bookings WHERE attendee_id = $1 ORDER BY created_at DESC, id DESC`,
    [userId],
  );

  const bookings = bookingsResult.rows;

  if (bookings.length === 0) {
    return [];
  }const eventIds = [...new Set(bookings.map((booking) => booking.event_id))];

  const eventsResult = await pool.query<IEvent>(
    `SELECT id, title, date, location FROM events WHERE id = ANY($1::int[])`,
    [eventIds],
  );

  const eventMap = new Map<number, IEvent>();
  for (const event of eventsResult.rows) {
    eventMap.set(event.id, event);
  }

  return bookings.map((booking) => {
    const event = eventMap.get(booking.event_id);

    return {
      id: booking.id,
      event: {
        id: booking.event_id,
        title: event?.title,
        date: event?.date,
        location: event?.location,
      },
      tickets_booked: booking.tickets_booked,
      total_price: booking.total_price,
      status: booking.status,
      created_at: booking.created_at,
    };
  });
};

const cancelBooking = async (rawId: string, user: IAuthUser) => {
  const id = idHelpers.parseId(rawId);

 
  const found = await pool.query<IBooking>(
    `SELECT * FROM bookings WHERE id = $1`,
    [id],
  );

  const booking = found.rows[0];

  if (!booking) {
    throw new AppError(404, "Booking not found");
  }


  if (booking.attendee_id !== user.id) {
    throw new AppError(403, "Forbidden: This booking belongs to another user");
  }

  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }

  const eventResult = await pool.query<IEvent>(
    `SELECT * FROM events WHERE id = $1`,
    [booking.event_id],
  );

  const event = eventResult.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (new Date(event.date).getTime() < Date.now()) {
    throw new AppError(
      400,
      "Booking cannot be cancelled after the event has started",
    );
  }

  
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const updated = await client.query<IBooking>(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'confirmed'
       RETURNING *`,
      [id],
    );

    if (updated.rowCount === 0) {
      throw new AppError(409, "Booking is already cancelled");
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");

    return updated.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
