import { RATE_LIMITS } from '@breakshooter/shared';

interface TokenBucketState {
  tokens: number;
  lastRefillMs: number;
}

interface SlidingWindowState {
  timestamps: number[];
  lastEventMs: number;
}

/**
 * İstemci başına hız sınırlayıcı: hareket girdisi, ateş, sohbet, lobi aksiyonları ve şifre denemeleri.
 */
export class ClientRateLimiter {
  private readonly inputBuckets = new Map<string, TokenBucketState>();
  private readonly shootBuckets = new Map<string, TokenBucketState>();
  private readonly chatWindows = new Map<string, SlidingWindowState>();
  private readonly actionWindows = new Map<string, SlidingWindowState>();
  private readonly passwordFailureWindows = new Map<string, number[]>();
  private readonly pingReportLastMs = new Map<string, number>();

  private allowTokenBucket(
    map: Map<string, TokenBucketState>,
    clientId: string,
    maxPerSecond: number,
    burst: number,
    nowMs: number
  ): boolean {
    const ratePerMs = maxPerSecond / 1000;
    let bucket = map.get(clientId);
    if (!bucket) {
      bucket = { tokens: burst, lastRefillMs: nowMs };
      map.set(clientId, bucket);
    }

    const elapsed = Math.max(0, nowMs - bucket.lastRefillMs);
    bucket.tokens = Math.min(burst, bucket.tokens + elapsed * ratePerMs);
    bucket.lastRefillMs = nowMs;

    if (bucket.tokens < 1) {
      return false;
    }

    bucket.tokens -= 1;
    return true;
  }

  public allowInput(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.inputBuckets,
      clientId,
      RATE_LIMITS.inputMaxPerSecond,
      RATE_LIMITS.inputBurst,
      nowMs
    );
  }

  public allowShoot(clientId: string, nowMs = Date.now()): boolean {
    return this.allowTokenBucket(
      this.shootBuckets,
      clientId,
      RATE_LIMITS.shootMaxPerSecond,
      RATE_LIMITS.shootBurst,
      nowMs
    );
  }

  public allowChat(clientId: string, nowMs = Date.now()): boolean {
    let state = this.chatWindows.get(clientId);
    if (!state) {
      state = { timestamps: [], lastEventMs: 0 };
      this.chatWindows.set(clientId, state);
    }

    if (
      state.lastEventMs > 0 &&
      nowMs >= state.lastEventMs &&
      nowMs - state.lastEventMs < RATE_LIMITS.chatMinIntervalMs
    ) {
      return false;
    }

    const cutoff = nowMs - RATE_LIMITS.chatWindowMs;
    state.timestamps = state.timestamps.filter((ts) => ts > cutoff);

    if (state.timestamps.length >= RATE_LIMITS.chatMaxPerWindow) {
      return false;
    }

    state.timestamps.push(nowMs);
    state.lastEventMs = nowMs;
    return true;
  }

  public allowAction(clientId: string, nowMs = Date.now()): boolean {
    let state = this.actionWindows.get(clientId);
    if (!state) {
      state = { timestamps: [], lastEventMs: 0 };
      this.actionWindows.set(clientId, state);
    }

    const cutoff = nowMs - RATE_LIMITS.actionWindowMs;
    state.timestamps = state.timestamps.filter((ts) => ts > cutoff);

    if (state.timestamps.length >= RATE_LIMITS.actionMaxPerWindow) {
      return false;
    }

    state.timestamps.push(nowMs);
    state.lastEventMs = nowMs;
    return true;
  }

  public isPasswordRateLimited(
    clientId: string,
    roomCode: string,
    nowMs = Date.now()
  ): boolean {
    const key = `${clientId}:${roomCode}`;
    const existing = this.passwordFailureWindows.get(key);
    if (!existing) return false;

    const cutoff = nowMs - RATE_LIMITS.passwordFailWindowMs;
    const recent = existing.filter((ts) => ts > cutoff);
    if (recent.length === 0) {
      this.passwordFailureWindows.delete(key);
      return false;
    }
    this.passwordFailureWindows.set(key, recent);
    return recent.length >= RATE_LIMITS.passwordMaxFailuresPerWindow;
  }

  public recordPasswordFailure(
    clientId: string,
    roomCode: string,
    nowMs = Date.now()
  ): void {
    const key = `${clientId}:${roomCode}`;
    const cutoff = nowMs - RATE_LIMITS.passwordFailWindowMs;
    const existing = (this.passwordFailureWindows.get(key) ?? []).filter(
      (ts) => ts > cutoff
    );
    existing.push(nowMs);
    this.passwordFailureWindows.set(key, existing);
  }

  public clearPasswordFailures(clientId: string, roomCode: string): void {
    this.passwordFailureWindows.delete(`${clientId}:${roomCode}`);
  }

  public allowPingReport(clientId: string, nowMs = Date.now()): boolean {
    const lastMs = this.pingReportLastMs.get(clientId);
    if (
      lastMs !== undefined &&
      nowMs >= lastMs &&
      nowMs - lastMs < RATE_LIMITS.pingReportMinIntervalMs
    ) {
      return false;
    }
    this.pingReportLastMs.set(clientId, nowMs);
    return true;
  }

  public removeClient(clientId: string): void {
    this.inputBuckets.delete(clientId);
    this.shootBuckets.delete(clientId);
    this.chatWindows.delete(clientId);
    this.actionWindows.delete(clientId);
    this.pingReportLastMs.delete(clientId);

    const prefix = `${clientId}:`;
    for (const key of this.passwordFailureWindows.keys()) {
      if (key.startsWith(prefix)) {
        this.passwordFailureWindows.delete(key);
      }
    }
  }
}
