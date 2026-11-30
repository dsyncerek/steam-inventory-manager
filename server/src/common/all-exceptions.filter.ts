import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ExceptionFilter,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { QueryFailedError } from 'typeorm';

const PG_UNIQUE_VIOLATION = '23505';
const PG_FOREIGN_KEY_VIOLATION = '23503';
const PG_INVALID_TEXT_REPRESENTATION = '22P02';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const httpException = toHttpException(exception);
    const status = httpException.getStatus();

    if (status >= 500) {
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    }

    const body = httpException.getResponse();
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json(typeof body === 'string' ? { statusCode: status, message: body } : body);
  }
}

export function toHttpException(exception: unknown): HttpException {
  if (exception instanceof HttpException) {
    return exception;
  }

  if (exception instanceof QueryFailedError) {
    switch ((exception.driverError as { code?: string }).code) {
      case PG_UNIQUE_VIOLATION:
        return new ConflictException('Resource already exists');
      case PG_FOREIGN_KEY_VIOLATION:
        return new BadRequestException('Referenced resource does not exist');
      case PG_INVALID_TEXT_REPRESENTATION:
        return new BadRequestException('Invalid identifier format');
    }
  }

  return new InternalServerErrorException();
}
