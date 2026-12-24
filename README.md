# Zo waitlist site

A plain static site: no build step, no framework.

| File | What it is |
|---|---|
| `index.html` | Landing page with the signup form |
| `crew.html` | The crew page (`/crew`) |
| `demo.html` | The phone demo (`/demo`) |
| `privacy.html` | Privacy policy (`/privacy`) |
| `site.js` | Hero video, landing-page demo tabs and the signup form |
| `demo.js` | The interactive chat demo on `/demo` |
| `assets/` | Hero video, poster and crew images |
| `vercel.json` | Clean URLs and caching for Vercel |
| `apps-script/Code.gs` | Copy of the Google Apps Script that saves signups |

## 1. The form is already connected

`WAITLIST_URL` in `site.js` points at the "Zo waitlist signups" Apps Script
web app. Signups land in the "Zo waitlist" Google Sheet. If you ever redeploy
the script as a new deployment, paste the new URL ending in `/exec` there.

## 2. Deploy on Vercel

With the Vercel CLI, from inside this folder:

```
npx vercel          # first run: log in, accept the defaults
npx vercel --prod   # publish
```

Or push this folder to a GitHub repository, then on vercel.com choose
Add New > Project and import it. Framework preset: Other. No build command.

## 3. Connect your domain

In the Vercel project: Settings > Domains > add the name, for example
`zo.zoft.ai`. Vercel shows the DNS record to create (a CNAME for a subdomain).
Add that record where the zoft.ai DNS is managed and wait for it to verify.

## 4. Test

Open the live page, submit the form once, and check that a row appears in the
sheet. Delete the test row afterwards.

Links with `?utm_source=reddit` (or `?ref=reddit`) fill the Source column, so
you can see which community each signup came from.
