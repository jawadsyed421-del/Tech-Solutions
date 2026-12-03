import { createHash, timingSafeEqual } from 'node:crypto';
import { database, json } from '../lib/inquiries.mjs';

const pageSize = 25;
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);
const digest = value => createHash('sha256').update(value).digest();
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata'
});

async function countRecent() {
  const since = new Date(Date.now() - 86400000).toISOString();
  const response = await database({ select: 'id', created_at: `gte.${since}`, limit: 1 }, {
    method: 'HEAD', headers: { Prefer: 'count=exact' }
  });
  return count(response);
}

function count(response) {
  const total = response.headers.get('content-range')?.split('/').pop();
  if (!total || !/^\d+$/.test(total)) throw new Error('Missing inquiry count');
  return Number(total);
}

function dashboard(rows, total, recent, page, configured = true) {
  const cards = rows.map(row => `
    <article>
      <header><h2>${escape(row.name)}</h2><time datetime="${escape(row.created_at)}">${dateFormat.format(new Date(row.created_at))} IST</time></header>
      <div class="contact"><span>${escape(row.email)}</span><span>${escape(row.phone)}</span></div>
      <p>${escape(row.purpose)}</p>
    </article>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Project inquiries | Tekvio Digitals</title>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;600&family=Syne:wght@700;800&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;background:#eef3ff;color:#0a1230;font:1rem/1.55 Sora,Arial,sans-serif}
main{max-width:850px;margin:auto;padding:clamp(24px,6vw,64px) clamp(16px,4vw,32px)}
h1,h2{font-family:Syne,Arial,sans-serif;line-height:1.1;margin:0}h1{font-size:clamp(36px,8vw,66px);letter-spacing:-.04em;margin:10px 0 24px}
.summary,article,nav{border-top:1px solid #b9c5df;padding:18px 0}.summary,header,.contact,nav{display:flex;justify-content:space-between;align-items:baseline;gap:8px 20px;flex-wrap:wrap}
article p{white-space:pre-wrap;overflow-wrap:anywhere;margin:12px 0 0}.contact{justify-content:flex-start;overflow-wrap:anywhere}time,.contact{color:#46516a;font-size:.875rem}
a{color:#0045cb;display:inline-flex;align-items:center;min-height:44px}a:focus-visible{outline:2px solid #0057ff;outline-offset:3px}
#update{margin:0}[hidden]{display:none!important}.refresh{margin-left:auto}h2{overflow-wrap:anywhere}
</style></head><body><main>
<span>Tekvio Digitals</span><h1>Project inquiries</h1>
${configured ? `<div class="summary"><strong>${total} total</strong><span id="recent" role="status">${recent} in the last 24 hours</span><a class="refresh" href="/admin">Refresh inquiries</a></div>` : '<p>Connect Supabase to receive and view project inquiries.</p>'}
<p id="update" role="status" hidden></p>
${cards || (configured ? `<p>${total ? 'There are no inquiries on this page.' : 'New project inquiries will appear here.'}</p>` : '')}
${page > 1 || total > page * pageSize ? `<nav aria-label="Inquiry pages">
${page > 1 ? `<a href="/admin?page=${page - 1}">Newer inquiries</a>` : ''}
${total > page * pageSize ? `<a href="/admin?page=${page + 1}">Older inquiries</a>` : ''}
</nav>` : ''}
</main>${configured ? `<script>
setInterval(async function(){
  if(document.hidden)return;
  try{
    const response=await fetch('/admin?updates=1');
    if(!response.ok)return;
    const activity=await response.json();
    const recent=document.getElementById('recent');
    const label=activity.recent+' in the last 24 hours';
    if(recent.textContent!==label)recent.textContent=label;
    if(activity.total>${total}){
      const update=document.getElementById('update');
      update.hidden=false;
      const message=(activity.total-${total})+' new since you opened this page. Refresh to see the latest inquiries.';
      if(update.textContent!==message)update.textContent=message;
    }
  }catch{}
},30000);
</script>` : ''}</body></html>`;
}

export default async function admin(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Frame-Options', 'DENY');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return json(res, 405, { error: 'Method not allowed.' });
  }
  const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password } = process.env;
  if (!username || !password) {
    res.statusCode = 503;
    return res.end('Admin access is awaiting configuration.');
  }
  const authorization = req.headers.authorization || '';
  const credentials = authorization.startsWith('Basic ')
    ? Buffer.from(authorization.slice(6), 'base64').toString('utf8') : '';
  if (!timingSafeEqual(digest(credentials), digest(`${username}:${password}`))) {
    res.statusCode = 401;
    res.setHeader('WWW-Authenticate', 'Basic realm="Tekvio Digitals Admin", charset="UTF-8"');
    return res.end('Sign in to view project inquiries.');
  }

  const params = new URL(req.url, 'http://localhost').searchParams;
  const requestedPage = Number(params.get('page') || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 100000
    ? requestedPage : 1;
  const updates = params.get('updates') === '1';
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) {
    if (updates) return json(res, 503, { error: 'Supabase is not configured.' });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(dashboard([], 0, 0, 1, false));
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
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(dashboard(rows, total, recent, page));
  } catch (error) {
    console.error('Admin inquiries unavailable:', error.message);
    res.statusCode = 503;
    return res.end('Inquiries are unavailable. Check the Supabase configuration and try again.');
  }
}
