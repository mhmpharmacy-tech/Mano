import test from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindowRateLimiter, GatewayBudgetTracker } from './rateLimitAndBudget.ts';

test('capacity rejects new identities without evicting active limits', () => {
  let now = 0;
  const limiter = new SlidingWindowRateLimiter({ maxRequests: 1, windowMs: 1000, maxKeys: 2, now: () => now });
  assert.equal(limiter.checkAndConsume('a').allowed, true);
  assert.equal(limiter.checkAndConsume('b').allowed, true);
  assert.equal(limiter.checkAndConsume('c').allowed, false);
  assert.equal(limiter.checkAndConsume('a').allowed, false);
  now = 1000;
  assert.equal(limiter.checkAndConsume('c').allowed, true);
  assert.equal(limiter.checkAndConsume('a').allowed, true);
  assert.equal(limiter.checkAndConsume('d').allowed, false);
  now = 2000;
  assert.equal(limiter.checkAndConsume('d').allowed, true);
});

test('saturated limiter respects renewed entries and rejects oversized keys', () => {
  let now = 0;
  const limiter = new SlidingWindowRateLimiter({ maxRequests: 2, windowMs: 1000, maxKeys: 1, now: () => now });
  assert.equal(limiter.checkAndConsume('a').allowed, true);
  now = 500;
  assert.equal(limiter.checkAndConsume('a').allowed, true);
  assert.equal(limiter.checkAndConsume('b').allowed, false);
  now = 1000;
  assert.equal(limiter.checkAndConsume('b').allowed, false);
  assert.equal(limiter.checkAndConsume('a').allowed, true);
  now = 2000;
  assert.equal(limiter.checkAndConsume('b').allowed, true);
  assert.equal(limiter.checkAndConsume('x'.repeat(257)).allowed, false);
});

test('invalid estimates do not poison the budget', () => {
  const budget = new GatewayBudgetTracker({ maxRequests: 2, maxChars: 100, windowMs: 1000 });
  for (const value of [NaN, Infinity, -1]) assert.equal(budget.reserve(value).allowed, false);
  assert.equal(budget.reserve(100).allowed, true);
  assert.equal(budget.reserve(1).allowed, false);
});
