import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { STATUS_CODES } from 'node:http';
import { randomUUID } from 'node:crypto';
import { ThrottlerException, throttlerMessage } from '@nestjs/throttler';
import { Prisma } from '../../generated/prisma/client.js';
import { MulterError } from 'multer';
import { DEFAULT_RATE_LIMIT_ERROR_MESSAGE } from '../rate-limit/rate-limit.constants.js';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface.js';

interface ErrorEnvelope {
  success: false;
  statusCode: number;
  message: string | string[];
  error: string;
  timestamp: string;
  path: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<AuthenticatedRequest>();
    const response = http.getResponse<Response>();
    const errorInfo = this.getErrorInfo(exception);
    const correlationId = this.getCorrelationId(request);
    response.setHeader?.('x-request-id', correlationId);

    if (this.shouldLog(exception, errorInfo.statusCode)) {
      this.logUnexpectedError(
        exception,
        request,
        errorInfo.statusCode,
        correlationId,
      );
    }

    const envelope: ErrorEnvelope = {
      success: false,
      statusCode: errorInfo.statusCode,
      message: errorInfo.message,
      error: errorInfo.error,
      timestamp: new Date().toISOString(),
      path: request.path,
    };

    response.status(errorInfo.statusCode).json(envelope);
  }

  private getCorrelationId(request: Request): string {
    const header = request.headers?.['x-request-id'];
    if (typeof header === 'string' && header.length <= 128) return header;
    return randomUUID();
  }

  private shouldLog(exception: unknown, statusCode: number): boolean {
    if (statusCode < 500) {
      return false;
    }
    if (exception instanceof ThrottlerException || exception instanceof MulterError) {
      return false;
    }
    if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2002'
    ) {
      return false;
    }
    return true;
  }

  private logUnexpectedError(
    exception: unknown,
    request: AuthenticatedRequest,
    statusCode: number,
    correlationId: string,
  ): void {
    const error = exception instanceof Error ? exception : new Error(String(exception));
    const method = request.method ?? 'UNKNOWN';
    const route = request.route?.path ?? request.path;
    const userId = request.user?.sub ?? null;
    const prismaCode =
      exception instanceof Prisma.PrismaClientKnownRequestError
        ? exception.code
        : undefined;

    this.logger.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        method,
        path: request.path,
        route,
        statusCode,
        operation: `${method} ${route}`,
        correlationId,
        userId,
        errorName: error.name,
        prismaCode,
        message: this.redactLogValue(error.message),
        stack: this.redactLogValue(error.stack ?? ''),
      }),
    );
  }

  private redactLogValue(value: string): string {
    return value
      .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
      .replace(/postgres(?:ql)?:\/\/\S+/gi, 'postgresql://[redacted]')
      .replace(/redis(?:s)?:\/\/\S+/gi, 'redis://[redacted]')
      .replace(
        /\b(password|secret|authorization|token)\s*[:=]\s*\S+/gi,
        '$1=[redacted]',
      );
  }

  private getErrorInfo(exception: unknown): {
    statusCode: number;
    message: string | string[];
    error: string;
  } {
    if (exception instanceof MulterError) {
      if (exception.code === 'LIMIT_FILE_SIZE') {
        return {
          statusCode: HttpStatus.PAYLOAD_TOO_LARGE,
          message: 'The uploaded image must be 5 MB or smaller.',
          error:
            STATUS_CODES[HttpStatus.PAYLOAD_TOO_LARGE] ?? 'Payload Too Large',
        };
      }
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message:
          exception.code === 'LIMIT_UNEXPECTED_FILE'
            ? 'Use the predictable file field name: image.'
            : 'The uploaded file is invalid.',
        error: STATUS_CODES[HttpStatus.BAD_REQUEST] ?? 'Bad Request',
      };
    }
    if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code === 'P2002'
    ) {
      return {
        statusCode: HttpStatus.CONFLICT,
        message: 'A record with these values already exists.',
        error: STATUS_CODES[HttpStatus.CONFLICT] ?? 'Conflict',
      };
    }

    if (exception instanceof ThrottlerException) {
      const errorResponse = exception.getResponse();
      const rawMessage =
        typeof errorResponse === 'string'
          ? errorResponse
          : this.getResponseMessage(errorResponse);
      const isDefaultThrottlerMessage =
        !rawMessage ||
        rawMessage === throttlerMessage ||
        rawMessage === 'Too Many Requests';
      const message = isDefaultThrottlerMessage
        ? DEFAULT_RATE_LIMIT_ERROR_MESSAGE
        : this.normalizeMessage(rawMessage, HttpStatus.TOO_MANY_REQUESTS);

      return {
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
        message,
        error:
          STATUS_CODES[HttpStatus.TOO_MANY_REQUESTS] ?? 'Too Many Requests',
      };
    }

    if (!(exception instanceof HttpException)) {
      return this.internalError();
    }

    const statusCode = exception.getStatus();
    if (statusCode < 400 || statusCode >= 500) {
      return this.internalError(
        statusCode >= 500 ? statusCode : HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const errorResponse = exception.getResponse();
    const rawMessage =
      typeof errorResponse === 'string'
        ? errorResponse
        : this.getResponseMessage(errorResponse);
    const message = this.normalizeMessage(rawMessage, statusCode);

    return {
      statusCode,
      message,
      error: STATUS_CODES[statusCode] ?? 'Error',
    };
  }

  private getResponseMessage(response: unknown): unknown {
    if (!response || typeof response !== 'object' || !('message' in response)) {
      return undefined;
    }
    return response.message;
  }

  private normalizeMessage(
    value: unknown,
    statusCode: number,
  ): string | string[] {
    if (Array.isArray(value)) {
      const messages = value
        .filter((item): item is string => typeof item === 'string')
        .slice(0, 30)
        .map((item) => this.sanitizeClientMessage(item));
      return messages.length ? messages : this.defaultMessage(statusCode);
    }
    if (typeof value === 'string') return this.sanitizeClientMessage(value);
    return this.defaultMessage(statusCode);
  }

  private sanitizeClientMessage(value: string): string {
    const message = value.trim().slice(0, 500);
    const containsSensitiveDetail =
      /PrismaClient|\bSELECT\b[\s\S]*\bFROM\b|\bINSERT\b[\s\S]*\bINTO\b|\bUPDATE\b[\s\S]*\bSET\b|postgres(?:ql)?:\/\/|redis(?:s)?:\/\/|\bioredis\b|\bNOAUTH\b|\bECONNREFUSED\b|\bAUTH\s+\S+|\bBearer\s+\S+|\b(?:password|secret|authorization)\s*[:=]\s*\S+/i.test(
        message,
      ) ||
      /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/.test(message) ||
      /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.[A-Za-z0-9_-]{43}\b/i.test(
        message,
      );
    return containsSensitiveDetail
      ? 'The request could not be processed.'
      : message;
  }

  private defaultMessage(statusCode: number): string {
    if (statusCode === HttpStatus.TOO_MANY_REQUESTS) {
      return DEFAULT_RATE_LIMIT_ERROR_MESSAGE;
    }
    return STATUS_CODES[statusCode] ?? 'Request failed.';
  }

  private internalError(statusCode = HttpStatus.INTERNAL_SERVER_ERROR) {
    return {
      statusCode,
      message: 'Internal server error',
      error: STATUS_CODES[statusCode] ?? 'Internal Server Error',
    };
  }
}
