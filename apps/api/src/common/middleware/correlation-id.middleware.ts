import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export const CORRELATION_ID_HEADER = 'x-request-id';

const SAFE_CORRELATION_ID_PATTERN = /^[A-Za-z0-9._-]{8,128}$/;

export interface RequestWithCorrelationId extends Request {
  correlationId?: string;
}

export function extractCorrelationId(req: RequestWithCorrelationId): string | null {
  const value = req.correlationId ?? req.header(CORRELATION_ID_HEADER);
  return value ? value.slice(0, 64) : null;
}

export function correlationIdMiddleware(
  req: RequestWithCorrelationId,
  res: Response,
  next: NextFunction,
): void {
  const incoming = req.header(CORRELATION_ID_HEADER);
  const correlationId =
    typeof incoming === 'string' && SAFE_CORRELATION_ID_PATTERN.test(incoming)
      ? incoming
      : randomUUID();

  req.correlationId = correlationId;
  res.setHeader(CORRELATION_ID_HEADER, correlationId);
  next();
}
