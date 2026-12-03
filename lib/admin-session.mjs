import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const lifetime = 8 * 60 * 60;
const cookieName = 'tekvio_admin';
const digest = value => createHash('sha256').update(value).digest();

export function matches(left, right) {
  return timingSafeEqual(digest(left), digest(right));
}

function sign(value, credentials) {
  return createHmac('sha256', credentials).update(`tekvio-admin:${value}`).digest('base64url');
}

export function signedIn(req, credentials) {
  const value = req.headers.cookie?.split(';').map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!value || !/^\d{10}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}$/.test(value)) return false;
  const [expiry, nonce, signature] = value.split('.');
  return Number(expiry) > Date.now() / 1000 && matches(signature, sign(`${expiry}.${nonce}`, credentials));
}

export function sessionCookie(req, credentials) {
  const expiry = Math.floor(Date.now() / 1000) + lifetime;
  const value = `${expiry}.${randomBytes(16).toString('base64url')}`;
  const token = credentials ? `${value}.${sign(value, credentials)}` : '';
  const secure = process.env.VERCEL || req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https';
  return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${credentials ? lifetime : 0}${secure ? '; Secure' : ''}`;
}

export async function readLogin(req) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') return null;
  try {
    let body = '';
    req.setEncoding('utf8');
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      body += chunk;
      if (Buffer.byteLength(body) > 4096) return null;
    }
    return new URLSearchParams(body);
  } catch {
    return null;
  }
}
