import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

interface TrackerRequest {
  readonly ip?: string;
  readonly ips?: readonly string[];
  readonly socket?: { readonly remoteAddress?: string };
}

@Injectable()
export class ProxyAwareThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const typedReq = req as TrackerRequest;
    const forwardedIp = typedReq.ips?.[0];
    if (typeof forwardedIp === 'string' && forwardedIp.length > 0) {
      return forwardedIp;
    }
    if (typeof typedReq.ip === 'string' && typedReq.ip.length > 0) {
      return typedReq.ip;
    }
    return typedReq.socket?.remoteAddress ?? 'unknown';
  }
}
