import express, { type NextFunction, type Request, type Response } from 'express'

export class AppError extends Error {
  statusCode: number;

  constructor(message: any, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}


export const globalErrorHandling=(err: AppError & { cause?: unknown }, req: Request, res: Response, next: NextFunction) => {
    const statusCode = err.statusCode || (err.cause as number) || 500
    res.status(statusCode).json({
      message: err.message,
      statusCode,
      stack: err.stack
    })
  }