/**
 * Brief25 Daily Edition Refresh Script (zero external npm deps).
 *
 * Fetches top India news from Google News India RSS, classifies categories,
 * enriches bilingual English & Hindi scripts using:
 *   - Mode A: Gemini API (gemini-2.5-flash -> gemini-2.0-flash) when GEMINI_API_KEY is set
 *   - Mode B: Zero-key fallback (clean RSS copy + Google Translate public endpoint)
 *
 * Usage:
 *   node scripts/refresh-daily-edition.mjs
 *   node scripts/refresh-daily-edition.mjs --dry-run --limit 3
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const EDITION_PATH = path.join(ROOT, 'data', 'edition.json');

const RSS_URL = 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en';
const CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const BATCH_SEP = '\n|||\n';
const VALID_CATEGORIES = ['india', 'economy', 'tech', 'world', 'sports', 'science', 'culture'];

function hasDevanagari(str = '') {
  return /[\u0900-\u097F]/.test(String(str));
}

function recordProviderError(stats, provider, err) {
  if (!stats.errors[provider]) {
    stats.errors[provider] = String(err?.message || err);
  }
}

const CATEGORY_LABELS = {
  india: { en: 'India', hi: 'भारत' },
  economy: { en: 'Economy', hi: 'अर्थव्यवस्था' },
  tech: { en: 'Tech', hi: 'टेक' },
  world: { en: 'World', hi: 'विश्व' },
  sports: { en: 'Sports', hi: 'खेल' },
  science: { en: 'Science', hi: 'विज्ञान' },
  culture: { en: 'Culture', hi: 'संस्कृति' }
};

const PALETTES = {
  india: ['#1E293B', '#0F172A', '#F59E0B'],
  economy: ['#0F2A2E', '#0B1720', '#14B8A6'],
  tech: ['#172554', '#0F172A', '#38BDF8'],
  world: ['#1F2937', '#0B1120', '#A78BFA'],
  sports: ['#14281D', '#0A1610', '#4ADE80'],
  science: ['#1E1B4B', '#0B1026', '#818CF8'],
  culture: ['#3B1D2E', '#140C17', '#FB7185']
};

const MOTIFS = {
  india: 'tricolor-wave',
  economy: 'market-bars',
  tech: 'neural-grid',
  world: 'globe-arcs',
  sports: 'stadium-rings',
  science: 'orbital-stars',
  culture: 'editorial-stripes'
};

const CATEGORY_IMAGES = {
  india: ['/images/story-14.jpg', '/images/story-19.jpg', '/images/story-22.jpg'],
  economy: ['/images/story-15.jpg', '/images/story-20.jpg'],
  tech: ['/images/story-08.jpg', '/images/story-13.jpg'],
  world: ['/images/story-18.jpg', '/images/story-21.jpg'],
  sports: ['/images/story-05.jpg'],
  science: ['/images/story-06.jpg'],
  culture: ['/images/story-07.jpg']
};

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HI_MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

function parseArgs(argv) {
  let dryRun = false;
  let limit = 25;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--limit') {
      const n = Number(argv[i + 1]);
      if (Number.isFinite(n) && n > 0) {
        limit = Math.min(25, Math.floor(n));
        i += 1;
      }
    }
  }
  return { dryRun, limit };
}

function getIstMeta(now = new Date()) {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const yyyy = ist.getUTCFullYear();
  const mm = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(ist.getUTCDate()).padStart(2, '0');
  const hh = String(ist.getUTCHours()).padStart(2, '0');
  const mi = String(ist.getUTCMinutes()).padStart(2, '0');
  const ss = String(ist.getUTCSeconds()).padStart(2, '0');
  const monthIdx = ist.getUTCMonth();
  const dayNum = ist.getUTCDate();

  return {
    editionId: `${yyyy}-${mm}-${dd}-morning`,
    date: `${yyyy}-${mm}-${dd}`,
    updatedAt: `${yyyy}-${mm}-${dd}T${hh}:${mi}:${ss}+05:30`,
    editionLabel: {
      en: `Morning Edition • ${dayNum} ${EN_MONTHS[monthIdx]}`,
      hi: `सुबह का संस्करण • ${dayNum} ${HI_MONTHS[monthIdx]}`
    }
  };
}

function decodeHtmlEntities(input = '') {
  return String(input)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .trim();
}

function stripTags(html = '') {
  return decodeHtmlEntities(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? decodeHtmlEntities(match[1]) : '';
}

function extractRssImage(block) {
  const match = block.match(/<(?:media:content|media:thumbnail|enclosure)\b[^>]*\burl=["']([^"']+)["']/i);
  if (match && /^https?:\/\//i.test(match[1])) {
    return decodeHtmlEntities(match[1]);
  }
  return '';
}

const TRAILING_NOISE_RE = /\s*(?:[|¦│]|-\s*)\s*(?:as it happened|live updates?|live blog|live|watch(?: now| video)?|videos?|photos?|pictures?|in pics?|full list|full text|highlights|explained|top updates?|latest news|read more|here'?s what we know|news live)\s*$/i;
const MEDIA_TAG_RE = /[\[(]\s*(?:watch|video|photos?|pics?|live|audio|full list|explained)\s*[\])]/gi;

function cleanHeadlineText(raw = '') {
  let text = String(raw || '').trim();
  if (!text) return '';
  text = text.replace(MEDIA_TAG_RE, ' ');
  for (let i = 0; i < 2; i += 1) {
    text = text.replace(TRAILING_NOISE_RE, '').trim();
  }
  text = text
    .replace(/\s*[|¦│]+\s*/g, ': ')
    .replace(/\s*:\s*:\s*/g, ': ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s:|,-]+|[\s:|,-]+$/g, '');
  return text;
}

