#!/usr/bin/env python3
"""
Brief25 Local Voice Cloner Worker (Coqui XTTS-v2)

Modes:
  python clone_tts.py --check
      Prints JSON status {"ok": true, "device": "cuda"|"cpu", "python": "..."}

  python clone_tts.py --batch <jobs.json>
      Reads {"samplePath": "...", "jobs": [{"storyId": 1, "lang": "en", "text": "...", "outPath": "..."}]}
      Loads XTTS-v2 once, synthesizes each job sentence-by-sentence in the cloned voice,
      stitches sentences with a subtle 180ms pause, writes WAV files, and emits JSON lines to stdout.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

SAMPLE_RATE = 24000
PAUSE_MS = 180


def emit(payload: dict) -> None:
    print(json.dumps(payload, ensure_ascii=False), flush=True)


def split_sentences(text: str) -> list[str]:
    cleaned = str(text or "").strip()
    if not cleaned:
        return []
    # Preserve decimals (e.g. 3.2) and split on Latin endings + Devanagari danda (।)
    parts = re.findall(r"(?:[^.!?।]|\.(?=\d))+[.!?।]*", cleaned)
    return [p.strip() for p in parts if p.strip()] or [cleaned]


def check_environment() -> int:
    try:
        import torch  # noqa: F401
        from TTS.api import TTS  # noqa: F401

        device = "cuda" if torch.cuda.is_available() else "cpu"
        emit(
            {
                "ok": True,
                "device": device,
                "python": sys.version.split()[0],
                "model": "xtts_v2",
            }
        )
    except Exception as exc:
        emit({"ok": False, "error": str(exc), "python": sys.version.split()[0]})
    return 0


def run_batch(jobs_file: str) -> int:
    os.environ.setdefault("COQUI_TOS_AGREED", "1")
    jobs_path = Path(jobs_file)
    if not jobs_path.is_file():
        emit({"event": "fatal", "error": f"Batch job file not found: {jobs_file}"})
        return 1

    payload = json.loads(jobs_path.read_text(encoding="utf-8"))
    sample_path = Path(payload.get("samplePath", ""))
    jobs = payload.get("jobs", [])

    if not sample_path.is_file():
        emit({"event": "fatal", "error": f"Voice sample not found: {sample_path}"})
        return 1

    if not jobs:
        emit({"event": "done", "completed": 0, "errors": 0})
        return 0

    try:
        import numpy as np
        import soundfile as sf
        import torch
        from TTS.api import TTS
    except Exception as exc:
        emit({"event": "fatal", "error": f"XTTS-v2 dependencies missing: {exc}"})
        return 1

    device = "cuda" if torch.cuda.is_available() else "cpu"
    emit({"event": "loading", "device": device, "total": len(jobs)})

    try:
        tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2").to(device)
    except Exception as exc:
        emit({"event": "fatal", "error": f"Failed to load XTTS-v2 model: {exc}"})
        return 1

    pause_samples = np.zeros(int(SAMPLE_RATE * (PAUSE_MS / 1000.0)), dtype=np.float32)
    completed = 0
    errors = 0

    for job in jobs:
        story_id = job.get("storyId")
        lang = job.get("lang", "en")
        text = str(job.get("text", "")).strip()
        out_path = Path(job.get("outPath", ""))

        emit({"event": "story_start", "storyId": story_id, "lang": lang})

        try:
            sentences = split_sentences(text)
            if not sentences:
                raise ValueError("Empty script text")

            chunks = []
            for idx, sentence in enumerate(sentences):
                wav = tts.tts(
                    text=sentence,
                    speaker_wav=str(sample_path),
                    language=lang,
                )
                arr = np.asarray(wav, dtype=np.float32)
                if arr.ndim > 1:
                    arr = arr.mean(axis=1)
                chunks.append(arr)
                if idx < len(sentences) - 1:
                    chunks.append(pause_samples)

            combined = np.concatenate(chunks)
            peak = float(np.max(np.abs(combined))) if combined.size else 0.0
            if peak > 0.01:
                combined = (combined / peak) * 0.92

            out_path.parent.mkdir(parents=True, exist_ok=True)
            sf.write(str(out_path), combined, SAMPLE_RATE, subtype="PCM_16")
            completed += 1
            emit(
                {
                    "event": "story_done",
                    "storyId": story_id,
                    "lang": lang,
                    "outPath": str(out_path),
                    "bytes": out_path.stat().st_size,
                }
            )
        except Exception as exc:
            errors += 1
            emit(
                {
                    "event": "story_error",
                    "storyId": story_id,
                    "lang": lang,
                    "error": str(exc),
                }
            )

    emit({"event": "done", "completed": completed, "errors": errors})
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Brief25 Local XTTS-v2 Voice Cloner")
    parser.add_argument("--check", action="store_true", help="Check if XTTS-v2 dependencies are ready")
    parser.add_argument("--batch", type=str, help="Path to JSON batch jobs file")
    args = parser.parse_args()

    if args.check:
        return check_environment()
    if args.batch:
        return run_batch(args.batch)

    parser.print_help()
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
