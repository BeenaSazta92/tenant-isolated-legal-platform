// src/common/exceptions/all-exception.filter.ts

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class ExceptionHandler implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = 'Internal server error';

    // 1. NestJS HttpException
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = exception.getResponse();
    }

    // 2. MongoDB Duplicate Key Error
    else if (exception?.code === 11000) {
      status = HttpStatus.BAD_REQUEST;
      const field = Object.keys(exception.keyValue || {})[0];
      message = `${field} already exists`;
    }

    // ✅ 3. Mongoose Validation Error
    else if (exception?.name === 'ValidationError') {
      status = HttpStatus.BAD_REQUEST;
      message = Object.values(exception.errors).map((err: any) => err.message);
    }

    // ✅ 4. Invalid ObjectId (CastError)
    else if (exception?.name === 'CastError') {
      status = HttpStatus.BAD_REQUEST;
      message = `Invalid ${exception.path}`;
    }

    // ✅ 5. JWT Errors (optional but useful)
    else if (exception?.name === 'JsonWebTokenError') {
      status = HttpStatus.UNAUTHORIZED;
      message = 'Invalid token';
    } else if (exception?.name === 'TokenExpiredError') {
      status = HttpStatus.UNAUTHORIZED;
      message = 'Token expired';
    }

    // ✅ 6. Fallback
    else {
      message = exception?.message || message;
    }

    response.status(status).json({
      statusCode: status,
      success: false,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}