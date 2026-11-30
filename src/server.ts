import app from "./app";
import config from "./config/env";
import { pool, initDatabase } from "./config/db";

const startServer = async () => {
  try {
    if (!config.connection_string || !config.jwt_secret) {
      throw new Error("DATABASE_URL and JWT_SECRET must be set in .env");
    }
const time = await pool.query("SELECT NOW()");
  console.log("Database connected successfully on: ", time.rows[0].now);
await initDatabase();

 app.listen(config.port, () => {
      console.log(`Server Listening on PORT: ${config.port}`);
    });} catch (error) {
    console.error("Failed to connect server", error);
    process.exit(1);}};

startServer();
