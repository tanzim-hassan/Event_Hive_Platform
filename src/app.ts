import express from "express";
import cors from "cors";
import authRouter from "./modules/auth/auth.routes";
import eventRouter from "./modules/event/event.routes";
import bookingRouter from "./modules/booking/booking.routes";
import globalErrorHandler from "./middleware/error.middleware";
import AppError from "./utils/AppError";

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
res.send({ success: true, message: "feel free to Event_Hive_Platform_(my 2nd assignment has been done)" });});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use((req, res, next) => {
  next(new AppError(404, `Not Found - ${req.originalUrl}`));});

app.use(globalErrorHandler);

export default app;
