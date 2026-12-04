/** Fixed-host bridge only. Business data and owner authentication remain at the existing origin. */
export const THALI_ORIGIN = "https://thali-treats-preview.gaminggaming93039.workers.dev";
export const THALI_PUBLIC_ORIGINS = Object.freeze([
  "https://thali.gthproglobal.com",
  "https://thali-treats-palava.p13780811.workers.dev",
]);
export const CONTEXT_HEADER = "x-thali-edge-context";
export const SIGNATURE_HEADER = "x-thali-edge-signature";
const encoder = new TextEncoder();
const securityHeaders = ["origin", "sec-fetch-site", "content-type", "cookie", "authorization"];
const maxBody = 1024 * 1024;
const token = /^[A-Za-z0-9_-]+$/;
const to64 = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const from64 = (value) => {
  if (typeof value !== "string" || !token.test(value)) throw new Error("Invalid encoding");
  return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (c) =>
    c.charCodeAt(0),
  );
};
const digest = async (bytes) => to64(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
const headersDigest = (request) =>
  digest(
    encoder.encode(
      JSON.stringify(securityHeaders.map((name) => [name, request.headers.get(name) || ""])),
    ),
  );
const isIp = (value) => {
  if (typeof value !== "string" || value.length > 64) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(value))
    return value.split(".").every((part) => part.length <= 3 && Number(part) <= 255);
  if (!/^[a-fA-F0-9:.]+$/.test(value) || !value.includes(":")) return false;
  try {
    return Boolean(new URL("http://[" + value + "]/"));
  } catch {
    return false;
  }
};
const cleanHeaders = (source) => {
  const headers = new Headers(source);
  for (const name of [...headers.keys()])
    if (name.startsWith("x-thali-edge-")) headers.delete(name);
  return headers;
};
function publicUrl(value) {
  if (typeof value !== "string" || value.length > 8192) throw new Error("Invalid public URL");
  const url = new URL(value);
  if (!THALI_PUBLIC_ORIGINS.includes(url.origin) || url.username || url.password || url.hash)
    throw new Error("Invalid public URL");
  return url;
}
async function bodyBytes(request) {
  if (Number(request.headers.get("content-length")) > maxBody) throw new Error("Request too large");
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader(),
    chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBody) {
        await reader.cancel();
        throw new Error("Request too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const part of chunks) {
    result.set(part, offset);
    offset += part.byteLength;
  }
  return result;
}
function init(request, headers, body) {
  return {
    method: request.method,
    headers,
    redirect: "manual",
    ...(body.byteLength ? { body } : {}),
  };
}
/** Caller-supplied forwarding headers are replaced, never trusted. */
export async function createRelayRequest(request, privateKey, now = Date.now()) {
  const url = publicUrl(request.url),
    ip = request.headers.get("cf-connecting-ip");
  if (!isIp(ip)) throw new Error("Client identity unavailable");
  const body = await bodyBytes(request);
  const context = {
    v: 1,
    url: url.href,
    method: request.method,
    ip,
    issued: Math.floor(now / 1000),
    nonce: to64(crypto.getRandomValues(new Uint8Array(16))),
    body: await digest(body),
    headers: await headersDigest(request),
  };
  const encoded = to64(encoder.encode(JSON.stringify(context)));
  const key = await crypto.subtle.importKey("pkcs8", from64(privateKey), "Ed25519", false, [
    "sign",
  ]);
  const signature = to64(
    new Uint8Array(await crypto.subtle.sign("Ed25519", key, encoder.encode(encoded))),
  );
  const headers = cleanHeaders(request.headers);
  for (const name of [
    "host",
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
    "content-length",
    "cf-connecting-ip",
    "x-forwarded-for",
    "x-forwarded-host",
    "x-forwarded-proto",
    "x-real-ip",
    "forwarded",
  ])
    headers.delete(name);
  headers.set(CONTEXT_HEADER, encoded);
  headers.set(SIGNATURE_HEADER, signature);
  const upstream = new URL(THALI_ORIGIN);
  upstream.pathname = url.pathname;
  upstream.search = url.search;
  return new Request(upstream, init(request, headers, body));
}
/** Unsigned direct origin traffic retains its existing behavior. Invalid bridge traffic fails closed. */
export async function restoreRelayRequest(request, publicKey, now = Date.now()) {
  const encoded = request.headers.get(CONTEXT_HEADER),
    signature = request.headers.get(SIGNATURE_HEADER);
  if (!encoded && !signature) return request;
  try {
    if (!publicKey || !encoded || !signature || encoded.length > 16000 || signature.length !== 86)
      return null;
    const actual = new URL(request.url);
    if (actual.origin !== THALI_ORIGIN) return null;
    const key = await crypto.subtle.importKey("spki", from64(publicKey), "Ed25519", false, [
      "verify",
    ]);
    if (!(await crypto.subtle.verify("Ed25519", key, from64(signature), encoder.encode(encoded))))
      return null;
    const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(from64(encoded)));
    if (Object.keys(value).sort().join(",") !== "body,headers,ip,issued,method,nonce,url,v")
      return null;
    if (
      value.v !== 1 ||
      value.method !== request.method ||
      !isIp(value.ip) ||
      !Number.isSafeInteger(value.issued) ||
      Math.abs(Math.floor(now / 1000) - value.issued) > 90 ||
      !/^[A-Za-z0-9_-]{22}$/.test(value.nonce)
    )
      return null;
    const url = publicUrl(value.url);
    if (url.pathname !== actual.pathname || url.search !== actual.search) return null;
    const body = await bodyBytes(request);
    if (value.body !== (await digest(body)) || value.headers !== (await headersDigest(request)))
      return null;
    const headers = cleanHeaders(request.headers);
    headers.set("host", url.host);
    headers.set("cf-connecting-ip", value.ip);
    for (const name of [
      "content-length",
      "x-forwarded-for",
      "x-forwarded-host",
      "x-forwarded-proto",
      "x-real-ip",
      "forwarded",
    ])
      headers.delete(name);
    if (request.method !== "GET" && request.method !== "HEAD") {
      headers.set("content-length", String(body.byteLength));
    }
    return new Request(url, init(request, headers, body));
  } catch {
    return null;
  }
}
