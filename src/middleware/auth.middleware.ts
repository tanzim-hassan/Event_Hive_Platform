import { RequestHandler, Request, Response, NextFunction } from "express";
import { jwtHelpers } from "../utils/jwtHelpers";
import AppError from "../utils/AppError";

const extractToken = (authHeader: string) => {
  const parts = authHeader.trim().split(/\s+/);
if (parts.length === 1) return parts[0];
  if (parts.length === 2 && parts[0]?.toLowerCase() === "bearer") {
    return parts[1];}return undefined;};
const verifyToken: RequestHandler = (req, res, next) => {
const authHeader = req.headers.authorization;
if (!authHeader) {throw new AppError(401, "Access Denied! Token not found!");}
const token = extractToken(authHeader);
if (!token) {throw new AppError(401, "Invalid or malformed token.");}
try { const decoded = jwtHelpers.verifyToken(token);
if (
  typeof decoded === "string" ||
    typeof decoded.id !== "number" ||
    (decoded.role !== "attendee" && decoded.role !== "organizer") ) { throw new Error("Invalid payload");}
req.user = { id: decoded.id, role: decoded.role }; next();  } catch {
    throw new AppError(401, "Invalid or expired token.");}};

const authorizedRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "forbidden && u have no access"); }
    next();};};

export const authMiddleware = { verifyToken, authorizedRoles };
