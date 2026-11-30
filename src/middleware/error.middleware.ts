import { Request, Response, NextFunction } from "express";
import AppError from "../utils/AppError";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  let errors: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;} else if (err?.type === "entity.parse.failed") {
   
    statusCode = 400;
    message = "Invalid JSON in request body";
  } else if (err?.code === "23505") {
    statusCode = 409;
    message = "Resource already exists";
  } else if (err?.code === "23503" || err?.code === "23514") {
    statusCode = 400;
    message = "Invalid data provided";
  } else if (err?.code === "22003" || err?.code === "22P02") {
    statusCode = 400;
    message = "Invalid input value";
  } else {
   
    console.error({ err }); }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};

export default globalErrorHandler;
