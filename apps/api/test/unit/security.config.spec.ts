import { describe, expect, it } from 'vitest';
import { buildCorsOptions, buildHelmetOptions } from '../../src/core/security/security.config.js';

describe('Security Config', () => {
  it('enforces strict CSP and HSTS in production', () => {
    const options = buildHelmetOptions('production', false);

    expect(options.hsts).toEqual({ maxAge: 31536000, includeSubDomains: true });
    expect(options.xPoweredBy).toBe(false);
    expect(options.contentSecurityPolicy).toEqual({
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    });
  });

  it('disables HSTS and relaxes CSP only on Swagger routes in development', () => {
    const apiOptions = buildHelmetOptions('development', false);
    const docsOptions = buildHelmetOptions('development', true);

    expect(apiOptions.hsts).toBe(false);
    expect(apiOptions.contentSecurityPolicy).toEqual({
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    });
    expect(docsOptions.contentSecurityPolicy).toMatchObject({
      directives: {
        defaultSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    });
  });

  it('allows only explicitly configured CORS origins', () => {
    const cors = buildCorsOptions(['https://borsa.ro']);
    const originFn = cors.origin;
    expect(typeof originFn).toBe('function');

    if (typeof originFn === 'function') {
      let allowedResult: boolean | undefined;
      originFn('https://borsa.ro', (_err, allow) => {
        allowedResult = Boolean(allow);
      });
      expect(allowedResult).toBe(true);

      let blockedResult: boolean | undefined;
      originFn('https://evil.example', (_err, allow) => {
        blockedResult = Boolean(allow);
      });
      expect(blockedResult).toBe(false);
    }
  });
});
