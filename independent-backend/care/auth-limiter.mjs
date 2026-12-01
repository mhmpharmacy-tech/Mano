// Bounded, process-local pilot guard; not a distributed production rate limiter.
export function createAuthLimiter({ perPeer = 40, total = 400, capacity = 4096, windowMs = 60000, clock = () => performance.now() } = {}) {
  const peers = new Map();
  let global = { count: 0, until: 0 };
  return function allow(peer) {
    const now = clock();
    if (global.until <= now) global = { count: 0, until: now + windowMs };
    if (global.count >= total) return false;
    let bucket = peers.get(peer);
    if (bucket && bucket.until <= now) { peers.delete(peer); bucket = undefined; }
    if (!bucket) {
      if (peers.size >= capacity) {
        for (const [key, value] of peers) if (value.until <= now) peers.delete(key);
      }
      if (peers.size >= capacity) return false;
      bucket = { count: 0, until: now + windowMs };
      peers.set(peer, bucket);
    }
    if (bucket.count >= perPeer) return false;
    bucket.count++;
    global.count++;
    return true;
  };
}
