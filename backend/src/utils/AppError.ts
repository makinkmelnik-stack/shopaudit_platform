/**
 * Operational error with an HTTP status code.
 * Thrown anywhere; converted to a JSON response by the error middleware.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    statusCode: number,
    message: string,
    code = "ERROR",
    details?: unknown
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(msg: string, details?: unknown) {
    return new AppError(400, msg, "BAD_REQUEST", details);
  }
  static unauthorized(msg = "Не авторизовано") {
    return new AppError(401, msg, "UNAUTHORIZED");
  }
  static forbidden(msg = "Доступ заборонено") {
    return new AppError(403, msg, "FORBIDDEN");
  }
  static notFound(msg = "Не знайдено") {
    return new AppError(404, msg, "NOT_FOUND");
  }
  static conflict(msg: string) {
    return new AppError(409, msg, "CONFLICT");
  }
}
