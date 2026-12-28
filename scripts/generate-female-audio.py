"""Generate 50 female Indian neural voice MP3s for Brief25 using edge-tts.

Voices (female-only policy):
  - English (en): en-IN-NeerjaNeural
  - Hindi   (hi): hi-IN-SwaraNeural

Usage:
  python scripts/generate-female-audio.py
  python scripts/generate-female-audio.py --limit 3
  python scripts/generate-female-audio.py --force
"""

from __future__ import annotations

import argparse
import asyncio
import json
import re
import shutil
import sys
from pathlib import Path

try:
    import edge_tts
except ImportError:
    print("ERROR: edge-tts is not installed. Run: python -m pip install edge-tts", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parent.parent
EDITION_PATH = ROOT / "data" / "edition.json"
CURATED_PATH = ROOT / "data" / "edition.curated.json"
AUDIO_DIR = ROOT / "public" / "audio"

VOICES = {
    "en": "en-IN-NeerjaNeural",
    "hi": "hi-IN-SwaraNeural",
}

MIN_VALID_BYTES = 10 * 1024  # 10 KB

MEDIA_TAG_RE = re.compile(r"[\[(]\s*(?:watch|video|photos?|pics?|live|audio|full list|explained)\s*[\])]", re.IGNORECASE)
URL_RE = re.compile(r"https?://\S+", re.IGNORECASE)
BAR_RE = re.compile(r"\s*[|¦│]+\s*")
NOISE_SYMBOL_RE = re.compile(r"[•▪▸►↗*_~^#]+")
MULTI_PUNCT_RE = re.compile(r"([,;:.])\s*[,;:.]+")
MULTI_SPACE_RE = re.compile(r"\s{2,}")


def sanitize_for_tts(text: str, lang: str) -> str:
    """Clean symbols and RSS noise so TTS never reads 'vertical bar', URLs, or media tags."""
    cleaned = str(text or "").strip()
    if not cleaned:
        return ""
    cleaned = URL_RE.sub("", cleaned)
    cleaned = MEDIA_TAG_RE.sub("", cleaned)
    cleaned = BAR_RE.sub(", ", cleaned)
    cleaned = NOISE_SYMBOL_RE.sub(" ", cleaned)
    conj = " और " if lang == "hi" else " and "
    cleaned = cleaned.replace("&", conj)
    cleaned = MULTI_PUNCT_RE.sub(r"\1 ", cleaned)
    cleaned = re.sub(r"\s+([,.!?।;:])", r"\1", cleaned)
    cleaned = MULTI_SPACE_RE.sub(" ", cleaned).strip(" ,;-")
    return cleaned


async def synthesize_one(
    sem: asyncio.Semaphore,
    story_id: int,
    lang: str,
    text: str,
    out_path: Path,
    force: bool,
) -> tuple[int, str, str, int, bool, list[list] | None]:
    """Return (story_id, lang, audio_url, size_bytes, skipped, word_timings)."""
    audio_url = f"/audio/{out_path.name}"
    if not force and out_path.exists() and out_path.stat().st_size > MIN_VALID_BYTES:
        return (story_id, lang, audio_url, out_path.stat().st_size, True, None)

    voice = VOICES[lang]
    tmp_path = out_path.with_suffix(".mp3.tmp")
    async with sem:
        last_err: Exception | None = None
        for attempt in range(1, 5):
            try:
                spoken_text = sanitize_for_tts(text, lang) or text.strip()
                communicate = edge_tts.Communicate(
                    text=spoken_text,
                    voice=voice,
                    boundary="WordBoundary",
                )
                word_timings: list[list] = []
                with tmp_path.open("wb") as fh:
                    async for chunk in communicate.stream():
                        ctype = chunk.get("type")
                        if ctype == "audio":
                            fh.write(chunk["data"])
                        elif ctype == "WordBoundary":
                            offset = chunk.get("offset", 0)
                            duration = chunk.get("duration", 0)
                            wtext = str(chunk.get("text", "")).strip()
                            if wtext:
                                start_ms = round(offset / 10000)
                                end_ms = round((offset + duration) / 10000)
                                word_timings.append([start_ms, end_ms, wtext])
                size = tmp_path.stat().st_size if tmp_path.exists() else 0
                if size <= MIN_VALID_BYTES:
                    raise RuntimeError(f"Generated MP3 too small ({size} bytes)")
                tmp_path.replace(out_path)
                return (story_id, lang, audio_url, size, False, word_timings)
            except Exception as exc:
                last_err = exc
                if tmp_path.exists():
                    tmp_path.unlink(missing_ok=True)
                if attempt < 4:
                    await asyncio.sleep(2.0 * attempt)
        raise RuntimeError(f"Failed story {story_id:02d} ({lang}): {last_err}")


async def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Brief25 female neural MP3s.")
    parser.add_argument("--limit", type=int, default=0, help="Only process first N stories (0 = all).")
    parser.add_argument("--force", action="store_true", help="Regenerate even if valid MP3 already exists.")
    parser.add_argument("--concurrency", type=int, default=5, help="Max concurrent TTS requests.")
    parser.add_argument("--no-curated", action="store_true", help="Do not overwrite data/edition.curated.json.")
    args = parser.parse_args()

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    edition = json.loads(EDITION_PATH.read_text(encoding="utf-8"))
    stories = edition.get("stories", [])
    if args.limit > 0:
        stories = stories[: args.limit]

    sem = asyncio.Semaphore(max(1, args.concurrency))
    tasks = []
    for story in stories:
        sid = int(story["id"])
        for lang in ("en", "hi"):
            copy = story.get(lang, {})
            script = (copy.get("script") or copy.get("summary") or copy.get("headline") or "").strip()
            if not script:
                continue
            out_path = AUDIO_DIR / f"story-{sid:02d}-{lang}.mp3"
            tasks.append(synthesize_one(sem, sid, lang, script, out_path, args.force))

    print(f"Generating {len(tasks)} female neural audio tracks (en-IN-NeerjaNeural / hi-IN-SwaraNeural)...")
    results = await asyncio.gather(*tasks)

    url_map: dict[tuple[int, str], str] = {}
    timings_map: dict[tuple[int, str], list[list]] = {}
    generated = 0
    skipped = 0
    total_bytes = 0
    total_words = 0
    for sid, lang, audio_url, size, was_skipped, word_timings in sorted(results):
        url_map[(sid, lang)] = audio_url
        if word_timings:
            timings_map[(sid, lang)] = word_timings
            total_words += len(word_timings)
        total_bytes += size
        if was_skipped:
            skipped += 1
        else:
            generated += 1
        status = "SKIP" if was_skipped else "OK"
        wcount = len(word_timings) if word_timings else 0
        print(f"  [{status}] story-{sid:02d}-{lang}.mp3 ({size / 1024:.1f} KB, {wcount} words)")

    for story in edition.get("stories", []):
        sid = int(story["id"])
        for lang in ("en", "hi"):
            key = (sid, lang)
            if key in url_map and isinstance(story.get(lang), dict):
                story[lang]["audioUrl"] = url_map[key]
                if key in timings_map:
                    story[lang]["wordTimings"] = timings_map[key]

    serialized = json.dumps(edition, ensure_ascii=False, indent=2) + "\n"
    EDITION_PATH.write_text(serialized, encoding="utf-8")
    if args.no_curated:
        print(
            f"DONE: generated={generated}, skipped={skipped}, total={len(results)}, "
            f"size={total_bytes / (1024 * 1024):.2f} MB, words={total_words}"
        )
        print(f"Updated {EDITION_PATH} (curated backup untouched)")
        return

    shutil.copyfile(EDITION_PATH, CURATED_PATH)

    print(
        f"DONE: generated={generated}, skipped={skipped}, total={len(results)}, "
        f"size={total_bytes / (1024 * 1024):.2f} MB, words={total_words}"
    )
    print(f"Updated {EDITION_PATH} and {CURATED_PATH}")


if __name__ == "__main__":
    asyncio.run(main())
