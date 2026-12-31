export interface FieldError {
  path: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errors?: FieldError[];

  constructor(status: number, message: string, errors?: FieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    Error.captureStackTrace?.(this, ApiError);
  }
}

export const badRequest = (message: string, errors?: FieldError[]) =>
  new ApiError(400, message, errors);
export const unauthorized = (message = "Authentication required") =>
  new ApiError(401, message);
export const forbidden = (message = "You do not have permission to do this") =>
  new ApiError(403, message);
export const notFound = (message = "Resource not found") =>
  new ApiError(404, message);
export const conflict = (message: string) => new ApiError(409, message);
