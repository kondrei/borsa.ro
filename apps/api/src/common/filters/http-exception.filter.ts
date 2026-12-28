import type { ProblemDetails, ProblemDetailsErrorItem } from '@borsa/shared';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';
import {
  CORRELATION_ID_HEADER,
  type RequestWithCorrelationId,
} from '../middleware/correlation-id.middleware.js';

const PROBLEM_BASE_URI = 'https://api.borsa.ro/problems';

interface PostgresDriverError {
  readonly code?: string;
  readonly constraint?: string;
}

function getStatusMetadata(status: number): { readonly slug: string; readonly title: string } {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return { slug: 'bad-request', title: 'Bad Request' };
    case HttpStatus.UNAUTHORIZED:
      return { slug: 'unauthorized', title: 'Unauthorized' };
    case HttpStatus.FORBIDDEN:
      return { slug: 'forbidden', title: 'Forbidden' };
    case HttpStatus.NOT_FOUND:
      return { slug: 'not-found', title: 'Not Found' };
    case HttpStatus.REQUEST_TIMEOUT:
      return { slug: 'request-timeout', title: 'Request Timeout' };
    case HttpStatus.CONFLICT:
      return { slug: 'conflict', title: 'Conflict' };
    case HttpStatus.PAYLOAD_TOO_LARGE:
      return { slug: 'payload-too-large', title: 'Payload Too Large' };
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return { slug: 'unprocessable-entity', title: 'Unprocessable Entity' };
    case HttpStatus.TOO_MANY_REQUESTS:
      return { slug: 'too-many-requests', title: 'Too Many Requests' };
    case HttpStatus.SERVICE_UNAVAILABLE:
      return { slug: 'service-unavailable', title: 'Service Unavailable' };
    default:
      return status >= 500
        ? { slug: 'internal-server-error', title: 'Internal Server Error' }
        : { slug: 'http-error', title: 'HTTP Error' };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function mapBodyParserError(exception: unknown): {
  readonly status: number;
  readonly detail: string;
} | null {
  if (!isRecord(exception)) {
    return null;
  }

  const errorType = typeof exception['type'] === 'string' ? exception['type'] : undefined;
  const rawStatus =
    typeof exception['status'] === 'number'
      ? exception['status']
      : typeof exception['statusCode'] === 'number'
        ? exception['statusCode']
        : undefined;

  if (errorType === 'entity.too.large' || rawStatus === HttpStatus.PAYLOAD_TOO_LARGE) {
    return {
      status: HttpStatus.PAYLOAD_TOO_LARGE,
      detail: 'Request payload exceeds the maximum allowed size.',
    };
  }

  if (errorType === 'entity.parse.failed') {
    return {
      status: HttpStatus.BAD_REQUEST,
      detail: 'Malformed JSON request payload.',
    };
  }

  return null;
}

function extractValidationErrors(
  payload: Record<string, unknown>,
): ProblemDetailsErrorItem[] | undefined {
  const issues = payload['errors'] ?? payload['issues'];
  if (Array.isArray(issues)) {
    const mapped: ProblemDetailsErrorItem[] = [];
    for (const item of issues) {
      if (isRecord(item) && typeof item['message'] === 'string') {
        const pathValue = item['path'];
        const field =
          typeof item['field'] === 'string'
            ? item['field']
            : Array.isArray(pathValue)
              ? pathValue.map((segment) => String(segment)).join('.')
              : undefined;
        const code = typeof item['code'] === 'string' ? item['code'] : undefined;
        mapped.push({
          ...(field && field.length > 0 ? { field } : {}),
          message: item['message'],
          ...(code && code.length > 0 ? { code } : {}),
        });
      }
    }
    return mapped.length > 0 ? mapped : undefined;
  }

  const message = payload['message'];
  if (Array.isArray(message)) {
    const mapped: ProblemDetailsErrorItem[] = [];
    for (const item of message) {
      if (typeof item === 'string' && item.length > 0) {
        mapped.push({ message: item });
      } else if (isRecord(item) && typeof item['message'] === 'string') {
        const pathValue = item['path'];
        const field = Array.isArray(pathValue)
          ? pathValue.map((segment) => String(segment)).join('.')
          : typeof item['field'] === 'string'
            ? item['field']
            : undefined;
        mapped.push({
          ...(field && field.length > 0 ? { field } : {}),
          message: item['message'],
        });
      }
    }
    return mapped.length > 0 ? mapped : undefined;
  }

  return undefined;
}

function mapTypeOrmError(exception: QueryFailedError): {
  readonly status: number;
  readonly detail: string;
} {
  const driverError = exception.driverError as PostgresDriverError | undefined;
  const code = driverError?.code;

  switch (code) {
    case '23505':
      return {
        status: HttpStatus.CONFLICT,
        detail: 'A resource with the same unique identifier already exists.',
      };
    case '23503':
      return {
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        detail: 'Referenced resource does not exist or cannot be modified due to dependencies.',
      };
    case '22P02':
    case '23502':
    case '23514':
      return {
        status: HttpStatus.BAD_REQUEST,
        detail: 'The submitted data violates database input constraints.',
      };
    default:
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        detail: 'A database error occurred while processing the request.',
      };
  }
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  public catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<RequestWithCorrelationId>();
    const response = ctx.getResponse<Response>();

    const requestId = request.correlationId ?? request.header(CORRELATION_ID_HEADER) ?? 'unknown';
    const instance = request.originalUrl || request.url || '/';

    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let detail = 'An unexpected error occurred.';
    let errors: ProblemDetailsErrorItem[] | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        detail = exceptionResponse;
      } else if (isRecord(exceptionResponse)) {
        const message = exceptionResponse['message'];
        if (typeof message === 'string' && message.length > 0) {
          detail = message;
        } else if (Array.isArray(message)) {
          detail = 'Request validation failed.';
        } else {
          detail = exception.message;
        }
        errors = extractValidationErrors(exceptionResponse);
      } else {
        detail = exception.message;
      }
    } else if (exception instanceof EntityNotFoundError) {
      status = HttpStatus.NOT_FOUND;
      detail = 'The requested resource was not found.';
    } else if (exception instanceof QueryFailedError) {
      const mapped = mapTypeOrmError(exception);
      status = mapped.status;
      detail = mapped.detail;
    } else {
      const bodyParserError = mapBodyParserError(exception);
      if (bodyParserError) {
        status = bodyParserError.status;
        detail = bodyParserError.detail;
      }
    }

    const { slug, title } = getStatusMetadata(status);

    const problem: ProblemDetails = {
      type: `${PROBLEM_BASE_URI}/${slug}`,
      title,
      status,
      detail,
      instance,
      requestId,
      timestamp: new Date().toISOString(),
      ...(errors && errors.length > 0 ? { errors } : {}),
    };

    response.setHeader(CORRELATION_ID_HEADER, requestId);
    response.status(status).type('application/problem+json').json(problem);
  }
}
