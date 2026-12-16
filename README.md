# Superbloom Geographics

Static clone of [superbloom.company](https://www.superbloom.company/) for free hosting on GitHub Pages.

## Pages

- `index.html` — Home
- `services.html` — Services
- `bloom.html` — Bloom platform
- `about.html` — About + projects
- `contact.html` — Contact form UI (email wiring still TODO)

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

### Custom domain (optional)

After Pages is live:

1. Add a `CNAME` file in the repo root containing `www.superbloom.company` (or your domain).
2. In your DNS provider, point the domain to GitHub Pages.
3. In **Settings → Pages**, confirm the custom domain and enable HTTPS.

## Contact form (Formspree)

1. Create a form at [formspree.io](https://formspree.io) with recipient `zack@superbloom.company`.
2. Copy the form ID from the endpoint (`https://formspree.io/f/xxxxxx`).
3. In `contact.html`, replace `FORM_ID` in the form `action` URL.
