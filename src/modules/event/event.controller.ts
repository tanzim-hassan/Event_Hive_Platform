import { RequestHandler } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";

const createEvent: RequestHandler = async (req, res, next) => {
  try {const result = await eventService.createEvent(req.body, req.user!.id);
sendResponse(res, 201, "Event created successfully", result);
  } catch (error: unknown) {
    next(error);
  }
};const getEvents: RequestHandler = async (req, res, next) => {
  try {
    const result = await eventService.getEvents(req.query.search);

    sendResponse(res, 200, "Events retrieved successfully", result);
  } catch (error: unknown) {
    next(error);}};
const getEventById: RequestHandler = async (req, res, next) => {
  try {
    const result = await eventService.getEventById(req.params.id as string);

    sendResponse(res, 200, "Event retrieved successfully", result);
  } catch (error: unknown) {
    next(error);
  }
};

const updateEvent: RequestHandler = async (req, res, next) => {
  try {
    const result = await eventService.updateEvent(
      req.params.id as string,
      req.user!,
      req.body,);

    sendResponse(res, 200, "Event updated successfully", result);
  } catch (error: unknown) {
    next(error);
  }
};

const deleteEvent: RequestHandler = async (req, res, next) => {
  try {
    const result = await eventService.deleteEvent(
      req.params.id as string,
      req.user!,
    );

    sendResponse(res, 200, "Event deleted successfully", result);
  } catch (error: unknown) {
    next(error);
  }
};

export const eventController = {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
