// Best-effort in-memory limiter (per serverless instance). Enough to blunt
// casual form abuse; real protection is the honeypot + email validation.
const hits = new Map<string, number[]>()

export function rateLimit(key: string, max = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now()
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
  if (arr.length >= max) {
    hits.set(key, arr)
    return false
  }
  arr.push(now)
  hits.set(key, arr)
  // Evict only the oldest keys. Clearing the whole map would let a caller who first
  // generates 5 000 keys wipe every live counter and start again unthrottled.
  if (hits.size > 5000) {
    for (const k of Array.from(hits.keys()).slice(0, 1000)) hits.delete(k)
  }
  return true
}

export function clientIp(req: Request): string {
  // Take the LAST x-forwarded-for entry, not the first. Apache/Passenger appends the real
  // client address to whatever the caller sent, so the first entry is caller-controlled and
  // can be rotated to defeat the limit; the last entry is the one our own proxy added.
  const forwarded = req.headers.get('x-forwarded-for')
  const hops = forwarded?.split(',').map((part) => part.trim()).filter(Boolean) ?? []
  return hops[hops.length - 1] || req.headers.get('x-real-ip')?.trim() || 'unknown'
}

export const isEmail = (s: unknown): s is string =>
  typeof s === 'string' && s.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(s)
