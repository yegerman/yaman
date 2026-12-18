# Hosting the jam room privately

The band charts in `charts.js` hold full song lyrics, so the repository and the site
should not be public. The site runs at **https://theyaman.studio** as a Hostinger
Node.js app (`server.js`) behind one shared band password.

## Hostinger (current)

- Source: `meirivkin/yaman`, branch `main`. Every push to `main` deploys on its own
  (Hostinger Git auto-deploy, Node 22, entry file `server.js`, no build step).
- Password: hPanel → Websites → theyaman.studio → Node.js → Environment variables →
  `SITE_PASSWORD`. Without it the server answers 503 and shows nothing (fails closed).
  `ALLOW_OPEN=1` turns the gate off; don't set it in production.
- Shared data (band edits, requests, next jam, log): `DATA_DIR`, default
  `~/jamroom-data/band.json`, outside the deployed folder so deploys keep it.
- Changing the password signs everyone out; they log in again once.
- Open to everyone: the band page (`about.html`, shown at `/` to anyone not signed in),
  `about.css`, `styles.css` and `assets/` (photos, videos, icons). Its "נכנסים לג׳אם"
  button opens the sign-in form at `/__login`. Songs, charts and lyrics stay behind the
  password; a signed-in device goes straight to the jam room at `/`.

### Fixing chord positions from a recording (Music AI, optional)

The "Fix from a recording" button in chord fixing sends a recording and the song's words
to Music AI (the API behind Moises), which reports when each chord starts and when each
word is sung; chords then move over the right syllable. Without a key the button explains
that it is off, and chords can still be moved by hand (long-press a chord).

1. Sign up at music.ai (pay as you go: about $0.04 a minute for chords and $0.09 a minute
   for lyric alignment, so about $0.50 for a 4-minute song).
2. In the Music AI dashboard create a workflow with the slug `jam-room-align`, with two
   modules: **Chords** (input: the workflow's `inputUrl`) and **Lyrics and Speech
   Alignment** (audio: `inputUrl`, text: `lyricsUrl`, language: `language`). Keep both
   outputs. Another slug works too: set `MUSIC_AI_WORKFLOW`.
3. In hPanel → Node.js → Environment variables add `MUSIC_AI_API_KEY`. Never put the key
   in the repository or in chat.

The server deletes each Music AI job, recording included, as soon as it has read the
result. Not yet tried against the live API: the first real song is the test, especially
for Hebrew.

The Cloudflare setup below still works if the site ever moves there.

## Cloudflare (alternative)

### 1. Set up Cloudflare (about 10 minutes)

Newer Cloudflare accounts create a **Worker** from Git (this repo has `wrangler.jsonc`
and `worker.js` for that). Older ones create a **Pages** project (it uses
`functions/_middleware.js`). Both run the same password check.

### Worker (Create application → From Git repository)

1. **Workers & Pages → Create application → From Git repository**, connect GitHub
   and pick `yegerman/yaman`.
2. Project name `yaman`, production branch `main`, build command empty,
   deploy command `npx wrangler deploy`. Deploy.
3. **Settings → Variables and Secrets → Add**: type **Secret**, name
   `SITE_PASSWORD`, value the band password. Deploy again (or push any change).
4. **Settings → Domains & Routes → Add → Custom domain**: `yaman.likethepros.ai`.

### Pages (older accounts)

1. Create a free account at dash.cloudflare.com.
2. Go to **Workers & Pages → Create → Pages → Connect to Git**, allow access to
   the `yegerman/yaman` repository and select it.
3. Build settings: framework preset **None**, build command empty, output
   directory `/`. Save and deploy.
4. Open the project's **Settings → Variables and Secrets**, add a secret named
   `SITE_PASSWORD` with the band password, then **Deployments → Retry deployment**
   so it takes effect.
5. Open the new address (for example `yaman.pages.dev`). You should see the
   sign-in page. Each device signs in once and stays signed in for a year.
6. Custom domain: in the project, **Custom domains → Set up a custom domain**,
   enter `yaman.likethepros.ai`, **Continue → Activate domain**. Because
   `likethepros.ai` is in the same Cloudflare account, the DNS record is added
   for you; the certificate is usually ready within a few minutes.

To change the password, change `SITE_PASSWORD` and redeploy. Everyone signs in again.

## 2. Make the repository private

Only after step 1 works:

1. On GitHub: **Settings → General → Danger Zone → Change repository visibility → Private**.
2. GitHub Pages stops serving `yegerman.github.io/yaman`. Send the band
   `https://yaman.likethepros.ai` and the password.
3. Cloudflare keeps deploying every push to `main`, because you granted it access
   to the repository in step 1.

Past commits stay private along with the repository, so no history rewrite is
needed. Only rewrite history (`git filter-repo`) if the repository will ever be
public again.

## What stays public

Icons, `manifest.webmanifest` and `assets/og.jpg` are served without the password,
so the site can be installed to a home screen and link previews can show the
band photo. Nothing else is reachable without the password.

## Offline use

After a device has opened the site once, it works offline (see `sw.js`). When you
change `charts.js` or any code, bump `VERSION` in `sw.js` and the version in the
`?v=` script links in `index.html`, so devices pick up the new files.
