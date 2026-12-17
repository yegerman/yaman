/* Node.js server for hosts such as Hostinger: serves the site's own files behind
   the band password (the same check as worker.js on Cloudflare).
   Set SITE_PASSWORD in the host's environment variables. Start with: npm start */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const nodeCrypto = require('node:crypto');

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const SECRET = process.env.SITE_PASSWORD || '';
const COOKIE = 'jamroom';
const TOKEN = SECRET ? nodeCrypto.createHmac('sha256', SECRET).update('jam-room-v1').digest('hex') : '';
const PUBLIC = /^\/(?:assets\/(?:og\.jpg|icon[\w.-]*)|manifest\.webmanifest|favicon\.ico)$/;
/* Repository files that are not part of the website. */
const HIDDEN = /^\/(?:\.|node_modules\/|tests\/|tools\/|functions\/|server\.js$|worker\.js$|wrangler\.jsonc$|package(?:-lock)?\.json$|eslint\.config\.js$|[^/]+\.md$)/i;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8' };

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeNext = v => (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\') ? v : '/');
const same = (a, b) => a.length === b.length && nodeCrypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

function loginPage(res, next, wrong) {
  res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  res.end(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>כניסה · חדר הג׳אם</title><meta name="robots" content="noindex"><meta name="theme-color" content="#201d1a">
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#221f1c;color:#fff8ec;font:17px/1.5 Arial,"Arial Hebrew",sans-serif}
form{display:grid;gap:14px;width:min(340px,88vw)}h1{margin:0;font-size:1.7rem}p{margin:0;color:#dabb95}
input{font:inherit;padding:12px;border-radius:8px;border:1px solid #64584c;background:#fffdf8;color:#24211e}
button{font:inherit;font-weight:700;padding:12px;border:0;border-radius:8px;background:#ecc588;color:#312315;cursor:pointer}.e{color:#ffb4a0}</style></head>
<body><form method="post" action="/__login"><h1>חדר הג׳אם</h1><p>הסיסמה של הלהקה. שואלים את מי שמוביל את הערב.</p><p lang="en" dir="ltr">Band password: ask whoever leads the evening.</p><p lang="ru" dir="ltr">Пароль группы: спросите ведущего вечера.</p>
${wrong ? '<p class="e" role="alert">הסיסמה לא נכונה. נסו שוב.</p>' : ''}
<input type="password" name="password" autocomplete="current-password" aria-label="סיסמה · Password · Пароль" required autofocus>
<input type="hidden" name="next" value="${esc(next)}"><button>כניסה · Enter · Войти</button></form></body></html>`);
}

function serveFile(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  if (HIDDEN.test(rel) || rel.includes('\0')) return notFound(res);
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT + path.sep)) return notFound(res);
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(res);
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const html = type.startsWith('text/html');
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': html || /sw\.js$/.test(file) ? 'no-cache' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
function notFound(res) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); }

/* ---------- live: the leader's current song, pushed to everyone who follows ---------- */
const live = { song: null, set: [], leader: null, at: 0 };
const listeners = new Set();
const SONG_ID = /^[A-Za-z0-9_-]{1,64}$/;
const liveJson = () => JSON.stringify({ ...live, listeners: listeners.size });
function broadcast() { const msg = `data: ${liveJson()}\n\n`; for (const c of listeners) c.write(msg); }
setInterval(() => { for (const c of listeners) c.write(': ping\n\n'); }, 20000).unref();
const lastPost = new Map();
function handleLive(req, res, url) {
  if (url.pathname === '/live/state' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(liveJson());
  }
  if (url.pathname === '/live/events' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n');
    listeners.add(res); broadcast();
    req.on('close', () => { listeners.delete(res); broadcast(); });
    return;
  }
  if (url.pathname === '/live/state' && req.method === 'POST') {
    const ip = req.socket.remoteAddress || '', now = Date.now();
    if (now - (lastPost.get(ip) || 0) < 150) { res.writeHead(429); return res.end(); }
    lastPost.set(ip, now);
    let body = '';
    req.on('data', d => { body += d; if (body.length > 8192) req.destroy(); });
    req.on('end', () => {
      let v; try { v = JSON.parse(body); } catch { res.writeHead(400); return res.end(); }
      const leader = v && v.leader && typeof v.leader.id === 'string' && SONG_ID.test(v.leader.id) ? { id: v.leader.id, name: String(v.leader.name || '').slice(0, 30) } : null;
      if (!leader || (v.song != null && !SONG_ID.test(String(v.song)))) { res.writeHead(400); return res.end(); }
      live.song = v.song == null ? null : String(v.song);
      live.set = Array.isArray(v.set) ? v.set.map(String).filter(x => SONG_ID.test(x)).slice(0, 200) : [];
      live.leader = leader; live.at = now;
      broadcast();
      res.writeHead(204); res.end();
    });
    return;
  }
  res.writeHead(404); res.end();
}
const route = (req, res, url) => (url.pathname.startsWith('/live/') ? handleLive(req, res, url) : serveFile(req, res, url.pathname));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  if (req.method !== 'GET' && req.method !== 'HEAD' && !(req.method === 'POST' && (url.pathname === '/__login' || url.pathname === '/live/state'))) {
    res.writeHead(405); return res.end();
  }
  /* No password set: stay closed rather than publish the charts. ALLOW_OPEN=1 opens it on purpose. */
  if (!SECRET && process.env.ALLOW_OPEN !== '1') {
    if (PUBLIC.test(url.pathname)) return serveFile(req, res, url.pathname);
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60' });
    return res.end('חדר הג׳אם עוד לא מוגדר: חסרה סיסמה (SITE_PASSWORD).');
  }
  if (PUBLIC.test(url.pathname)) return serveFile(req, res, url.pathname);
  if (!SECRET) return route(req, res, url);
  const cookies = (req.headers.cookie || '').split(/;\s*/);
  if (cookies.some(c => c.startsWith(COOKIE + '=') && same(c.slice(COOKIE.length + 1), TOKEN))) return route(req, res, url);
  if (req.method === 'POST' && url.pathname === '/__login') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      const form = new URLSearchParams(body), to = safeNext(form.get('next'));
      if (same(String(form.get('password') || ''), SECRET)) {
        const secure = (req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : '';
        res.writeHead(303, { Location: to, 'Set-Cookie': `${COOKIE}=${TOKEN}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}` });
        return res.end();
      }
      setTimeout(() => loginPage(res, to, true), 800);
    });
    return;
  }
  loginPage(res, url.pathname + url.search, false);
});
server.listen(PORT, () => console.log(`Jam room on port ${PORT}` + (SECRET ? ' (password on)' : process.env.ALLOW_OPEN === '1' ? ' (open on purpose)' : ' (closed: set SITE_PASSWORD)')));