function cleanSpokenScript(text = '', lang = 'en') {
  return String(text || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(MEDIA_TAG_RE, ' ')
    .replace(/\s*[|¦│]+\s*/g, ', ')
    .replace(/[•▪▸►↗*_~^#]+/g, ' ')
    .replace(/&/g, lang === 'hi' ? ' और ' : ' and ')
    .replace(/([,;:.])\s*[,;:.]+/g, '$1 ')
    .replace(/\s+([,.!?।;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,;-]+|[\s,;-]+$/g, '');
}

function splitHeadlineAndSource(rawTitle, rawSource) {
  const cleaned = stripTags(rawTitle);
  const parts = cleaned.split(' - ');
  if (parts.length > 1) {
    const sourceFromTitle = parts.pop().trim();
    const rawHead = parts.join(' - ').trim();
    return {
      headline: cleanHeadlineText(rawHead) || cleanHeadlineText(cleaned),
      sourceName: stripTags(rawSource) || sourceFromTitle || 'Google News India'
    };
  }
  return {
    headline: cleanHeadlineText(cleaned),
    sourceName: stripTags(rawSource) || 'Google News India'
  };
}

function formatPublishedAgo(pubDateStr, nowMs = Date.now()) {
  const parsed = Date.parse(pubDateStr || '');
  if (!Number.isFinite(parsed)) {
    return { en: 'Today', hi: 'आज' };
  }
  const diffMin = Math.max(1, Math.round((nowMs - parsed) / 60000));
  if (diffMin < 60) {
    return { en: `${diffMin}m ago`, hi: `${diffMin} मिनट पहले` };
  }
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) {
    return { en: `${diffHr}h ago`, hi: `${diffHr} घंटे पहले` };
  }
  const diffDays = Math.round(diffHr / 24);
  if (diffDays === 1) {
    return { en: '1d ago', hi: '1 दिन पहले' };
  }
  return { en: `${diffDays}d ago`, hi: `${diffDays} दिन पहले` };
}

function classifyCategory(title = '', extra = '') {
  const lower = `${title} ${extra}`.toLowerCase();
  if (/\b(sensex|nifty|rbi|rupee|gdp|market|stock|shares|bank|export|inflation|budget|economy|tax|ipo|trade|tariff|gst|sebi|mutual fund)\b/.test(lower)) {
    return 'economy';
  }
  if (/\b(ai|artificial intelligence|chip|semiconductor|app|google|apple|microsoft|openai|meta|startup|cyber|tech|5g|cloud|phone|smartphone|software|laptop)\b/.test(lower)) {
    return 'tech';
  }
  if (/\b(cricket|ipl|bcci|kohli|rohit|bumrah|hockey|olympic|badminton|football|fifa|chess|match|test|odi|t20|cup|medal|tennis|wrestling|athlete)\b/.test(lower)) {
    return 'sports';
  }
  if (/\b(isro|nasa|space|satellite|climate|research|science|rocket|moon|mars|solar|quantum|genome|weather|scientist|discovery|vaccine)\b/.test(lower)) {
    return 'science';
  }
  if (/\b(film|cinema|bollywood|movie|festival|music|book|art|heritage|award|culture|actor|actress|temple|concert|theatre|oscar)\b/.test(lower)) {
    return 'culture';
  }
  if (/\b(us|usa|trump|biden|china|uk|britain|europe|russia|ukraine|un|g20|global|japan|israel|iran|gaza|pakistan|bangladesh|world|summit|nato|who)\b/.test(lower)) {
    return 'world';
  }
  return 'india';
}

function estimateDurationSec(script = '') {
  const words = String(script).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(16, Math.min(45, Math.round(words / 2.4)));
}

function pickLocalImage(categoryKey, catCounts) {
  const pool = CATEGORY_IMAGES[categoryKey] || CATEGORY_IMAGES.india;
  const idx = catCounts[categoryKey] || 0;
  catCounts[categoryKey] = idx + 1;
  return pool[idx % pool.length];
}

function normalizeHeadlineKey(text = '') {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function extractRelatedItems(rawDescription, headline, sourceName) {
  const raw = String(rawDescription || '');
  const liMatches = [...raw.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)];
  const normMain = normalizeHeadlineKey(headline);
  const related = [];

  for (const m of liMatches) {
    const liHtml = m[1];
    const anchorMatch = liHtml.match(/<a[^>]*>([\s\S]*?)<\/a>/i);
    const fontMatch = liHtml.match(/<font[^>]*>([\s\S]*?)<\/font>/i);
    const relHead = cleanHeadlineText(anchorMatch ? stripTags(anchorMatch[1]) : stripTags(liHtml));
    const relSrc = fontMatch ? stripTags(fontMatch[1]) : '';
    const normRel = normalizeHeadlineKey(relHead);
    if (!normRel || normRel === normMain || normRel.includes(normMain) || normMain.includes(normRel)) {
      continue;
    }
    related.push(relHead);
    if (related.length >= 2) break;
  }

  return related;
}

function extractContextSnippet(rawDescription, headline, sourceName) {
  const raw = String(rawDescription || '');
  // Google News RSS puts an <ol>/<li> list of duplicate/related headlines in description
  if (/<li\b/i.test(raw) || /<a\b/i.test(raw)) {
    return '';
  }
  const stripped = stripTags(raw);
  if (!stripped) return '';
  const normDesc = normalizeHeadlineKey(stripped);
  const normHead = normalizeHeadlineKey(headline);
  const normSrc = normalizeHeadlineKey(sourceName);
  const withoutHead = normDesc.replace(normHead, '').replace(normSrc, '').trim();
  if (withoutHead.length < 24) return '';
  return stripped.length > 200 ? `${stripped.slice(0, 197).trim()}…` : stripped;
}

async function fetchRssItems(limit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(RSS_URL, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Brief25Bot/1.0 (+https://sabhishek78.github.io/brief25/)' }
    });
    if (!res.ok) throw new Error(`RSS HTTP ${res.status}`);
    const xml = await res.text();
    const rawItems = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];

    const seen = new Set();
    const parsed = [];
    for (const match of rawItems) {
      const block = match[1];
      const rawTitle = extractTag(block, 'title');
      if (!rawTitle) continue;
      const rawSource = extractTag(block, 'source');
      const link = extractTag(block, 'link') || 'https://news.google.com/';
      const pubDate = extractTag(block, 'pubDate');
      const rawDesc = extractTag(block, 'description');
      const rssImage = extractRssImage(block);
      const { headline, sourceName } = splitHeadlineAndSource(rawTitle, rawSource);

      const dedupeKey = normalizeHeadlineKey(headline);
      if (!dedupeKey || seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const snippet = extractContextSnippet(rawDesc, headline, sourceName);
      const relatedItems = extractRelatedItems(rawDesc, headline, sourceName);
      parsed.push({
        id: parsed.length + 1,
        headline,
        sourceName,
        url: link.startsWith('http') ? link : 'https://news.google.com/',
        pubDate,
        snippet,
        relatedItems,
        rssImage
      });
      if (parsed.length >= limit) break;
    }
    return parsed;
  } finally {
    clearTimeout(timeout);
  }
}

function parseBatchOutput(joined, expectedLen) {
  const parts = String(joined || '').split(/\s*\|\|\|\s*/).map((s) => s.trim());
  if (parts.length !== expectedLen) return null;
  if (parts.some((p) => !p || !hasDevanagari(p))) return null;
  return parts;
}

async function translateBatchGtx(fields, stats) {
  const query = fields.join(BATCH_SEP);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=hi&dt=t&q=${encodeURIComponent(query)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': CHROME_UA }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data?.[0])) throw new Error('Unexpected payload');
    const joined = data[0].map((part) => (Array.isArray(part) ? part[0] || '' : '')).join('');
    const parsed = parseBatchOutput(joined, fields.length);
    if (!parsed) throw new Error('Batch split mismatch or missing Devanagari');
    return parsed;
  } catch (err) {
    recordProviderError(stats, 'gtx', err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function translateBatchClients5(fields, stats) {
  const query = fields.join(BATCH_SEP);
  const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=hi&q=${encodeURIComponent(query)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': CHROME_UA }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const joined = Array.isArray(data)
      ? (Array.isArray(data[0]) ? data[0][0] : data[0])
      : '';
    const parsed = parseBatchOutput(joined, fields.length);
    if (!parsed) throw new Error('Batch split mismatch or missing Devanagari');
    return parsed;
  } catch (err) {
    recordProviderError(stats, 'clients5', err);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function translateFieldMyMemory(text, stats) {
  const trimmed = String(text || '').trim().slice(0, 460);
  if (!trimmed) return '';
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=en|hi&de=brief25@users.noreply.github.com`;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': CHROME_UA }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const out = String(data?.responseData?.translatedText || '').trim();
      if (!out || /MYMEMORY WARNING|PLEASE SELECT TWO DISTINCT LANGUAGES/i.test(out)) {
        throw new Error('Provider warning or empty text');
      }
      if (!hasDevanagari(out)) {
        throw new Error('Missing Devanagari');
      }
      return out;
    } catch (err) {
      if (attempt === 2) {
        recordProviderError(stats, 'mymemory', err);
      } else {
        await new Promise((r) => setTimeout(r, 500));
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  return '';
}

function ensureDanda(text = '') {
  const t = String(text || '').trim();
  if (!t) return '';
  return /[।.!?]$/.test(t) ? t : `${t}।`;
}

async function runWithConcurrency(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await fn(items[idx], idx);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function buildEnglishCopy(item) {
  const cleanHead = cleanHeadlineText(item.headline).replace(/[.!?]+$/, '').trim();
  const hasSnippet = Boolean(item.snippet);
  const related = (Array.isArray(item.relatedItems) ? item.relatedItems : [])
    .map((r) => cleanHeadlineText(r).replace(/[.!?]+$/, '').trim())
    .filter(Boolean);

  const summary = hasSnippet
    ? item.snippet
    : related.length > 0
      ? `Reported by ${item.sourceName}. Also developing: ${related[0]}.`
      : `Top story reported by ${item.sourceName} in today's India news briefing.`;

  const script = cleanSpokenScript(
    hasSnippet
      ? `${cleanHead}. ${item.snippet} Reported by ${item.sourceName}.`
      : related.length > 0
        ? `${cleanHead}. Reported by ${item.sourceName}. In related coverage, ${related[0]}.`
        : `${cleanHead}. Reported by ${item.sourceName}.`,
    'en'
  );

  const bullet2 = hasSnippet
    ? item.snippet
    : related[0]
      ? `Related: ${related[0]}.`
      : `Published by ${item.sourceName} in today's top headlines.`;
  const bullet3 = related[1]
    ? `Follow-up: ${related[1]}.`
    : `Read full coverage and updates directly on ${item.sourceName}.`;

  const bullets = [`${cleanHead}.`, bullet2, bullet3];
  return { headline: cleanHead, summary, script, bullets };
}

async function enrichZeroKeyItem(item, stats) {
  const categoryKey = classifyCategory(item.headline, item.snippet);
  const en = buildEnglishCopy(item);
  const fields = [en.headline, en.summary, en.script, en.bullets[1], en.bullets[2]];

  let translated = await translateBatchGtx(fields, stats);
  if (translated) {
    stats.gtx += 1;
  } else {
    translated = await translateBatchClients5(fields, stats);
    if (translated) {
      stats.clients5 += 1;
    } else {
      const mmResults = [];
      for (const f of fields) {
        mmResults.push(await translateFieldMyMemory(f, stats));
      }
      if (mmResults.some((r) => hasDevanagari(r))) {
        stats.mymemory += 1;
        translated = mmResults;
      } else {
        stats.fallback += 1;
        translated = ['', '', '', '', ''];
      }
    }
  }

  const [hiHead, hiSummary, hiScript, hiBullet1, hiBullet2] = translated;
  const fallbackHead = `${item.headline} (${item.sourceName})`;
  const hi = {
    headline: hiHead || fallbackHead,
    summary: hiSummary || `${item.sourceName} की प्रमुख खबर। विस्तृत जानकारी के लिए मूल रिपोर्ट देखें।`,
    script: hiScript || `${item.headline}। ${item.sourceName} के अनुसार पूरी रिपोर्ट इस कार्ड पर उपलब्ध है।`,
    bullets: [
      hiHead ? ensureDanda(hiHead) : `${item.headline}।`,
      hiBullet1 || `यह रिपोर्ट ${item.sourceName} द्वारा प्रकाशित की गई है।`,
      hiBullet2 || `पूरी जानकारी के लिए ${item.sourceName} का मूल लिंक खोलें।`
    ]
  };

  return {
    id: item.id,
    categoryKey,
    en,
    hi
  };
}

function isValidEnrichedStory(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (!VALID_CATEGORIES.includes(obj.categoryKey)) return false;
  for (const lang of ['en', 'hi']) {
    const c = obj[lang];
    if (!c || typeof c !== 'object') return false;
    if (!String(c.headline || '').trim()) return false;
    if (!String(c.summary || '').trim()) return false;
    if (!String(c.script || '').trim()) return false;
    if (!Array.isArray(c.bullets) || c.bullets.length !== 3) return false;
    if (c.bullets.some((b) => !String(b || '').trim())) return false;
  }
  return true;
}

async function callGeminiBatch(apiKey, batch) {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  const payloadItems = batch.map((item) => ({
    id: item.id,
    headline: item.headline,
    source: item.sourceName,
    context: item.snippet || ''
  }));

  const prompt = `You are a bilingual Indian news anchor and editor for Brief25.
Convert the following news headlines into crisp English and natural Devanagari Hindi broadcast items.

Strict rules:
- Stay strictly factual to each headline, source, and context snippet. Do NOT invent numbers, quotes, dates, or outcomes.
- Return ONLY a valid JSON array with one object per input item, preserving each exact "id".
- "categoryKey" must be one of: ${VALID_CATEGORIES.join(', ')}.
- "summary": 1 crisp line (12-22 words).
- "script": 2-3 natural spoken broadcast sentences (35-55 words), great for audio TTS, mentioning the source naturally.
- "bullets": array of exactly 3 concise factual takeaway strings.
- "hi" must be written in clean, natural Devanagari Hindi (not transliterated Hinglish).

Schema for each object:
{
  "id": 1,
  "categoryKey": "india",
  "en": { "headline": "...", "summary": "...", "script": "...", "bullets": ["...", "...", "..."] },
  "hi": { "headline": "...", "summary": "...", "script": "...", "bullets": ["...", "...", "..."] }
}

Input items:
${JSON.stringify(payloadItems, null, 2)}`;

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3
          }
        })
      });
      if (res.status === 404 && model !== models[models.length - 1]) {
        continue;
      }
      if (!res.ok) {
        throw new Error(`Gemini ${model} HTTP ${res.status}`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('Gemini output was not a JSON array');
      return parsed;
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error('All Gemini models failed');
}

async function enrichWithGemini(apiKey, items) {
  const enrichedMap = new Map();
  const batchSize = 13;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const result = await callGeminiBatch(apiKey, batch);
    for (const entry of result) {
      const id = Number(entry?.id);
      if (Number.isFinite(id) && isValidEnrichedStory(entry)) {
        enrichedMap.set(id, {
          id,
          categoryKey: entry.categoryKey,
          en: {
            headline: String(entry.en.headline).trim(),
            summary: String(entry.en.summary).trim(),
            script: String(entry.en.script).trim(),
            bullets: entry.en.bullets.map((b) => String(b).trim())
          },
          hi: {
            headline: String(entry.hi.headline).trim(),
            summary: String(entry.hi.summary).trim(),
            script: String(entry.hi.script).trim(),
            bullets: entry.hi.bullets.map((b) => String(b).trim())
          }
        });
      }
    }
  }
  return enrichedMap;
}

async function main() {
  const { dryRun, limit } = parseArgs(process.argv.slice(2));
  const items = await fetchRssItems(limit);

  if (items.length < Math.min(10, limit)) {
    console.warn(`REFRESH_SKIPPED: Only ${items.length} RSS items fetched (need >= ${Math.min(10, limit)}). Leaving data/edition.json unchanged.`);
    process.exit(0);
  }

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  let mode = 'zero-key';
  let geminiMap = new Map();

  if (geminiKey) {
    try {
      geminiMap = await enrichWithGemini(geminiKey, items);
      if (geminiMap.size > 0) {
        mode = geminiMap.size === items.length ? 'gemini' : 'gemini+zero-key';
      }
    } catch (err) {
      console.warn(`Gemini enrichment failed (${err.message}); falling back to zero-key translation mode.`);
      geminiMap = new Map();
      mode = 'zero-key';
    }
  }

  const translateStats = { gtx: 0, clients5: 0, mymemory: 0, fallback: 0, errors: {} };
  const enrichedList = await runWithConcurrency(items, 2, async (item) => {
    if (geminiMap.has(item.id)) {
      return geminiMap.get(item.id);
    }
    const result = await enrichZeroKeyItem(item, translateStats);
    await new Promise((r) => setTimeout(r, 250));
    return result;
  });

  const enrichedById = new Map(enrichedList.map((e) => [e.id, e]));
  const catCounts = {};
  const meta = getIstMeta();
  const nowMs = Date.now();

  const stories = items.map((item) => {
    const enriched = enrichedById.get(item.id);
    const categoryKey = VALID_CATEGORIES.includes(enriched?.categoryKey) ? enriched.categoryKey : 'india';
    const fallbackImage = pickLocalImage(categoryKey, catCounts);

    const enClean = {
      headline: cleanHeadlineText(enriched.en.headline),
      summary: cleanSpokenScript(enriched.en.summary, 'en'),
      script: cleanSpokenScript(enriched.en.script, 'en'),
      bullets: enriched.en.bullets.map((b) => cleanSpokenScript(b, 'en'))
    };
    const hiClean = {
      headline: cleanHeadlineText(enriched.hi.headline),
      summary: cleanSpokenScript(enriched.hi.summary, 'hi'),
      script: cleanSpokenScript(enriched.hi.script, 'hi'),
      bullets: enriched.hi.bullets.map((b) => cleanSpokenScript(b, 'hi'))
    };

    return {
      id: item.id,
      categoryKey,
      category: CATEGORY_LABELS[categoryKey],
      publishedAgo: formatPublishedAgo(item.pubDate, nowMs),
      durationSec: estimateDurationSec(enClean.script),
      source: {
        name: item.sourceName,
        url: item.url
      },
      visual: {
        motif: MOTIFS[categoryKey],
        palette: PALETTES[categoryKey]
      },
      en: enClean,
      hi: hiClean,
      image: item.rssImage || fallbackImage,
      fallbackImage
    };
  });

  const edition = {
    editionId: meta.editionId,
    date: meta.date,
    editionLabel: meta.editionLabel,
    updatedAt: meta.updatedAt,
    stories
  };

  const devanagariCount = stories.filter((s) => hasDevanagari(s.hi.headline)).length;
  console.log(
    `TRANSLATE_STATS: gtx=${translateStats.gtx} clients5=${translateStats.clients5} ` +
    `mymemory=${translateStats.mymemory} fallback=${translateStats.fallback} devanagari=${devanagariCount}/${stories.length}`
  );
  if (Object.keys(translateStats.errors).length > 0) {
    console.log(`TRANSLATE_ERRORS: ${JSON.stringify(translateStats.errors)}`);
  }

  if (dryRun) {
    console.log(`REFRESH_OK: mode=${mode}, stories=${stories.length}, edition=${meta.editionId} (dry-run)`);
    console.log('--- SAMPLE STORY 1 ---');
    console.log(JSON.stringify(stories[0], null, 2));
    return;
  }

  await fs.writeFile(EDITION_PATH, JSON.stringify(edition, null, 2) + '\n', 'utf8');
  console.log(`REFRESH_OK: mode=${mode}, stories=${stories.length}, edition=${meta.editionId}`);
}

main().catch((err) => {
  console.error('REFRESH_FAILED:', err.message);
  process.exit(1);
});
