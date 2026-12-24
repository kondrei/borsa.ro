import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface.js';
import type { NextFunction, Request, Response } from 'express';
import helmet, { type HelmetOptions } from 'helmet';
import type { NodeEnv } from '../config/env.schema.js';

export const JSON_BODY_LIMIT = '100kb';
export const PERMISSIONS_POLICY_VALUE = 'camera=(), microphone=(), geolocation=()';

export function buildHelmetOptions(nodeEnv: NodeEnv, isSwaggerRoute: boolean): HelmetOptions {
  const isDevDocs = nodeEnv === 'development' && isSwaggerRoute;
  const enableHsts = nodeEnv !== 'development';

  return {
    contentSecurityPolicy: {
      directives: isDevDocs
        ? {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:'],
            frameAncestors: ["'none'"],
          }
        : {
            defaultSrc: ["'none'"],
            frameAncestors: ["'none'"],
          },
    },
    hsts: enableHsts
      ? {
          maxAge: 31536000,
          includeSubDomains: true,
        }
      : false,
    noSniff: true,
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-site' },
    xPoweredBy: false,
  };
}

export function createSecurityHeadersMiddleware(nodeEnv: NodeEnv) {
  const strictHelmet = helmet(buildHelmetOptions(nodeEnv, false));
  const devDocsHelmet = helmet(buildHelmetOptions(nodeEnv, true));

  return (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('Permissions-Policy', PERMISSIONS_POLICY_VALUE);
    const isDocsPath =
      nodeEnv === 'development' &&
      (req.path === '/api/docs' ||
        req.path.startsWith('/api/docs/') ||
        req.path === '/api/docs-json');

    const middleware = isDocsPath ? devDocsHelmet : strictHelmet;
    middleware(req, res, next);
  };
}

export function buildCorsOptions(allowedOrigins: readonly string[]): CorsOptions {
  const allowSet = new Set(allowedOrigins);

  return {
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ): void => {
      if (!origin || allowSet.has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    exposedHeaders: ['x-request-id'],
  };
}
