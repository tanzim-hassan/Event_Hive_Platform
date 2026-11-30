import { RequestHandler } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

const register: RequestHandler = async (req, res, next) => {
  try { const result = await authService.register(req.body);
sendResponse(res, 201, "User registered successfully", result);
  } catch (error: unknown) {
    next(error); }};

const login: RequestHandler = async (req, res, next) => {
  try { const result = await authService.login(req.body);
sendResponse(res, 200, "Login successful", result);
  } catch (error: unknown) {
    next(error);}};

export const authController = { register, login };
