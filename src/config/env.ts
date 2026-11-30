import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env"), quiet: true });
const config = {
port: process.env.PORT || 5000,
nodeEnv: process.env.NODE_ENV,
connection_string: process.env.DATABASE_URL,
jwt_secret: process.env.JWT_SECRET,
jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d",};
export default config;
