import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const bookingRouter = Router();
bookingRouter.use(authMiddleware.verifyToken);
bookingRouter.post("/", bookingController.createBooking);
bookingRouter.get("/", bookingController.getUserBookings);
bookingRouter.patch("/:id/cancel", bookingController.cancelBooking);

export default bookingRouter;
