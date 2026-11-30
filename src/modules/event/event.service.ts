import { pool } from "../../config/db";
import AppError, { IErrorDetail } from "../../utils/AppError";
import { idHelpers } from "../../utils/idHelpers";
import type { IAuthUser } from "../../types/express";
import {
  ICreateEventPayload,
  IEvent,
  IUpdateEventPayload,
} from "./event.interface";

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isPositiveInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0;


const validateEventFields = (payload: unknown, isUpdate: boolean) => {
  const body =
    typeof payload === "object" && payload !== null && !Array.isArray(payload)
      ? (payload as Record<string, unknown>)
      : {};
  const errors: IErrorDetail[] = [];
  const data: IUpdateEventPayload = {};

  const missing = (field: string) => {
    if (body[field] === undefined) {
      if (!isUpdate) errors.push({ field, message: "Required" });
      return true;
    }
    return false;
  };

  for (const field of ["title", "description", "category", "location"] as const) {
    if (missing(field)) continue;
    const value = body[field];
    if (!isNonEmptyString(value)) {
      errors.push({ field, message: "Must be a non-empty string" });
    } else {
      data[field] = value.trim();
    }
  }

  if (!missing("date")) {
    const value = body.date;
    if (typeof value !== "string" || Number.isNaN(Date.parse(value))) {
      errors.push({ field: "date", message: "Invalid date format" });
    } else {
      data.date = new Date(value).toISOString();
    }
  }

  if (!missing("total_seats")) {
    const value = body.total_seats;
    if (!isPositiveInt(value)) {
      errors.push({
        field: "total_seats",
        message: "Must be a whole number of at least 1",
      });
    } else {
      data.total_seats = value;
    }
  }

  if (!missing("price")) {
    const value = body.price;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      errors.push({ field: "price", message: "Must be a number, 0 or greater" });
    } else {
      data.price = value;
    }
  }

  if (isUpdate && errors.length === 0 && Object.keys(data).length === 0) {
    errors.push({ field: "body", message: "At least one field is required" });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  return data;
};

const createEvent = async (payload: unknown, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } =
    validateEventFields(payload, false) as ICreateEventPayload;


  const result = await pool.query<IEvent>(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0];
};

const getEvents = async (search?: unknown) => {
  if (search !== undefined && typeof search !== "string") {
    throw new AppError(400, "Validation Error", [
      { field: "search", message: "search must be a string" },
    ]);
  }

  const text = search?.trim();

  let sql = `SELECT * FROM events ORDER BY created_at DESC, id DESC`;
  let params: string[] = [];

  if (text) {
  
    const escaped = text.replace(/[\\%_]/g, "\\$&");
    sql = `SELECT * FROM events
           WHERE title ILIKE $1 OR description ILIKE $1
           ORDER BY created_at DESC, id DESC`;
    params = [`%${escaped}%`];
  }

  const result = await pool.query<IEvent>(sql, params);

  return result.rows;
};

const getEventById = async (rawId: string) => {
  const id = idHelpers.parseId(rawId);

  const eventResult = await pool.query<IEvent>(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );

  const event = eventResult.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  const organizerResult = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id],
  );

  const { created_at, updated_at, ...rest } = event;

  return {
    ...rest,
    organizer: organizerResult.rows[0],
    created_at,
    updated_at,
  };
};

const updateEvent = async (rawId: string, user: IAuthUser, payload: unknown) => {
  const id = idHelpers.parseId(rawId);

  const found = await pool.query<IEvent>(`SELECT * FROM events WHERE id = $1`, [
    id,
  ]);

  const event = found.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizer_id !== user.id) {
    throw new AppError(403, "Forbidden: You can only update your own events");
  }


  const data = validateEventFields(payload, true);

  
  const setClauses: string[] = [];
  const values: (string | number)[] = [];

  const addField = (column: string, value: string | number) => {
    values.push(value);
    setClauses.push(`${column} = $${values.length}`);
  };

  if (data.title !== undefined) addField("title", data.title);
  if (data.description !== undefined) addField("description", data.description);
  if (data.category !== undefined) addField("category", data.category);
  if (data.date !== undefined) addField("date", data.date);
  if (data.location !== undefined) addField("location", data.location);
  if (data.price !== undefined) addField("price", data.price);

  if (data.total_seats !== undefined) {
    const soldResult = await pool.query<{ sold: number }>(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [id],
    );

    const sold = soldResult.rows[0]?.sold ?? 0;
    const newAvailable = data.total_seats - sold;

    if (newAvailable < 0) {
      throw new AppError(
        400,
        `total_seats cannot be lower than the tickets already sold (${sold})`,
      );
    }

    addField("total_seats", data.total_seats);
    addField("available_seats", newAvailable);
  }

  setClauses.push("updated_at = CURRENT_TIMESTAMP");
  values.push(id);

  const result = await pool.query<IEvent>(
    `UPDATE events SET ${setClauses.join(", ")} WHERE id = $${values.length} RETURNING *`,
    values,
  );

  return result.rows[0];
};

const deleteEvent = async (rawId: string, user: IAuthUser) => {
  const id = idHelpers.parseId(rawId);

  const found = await pool.query<IEvent>(`SELECT * FROM events WHERE id = $1`, [
    id,
  ]);

  const event = found.rows[0];

  if (!event) {
    throw new AppError(404, "Event not found");
  }

  if (event.organizer_id !== user.id) {
    throw new AppError(403, "Forbidden: You can only delete your own events");
  }

  const confirmed = await pool.query(
    `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
    [id],
  );

  if (confirmed.rows.length > 0) {
    throw new AppError(
      400,
      "Event cannot be deleted because it has confirmed bookings",
    );
  }


  await pool.query(`DELETE FROM events WHERE id = $1`, [id]);

  return null;
};

export const eventService = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
