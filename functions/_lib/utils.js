const encoder = new TextEncoder();
const toBytes = (value) => (typeof value === 'string' ? encoder.encode(value) : value);

export const nowSec = () => Math.floor(Date.now() / 1000);

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export const toHex = (bytes) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');

export function randomToken(byteLength = 16) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

/** HMAC-SHA256 using the Web Crypto API (available in Workers). Key and message may be strings or bytes. */
export async function hmacSha256(key, message) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', toBytes(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, toBytes(message)));
}

/** Constant-time string comparison. */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Browsers send Origin on cross-site and POST requests. Reject anything that is not our own site. */
export function isAllowedOrigin(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  const allowed = [new URL(request.url).origin, env.SITE_URL].filter(Boolean);
  return allowed.includes(origin.replace(/\/$/, ''));
}
