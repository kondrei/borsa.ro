import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { EntityIdParamSchema, EntityIdSchema, UserRoleSchema, type UserRole } from '@borsa/shared';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { jwtVerify, SignJWT } from 'jose';
import type { AccessTokenVerifier, AuthenticatedUser } from '../../common/ports/user-read.port.js';
import { AppConfigService } from '../../core/config/app-config.service.js';

export interface AccessTokenSignInput {
  readonly userId: number;
  readonly email: string;
  readonly role: UserRole;
  readonly sessionId: number;
}

@Injectable()
export class TokenService implements AccessTokenVerifier {
  private readonly accessSecretKey: Uint8Array;

  public constructor(private readonly config: AppConfigService) {
    this.accessSecretKey = new TextEncoder().encode(this.config.jwtAccessSecret);
  }

  public get accessTokenTtlSeconds(): number | null {
    return this.config.jwtAccessTtlSeconds;
  }

  public get refreshTokenTtlSeconds(): number {
    return this.config.jwtRefreshTtlSeconds;
  }

  public async signAccessToken(input: AccessTokenSignInput): Promise<string> {
    const jwt = new SignJWT({
      email: input.email,
      role: input.role,
      sid: input.sessionId,
      typ: 'access',
    })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(String(input.userId))
      .setIssuer(this.config.jwtIssuer)
      .setAudience(this.config.jwtAudience)
      .setIssuedAt();

    if (this.config.jwtAccessTtlSeconds !== null) {
      jwt.setExpirationTime(`${this.config.jwtAccessTtlSeconds}s`);
    }

    return jwt.sign(this.accessSecretKey);
  }

  public async verifyAccessToken(token: string): Promise<AuthenticatedUser> {
    try {
      const { payload } = await jwtVerify(token, this.accessSecretKey, {
        algorithms: ['HS256'],
        issuer: this.config.jwtIssuer,
        audience: this.config.jwtAudience,
      });

      const subResult = EntityIdParamSchema.safeParse(payload.sub);
      const email = payload['email'];
      const roleResult = UserRoleSchema.safeParse(payload['role']);
      const sessionIdResult = EntityIdSchema.safeParse(payload['sid']);
      const typ = payload['typ'];
      const hasValidExp = this.config.isDevelopment || typeof payload.exp === 'number';

      if (
        !hasValidExp ||
        typ !== 'access' ||
        !subResult.success ||
        typeof email !== 'string' ||
        email.length === 0 ||
        !roleResult.success ||
        !sessionIdResult.success
      ) {
        throw new UnauthorizedException('Invalid access token claims.');
      }

      return {
        id: subResult.data,
        email,
        role: roleResult.data,
        sessionId: sessionIdResult.data,
      };
    } catch (error: unknown) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired access token.');
    }
  }

  public generateRefreshToken(): string {
    return randomBytes(48).toString('base64url');
  }

  public hashRefreshToken(rawToken: string): string {
    return createHmac('sha256', this.config.jwtRefreshSecret).update(rawToken).digest('hex');
  }

  public generateActionToken(): string {
    return randomBytes(32).toString('base64url');
  }

  public hashActionToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  public compareTokenHashes(expectedHash: string, candidateHash: string): boolean {
    const expectedBuffer = Buffer.from(expectedHash, 'utf8');
    const candidateBuffer = Buffer.from(candidateHash, 'utf8');
    if (expectedBuffer.length !== candidateBuffer.length) {
      return false;
    }
    return timingSafeEqual(expectedBuffer, candidateBuffer);
  }
}
