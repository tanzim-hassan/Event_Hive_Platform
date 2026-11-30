import { pool } from "../../config/db";
import AppError, { IErrorDetail } from "../../utils/AppError";
import { jwtHelpers } from "../../utils/jwtHelpers";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { ISignupPayload, IUser } from "./auth.interface";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isNonEmptyString = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

const toObject = (payload: unknown): Record<string, unknown> =>
  typeof payload === "object" && payload !== null && !Array.isArray(payload)
    ? (payload as Record<string, unknown>) : {};

const register = async (payload: unknown) => {
  const body = toObject(payload); const errors: IErrorDetail[] = [];
  if (body.name === undefined) {
    errors.push({ field: "name", message: "Required" }); } else if (!isNonEmptyString(body.name)) {
    errors.push({ field: "name", message: "Must be a non-empty string" });}

  if (body.email === undefined) {
    errors.push({ field: "email", message: "Required" });
  } else if (!isNonEmptyString(body.email)) {
    errors.push({ field: "email", message: "Must be a non-empty string" });
  } else if (!EMAIL_REGEX.test(body.email.trim())) {
    errors.push({ field: "email", message: "Invalid email address" });
  }

  if (body.password === undefined) {
    errors.push({ field: "password", message: "Required" });
  } else if (!isNonEmptyString(body.password)) {
    errors.push({ field: "password", message: "Must be a non-empty string" });
  }

  if (
    body.role !== undefined &&
    body.role !== "attendee" &&
    body.role !== "organizer"
  ) {
    errors.push({
      field: "role",
      message: "Role must be either attendee or organizer",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }
 const data = body as unknown as ISignupPayload;
  const name = data.name.trim();
  const email = data.email.trim().toLowerCase();
  const role = data.role ?? "attendee";

  const hashedPassword = await passwordHelpers.hashPassword(data.password);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role],  );

    return result.rows[0];} catch (error: any) {
    
    if (error?.code === "23505") {
      throw new AppError(409, "Email already registered");
    }
    throw error;}};

const login = async (payload: unknown) => {
  const body = toObject(payload);
  const errors: IErrorDetail[] = [];


  if (body.email === undefined) {
    errors.push({ field: "email", message: "Required" });
  } else if (!isNonEmptyString(body.email)) {
    errors.push({ field: "email", message: "Must be a non-empty string" });}

  if (body.password === undefined) {
    errors.push({ field: "password", message: "Required" }); } else if (!isNonEmptyString(body.password)) {
    errors.push({ field: "password", message: "Must be a non-empty string" }); }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const email = (body.email as string).trim().toLowerCase();
  const password = body.password as string;

  const isUserExists = await pool.query<IUser>(
    "SELECT * FROM users WHERE email = $1",
    [email],);
const user = isUserExists.rows[0];
if (!user || !(await passwordHelpers.compareHash(password, user.password))) {
    throw new AppError(401, "Invalid email or password");}

  const token = jwtHelpers.generateToken({
    id: user.id,
    role: user.role,});

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,},};};

export const authService = {
  register,
  login,
};
