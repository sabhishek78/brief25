# Brief25 — ₹0/Month Daily Routine & Free Deployment Guide

You can run **Brief25** (Web + Android/iOS + YouTube/Facebook scripts) completely free (**₹0/month**) using your own voice recordings and free **Cloudflare Pages** static hosting.

---

## 1. Daily 10-Minute Routine (Local PC)

1. Start the local server:
   ```powershell
   cd C:\Users\Abhishek\.gemini\antigravity\scratch\brief25
   node server.mjs
   ```
2. Open **http://localhost:4175/studio**:
   - Click **`Fetch Today's News`** to pull fresh English & Hindi headlines from Google News India RSS.
   - *(Optional)* Click **`Edit Script`** on any story to tighten wording so it sounds natural aloud.
   - Record your **Top 10** stories (~5 minutes total) using **`Start Recording` → `Save to Story`**.
   - Click **`Export YouTube / Reels Pack`** to download a ready-to-use `.txt` file containing:
     - Suggested YouTube titles (EN & HI)
     - Description with auto-calculated chapter timestamps + source links
     - Pinned comment CTA
     - 3 ready-to-read YouTube Shorts / Facebook Reels scripts
3. Build the public site bundle (excludes `/studio` automatically so your recording booth stays private):
   ```powershell
   npm run build:web
   ```
4. Upload `dist/` to Cloudflare Pages (below) — **done for the day!**

---

## 2. Free ₹0/Month Hosting on Cloudflare Pages

### Option A — Drag & Drop (Easiest, zero CLI)
1. Sign up free at **https://dash.cloudflare.com**.
2. Go to **Workers & Pages → Create → Pages → Upload assets**.
3. Name your project `brief25`, drag the generated `dist/` folder in, and click **Deploy**.
4. You’ll get a live HTTPS URL like `https://brief25.pages.dev` (plus your Google Play-ready privacy policy at `https://brief25.pages.dev/privacy.html`).

### Option B — One-Command CLI Deploy
```powershell
npx wrangler pages deploy dist --project-name brief25
```

> **Daily updates:** Each morning after recording, just run `npm run build:web` and re-upload `dist/` (or re-run the `wrangler` command). Cloudflare Pages updates your web app, audio clips, and mobile feed in ~10 seconds for **₹0**.

---

## 3. Connect Your Expo Mobile App (Zero Backend Needed)

Once `https://brief25.pages.dev` is live:
1. Open the **Brief25 mobile app** → **Settings** → **Sync with Brief25 Server**.
2. Paste `https://brief25.pages.dev` and tap **Load Curated**.
3. The app automatically fetches `/edition.json` and streams your recorded `/audio/...` clips straight from Cloudflare's free CDN!

---

## 4. When You’re Ready for Google Play Store
- One-time account fee: **\$25 (~₹2,200) once for life**.
- Privacy Policy URL (required by Google Play): `https://brief25.pages.dev/privacy.html`.
- Build `.aab` in the cloud from Windows (free on Expo EAS):
  ```powershell
  cd C:\Users\Abhishek\.gemini\antigravity\scratch\brief25\mobile
  npx eas-cli build --platform android --profile production
  ```
