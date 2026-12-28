# Brief25 — MVP Architecture Blueprint

> **Product Promise:** Open the app, tap Play once, and get the day's **Top 25 stories** as a clean visual slideshow with natural **Hindi & English background audio**—finite, calm, hands-free, and built for Indian routines.

---

## 1. Core Architectural Principle

**Pre-generate once, stream to everyone.**

Unlike chatbots or personalized AI feeds, every listener in the same edition hears the **exact same Top 25 stories**. That means:
- You do **not** call an LLM or TTS API per user request.
- A scheduled backend pipeline builds each edition **2×–4× per day** (e.g., 6:30 AM Morning Brief, 1:00 PM Midday Update, 6:30 PM Evening Brief, 9:30 PM Night Wrap).
- Summaries, scripts, timing markers, artwork, and compressed audio files (Opus/MP3) are saved once to object storage and served globally via CDN.
- Variable cost per active listener approaches **CDN bandwidth only**.

---

## 2. High-Level System Architecture

```mermaid
flowchart TD
    A["News Ingestion<br/>(RSS Feeds + Licensed News APIs)"] --> B["Deduplication & Clustering<br/>(Embeddings + Cosine Similarity)"]
    B --> C["Top 25 Ranking Engine<br/>(Recency + Source Breadth + Category Balance)"]
    C --> D["Bilingual Script LLM<br/>(Original EN + Natural Hindi Broadcast Copy)"]
    D --> E["SSML & Pronunciation Pass<br/>(Indian Names, Acronyms, Numbers, Hinglish)"]
    E --> F["Neural TTS + FFmpeg Pipeline<br/>(hi-IN & en-IN Voices, -16 LUFS Loudness, Opus/MP3)"]
    F --> G["Editorial Visual Generator<br/>(Licensed Stock / Abstract SVG / Branded Cards)"]
    G --> H["Object Storage + CDN<br/>(Cloudflare R2: edition.json + audio/*.mp3)"]
    C --> I[("Postgres / Supabase<br/>editions, stories, audio_tracks, preferences")]
    H --> I
    H --> J["Web PWA / Mobile Client<br/>(Slideshow + Background Audio + Media Session)"]
    I --> J
```

### Why Sentence-Level or Story-Level Audio Matters
- Generating **one audio clip per story per language** (50 clips per edition) gives instant seeking, zero drift when skipping stories, easy mid-story language switching (`EN ↔ हिन्दी`), and clean cache invalidation if a single story gets a breaking correction.
- Optional enhancement: store sentence timestamps (`[{ startMs, endMs, text }]`) alongside each MP3 so the UI highlights each spoken sentence with zero guesswork.

---

## 3. Recommended Lean MVP Stack

| Layer | MVP Choice | Why |
| :--- | :--- | :--- |
| **Client (Phase 1)** | Progressive Web App (PWA) — Next.js or lightweight Vite/Vanilla TS + Service Worker | Zero app-store friction; fast validation on Android Chrome, desktop, and iOS Safari |
| **Client (Phase 2)** | **Capacitor** wrapper around the same web app (or Expo/React Native) | Unlocks rock-solid native iOS/Android background audio, lock-screen controls, and offline morning downloads |
| **Scheduler / Pipeline** | Node.js worker via **Cloudflare Workers Cron** or **GitHub Actions / Railway Cron** | Cheap, stateless, runs 2–4× daily (~2–4 minutes per edition build) |
| **Database** | **Supabase (Postgres)** | Stores edition history, story metadata, correction audits, and optional user prefs |
| **Object Storage & CDN** | **Cloudflare R2** (zero egress fees!) | Huge win for audio apps: MP3/Opus streaming egress costs \$0 on R2 |
| **Bilingual Script LLM** | **Gemini 2.5 Flash** or **GPT-4o-mini** | Fast, structured JSON output, strong idiomatic Hindi + Indian English copy at < \$0.02/edition |
| **Neural TTS Voices** | **Sarvam AI (Bulbul — female voice)** for natural Hindi/Hinglish **or** **Azure Neural TTS** (female-only: `hi-IN-SwaraNeural`, `en-IN-NeerjaNeural`). **ElevenLabs** for premium flagship editions | Purpose-built Indian accents and code-switching; Azure offers great free tier + predictable pricing |
| **Audio Post-Processing** | **FFmpeg** | Normalize loudness to `-16 LUFS`, trim dead air, encode 48 kbps Opus (mobile data friendly) + 64 kbps MP3 fallback |
| **Observability** | Sentry + PostHog (completion rate, skip rate, EN↔HI toggle rate) | Measures the #1 KPI: *% of users who finish 10+ or 25 stories* |

