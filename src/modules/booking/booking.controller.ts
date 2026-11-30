import { RequestHandler } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";

const createBooking: RequestHandler = async (req, res, next) => {
  try { const result = await bookingService.createBooking(req.body, req.user!);
sendResponse(res, 201, "Tickets booked successfully", result);
  } catch (error: unknown) {
    next(error);
  }
};
const getUserBookings: RequestHandler = async (req, res, next) => {
  try {
    const result = await bookingService.getUserBookings(req.user!.id);
sendResponse(res, 200, "Bookings retrieved successfully", result);
  } catch (error: unknown) {
    next(error); }};

const cancelBooking: RequestHandler = async (req, res, next) => {
  try { const result = await bookingService.cancelBooking(
      req.params.id as string,
      req.user!,  );
 sendResponse(res, 200, "Booking cancelled successfully", result);
  } catch (error: unknown) {
    next(error);
  }};

export const bookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,};
