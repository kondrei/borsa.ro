import type { ArgumentsHost } from '@nestjs/common';
import { BadRequestException, HttpStatus } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter.js';

interface MockResponseState {
  statusCode: number | undefined;
  contentType: string | undefined;
  headers: Record<string, string>;
  body: unknown;
}

function createHost(correlationId = 'req-test-12345678') {
  const state: MockResponseState = {
    statusCode: undefined,
    contentType: undefined,
    headers: {},
    body: undefined,
  };

  const response = {
    setHeader: vi.fn((key: string, value: string) => {
      state.headers[key.toLowerCase()] = value;
    }),
    status: vi.fn((code: number) => {
      state.statusCode = code;
      return response;
    }),
    type: vi.fn((mime: string) => {
      state.contentType = mime;
      return response;
    }),
    json: vi.fn((payload: unknown) => {
      state.body = payload;
      return response;
    }),
  };

  const request = {
    originalUrl: '/api/v1/test',
    url: '/api/v1/test',
    correlationId,
    header: vi.fn(() => correlationId),
  };

  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  return { host, state };
}

describe('HttpExceptionFilter (RFC 9457)', () => {
  const filter = new HttpExceptionFilter();

  it('formats validation BadRequestException with issues array', () => {
    const { host, state } = createHost();
    const exception = new BadRequestException({
      message: 'Validation failed',
      errors: [{ path: ['extraField'], message: 'Unrecognized key' }],
    });

    filter.catch(exception, host);

    expect(state.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(state.contentType).toBe('application/problem+json');
    expect(state.headers['x-request-id']).toBe('req-test-12345678');
    expect(state.body).toMatchObject({
      type: 'https://api.borsa.ro/problems/bad-request',
      title: 'Bad Request',
      status: 400,
      instance: '/api/v1/test',
      requestId: 'req-test-12345678',
      errors: [{ field: 'extraField', message: 'Unrecognized key' }],
    });
  });

  it('formats ThrottlerException as 429 Too Many Requests', () => {
    const { host, state } = createHost();
    filter.catch(new ThrottlerException(), host);

    expect(state.statusCode).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(state.body).toMatchObject({
      type: 'https://api.borsa.ro/problems/too-many-requests',
      title: 'Too Many Requests',
      status: 429,
    });
  });

  it('maps TypeORM unique violation (23505) to 409 Conflict', () => {
    const { host, state } = createHost();
    const driverError = Object.assign(new Error('duplicate key'), { code: '23505' });
    const exception = new QueryFailedError('INSERT', [], driverError);

    filter.catch(exception, host);

    expect(state.statusCode).toBe(HttpStatus.CONFLICT);
    expect(state.body).toMatchObject({
      type: 'https://api.borsa.ro/problems/conflict',
      title: 'Conflict',
      status: 409,
    });
  });

  it('maps TypeORM EntityNotFoundError to 404 Not Found', () => {
    const { host, state } = createHost();
    filter.catch(new EntityNotFoundError('SystemMetadata', { key: 'missing' }), host);

    expect(state.statusCode).toBe(HttpStatus.NOT_FOUND);
    expect(state.body).toMatchObject({
      type: 'https://api.borsa.ro/problems/not-found',
      title: 'Not Found',
      status: 404,
    });
  });

  it('hides internal error messages on unexpected 500 errors', () => {
    const { host, state } = createHost();
    filter.catch(new Error('sensitive internal stack detail'), host);

    expect(state.statusCode).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(state.body).toMatchObject({
      type: 'https://api.borsa.ro/problems/internal-server-error',
      title: 'Internal Server Error',
      status: 500,
      detail: 'An unexpected error occurred.',
    });
  });

  it('maps Express body-parser entity.too.large to 413 Payload Too Large', () => {
    const { host, state } = createHost();
    const payloadError = Object.assign(new Error('request entity too large'), {
      type: 'entity.too.large',
      status: 413,
      statusCode: 413,
    });

    filter.catch(payloadError, host);

    expect(state.statusCode).toBe(HttpStatus.PAYLOAD_TOO_LARGE);
    expect(state.contentType).toBe('application/problem+json');
    expect(state.body).toMatchObject({
      type: 'https://api.borsa.ro/problems/payload-too-large',
      title: 'Payload Too Large',
      status: 413,
    });
  });

  it('maps Express body-parser entity.parse.failed to 400 Bad Request', () => {
    const { host, state } = createHost();
    const parseError = Object.assign(new SyntaxError('Unexpected token'), {
      type: 'entity.parse.failed',
      status: 400,
      statusCode: 400,
    });

    filter.catch(parseError, host);

    expect(state.statusCode).toBe(HttpStatus.BAD_REQUEST);
    expect(state.contentType).toBe('application/problem+json');
    expect(state.body).toMatchObject({
      type: 'https://api.borsa.ro/problems/bad-request',
      title: 'Bad Request',
      status: 400,
      detail: 'Malformed JSON request payload.',
    });
  });
});
