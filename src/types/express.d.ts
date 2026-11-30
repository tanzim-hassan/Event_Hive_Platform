export interface IAuthUser {
  id: number;
  role: "attendee" | "organizer";
}

declare global {
  namespace Express {
    interface Request {
      user?: IAuthUser;
    }
  }
}
