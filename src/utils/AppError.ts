export interface IErrorDetail {
  field: string;
  message: string;}

class AppError extends Error {
  statusCode: number;
  errors: IErrorDetail[] | undefined;

  constructor(statusCode: number, message: string, errors?: IErrorDetail[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);}}

export default AppError;
