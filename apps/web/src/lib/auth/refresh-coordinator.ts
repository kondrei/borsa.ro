import { createHash } from 'node:crypto';
import type { AuthResponse } from '@borsa/shared';

interface CachedRefreshEntry {
  readonly result: AuthResponse;
  readonly expiresAtMs: number;
}

const COMPLETED_CACHE_TTL_MS = 5000;
const MAX_CACHE_ENTRIES = 256;

const inFlightRefreshes = new Map<string, Promise<AuthResponse>>();
const completedRefreshes = new Map<string, CachedRefreshEntry>();

function fingerprintRefreshToken(refreshToken: string): string {
  return createHash('sha256').update(refreshToken).digest('hex');
}

function pruneExpiredEntries(nowMs: number): void {
  for (const [key, entry] of completedRefreshes.entries()) {
    if (entry.expiresAtMs <= nowMs) {
      completedRefreshes.delete(key);
    }
  }
  while (completedRefreshes.size > MAX_CACHE_ENTRIES) {
    const oldestKey = completedRefreshes.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    completedRefreshes.delete(oldestKey);
  }
}

/**
 * Coordinates refresh calls keyed by SHA-256 of the refresh token so concurrent
 * or back-to-back requests using the same pre-rotation cookie do not trigger
 * false-positive reuse revocation (`401`) on the backend.
 */
export async function coordinateServerRefresh(
  refreshToken: string,
  executor: () => Promise<AuthResponse>,
): Promise<AuthResponse> {
  const key = fingerprintRefreshToken(refreshToken);
  const nowMs = Date.now();
  pruneExpiredEntries(nowMs);

  const cached = completedRefreshes.get(key);
  if (cached && cached.expiresAtMs > nowMs) {
    return cached.result;
  }

  const existingInFlight = inFlightRefreshes.get(key);
  if (existingInFlight) {
    return existingInFlight;
  }

  const promise = executor()
    .then((result) => {
      completedRefreshes.set(key, {
        result,
        expiresAtMs: Date.now() + COMPLETED_CACHE_TTL_MS,
      });
      return result;
    })
    .finally(() => {
      inFlightRefreshes.delete(key);
    });

  inFlightRefreshes.set(key, promise);
  return promise;
}

export function resetServerRefreshCoordinatorForTests(): void {
  inFlightRefreshes.clear();
  completedRefreshes.clear();
}
