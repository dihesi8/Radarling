// Best-effort per-IP rate limit (per server instance). Protects your CMC and NVIDIA quota from casual abuse.
// For stricter limits on Vercel, add the Firewall rate limiting rule or an Upstash Redis limiter.
const buckets = new Map<string, { n: number; t: number }>();

export function limited(req: Request, name: string, max: number, windowMs = 60000): boolean {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  const key = `${name}:${ip}`, now = Date.now(), b = buckets.get(key);
  if (!b || now - b.t > windowMs) {
    buckets.set(key, { n: 1, t: now });
    if (buckets.size > 5000) for (const [k, v] of Array.from(buckets.entries())) if (now - v.t > windowMs) buckets.delete(k);
    return false;
  }
  b.n++;
  return b.n > max;
}
