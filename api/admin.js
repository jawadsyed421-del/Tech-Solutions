import { database, json } from '../lib/inquiries.mjs';
import { matches, readLogin, sessionCookie, signedIn } from '../lib/admin-session.mjs';
import { dashboard, login } from '../lib/admin-view.mjs';

const pageSize = 25;

async function countRecent() {
  const since = new Date(Date.now() - 86400000).toISOString();
  const response = await database({ select: 'id', created_at: 'gte.' + since, limit: 1 }, {
    method: 'HEAD', headers: { Prefer: 'count=exact' }
  });
  return count(response);
}

function count(response) {
  const total = response.headers.get('content-range')?.split('/').pop();
  if (!total || !/^\d+$/.test(total)) throw new Error('Missing inquiry count');
  return Number(total);
}

function html(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(body);
}

export default async function admin(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Frame-Options', 'DENY');
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return json(res, 405, { error: 'Method not allowed.' });
  }

  const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password } = process.env;
  if (!username || !password) return html(res, 503, login('', false));
  const credentials = JSON.stringify([username, password]);
  if (req.method === 'POST') {
    const site = req.headers['sec-fetch-site'];
    const origin = req.headers.origin;
    const host = req.headers.host;
    if ((site && site !== 'same-origin') || (origin && origin !== 'https://' + host && origin !== 'http://' + host)) {
      return html(res, 403, login('Open the admin page directly and try again.'));
    }
    const form = await readLogin(req);
    const action = form?.get('action');
    if (action === 'logout') {
      res.setHeader('Set-Cookie', sessionCookie(req));
      return res.writeHead(303, { Location: '/admin' }).end();
    }
    if (action !== 'login') return html(res, 400, login('Submit the sign-in form to continue.'));
    if (!matches(JSON.stringify([form.get('username'), form.get('password')]), credentials)) {
      return html(res, 401, login('The username or password is incorrect.'));
    }
    res.setHeader('Set-Cookie', sessionCookie(req, credentials));
    return res.writeHead(303, { Location: '/admin' }).end();
  }

  const params = new URL(req.url, 'http://localhost').searchParams;
  const updates = params.get('updates') === '1';
  if (!signedIn(req, credentials)) {
    if (updates) return json(res, 401, { error: 'Sign in to view project inquiries.' });
    return html(res, 200, login());
  }

  const requestedPage = Number(params.get('page') || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 100000
    ? requestedPage : 1;
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    if (updates) return json(res, 503, { error: 'Supabase is not configured.' });
    return html(res, 200, dashboard({ error: 'Connect Supabase to receive and view project inquiries.' }));
  }
  try {
    const [response, recent] = await Promise.all([
      database({
        select: updates ? 'id' : 'id,created_at,name,phone,email,purpose',
        order: 'created_at.desc,id.desc',
        limit: updates ? 1 : pageSize,
        offset: updates ? 0 : (page - 1) * pageSize
      }, { method: updates ? 'HEAD' : 'GET', headers: { Prefer: 'count=exact' } }),
      countRecent()
    ]);
    const total = count(response);
    if (updates) return json(res, 200, { total, recent });
    const rows = await response.json();
    return html(res, 200, dashboard({ rows, total, recent, page, pageSize }));
  } catch (error) {
    console.error('Admin inquiries unavailable:', error.message);
    const message = 'Inquiries are unavailable. Check the Supabase configuration and try again.';
    if (updates) return json(res, 503, { error: message });
    return html(res, 503, dashboard({ error: message }));
  }
}