---

## 4. Data Model & Edition Contract

### Edition JSON (served from CDN: `/editions/2026-12-23-evening/edition.json`)

```json
{
  "editionId": "2026-12-23-evening",
  "date": "2026-12-23",
  "editionLabel": {
    "en": "Evening Edition • Top 25",
    "hi": "शाम का संस्करण • टॉप 25"
  },
  "updatedAt": "2026-12-23T17:30:00+05:30",
  "stories": [
    {
      "id": 1,
      "categoryKey": "india",
      "category": { "en": "India", "hi": "भारत" },
      "publishedAgo": { "en": "22m ago", "hi": "22 मिनट पहले" },
      "durationSec": 34,
      "source": { "name": "PIB India", "url": "https://pib.gov.in/" },
      "visual": {
        "motif": "tricolor-wave",
        "palette": ["#1E293B", "#0F172A", "#F59E0B"]
      },
      "en": {
        "headline": "Concise English headline",
        "summary": "Short 1–2 sentence visual card summary.",
        "script": "2–4 conversational broadcast sentences for TTS.",
        "bullets": ["Point 1", "Point 2", "Point 3"],
        "audioUrl": "https://cdn.example.com/2026-12-23-evening/en/01.opus",
        "timingsUrl": "https://cdn.example.com/2026-12-23-evening/en/01.timings.json"
      },
      "hi": {
        "headline": "संक्षिप्त हिंदी शीर्षक",
        "summary": "कार्ड के लिए 1–2 वाक्यों का सारांश।",
        "script": "ऑडियो के लिए सहज, बोलचाल की हिंदी में 2–4 वाक्य।",
        "bullets": ["बिंदु 1", "बिंदु 2", "बिंदु 3"],
        "audioUrl": "https://cdn.example.com/2026-12-23-evening/hi/01.opus",
        "timingsUrl": "https://cdn.example.com/2026-12-23-evening/hi/01.timings.json"
      }
    }
  ]
}
```

### Postgres Schema (Supabase)

```sql
create table editions (
  id text primary key,                 -- e.g. '2026-12-23-evening'
  slot text not null,                  -- 'morning' | 'midday' | 'evening' | 'night'
  published_at timestamptz not null,
  status text not null default 'draft',-- 'draft' | 'published' | 'archived'
  story_count int not null default 25,
  manifest_url text
);

create table stories (
  id uuid primary key default gen_random_uuid(),
  edition_id text not null references editions(id) on delete cascade,
  rank int not null,                   -- 1..25
  category_key text not null,          -- 'india' | 'economy' | 'tech' | ...
  source_name text not null,
  source_url text not null,
  duration_sec int not null,
  en_json jsonb not null,              -- headline, summary, script, bullets
  hi_json jsonb not null,              -- headline, summary, script, bullets
  visual_json jsonb not null,          -- motif, palette, licensed_image_url?
  unique (edition_id, rank)
);

create table audio_tracks (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references stories(id) on delete cascade,
  lang text not null check (lang in ('en', 'hi')),
  provider text not null,              -- 'sarvam' | 'azure' | 'elevenlabs'
  voice_id text not null,
  audio_url text not null,
  timings_url text,
  bytes int not null,
  duration_ms int not null,
  unique (story_id, lang)
);

create table user_preferences (
  user_id uuid primary key,
  preferred_lang text not null default 'en',
  edition_limit int not null default 25, -- 10 or 25
  playback_rate numeric(3,2) not null default 1.00,
  preferred_categories text[] not null default '{}',
  updated_at timestamptz not null default now()
);
```

---

## 5. Monthly Unit-Economics Estimate (INR / USD)

Assuming **3 editions/day** × **25 stories** × **2 languages** = **150 short clips/day** (~25 minutes of unique EN audio + ~25 minutes of unique HI audio per day, ~1,500 generated minutes/month).

At **48 kbps Opus**, one full Top 25 briefing (~15 minutes) is only **~5.4 MB**.

