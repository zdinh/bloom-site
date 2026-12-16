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

## Contact form

The contact page UI matches the current site (First Name, Last Name, Email, Message). Submissions are not emailed yet — next step is Formspree, Basin, Getform, or a tiny serverless function.
