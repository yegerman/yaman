/* Cloudflare Pages: one shared band password in front of the jam room. Visitors without it
   land on the band page (about.html), which is open to everyone, as are its photos and videos.
   Set SITE_PASSWORD in the Pages project's settings (Settings → Variables and Secrets).
   Without it the site stays open. A correct password sets a one-year cookie, so each
   device signs in once. Icons, the manifest and the link-preview image stay public. */
const PUBLIC = /^\/(?:assets\/(?:fonts\/)?[\w-]+(?:\.[\w-]+)*|manifest\.webmanifest|favicon\.ico|about(?:\.html)?|about\.css|about\.js|styles\.css|jams\.js|recordings\.js)$/;
const HOME = /^\/(?:index(?:\.html)?)?$/;
const COOKIE = 'jamroom';

async function token(secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('jam-room-v1'));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const safeNext = v => (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') ? v : '/');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function login(next, wrong, status = 401) {
  const html = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>כניסה · חדר הג׳אם</title><meta name="robots" content="noindex"><meta name="theme-color" content="#201d1a">
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#221f1c;color:#fff8ec;font:17px/1.5 Arial,"Arial Hebrew",sans-serif}
form{display:grid;gap:14px;width:min(340px,88vw)}h1{margin:0;font-size:1.7rem}p{margin:0;color:#dabb95}
input{font:inherit;padding:12px;border-radius:8px;border:1px solid #64584c;background:#fffdf8;color:#24211e}
button{font:inherit;font-weight:700;padding:12px;border:0;border-radius:8px;background:#ecc588;color:#312315;cursor:pointer}.e{color:#ffb4a0}</style></head>
<body><form method="post" action="/__login"><h1>חדר הג׳אם</h1><p><a href="/" style="color:#ecc588">← מי אנחנו</a></p><p>הסיסמה של הלהקה. שואלים את מי שמוביל את הערב.</p><p lang="en" dir="ltr">Band password: ask whoever leads the evening.</p><p lang="ru" dir="ltr">Пароль группы: спросите ведущего вечера.</p>
${wrong ? '<p class="e" role="alert">הסיסמה לא נכונה. נסו שוב.</p>' : ''}
<input type="password" name="password" autocomplete="current-password" aria-label="סיסמה · Password · Пароль" required autofocus>
<input type="hidden" name="next" value="${esc(next)}"><button>כניסה · Enter · Войти</button></form></body></html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const secret = env.SITE_PASSWORD;
  if (!secret || PUBLIC.test(url.pathname)) return next();
  const want = await token(secret);
  const cookies = (request.headers.get('Cookie') || '').split(/;\s*/);
  if (cookies.includes(`${COOKIE}=${want}`)) return url.pathname === '/__login' ? Response.redirect(new URL('/', url), 303) : next();
  if (request.method !== 'POST' && HOME.test(url.pathname)) return next(new Request(new URL('/about', url), request));
  if (request.method !== 'POST' && url.pathname === '/__login') return login('/', false, 200);
  if (request.method === 'POST' && url.pathname === '/__login') {
    const form = await request.formData();
    const to = safeNext(form.get('next'));
    if (form.get('password') === secret) {
      return new Response(null, { status: 303, headers: { Location: to, 'Set-Cookie': `${COOKIE}=${want}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` } });
    }
    await new Promise(r => setTimeout(r, 800));
    return login(to, true);
  }
  return login(url.pathname + url.search, false);
}
