import pg from "pg";
import config from "./env";
const { Pool } = pg;
export const pool = new Pool({
  connectionString: config.connection_string,});

const createTableQuery = ` CREATE TABLE IF NOT EXISTS users(
id SERIAL PRIMARY KEY,name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
   role VARCHAR(25) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
     updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP );CREATE TABLE IF NOT EXISTS events(
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
        description TEXT NOT NULL,
     category TEXT NOT NULL,
    date TIMESTAMPTZ NOT NULL,
        location TEXT NOT NULL,
        total_seats INT NOT NULL CHECK (total_seats > 0),
     available_seats INT NOT NULL CHECK (available_seats >= 0),
        price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
        organizer_id INT NOT NULL REFERENCES users(id),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT events_available_within_total CHECK (available_seats <= total_seats)
    );

    CREATE TABLE IF NOT EXISTS bookings(
        id SERIAL PRIMARY KEY,
        event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
        attendee_id INT NOT NULL REFERENCES users(id),
        tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
        total_price NUMERIC(12, 2) NOT NULL CHECK (total_price >= 0),
        status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP);

    CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_events_organizer_id ON events(organizer_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_attendee_id ON bookings(attendee_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_event_id ON bookings(event_id);`;

export const initDatabase = async () => {
  await pool.query(createTableQuery);
  console.log("Database tables created");};
