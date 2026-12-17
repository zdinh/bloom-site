# Superbloom Geographics

Static marketing site for Superbloom Geographics, hosted on GitHub Pages at [site.superbloom.company](https://site.superbloom.company/).

## Pages

- `index.html` — Home (includes Contact section)
- `launch.html` — Bloom cold-start splash (wakes `app.superbloom.company`, then redirects)
- `services.html` — Services
- `bloom.html` — Bloom platform
- `about.html` — About + projects
- `contact.html` — Redirects to `index.html#contact`

## Local preview

Open `index.html` in a browser, or from this folder:

```bash
npx --yes serve .
```

## Deploy on GitHub Pages

1. Create a GitHub repo and push this project.
2. In the repo: **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Choose branch `main` (or `master`) and folder `/ (root)`.
5. Save. The site will be at `https://<username>.github.io/<repo>/`.

### Custom domain (`site.superbloom.company`)

The repo includes a `CNAME` for `site.superbloom.company`.

1. At your DNS provider, add a **CNAME** record:
   - **Name / host:** `site`
   - **Value / target:** `zdinh.github.io`
2. In the GitHub repo: **Settings → Pages → Custom domain** → `site.superbloom.company` → Save.
3. Wait for DNS to propagate, then enable **Enforce HTTPS**.

Until DNS is ready, the site remains at `https://zdinh.github.io/bloom-site/`.

## Contact form (Supabase Edge Function + Resend)

The contact form posts to a Supabase Edge Function that emails `zack@superbloom.company` via Resend (same mail stack as bloom-web).

Function source: `supabase/functions/contact/`  
Endpoint: `https://rwpiuaaqoefpbnximrsq.supabase.co/functions/v1/contact`

### One-time setup

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and log in:

   ```bash
   supabase login
   supabase link --project-ref rwpiuaaqoefpbnximrsq
   ```

2. Set the Resend API key secret (same value as bloom-web `BLOOM_RESEND_API_KEY`):

   ```bash
   supabase secrets set RESEND_API_KEY="re_..."
   ```

   Or in the Supabase Dashboard: **Project Settings → Edge Functions → Secrets**.

   From/to addresses are hardcoded in the function (`alerts@superbloom.company` → `zack@superbloom.company`).

3. Deploy the function:

   ```bash
   supabase functions deploy contact
   ```

   `supabase/config.toml` already sets `verify_jwt = false` so the public site can call it without embedding keys.

4. Submit a test message on the live site and confirm the email arrives.

### Notes

- Reply-To on the outbound email is the visitor’s address.
- A hidden honeypot field (`_gotcha`) drops obvious bot spam.
- CORS allows `site.superbloom.company`, `zdinh.github.io`, `www.superbloom.company`, `superbloom.company`, and common localhost preview ports.
