/* Cloudflare Workers entry: serves the site's static files behind the band
   password. The password check is shared with Pages (functions/_middleware.js).
   Set the secret with: Settings → Variables and Secrets → SITE_PASSWORD. */
import { onRequest } from './functions/_middleware.js';

export default {
  fetch(request, env) {
    return onRequest({ request, env, next: input => env.ASSETS.fetch(input || request) });
  }
};
