# Brief25 — Bilingual Top 25 News Prototype

A zero-dependency, mobile-friendly **Top 25 News Slideshow + Background Audio** web prototype supporting instant **English & Hindi (`EN ↔ हिन्दी`)** switching.

For the full production system design, database schema, voice pipeline, and cost breakdown, see [`ARCHITECTURE.md`](./ARCHITECTURE.md).

## Quick Start

```powershell
cd C:\Users\Abhishek\.gemini\antigravity\scratch\brief25
node server.mjs
```

Then open **http://localhost:4175** in your browser (Chrome or Edge recommended for the best Indian English and Hindi system voices).

### Optional: Try Live RSS Headlines
The server serves the rich curated bilingual sample edition from `data/edition.json` by default. You can test the live Google News India RSS adapter via:

```
http://localhost:4175/api/stories?live=1
```

If offline or blocked, it gracefully falls back to `data/edition.json` with `liveFallback: true`.

## Prototype Features
- **Bilingual Slideshow (`EN` / `हिन्दी`):** Switch language anytime—even mid-story—without losing your place.
- **Top 25 & Top 10 Modes:** Switch between the full briefing and a quick 5-minute digest.
- **Category Filters:** Filter by India, Economy, Tech, World, Sports, Science, or Culture.
- **Sentence-Synced Transcript:** Highlights each spoken sentence in real time (supports both Latin punctuation and Devanagari `।`).
- **Ambient Newsroom Bed & Chimes:** Subtle Web Audio API studio pad that automatically ducks when narration speaks, plus optional slide transition chimes.
- **Lock-Screen Media Session:** Integrates `navigator.mediaSession` for headphone/OS Play, Pause, Next, and Previous controls.
- **Story Queue Drawer & Key Points Modal:** Jump directly to any story, track played checkmarks, read 3 bullet takeaways, and open source attribution links.
- **Fallback Auto-Timer:** If your OS/browser lacks a speech voice for a language, a synchronized slide timer keeps the slideshow advancing smoothly.
- **PWA-Ready:** Includes `manifest.json` and a caching service worker (`sw.js`).

## Keyboard Shortcuts
| Key | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `→` / `←` | Next / Previous story |
| `L` | Toggle English / Hindi |
| `M` | Toggle Ambient Newsroom Bed |
| `Q` | Toggle Story Queue Drawer |
| `K` | Open Key Points & Source modal |
| `Esc` | Close open drawer or modal |

## Prototype vs. Production Audio
This local prototype uses the browser's built-in **Web Speech API (`window.speechSynthesis`)** so it runs completely free with zero API keys. In production (see `ARCHITECTURE.md`), the backend pre-generates natural **Sarvam AI / Azure Neural TTS** audio clips (`hi-IN` & `en-IN`) once per edition and streams them from Cloudflare R2 via `<audio>` for studio-grade voice quality and reliable background playback when phones are locked.

## Mobile App (Expo — Android & iOS)
A native React Native / Expo app lives in [`mobile/`](./mobile) and ships with the Top 25 bilingual edition and local images bundled for instant offline startup.

```powershell
cd C:\Users\Abhishek\.gemini\antigravity\scratch\brief25\mobile
npx expo start
```

Scan the QR code with **Expo Go** on Android or iOS. To sync updated web stories/images into the mobile bundle:

```powershell
cd C:\Users\Abhishek\.gemini\antigravity\scratch\brief25\mobile
npm run sync:data
```

To optionally pull live updates from your PC on the same Wi-Fi network, run the server with LAN access (`npm run start:lan`) and enter `http://<YOUR-PC-IP>:4175` inside the app's Settings.

To build an installable Android APK in the cloud (from Windows, no Android Studio required):

```powershell
cd C:\Users\Abhishek\.gemini\antigravity\scratch\brief25\mobile
npx eas-cli build --platform android --profile preview
```
