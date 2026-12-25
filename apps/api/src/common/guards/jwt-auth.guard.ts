import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import {
  ACCESS_TOKEN_VERIFIER,
  type AccessTokenVerifier,
  type RequestWithUser,
} from '../ports/user-read.port.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  public constructor(
    private readonly reflector: Reflector,
    @Inject(ACCESS_TOKEN_VERIFIER)
    private readonly tokenVerifier: AccessTokenVerifier,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithUser>();
    const response = http.getResponse<Response>();

    const authHeader = request.header('authorization');
    if (!authHeader) {
      throw new UnauthorizedException('Missing Authorization header.');
    }

    const parts = authHeader.split(' ');
    const scheme = parts[0];
    const token = parts[1];
    if (parts.length !== 2 || scheme?.toLowerCase() !== 'bearer' || !token) {
      throw new UnauthorizedException('Invalid Authorization header format.');
    }

    const user = await this.tokenVerifier.verifyAccessToken(token);
    request.user = user;
    response.setHeader('Cache-Control', 'no-store');
    return true;
  }
}
