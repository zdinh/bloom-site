# Superbloom Geographics

Static marketing site for Superbloom Geographics, hosted on GitHub Pages at [superbloom.company](https://superbloom.company/) (`site.` and `www.` redirect there).

## Pages

- `index.html` — Home (includes Contact section)
- `launch.html` — Bloom cold-start splash (wakes `app.superbloom.company`, then redirects)
- `services.html` — Services
- `bloom.html` — Bloom platform
- `about.html` — About + projects
- `contact.html` — Redirects to `index.html#contact`
- `landlab/` — LAND/LAB page (`/landlab`)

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

### Custom domain (`superbloom.company`)

The repo `CNAME` is the apex domain `superbloom.company`.

#### Cutover from Squarespace (checklist)

**Do not touch MX / email records** — only change web (`A` / `AAAA` / `CNAME` for the site). Keep existing mail DNS as-is.

1. **GitHub first** (before DNS): repo **Settings → Pages → Custom domain** → `superbloom.company` → Save.  
   Also add `www.superbloom.company` and `site.superbloom.company` if GitHub offers extra domains / redirects (so old links keep working).
2. Enable **Enforce HTTPS** after DNS checks green (can take a bit after step 3).
3. **DNS** (at the registrar / wherever Squarespace pointed the domain — often Squarespace DNS or the registrar):
   - Remove Squarespace web records for the apex / `www` (Squarespace `A`/`CNAME`/`ANAME` used for the website only).
   - Apex `superbloom.company` — four **A** records:

     | Type | Host | Value |
     | --- | --- | --- |
     | A | `@` | `185.199.108.153` |
     | A | `@` | `185.199.109.153` |
     | A | `@` | `185.199.110.153` |
     | A | `@` | `185.199.111.153` |

   - Optional IPv6 **AAAA** for `@`: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - `www` — **CNAME** → `zdinh.github.io`
   - Keep `site` — **CNAME** → `zdinh.github.io` (existing marketing subdomain)
4. In Squarespace: disconnect / remove the domain from the Squarespace site once DNS points at GitHub (avoids Squarespace reclaiming it).
5. Verify: `https://superbloom.company`, `https://www.superbloom.company`, `https://site.superbloom.company` all show this site; Bloom launch still works.

Until DNS is ready, the site remains at `https://zdinh.github.io/bloom-site/` and `https://site.superbloom.company`.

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
- CORS allows `site.superbloom.company`, `zdinh.github.io`, `www.superbloom.company`, `superbloom.company`, and common localhost preview ports. Instagram and Facebook in-app browsers sometimes send `Origin: null`; those requests get `Access-Control-Allow-Origin: *`.
- If the in-app browser blocks the JavaScript POST, the form falls back to a normal HTML POST. The contact function then redirects back to the page with `?sent=1` or `?error=1`. Deploy the function after changing `supabase/functions/contact/index.ts`.
