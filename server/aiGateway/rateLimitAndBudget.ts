export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly now: () => number;
  private readonly maxKeys: number;
  private nextSweepAt = 0;

  constructor(params: { maxRequests: number; windowMs: number; maxKeys?: number; now?: () => number }) {
    const maxKeys = params.maxKeys ?? 2_000;
    if (!Number.isSafeInteger(maxKeys) || maxKeys < 1) throw new RangeError('Invalid rate limiter capacity');
    this.maxKeys = maxKeys;
    this.maxRequests = Math.max(1, params.maxRequests);
    this.windowMs = Math.max(1_000, params.windowMs);
    this.now = params.now ?? (() => Date.now());
  }

  checkAndConsume(clientKey: string): RateLimitResult {
    const currentMs = this.now();
    const cutoff = currentMs - this.windowMs;
    // Reject oversized keys and new identities when all slots are active.
    // Evicting active entries would allow their rate limits to be bypassed.
    if (!clientKey || clientKey.length > 256) {
      return { allowed: false, remaining: 0, retryAfterMs: this.windowMs };
    }
    if (!this.hits.has(clientKey) && this.hits.size >= this.maxKeys) {
      if (currentMs >= this.nextSweepAt) {
        let earliestExpiry = Infinity;
        for (const [key, timestamps] of this.hits) {
          const active = timestamps.filter((ts) => ts > cutoff);
          if (!active.length) this.hits.delete(key);
          else {
            this.hits.set(key, active);
            earliestExpiry = Math.min(earliestExpiry, active[active.length - 1] + this.windowMs);
          }
        }
        this.nextSweepAt = this.hits.size < this.maxKeys ? 0 : earliestExpiry;
      }
      if (this.hits.size >= this.maxKeys) {
        return { allowed: false, remaining: 0, retryAfterMs: Math.max(100, this.nextSweepAt - currentMs) };
      }
    }
    const prev = (this.hits.get(clientKey) ?? []).filter((ts) => ts > cutoff);

    if (prev.length >= this.maxRequests) {
      const oldest = prev[0] ?? currentMs;
      const retryAfterMs = Math.max(100, oldest + this.windowMs - currentMs);
      this.hits.set(clientKey, prev);
      return { allowed: false, remaining: 0, retryAfterMs };
    }

    prev.push(currentMs);
    this.hits.set(clientKey, prev);
    // Existing keys may extend their expiry. A scheduled sweep can safely run early.

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - prev.length),
      retryAfterMs: 0,
    };
  }
}

export interface BudgetStatus {
  allowed: boolean;
  remainingRequests: number;
  remainingChars: number;
  reason?: string;
}

export class GatewayBudgetTracker {
  private windowStartMs: number;
  private usedRequests = 0;
  private usedChars = 0;
  private readonly maxRequests: number;
  private readonly maxChars: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  constructor(params: {
    maxRequests: number;
    maxChars: number;
    windowMs: number;
    now?: () => number;
  }) {
    this.maxRequests = Math.max(1, params.maxRequests);
    this.maxChars = Math.max(100, params.maxChars);
    this.windowMs = Math.max(1_000, params.windowMs);
    this.now = params.now ?? (() => Date.now());
    this.windowStartMs = this.now();
  }

  private rollWindowIfNeeded(): void {
    const currentMs = this.now();
    if (currentMs - this.windowStartMs >= this.windowMs) {
      this.windowStartMs = currentMs;
      this.usedRequests = 0;
      this.usedChars = 0;
    }
  }

  reserve(estimatedChars: number): BudgetStatus {
    this.rollWindowIfNeeded();
    if (!Number.isFinite(estimatedChars) || estimatedChars < 0) {
      return { allowed: false, remainingRequests: Math.max(0, this.maxRequests - this.usedRequests),
        remainingChars: Math.max(0, this.maxChars - this.usedChars), reason: 'INVALID_CHAR_ESTIMATE' };
    }
    const cleanChars = Math.max(1, Math.round(estimatedChars));

    if (this.usedRequests + 1 > this.maxRequests) {
      return {
        allowed: false,
        remainingRequests: 0,
        remainingChars: Math.max(0, this.maxChars - this.usedChars),
        reason: 'BUDGET_REQUEST_LIMIT_REACHED',
      };
    }

    if (this.usedChars + cleanChars > this.maxChars) {
      return {
        allowed: false,
        remainingRequests: Math.max(0, this.maxRequests - this.usedRequests),
        remainingChars: Math.max(0, this.maxChars - this.usedChars),
        reason: 'BUDGET_CHAR_LIMIT_REACHED',
      };
    }

    this.usedRequests += 1;
    this.usedChars += cleanChars;
    return {
      allowed: true,
      remainingRequests: Math.max(0, this.maxRequests - this.usedRequests),
      remainingChars: Math.max(0, this.maxChars - this.usedChars),
    };
  }

  recordActualOutputChars(chars: number): void {
    this.rollWindowIfNeeded();
    if (Number.isFinite(chars) && chars > 0) {
      this.usedChars += Math.round(chars);
    }
  }

  snapshot(): { remainingRequests: number; remainingChars: number } {
    this.rollWindowIfNeeded();
    return {
      remainingRequests: Math.max(0, this.maxRequests - this.usedRequests),
      remainingChars: Math.max(0, this.maxChars - this.usedChars),
    };
  }
}
