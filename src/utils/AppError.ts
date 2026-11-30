export interface ErrorDetail {
  field: string;
  message: string;
}

class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: ErrorDetail[];

  constructor(statusCode: number, message: string, errors?: ErrorDetail[]) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    if (errors) {
      this.errors = errors;
    }
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export default AppError;
