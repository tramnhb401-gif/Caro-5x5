import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const statusCode =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message: string | string[] = 'Lỗi hệ thống không mong muốn.';
    let errorName = 'InternalServerError';

    if (exception instanceof HttpException) {
      errorName = exception.name;
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null && 'message' in body) {
        message = (body as { message: string | string[] }).message;
      } else {
        message = exception.message;
      }
    }

    const timestamp = new Date().toISOString();
    const logPayload = {
      level: statusCode >= 500 ? 'error' : 'warn',
      timestamp,
      method: request.method,
      path: request.url,
      statusCode,
      error: errorName,
      message,
    };
    console.error(JSON.stringify(logPayload));

    response.status(statusCode).json({
      statusCode,
      error: errorName,
      message,
      path: request.url,
      timestamp,
    });
  }
}
