const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value).replace(/[&<>"']/g, character => entities[character]);
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata'
});

function layout(title, content, active = false) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${title} | Tekvio Digitals</title>
<link href="https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600&family=Syne:wght@700;800&display=swap" rel="stylesheet">
<style>
:root{--navy:#0a235a;--blue:#0047d6;--pale:#eaf2ff;--canvas:#f5f8fe;--line:#d5e2f6;--muted:#425677}
*{box-sizing:border-box}body{margin:0;color:var(--navy);background:var(--canvas);font:1rem/1.5 Sora,Arial,sans-serif}
h1,h2,p,form,dl,dd{margin:0}h1{font:800 clamp(2rem,5vw,3.5rem)/1.08 Syne,Arial,sans-serif;letter-spacing:-.04em}
.bar{background:var(--navy);color:white;border-bottom:4px solid #74aaff}
.shell{width:min(1320px,100%);margin:0 auto;padding-inline:clamp(16px,4vw,48px)}
.bar .shell,.intro,.toolbar,.pager{display:flex;justify-content:space-between;align-items:center;gap:12px 24px;flex-wrap:wrap}
.bar .shell{min-height:72px}.brand{font:800 1.25rem Syne,Arial,sans-serif}
main.shell{padding-block:clamp(24px,5vw,56px)}
.intro{margin-bottom:24px}.stats{display:flex;gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.stats div{padding:10px 16px;background:var(--pale)}.stats dt{font-size:.78rem;color:var(--muted)}.stats dd{font-size:1.35rem;font-weight:600;font-variant-numeric:tabular-nums;color:var(--blue)}
.panel,.login{background:white;border:1px solid var(--line);border-radius:16px;overflow:hidden}
.toolbar,.pager,.notice{padding:14px 20px}.toolbar h2{font-size:1rem;font-weight:600}
.button{min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:8px 15px;border:1px solid transparent;border-radius:8px;background:var(--blue);color:white;text-decoration:none;font:600 .875rem Sora,Arial,sans-serif;cursor:pointer}
.button:hover{background:#0037a6}.bar .button{background:transparent;border-color:#91b7ff}.bar .button:hover{background:#193d80}
.button.secondary{background:white;border-color:#a7bde6;color:var(--blue)}.button.secondary:hover{background:var(--pale)}
:focus-visible{outline:3px solid #4482f1;outline-offset:3px}.bar :focus-visible{outline-color:#c5dbff}
.table-wrap{overflow-x:auto}.table-wrap:focus-visible{outline-offset:-3px}
table{width:100%;min-width:800px;table-layout:fixed;border-collapse:collapse;font-size:.875rem}
thead{background:#dbe9ff;color:var(--navy)}th,td{padding:14px 16px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
tbody th,tbody td{border-bottom:1px solid var(--line)}tbody tr:nth-child(even){background:#f8faff}
.name{width:15%}.email{width:21%}.phone{width:15%}.brief{width:32%}.date{width:17%}
.purpose{white-space:pre-wrap}time,.pager,.empty{color:var(--muted)}time{font-size:.8125rem}
.empty{text-align:center;padding:28px}.notice{background:var(--pale);color:var(--navy)}
.pager{font-size:.875rem}.pager nav{display:flex;gap:8px;flex-wrap:wrap}
.login{width:min(100%,460px);margin:clamp(16px,6vh,70px) auto;padding:clamp(24px,5vw,42px);border-top:4px solid var(--blue)}
.login h1{font-size:2rem}.login p{margin:10px 0 22px;color:var(--muted)}
.login form,.login label{display:grid;gap:8px}.login form{gap:16px}.login label{font-size:.875rem;font-weight:600}
.login input{min-width:0;min-height:46px;padding:10px 12px;border:1px solid #9bb3dc;border-radius:8px;color:var(--navy);font:inherit}
.login .error{margin:0;color:#9d1831;font-size:.875rem}
[hidden]{display:none!important}
</style></head><body>
<header class="bar"><div class="shell"><span class="brand">Tekvio Digitals</span>
${active ? '<form method="post" action="/admin"><button class="button" name="action" value="logout">Sign out</button></form>' : ''}
</div></header>
<main class="shell">${content}</main></body></html>`;
}

export function login(error = '', available = true) {
  return layout('Admin sign-in', `<section class="login">
<h1>Admin sign-in</h1>
<p>${available ? 'Sign in to view project inquiries.' : 'Admin access is awaiting configuration.'}</p>
${available ? `<form method="post" action="/admin">
  <label>Username<input name="username" autocomplete="username" maxlength="120" required></label>
  <label>Password<input name="password" type="password" autocomplete="current-password" maxlength="512" required></label>
  ${error ? `<p class="error" role="alert">${escape(error)}</p>` : ''}
  <button class="button" name="action" value="login">Sign in</button>
</form>` : ''}</section>`);
}

export function dashboard({ rows = [], total = 0, recent = 0, page = 1, pageSize = 25, error = '' }) {
  const records = rows.map(row => `<tr>
    <th scope="row">${escape(row.name)}</th><td>${escape(row.email)}</td><td>${escape(row.phone)}</td>
    <td class="purpose">${escape(row.purpose)}</td>
    <td><time datetime="${escape(row.created_at)}">${dateFormat.format(new Date(row.created_at))} IST</time></td>
  </tr>`).join('');
  const end = Math.min(page * pageSize, total);
  return layout('Project inquiries', `
<div class="intro"><h1>Project inquiries</h1>
${error ? '' : `<dl class="stats"><div><dt>Total inquiries</dt><dd>${total}</dd></div>
<div><dt>Last 24 hours</dt><dd id="recent" aria-live="polite">${recent}</dd></div></dl>`}</div>
<section class="panel" aria-labelledby="inquiries-title">
<div class="toolbar"><h2 id="inquiries-title">Inquiry list</h2><a class="button secondary" href="/admin">Refresh inquiries</a></div>
<p class="notice" id="update" role="status" hidden></p>
${error ? `<p class="notice">${escape(error)}</p>` : `
<div class="table-wrap" role="region" aria-labelledby="inquiries-title" tabindex="0">
<table>
<colgroup><col class="name"><col class="email"><col class="phone"><col class="brief"><col class="date"></colgroup>
<thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Phone</th><th scope="col">Project brief</th><th scope="col">Received</th></tr></thead>
<tbody>${records || '<tr><td class="empty" colspan="5">No inquiries to display.</td></tr>'}</tbody>
</table></div>
<div class="pager"><span>${rows.length ? `Showing ${(page - 1) * pageSize + 1}–${end} of ${total}` : `${total} inquiries`}</span>
${page > 1 || total > end ? `<nav aria-label="Inquiry pages">
${page > 1 ? `<a class="button secondary" href="/admin?page=${page - 1}">Newer inquiries</a>` : ''}
${total > end ? `<a class="button secondary" href="/admin?page=${page + 1}">Older inquiries</a>` : ''}
</nav>` : ''}</div>`}</section>
<script>
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
${error ? '' : `setInterval(async () => {
  if (document.hidden) return;
  try {
    const response = await fetch('/admin?updates=1');
    if (response.status === 401) return location.replace('/admin');
    if (!response.ok) return;
    const activity = await response.json();
    const recent = document.getElementById('recent');
    if (recent.textContent !== String(activity.recent)) recent.textContent = activity.recent;
    if (activity.total > ${total}) {
      const update = document.getElementById('update');
      update.hidden = false;
      const message = (activity.total - ${total}) + ' new since you opened this page. Refresh to see the latest inquiries.';
      if (update.textContent !== message) update.textContent = message;
    }
  } catch {}
}, 30000);`}
</script>`, true);
}
