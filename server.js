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
/* Open to everyone: the band's "who we are" page with its photos, videos and styles.
   The songs, charts and lyrics stay behind the password. */
const PUBLIC = /^\/(?:assets\/(?:fonts\/)?[\w-]+(?:\.[\w-]+)*|manifest\.webmanifest|favicon\.ico|about\.html|about\.css|about\.js|styles\.css|jams\.js|recordings\.js)$/;
const HOME = /^\/(?:index\.html)?$/;
/* Repository files that are not part of the website. */
const HIDDEN = /^\/(?:\.|node_modules\/|tests\/|tools\/|functions\/|lib\/|server\.js$|worker\.js$|wrangler\.jsonc$|package(?:-lock)?\.json$|eslint\.config\.js$|[^/]+\.md$)/i;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8' };

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeNext = v => (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\') ? v : '/');
const same = (a, b) => a.length === b.length && nodeCrypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

function loginPage(res, next, wrong, status = 401) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  res.end(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>כניסה · חדר הג׳אם</title><meta name="robots" content="noindex"><meta name="theme-color" content="#201d1a">
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#221f1c;color:#fff8ec;font:17px/1.5 Arial,"Arial Hebrew",sans-serif}
form{display:grid;gap:14px;width:min(340px,88vw)}h1{margin:0;font-size:1.7rem}p{margin:0;color:#dabb95}
input{font:inherit;padding:12px;border-radius:8px;border:1px solid #64584c;background:#fffdf8;color:#24211e}
button{font:inherit;font-weight:700;padding:12px;border:0;border-radius:8px;background:#ecc588;color:#312315;cursor:pointer}.e{color:#ffb4a0}</style></head>
<body><form method="post" action="/__login"><h1>חדר הג׳אם</h1><p><a href="/" style="color:#ecc588">← מי אנחנו</a></p><p>הסיסמה של הלהקה. שואלים את מי שמוביל את הערב.</p><p lang="en" dir="ltr">Band password: ask whoever leads the evening.</p><p lang="ru" dir="ltr">Пароль группы: спросите ведущего вечера.</p>
${wrong ? '<p class="e" role="alert">הסיסמה לא נכונה. נסו שוב.</p>' : ''}
<input type="password" name="password" autocomplete="current-password" aria-label="סיסמה · Password · Пароль" required autofocus>
<input type="hidden" name="next" value="${esc(next)}"><button>כניסה · Enter · Войти</button></form></body></html>`);
}

function serveFile(req, res, pathname) {
  let rel;
  /* A malformed address (such as a lone "%E0") must not take the whole server down. */
  try { rel = decodeURIComponent(pathname); } catch { return notFound(res); }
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
    listeners.add(res); res.write(`event: band\ndata: ${JSON.stringify(bandView())}\n\n`); broadcast();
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
      if (live.song) logSong(live.song);
      broadcast();
      res.writeHead(204); res.end();
    });
    return;
  }
  res.writeHead(404); res.end();
}
/* ---------- band data: shared charts, requests, the jam log and the next jam ----------
   Kept in one JSON file outside the app folder, so deploys don't erase it. */
const os = require('node:os');
const DATA_DIR = process.env.DATA_DIR || path.join(os.homedir(), 'jamroom-data');
const DATA_FILE = path.join(DATA_DIR, 'band.json');
let band = { charts: {}, requests: [], log: {}, event: null, rsvp: {} };
try { band = { ...band, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) }; } catch { /* first run */ }
let saveTimer = 0;
function saveBand() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(band));
      fs.renameSync(DATA_FILE + '.tmp', DATA_FILE);
    } catch (e) { console.error('band data not saved:', e.message); }
  }, 300);
}
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: process.env.TZ || 'Asia/Jerusalem' });
function bandView() {
  const days = Object.keys(band.log).sort().slice(-30), log = {};
  for (const d of days) log[d] = band.log[d];
  return { charts: band.charts, requests: band.requests, log, event: band.event, rsvp: Object.values(band.rsvp) };
}
function sendBand() { const msg = `event: band\ndata: ${JSON.stringify(bandView())}\n\n`; for (const c of listeners) c.write(msg); }
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
function cleanChart(v) {
  if (!v || typeof v !== 'object' || typeof v.t !== 'string' || v.t.length > 60000) return null;
  const keys = {};
  if (v.keys && typeof v.keys === 'object') for (const [k, n] of Object.entries(v.keys).slice(0, 12)) if (Number.isInteger(n) && Math.abs(n) <= 11) keys[str(k, 30)] = n;
  const recs = Array.isArray(v.recs) ? v.recs.slice(0, 20).filter(r => r && typeof r.path === 'string').map(r => ({ path: str(r.path, 300), t: Math.max(0, Math.min(36000, +r.t || 0)) })) : [];
  return { t: v.t, k: str(v.k, 8), capo: Math.max(0, Math.min(11, +v.capo || 0)), note: str(v.note, 160), roles: str(v.roles, 200),
    bpm: Math.max(0, Math.min(300, +v.bpm || 0)), keys, recs, by: str(v.by, 30), at: Date.now() };
}
function readJson(req, max, cb) {
  let body = '';
  req.on('data', d => { body += d; if (body.length > max) req.destroy(); });
  req.on('end', () => { let v; try { v = JSON.parse(body || '{}'); } catch { v = undefined; } cb(v); });
}
/* ---------- chord placement from a recording (Music AI) ---------- */
const MAI_KEY = process.env.MUSIC_AI_API_KEY || '';
const MAI_FLOW = process.env.MUSIC_AI_WORKFLOW || 'jam-room-align';
const musicai = require('./lib/musicai.js');
const mai = MAI_KEY ? musicai.client({ apiKey: MAI_KEY, base: process.env.MUSIC_AI_BASE || undefined }) : null;
const aligns = new Map(); /* our id -> {lyrics, lang, job, state, result, error, at} */
const AUDIO = { 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a' };
setInterval(() => { const old = Date.now() - 3600e3; for (const [k, v] of aligns) if (v.at < old) aligns.delete(k); }, 600e3).unref();
function readRaw(req, max, cb) {
  const chunks = []; let n = 0;
  req.on('data', d => { n += d.length; if (n > max) { req.destroy(); return; } chunks.push(d); });
  req.on('end', () => cb(Buffer.concat(chunks)));
}
async function alignStart(a, audio, type) {
  try {
    const [inputUrl, lyricsUrl] = await Promise.all([mai.upload(audio, type), mai.upload(Buffer.from(a.lyrics, 'utf8'), 'text/plain; charset=utf-8')]);
    a.job = await mai.start(MAI_FLOW, { inputUrl, lyricsUrl, language: a.lang });
    a.state = 'running';
  } catch (e) { a.state = 'failed'; a.error = String(e.message || e).slice(0, 200); }
}
async function alignPoll(a) {
  if (a.state !== 'running' || a.busy) return; a.busy = true;
  try {
    const j = await mai.job(a.job);
    if (j.status === 'FAILED') { a.state = 'failed'; a.error = String((j.error && (j.error.message || j.error)) || 'failed').slice(0, 200); mai.remove(a.job); }
    if (j.status === 'SUCCEEDED') {
      const out = await mai.outputs(j.result);
      a.result = { chords: musicai.chordsFrom(out), words: musicai.wordsFrom(out) };
      a.state = 'done'; mai.remove(a.job); /* the recording does not stay with Music AI */
    }
  } catch (e) { a.state = 'failed'; a.error = String(e.message || e).slice(0, 200); }
  a.busy = false;
}
function handleAlign(req, res, url, id, ok) {
  if (req.method === 'GET' && !id) return ok(200, { on: !!mai });
  if (!mai) return ok(501, { error: 'no-key' });
  if (req.method === 'POST' && !id) return readJson(req, 40000, v => {
    if (!v || typeof v.lyrics !== 'string' || !v.lyrics.trim()) return ok(400, { error: 'no lyrics' });
    if (aligns.size > 50) return ok(429, { error: 'busy' });
    const key = nodeCrypto.randomBytes(12).toString('hex');
    aligns.set(key, { lyrics: v.lyrics.slice(0, 30000), lang: /^(he|en|ru)$/.test(v.lang) ? v.lang : 'he', state: 'waiting', at: Date.now() });
    ok(200, { id: key });
  });
  const a = aligns.get(id); if (!a) return ok(404, { error: 'unknown' });
  if (req.method === 'POST' && a.state === 'waiting') {
    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (!AUDIO[type]) return ok(415, { error: 'audio must be wav, mp3 or m4a' });
    return readRaw(req, 60e6, buf => {
      if (!buf.length) return ok(400, { error: 'empty' });
      a.state = 'uploading'; ok(202, { state: a.state });
      alignStart(a, buf, type);
    });
  }
  if (req.method === 'GET') {
    alignPoll(a);
    return ok(200, a.state === 'done' ? { state: 'done', ...a.result } : { state: a.state, error: a.error });
  }
  return ok(405, { error: 'method' });
}
function handleApi(req, res, url) {
  const ok = (code, v) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(v === undefined ? '' : JSON.stringify(v)); };
  const parts = url.pathname.split('/').filter(Boolean); /* api, kind, id, action */
  const [, kind, id, action] = parts;
  if (id != null && !SONG_ID.test(id)) return ok(400, { error: 'bad id' });
  if (kind === 'align') return handleAlign(req, res, url, id, ok);
  if (kind === 'band' && req.method === 'GET') return ok(200, bandView());
  if (kind === 'charts' && id && req.method === 'PUT') return readJson(req, 90000, v => {
    const c = cleanChart(v); if (!c) return ok(400, { error: 'bad chart' });
    band.charts[id] = c; saveBand(); sendBand(); ok(200, c);
  });
  if (kind === 'charts' && id && req.method === 'DELETE') { delete band.charts[id]; saveBand(); sendBand(); return ok(204); }
  if (kind === 'requests') {
    if (req.method === 'POST' && !id) return readJson(req, 2000, v => {
      if (!v || !SONG_ID.test(String(v.song || ''))) return ok(400, { error: 'bad song' });
      let r = band.requests.find(x => x.song === v.song);
      if (!r) { if (band.requests.length >= 100) band.requests.shift(); r = { song: v.song, by: str(v.name, 30), votes: 0, at: Date.now() }; band.requests.push(r); }
      r.votes++; saveBand(); sendBand(); ok(200, r);
    });
    if (req.method === 'DELETE' && id) { band.requests = band.requests.filter(x => x.song !== id); saveBand(); sendBand(); return ok(204); }
    if (req.method === 'DELETE' && !id) { band.requests = []; saveBand(); sendBand(); return ok(204); }
  }
  if (kind === 'event' && req.method === 'PUT') return readJson(req, 2000, v => {
    if (!v || (v.when && isNaN(Date.parse(v.when)))) return ok(400, { error: 'bad event' });
    band.event = v.when ? { when: str(v.when, 30), where: str(v.where, 80), note: str(v.note, 200), by: str(v.by, 30) } : null;
    if (!band.event) band.rsvp = {};
    saveBand(); sendBand(); ok(200, band.event);
  });
  if (kind === 'rsvp' && req.method === 'POST') return readJson(req, 1000, v => {
    if (!v || !SONG_ID.test(String(v.id || '')) || !['yes', 'maybe', 'no'].includes(v.answer)) return ok(400, { error: 'bad rsvp' });
    band.rsvp[v.id] = { name: str(v.name, 30) || '?', answer: v.answer, at: Date.now() }; saveBand(); sendBand(); ok(200, band.rsvp[v.id]);
  });
  return ok(404, { error: 'not found' });
}
/* Every song the leader opens goes into today's jam log. */
function logSong(song) {
  const d = today(); const list = band.log[d] || (band.log[d] = []);
  if (!list.includes(song)) { list.push(song); saveBand(); }
}
const route = (req, res, url) => (url.pathname.startsWith('/live/') ? handleLive(req, res, url) : url.pathname.startsWith('/api/') ? handleApi(req, res, url) : serveFile(req, res, url.pathname));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://local');
  if (req.method !== 'GET' && req.method !== 'HEAD' && !(req.method === 'POST' && (url.pathname === '/__login' || url.pathname === '/live/state')) && !url.pathname.startsWith('/api/')) {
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
  if (cookies.some(c => c.startsWith(COOKIE + '=') && same(c.slice(COOKIE.length + 1), TOKEN))) {
    if (url.pathname === '/__login') { res.writeHead(303, { Location: '/' }); return res.end(); }
    return route(req, res, url);
  }
  /* Visitors without the password land on the band page; its button opens the sign-in form. */
  if (HOME.test(url.pathname) && req.method !== 'POST') return serveFile(req, res, '/about.html');
  if (url.pathname === '/__login' && req.method !== 'POST') return loginPage(res, '/', false, 200);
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
