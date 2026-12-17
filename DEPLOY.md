# Hosting the jam room privately

The band charts in `charts.js` hold full song lyrics, so the repository and the site
should not be public. This moves the site from GitHub Pages to Cloudflare Pages
behind one shared band password. Both stay free at the band's scale.

Why not GitHub Pages: on a free GitHub plan, Pages only serves public repositories.
Cloudflare Pages can deploy from a private repository and run the small password
check in `functions/_middleware.js`.

## 1. Set up Cloudflare (about 10 minutes)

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
