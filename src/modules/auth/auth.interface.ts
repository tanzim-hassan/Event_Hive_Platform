export type TRole = "attendee" | "organizer";

export interface IUser {
  id: number;
  name: string;
  email: string;
  role: TRole;
  password: string;
  created_at: Date;
  updated_at: Date;}

export interface ISignupPayload {
  name: string;
  email: string;
  password: string;
  role?: TRole;}

export interface ILoginPayload {
  email: string;
  password: string;}