| Cost Line Item | 1,000 DAU | 10,000 DAU | 100,000 DAU |
| :--- | :---: | :---: | :---: |
| **LLM Scripting** (Gemini Flash / GPT-4o-mini, 90 editions/mo) | \$1–\$3 | \$1–\$3 | \$2–\$5 |
| **Neural TTS** (Azure Neural or Sarvam Bulbul, ~1.5k mins/mo) | \$10–\$30 | \$10–\$30 | \$15–\$45* |
| **Cloudflare R2 Storage + Egress** (zero egress!) | \$0–\$1 | \$1–\$3 | \$5–\$15 |
| **Database & Hosting** (Supabase + Worker / Vercel) | \$0–\$5 | \$25 | \$60–\$120 |
| **News APIs / Licensed Feeds** | \$0 (RSS) | \$0–\$50 | \$150–\$400 |
| **Estimated Total / Month** | **\$11–\$39** | **\$37–\$111** | **\$232–\$585** |
| **Cost per DAU / Month** | **~\$0.02–\$0.04** | **~\$0.004–\$0.01** | **~\$0.002–\$0.006** |

*\*Higher tier accounts for occasional breaking re-generations and optional flagship voice upgrades.*

> **Takeaway:** At 100K DAU, audio/AI generation costs are negligible per user. Even a small sponsor pre-roll ("Today's briefing is presented by...") or ₹49–₹99/mo ad-free tier makes unit economics strongly positive.

---

## 6. Critical Engineering & Legal Checklist

### Content, Copyright & Visual Rights
- **Original synthesis only:** Never copy verbatim publisher paragraphs. Generate original concise summaries and broadcast scripts strictly from facts across multiple sources.
- **Clear attribution:** Every slide must show the source publisher name and link directly to the original article.
- **Visual safety:** Do **not** scrape copyrighted news photos from publisher sites. Use:
  - Procedural editorial SVG/canvas artwork (like this prototype),
  - Properly licensed stock photography (Unsplash/Pexels/Getty API), or
  - Branded headline cards / generated abstract illustrations.
- **Fact-check guardrails:** Keep LLM temperature low (`0.2`), require source-grounding citations inside the pipeline prompt, and run a 60-second human spot-check queue for the first 30 days.

### Hindi / Indian English Voice Quality
- **Separate script from display copy:** Display headlines should be punchy and scannable; TTS scripts should spell out awkward abbreviations (`RBI` -> `R.B.I.` or `आरबीआई`), format currency naturally (`₹1.4 लाख करोड़`), and avoid heavy Sanskritized Hindi that sounds stiff on audio.
- **Pronunciation glossary (SSML):** Maintain a small dictionary mapping Indian cities, ministries, sports players, and tech acronyms to phonetic hints for both Azure SSML (`<phoneme>`) and Sarvam prompts.
- **Loudness normalization:** Normalize every generated clip to `-16 LUFS` so users never scramble for the volume button between stories.

### True Background Audio & Mobile Lock-Screen
- **Use `navigator.mediaSession`** (implemented in this prototype): populates lock-screen title, category, artwork, and binds Bluetooth/headphone `Play`, `Pause`, `Next`, `Previous` buttons.
- **Important PWA caveat:** Browser `speechSynthesis` pauses on many mobile browsers when the screen locks. In production, streaming **real pre-generated `<audio>` MP3/Opus files** fixes this completely and works seamlessly in the background.
- **Gapless preloading:** While Story `N` is playing, preload Story `N+1`'s audio file (and the alternate language track on Wi-Fi) so transitions and `EN ↔ हिन्दी` toggles feel instantaneous.
- **Screen Wake Lock:** Use `navigator.wakeLock` only as an opt-in toggle ("Keep Screen On") for desk/kitchen display mode.

---

## 7. 4-Week MVP Roadmap

| Week | Deliverable | Success Metric |
| :--- | :--- | :--- |
| **Week 1** | Automated RSS ingestion + dedup + LLM bilingual script generator writing `edition.json` twice daily | 25 clean, balanced stories with zero duplicates |
| **Week 2** | Neural TTS pipeline (Sarvam / Azure) + FFmpeg `-16 LUFS` Opus upload to Cloudflare R2 + sentence timings | < 5 min build time, natural Hindi & EN pronunciation |
| **Week 3** | Connect this web prototype UI to real R2 audio streams, add push notifications ("Morning Brief is ready"), deploy PWA | 1-tap play latency < 1.2s on 4G |
| **Week 4** | Beta test with 50–100 commuters/students, track drop-off by story rank, tune pacing & Top 10 vs. Top 25 mix | > 40% D7 retention, > 60% completion on Top 10 mode |
