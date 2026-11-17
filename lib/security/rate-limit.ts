// In-memory fixed-window rate limiter. Lives in the Node server process, so it protects a single
// instance (this project runs as one). Behind several instances or on serverless it would need a
// shared store (e.g. Redis); here it is enough to cap how fast one client can hit an endpoint.

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()
let lastPrune = 0

export type RateLimitVerdict = {
  ok: boolean
  limit: number
  remaining: number
  resetSeconds: number
}

// Drop expired buckets at most once a minute so the map cannot grow without bound.
function pruneExpired(now: number) {
  if (now - lastPrune < 60_000) return
  lastPrune = now
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

export function hitRateLimit(key: string, limit: number, windowMs: number): RateLimitVerdict {
  const now = Date.now()
  pruneExpired(now)

  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, limit, remaining: limit - 1, resetSeconds: Math.ceil(windowMs / 1000) }
  }

  bucket.count += 1
  const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
  return { ok: bucket.count <= limit, limit, remaining: Math.max(0, limit - bucket.count), resetSeconds }
}

// Best-effort client address. Locally there is no proxy, so this is usually empty and every caller
// shares one bucket — which only makes the limit stricter. In production set a trusted proxy so
// `x-forwarded-for` cannot be spoofed to dodge the limit.
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]!.trim()
  return request.headers.get('x-real-ip') ?? 'local'
}
