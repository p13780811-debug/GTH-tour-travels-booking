import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { RequestError } from "./request";

export type LimitScope = "business" | "ai" | "images" | "bookings" | "flights" | "upload" | "enquiries" | "submissions" | "bulk_submissions" | "estate_workspace" | "estate_events" | "tender_reads" | "tender_operations" | "hotel_content";

// Shared across all routes within a scope, not per instance or per endpoint.
const POLICIES: Record<LimitScope, { minute: number; day: number; globalMinute: number; globalDay: number }> = {
  hotel_content: { minute: 30, day: 1000, globalMinute: 30, globalDay: 1000 },
  tender_operations: { minute: 20, day: 500, globalMinute: 120, globalDay: 5000 },
  tender_reads: { minute: 120, day: 5000, globalMinute: 120, globalDay: 5000 },
  business: { minute: 40, day: 600, globalMinute: 400, globalDay: 20000 },
  estate_workspace: { minute: 20, day: 200, globalMinute: 200, globalDay: 5000 },
  estate_events: { minute: 30, day: 500, globalMinute: 1000, globalDay: 10000 },
  ai: { minute: 20, day: 100, globalMinute: 100, globalDay: 1000 },
  images: { minute: 60, day: 500, globalMinute: 300, globalDay: 5000 },
  submissions: { minute: 2, day: 10, globalMinute: 30, globalDay: 500 },
  bulk_submissions: { minute: 1, day: 3, globalMinute: 5, globalDay: 60 },
  enquiries: { minute: 3, day: 10, globalMinute: 60, globalDay: 1000 },
  bookings: { minute: 3, day: 10, globalMinute: 60, globalDay: 1000 },
  flights: { minute: 20, day: 200, globalMinute: 400, globalDay: 5000 },
  upload: { minute: 10, day: 100, globalMinute: 200, globalDay: 5000 },
};

// Check every counter before incrementing any. EVAL serializes parallel requests.
// Each window starts on its first accepted request. TTL never extends on denial.
export const LIMIT_SCRIPT = `
local retry = 0
for i, key in ipairs(KEYS) do
  local count = tonumber(redis.call('GET', key) or '0')
  local limit = tonumber(ARGV[(i - 1) * 2 + 1])
  local window = tonumber(ARGV[(i - 1) * 2 + 2])
  local ttl = redis.call('TTL', key)
  if count >= limit then
    if ttl < 1 then ttl = window end
    retry = math.max(retry, ttl)
  end
end
if retry > 0 then return {0, retry} end
for i, key in ipairs(KEYS) do
  local count = redis.call('INCR', key)
  if count == 1 or redis.call('TTL', key) < 0 then
    redis.call('EXPIRE', key, tonumber(ARGV[(i - 1) * 2 + 2]))
  end
end
return {1, 0}
`;

// Cloudflare direct ingress is enabled only by trusted Worker deployment config.
// No generic proxy headers are accepted; global caps remain in force even when
// a trusted same-zone Worker supplies an identity. Missing identity fails closed.
export function clientIdentity(req: Request): string {
  const vercel=process.env.VERCEL==="1";
  const cloudflare=!vercel&&process.env.GTH_CLOUDFLARE_INGRESS==="1";
  if(!vercel&&!cloudflare)return "untrusted-origin";
  const raw=req.headers.get(vercel?"x-vercel-forwarded-for":"cf-connecting-ip")?.trim();
  if(!raw||!isIP(raw))return vercel?"unknown-vercel-client":"unknown-cloudflare-client";
  // Canonicalize equivalent IPv6 spellings through URL parsing.
  return isIP(raw) === 6 ? new URL(`http://[${raw}]/`).hostname : raw;
}

export async function enforceRateLimit(req: Request, scope: LimitScope, userId?: string, runtimeEnv: Record<string,string|undefined> = process.env, signal?: AbortSignal): Promise<void> {
  const unavailable = () => new RequestError("Request protection unavailable", 503, { "Retry-After": "60" });
  const rawUrl = runtimeEnv.UPSTASH_REDIS_REST_URL;
  const token = runtimeEnv.UPSTASH_REDIS_REST_TOKEN;
  if (!rawUrl || !token) throw unavailable();
  let url: URL;
  try {
    url = new URL(rawUrl);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".upstash.io") || url.port || url.username || url.password || url.search || url.hash || (url.pathname !== "/" && url.pathname !== "")) throw new Error();
  } catch { throw unavailable(); }
  const environment = runtimeEnv.VERCEL_ENV || (runtimeEnv.NODE_ENV === "production" ? "production" : "development");
  const namespace = runtimeEnv.GTH_RATE_LIMIT_NAMESPACE || "gth-pro";
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(namespace) || !/^[a-zA-Z0-9_-]{1,64}$/.test(environment)) throw unavailable();
  const identity = userId ? `user:${userId}` : `ip:${clientIdentity(req)}`;
  const digest = createHmac("sha256", token).update(identity).digest("hex");
  const prefix = `{${namespace}:${environment}:rl:v1:${scope}}`;
  const keys = [`${prefix}:${digest}:minute`, `${prefix}:${digest}:day`, `${prefix}:global:minute`, `${prefix}:global:day`];
  const policy = POLICIES[scope];
  const args = [policy.minute, 60, policy.day, 86400, policy.globalMinute, 60, policy.globalDay, 86400];
  let result: unknown;
  try {
    const response = await fetch(url, {
      method: "POST", cache: "no-store", redirect: "manual",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      signal: signal ?? AbortSignal.timeout(3000),
      body: JSON.stringify(["EVAL", LIMIT_SCRIPT, keys.length, ...keys, ...args]),
    });
    if (!response.ok) throw new Error();
    const payload = await response.json();
    if (payload.error) throw new Error();
    result = payload.result;
  } catch { throw unavailable(); }
  if (!Array.isArray(result) || result.length !== 2 || (result[0] !== 0 && result[0] !== 1) ||
      !Number.isSafeInteger(result[1]) || result[1] < 0 || result[1] > 86400 ||
      (result[0] === 0 && result[1] === 0) || (result[0] === 1 && result[1] !== 0)) throw unavailable();
  if (result[0] === 0) throw new RequestError("Too many requests. Please try again later.", 429, { "Retry-After": String(result[1]) });
}
