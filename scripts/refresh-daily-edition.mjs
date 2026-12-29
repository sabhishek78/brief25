/**
 * Brief25 Daily Edition Refresh Script (zero external npm deps).
 *
 * Fetches real top news from direct publisher RSS feeds (Livemint, NDTV, BBC News),
 * extracts concise article lead paragraphs for true 2-3 sentence newsroom summaries
 * (zero "Reported by ..." / "According to ..." filler), and enriches English & Hindi:
 *   - Mode A: Gemini API (gemini-2.5-flash -> gemini-2.0-flash) when GEMINI_API_KEY is set
 *   - Mode B: Zero-key fallback (3-provider translation: gtx -> clients5 -> MyMemory)
 *
 * Usage:
 *   node scripts/refresh-daily-edition.mjs
 *   node scripts/refresh-daily-edition.mjs --dry-run --limit 5
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const EDITION_PATH = path.join(ROOT, 'data', 'edition.json');

const BACKUP_RSS_URL = 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en';
const CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const BATCH_SEP = '\n|||\n';
const VALID_CATEGORIES = ['india', 'economy', 'tech', 'world', 'sports', 'science', 'culture'];

const CATEGORY_FEEDS = [
  { categoryKey: 'india', sourceName: 'Livemint', url: 'https://www.livemint.com/rss/news' },
  { categoryKey: 'india', sourceName: 'NDTV', url: 'https://feeds.feedburner.com/ndtvnews-india-news' },
  { categoryKey: 'india', sourceName: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml' },
  { categoryKey: 'economy', sourceName: 'Livemint', url: 'https://www.livemint.com/rss/markets' },
  { categoryKey: 'economy', sourceName: 'NDTV Profit', url: 'https://feeds.feedburner.com/ndtvprofit-latest' },
  { categoryKey: 'tech', sourceName: 'Livemint', url: 'https://www.livemint.com/rss/technology' },
  { categoryKey: 'tech', sourceName: 'Gadgets 360', url: 'https://feeds.feedburner.com/gadgets360-latest' },
  { categoryKey: 'tech', sourceName: 'BBC News', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
  { categoryKey: 'world', sourceName: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { categoryKey: 'world', sourceName: 'NDTV', url: 'https://feeds.feedburner.com/ndtvnews-world-news' },
  { categoryKey: 'sports', sourceName: 'NDTV Sports', url: 'https://feeds.feedburner.com/ndtvsports-latest' },
  { categoryKey: 'science', sourceName: 'Livemint', url: 'https://www.livemint.com/rss/science' },
  { categoryKey: 'science', sourceName: 'BBC News', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml' },
  { categoryKey: 'culture', sourceName: 'NDTV', url: 'https://feeds.feedburner.com/ndtvmovies-latest' }
];

const CATEGORY_QUOTAS = {
  india: 6,
  economy: 4,
  tech: 4,
  world: 4,
  sports: 3,
  science: 2,
  culture: 2
};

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

const TRAILING_NOISE_RE = /\s*(?:[|¦│]|-\s*)\s*(?:as it happened|live updates?|live blog|live|watch(?: now| video)?|videos?|photos?|pictures?|in pics?|full list|full text|highlights|explained|top updates?|latest news|read more|here'?s what we know|news live|to ndtv|to bbc|to cnn|outlook)\s*$/i;
const LEADING_NOISE_RE = /^(?:breaking\s+news|live\s+updates?|[^:]{2,36}\s+live\s+updates?|watch|video|explained|in\s+pics?|exclusive|opinion|analysis|update|share\s+buyback|stock\s+in\s+focus|dividend\s+alert|market\s+update|just\s+in|big\s+breaking|gold\s+and\s+silver\s+rate\s+live)\s*[:\-–—]\s*/i;
const WIRE_DATELINE_RE = /^[A-Z][A-Za-z\s.'-]{1,32},\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*20\d{2})?\s*(?:\((?:PTI|ANI|IANS|AFP|Reuters|AP|Bloomberg|UNI|HT|TOI)\))?\s*[:\-–—]?\s*/;
const WIRE_TAG_RE = /\s*\((?:PTI|ANI|IANS|AFP|Reuters|AP|UNI|Bloomberg)\)\s*/gi;
const LEADING_WIRE_RE = /^(?:PTI|ANI|IANS|Reuters|AFP|AP|UNI|Bloomberg)\s*[:\-–—]\s*/i;
const WEEKDAY_FILLER_RE = /\b(?:on|this|last)\s+(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)(?:\s+(?:morning|afternoon|evening|night))?\b,?\s*/gi;
const MONTH_DATE_PHRASE_RE = /\b(?:on|by|from|as\s+of|until|till|since)?\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?)(?:,?\s*20\d{2})?\b,?\s*/gi;
const CURRENT_YEAR_TAG_RE = /\b(?:in\s+)?(?:2025|2026|2027)\b/gi;

function stripDatesAndDatelines(raw = '') {
  let text = String(raw || '').trim();
  if (!text) return '';
  text = text.replace(WIRE_DATELINE_RE, '');
  text = text.replace(LEADING_WIRE_RE, '');
  text = text.replace(WIRE_TAG_RE, ' ');
  text = text.replace(WEEKDAY_FILLER_RE, ' ');
  text = text.replace(MONTH_DATE_PHRASE_RE, ' ');
  text = text.replace(CURRENT_YEAR_TAG_RE, ' ');
  text = text
    .replace(/\b(?:on|by|from|as of|until|till)\s+(?=[,.;:!?]|$)/gi, '')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\s*[,;:]+/g, '$1 ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,:;\-–—]+/, '')
    .trim();
  if (text && /^[a-z]/.test(text)) {
    text = text[0].toUpperCase() + text.slice(1);
  }
  return text;
}
const CLICKBAIT_TAIL_RE = /\s*(?:[:\-–—.]\s*)(?:check\s+(?:price|amount|date|details?|full\s+list|city[- ]?wise|eligibility|status|steps?|how|timings?|results?)\b.*|here'?s?\s+(?:all\s+you\s+need\s+to\s+know|the\s+real\s+reason\b.*|how\b.*|what\s+(?:we\s+know|you\s+need\s+to\s+know)\b.*|why\b.*)|do\s+you\s+own\b.*|should\s+you\s+buy\b.*|know\s+(?:all\s+details?|everything|more)\b.*|all\s+you\s+need\s+to\s+know.*|how\s+does\s+it\s+work\??|see\s+full\s+details.*|read\s+(?:here|more|full\s+story).*|full\s+list\s+here.*|step-by-step\s+guide.*|deadline\s+to\s+buy\b.*)$/i;
const JUNK_HEADLINE_RE = /\b(horoscope|rashifal|panchang|wordle|connections hint|today'?s top news|top news of the day|quiz of the day|crossword|sudoku|gold and silver rate live|silver rate live|gold rate today|check city[- ]?wise|birthday message|birthday wish(?:es)?|multibagger stock|do you own)\b/i;

function fixUnmatchedQuotes(text = '') {
  let out = String(text || '');
  const dqCount = (out.match(/"/g) || []).length;
  if (dqCount % 2 === 1) {
    out = out.replace(/"/g, '').trim();
  }
  return out;
}
const MEDIA_TAG_RE = /[\[(]\s*(?:watch|video|photos?|pics?|live|audio|full list|explained)\s*[\])]/gi;
const BAD_IMAGE_RE = /(?:logo|icon|avatar|author|placeholder|sprite|banner|badge|pixel|1x1|favicon|share[-_]?default|watermark|ad[-_]?img|scorecardresearch|doubleclick|googlesyndication|googletagmanager|google-analytics|facebook\.com\/tr|adservice|tracker|beacon|chartbeat|quantserve|\.svg(?:\?|$)|\.gif(?:\?|$))/i;
const BOILERPLATE_PARA_RE = /\b(cookie|subscribe|newsletter|follow us|download|copyright|sign in|mint premium|all rights reserved|advertisement|also read|read also|whatsapp|telegram|edgesuite|access denied|reference\s*#|click here|get live|breaking news alerts|turn on notifications|disclaimer|editorial note)\b/i;

const TITLE_CASE_LOWER_WORDS = new Set([
  'a', 'an', 'the', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'from', 'by', 'as',
  'after', 'before', 'over', 'under', 'into', 'onto', 'about', 'against', 'between',
  'through', 'during', 'without', 'within', 'along', 'across', 'behind', 'beyond',
  'and', 'or', 'but', 'nor', 'so', 'yet', 'if', 'than', 'that', 'this', 'these', 'those',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'has', 'have', 'had', 'do', 'does', 'did',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
  'why', 'how', 'what', 'when', 'where', 'who', 'whom', 'whose', 'which',
  'his', 'her', 'its', 'their', 'our', 'your', 'my', 'own', 'all', 'some', 'more', 'most',
  'much', 'many', 'few', 'no', 'not', 'amid', 'says', 'said', 'calls', 'called', 'gets', 'got',
  'sets', 'set', 'hits', 'hit', 'slams', 'vows', 'breaks', 'completes', 'claims', 'confirmed',
  'launched', 'launches', 'fought', 'demand', 'demands', 'light', 'up', 'out', 'off', 'down',
  'big', 'top', 'key', 'ahead', 'back', 'again', 'soon', 'still', 'just', 'now', 'also',
  'shows', 'finds', 'warns', 'urges', 'asks', 'sees', 'makes', 'takes', 'gives', 'keeps',
  'wants', 'needs', 'plans', 'eyes', 'faces', 'beats', 'wins', 'loses', 'joins', 'leaves',
  'returns', 'drops', 'rises', 'falls', 'jumps', 'cuts', 'hikes', 'bans', 'blocks', 'lists',
  'undergo', 'major', 'changes', 'fast', 'fastest', 'first', 'last', 'next', 'old', 'year',
  'years', 'day', 'days', 'month', 'months', 'hours', 'record', 'date', 'report', 'reports'
]);

const KNOWN_ACRONYMS = new Set([
  'AI', 'RBI', 'ISRO', 'US', 'USA', 'UK', 'UN', 'EU', 'PM', 'CM', 'IPL', 'BCCI', 'NASA',
  'GDP', 'GST', 'SEBI', 'AIFF', 'ISL', '5G', '4G', 'EV', 'UPI', 'IT', 'DRDO', 'WHO',
  'IMF', 'G20', 'G7', 'NATO', 'WTO', 'CEO', 'CFO', 'CTO', 'MP', 'MLA', 'SC', 'HC',
  'IIT', 'IIM', 'AIIMS', 'CBSE', 'NEET', 'JEE', 'IRCTC', 'SBI', 'HDFC', 'ICICI',
  'TCS', 'LIC', 'NSE', 'BSE', 'IPO', 'FII', 'DII', 'EMI', 'GDP', 'CPI', 'WPI', 'FPS',
  'ODI', 'T20', 'FIFA', 'ICC', 'BWF', 'WTC', 'PCB', 'OTT', 'TV', 'SMS', 'ATM', 'PIN',
  'PAN', 'LED', 'LCD', 'RAM', 'GPU', 'CPU', 'USB', 'GPS', 'NFC', 'COVID', 'DNA', 'RNA'
]);

function normalizeHeadlineCasing(text) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 6) return text;
  const alphaWords = words.filter((w) => /[A-Za-z]{2,}/.test(w));
  const capCount = alphaWords.filter((w) => /^[A-Z]/.test(w.replace(/^['"“‘(]+/, ''))).length;
  // Only soften aggressive Title Case headlines (> 65% capitalized words)
  if (alphaWords.length < 5 || capCount / alphaWords.length <= 0.65) return text;

  let afterBreak = true;
  return words.map((rawWord, idx) => {
    const match = rawWord.match(/^(['"“‘(\[]*)([A-Za-z0-9'’\-]+)([^A-Za-z0-9'’\-]*)$/);
    const keepCap = idx === 0 || afterBreak;
    const endsBreak = /[:.!?]$/.test(rawWord);
    afterBreak = endsBreak;
    if (!match) return rawWord;

    const [, prefix, core, suffix] = match;
    const upper = core.toUpperCase();
    // Preserve known acronyms & all-caps short tokens (e.g. ISRO, AI, 5G)
    if (KNOWN_ACRONYMS.has(upper) || (core === upper && /^[A-Z0-9]{2,5}$/.test(core))) {
      return rawWord;
    }
    if (keepCap) return rawWord;

    // Handle hyphenated words conservatively
    const lowerCore = core.toLowerCase();
    if (TITLE_CASE_LOWER_WORDS.has(lowerCore)) {
      return `${prefix}${lowerCore}${suffix}`;
    }
    return rawWord;
  }).join(' ');
}

function polishHeadline(raw = '') {
  let text = String(raw || '').trim();
  if (!text) return '';
  text = text.replace(MEDIA_TAG_RE, ' ');
  for (let i = 0; i < 2; i += 1) {
    text = text.replace(LEADING_NOISE_RE, '').trim();
    text = text.replace(TRAILING_NOISE_RE, '').trim();
  }
  text = text.replace(CLICKBAIT_TAIL_RE, '').trim();
  text = stripDatesAndDatelines(text);
  text = text
    .replace(/,\s*record\s+date\s+(?:tomorrow|soon|today|set)\b/gi, '')
    .replace(/,\s*(?:buy|sell|hold|buy\s+or\s+sell|should\s+you\s+buy\??|check\s+details?)\s*$/i, '')
    .replace(/\s+to\s+(?:NDTV|BBC|CNN|Reuters|ANI|PTI)\b/gi, '')
    .replace(/\s*[|¦│]+\s*/g, ': ')
    .replace(/\s*;\s*/g, ', ')
    .replace(/\s*:\s*:\s*/g, ': ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s:|,–—-]+|[\s:|,–—-]+$/g, '');
  text = fixUnmatchedQuotes(text);
  // Cap sprawling 3+ clause headlines cleanly without cutting mid-phrase
  if (text.length > 115) {
    const parts = text.split(/,\s+/);
    if (parts.length >= 3 && `${parts[0]}, ${parts[1]}`.length >= 52) {
      text = `${parts[0]}, ${parts[1]}`.trim();
    }
  }
  text = normalizeHeadlineCasing(text);
  // Ensure clean capitalization on the very first letter
  if (text && /^[a-z]/.test(text)) {
    text = text[0].toUpperCase() + text.slice(1);
  }
  return text;
}

function cleanHeadlineText(raw = '') {
  return polishHeadline(raw);
}

function upgradeImageToHd(url = '') {
  let u = String(url || '').trim();
  if (!/^https?:\/\//i.test(u)) return u;

  // Livemint serves full HD 1600x900 copies when replacing thumbnail dimensions
  if (/livemint\.com\/lm-img\//i.test(u)) {
    u = u.replace(/\/\d{2,4}x\d{2,4}\//i, '/1600x900/');
  }
  // BBC serves sharp 1024px copies instead of 240px/480px RSS thumbnails
  if (/ichef\.bbci\.co\.uk\//i.test(u)) {
    u = u
      .replace(/\/ace\/standard\/\d+\//i, '/ace/standard/1024/')
      .replace(/\/news\/\d+\//i, '/news/1024/');
  }
  return u;
}

function imageCanonicalKey(url = '') {
  const u = String(url || '').trim();
  if (!u) return '';
  if (u.startsWith('/images/')) return u;
  return u
    .split('?')[0]
    .replace(/\/\d{2,4}x\d{2,4}\//gi, '/')
    .replace(/\/ace\/(?:standard|branded_news)\/\d+\//gi, '/ace/')
    .replace(/\/news\/\d+\//gi, '/news/')
    .toLowerCase();
}

function isGoodEditorialImage(url = '') {
  const u = String(url || '').trim();
  if (!/^https?:\/\//i.test(u)) return false;
  if (BAD_IMAGE_RE.test(u)) return false;
  // Reject bare low-res thumbnails (keep NDTV only when width=1280 param is present)
  if (/c\.ndtvimg\.com\//i.test(u) && /_625x300_|_300x|_240x/i.test(u) && !/width=1[02]\d\d/i.test(u)) {
    return false;
  }
  if (/\/(?:240|320|382x214|222x125|300x\d+|160x\d+)\//i.test(u)) {
    return false;
  }
  return true;
}

function extractArticleImages(html = '') {
  const found = [];
  const seen = new Set();
  const push = (candidate) => {
    const upgraded = upgradeImageToHd(decodeHtmlEntities(candidate || '').trim());
    if (!isGoodEditorialImage(upgraded)) return;
    const key = imageCanonicalKey(upgraded);
    if (!key || seen.has(key)) return;
    seen.add(key);
    found.push(upgraded);
  };

  for (const re of [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i
  ]) {
    const m = html.match(re);
    if (m?.[1]) push(m[1]);
  }

  for (const m of html.matchAll(/<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["'][^>]*>/gi)) {
    const tag = m[0];
    const src = m[1];
    if (!/\.(?:jpe?g|png|webp)(?:$|\?)/i.test(src)) continue;
    const widthMatch = tag.match(/\bwidth=["']?(\d+)/i);
    if (widthMatch && Number(widthMatch[1]) > 0 && Number(widthMatch[1]) < 600) continue;
    push(src);
    if (found.length >= 3) break;
  }

  return found.slice(0, 3);
}

function buildStoryImageReel(primaryUrl, extraUrls, categoryKey, catCounts) {
  const reel = [];
  const seen = new Set();
  const push = (raw) => {
    const u = upgradeImageToHd(raw);
    if (!u) return;
    const key = imageCanonicalKey(u);
    if (!key || seen.has(key)) return;
    seen.add(key);
    reel.push(u);
  };

  if (primaryUrl) {
    const up = upgradeImageToHd(primaryUrl);
    if (isGoodEditorialImage(up)) push(up);
  }
  for (const extra of extraUrls || []) {
    if (reel.length >= 2) break;
    const up = upgradeImageToHd(extra);
    if (isGoodEditorialImage(up)) push(up);
  }

  // Only fall back to 1 category-matched local JPG if the article has ZERO real HD photos
  const catPool = CATEGORY_IMAGES[categoryKey] || CATEGORY_IMAGES.india;
  const startIdx = catCounts[categoryKey] || 0;
  catCounts[categoryKey] = startIdx + 1;
  const fallbackImage = catPool[startIdx % catPool.length];
  if (reel.length === 0) {
    return { image: fallbackImage, images: [fallbackImage], fallbackImage };
  }
  return { image: reel[0], images: reel.slice(0, 4), fallbackImage };
}

function hasDevanagari(str = '') {
  return /[\u0900-\u097F]/.test(String(str));
}

function recordProviderError(stats, provider, err) {
  if (!stats.errors[provider]) {
    stats.errors[provider] = String(err?.message || err);
  }
}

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
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanSpokenScript(text = '', lang = 'en') {
  return fixUnmatchedQuotes(
    String(text || '')
      .replace(/https?:\/\/\S+/gi, '')
      .replace(MEDIA_TAG_RE, ' ')
      .replace(/\b(?:read more|click here|also read|read also)\b[:\s.-]*/gi, '')
      .replace(/\s*[|¦│]+\s*/g, ', ')
      .replace(/[•▪▸►↗*_~^#]+/g, ' ')
      .replace(/&/g, lang === 'hi' ? ' और ' : ' and ')
      .replace(/([,;:.])\s*[,;:.]+/g, '$1 ')
      .replace(/\s+([,.!?।;:])/g, '$1')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[\s,;-]+|[\s,;-]+$/g, '')
  );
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
  const imgTag = decodeHtmlEntities(block.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1] || '');
  return /^https?:\/\//i.test(imgTag) ? imgTag : '';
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
  if (/\b(sensex|nifty|rbi|rupee|gdp|market|stock|shares|bank|export|inflation|budget|economy|tax|ipo|dividend|trade|tariff|gst|sebi|mutual fund)\b/.test(lower)) {
    return 'economy';
  }
  if (/\b(ai|artificial intelligence|chip|semiconductor|app|google|apple|microsoft|openai|meta|startup|cyber|tech|5g|cloud|phone|smartphone|realme|vivo|software|laptop)\b/.test(lower)) {
    return 'tech';
  }
  if (/\b(cricket|ipl|bcci|kohli|rohit|bumrah|gavaskar|hockey|olympic|badminton|football|fifa|chess|match|test|odi|t20|cup|medal|tennis|wrestling|athlete)\b/.test(lower)) {
    return 'sports';
  }
  if (/\b(isro|nasa|hubble|space|satellite|climate|research|science|rocket|moon|mars|solar|quantum|genome|weather|scientist|discovery|vaccine)\b/.test(lower)) {
    return 'science';
  }
  if (/\b(film|cinema|bollywood|movie|festival|music|singer|book|art|heritage|award|culture|actor|actress|temple|concert|theatre|oscar)\b/.test(lower)) {
    return 'culture';
  }
  if (/\b(us|usa|trump|biden|china|uk|britain|europe|russia|ukraine|un|g20|global|japan|israel|iran|gaza|pakistan|bangladesh|world|summit|nato|who)\b/.test(lower)) {
    return 'world';
  }
  return 'india';
}

function estimateDurationSec(script = '') {
  const words = String(script).trim().split(/\s+/).filter(Boolean).length;
  return Math.max(8, Math.min(24, Math.round(words / 2.35)));
}

function pickLocalImage(categoryKey, catCounts) {
  const pool = CATEGORY_IMAGES[categoryKey] || CATEGORY_IMAGES.india;
  const idx = catCounts[categoryKey] || 0;
  catCounts[categoryKey] = idx + 1;
  return pool[idx % pool.length];
}

function tokenize(text = '') {
  const stop = new Set([
    'the', 'a', 'an', 'in', 'on', 'at', 'to', 'of', 'for', 'by', 'as', 'is', 'are', 'was',
    'were', 'and', 'or', 'but', 'with', 'from', 'that', 'this', 'his', 'her', 'its', 'has',
    'have', 'had', 'after', 'over', 'amid', 'says', 'said', 'will', 'new', 'how', 'why', 'what'
  ]);
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w));
}

function normalizeHeadlineKey(text = '') {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function overlapRatio(aText, bText) {
  const aTokens = tokenize(aText);
  const bSet = new Set(tokenize(bText));
  if (aTokens.length === 0 || bSet.size === 0) return 0;
  let shared = 0;
  for (const tok of aTokens) {
    if (bSet.has(tok)) shared += 1;
  }
  return shared / Math.min(aTokens.length, bSet.size);
}

function splitEnglishSentences(text = '') {
  const cleaned = cleanSpokenScript(text, 'en');
  if (!cleaned) return [];
  // Keep decimals (3.2) and common abbreviations intact
  const safe = cleaned
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|Rs|No|vs|etc|U\.S|U\.K)\./gi, '$1__DOT__');
  const raw = safe.match(/(?:[^.!?]|\.(?=\d))+[.!?]*/g) || [safe];
  return raw
    .map((s) => s.replace(/__DOT__/g, '.').trim())
    .filter((s) => s.length >= 28 && !s.endsWith('...'));
}

function cleanRssDescriptionPrefix(desc = '') {
  let out = stripTags(desc)
    .replace(/\.{2,}\s*read more.*$/i, '')
    .replace(/\s*read more\s*$/i, '')
    .replace(/…\s*$/, '')
    .trim();
  // Trim SEO colon lead-ins like "IRCTC dividend 2026 announcement: IRCTC has..."
  const colonIdx = out.indexOf(': ');
  if (colonIdx > 8 && colonIdx <= 48 && /^[a-z0-9\s'’-]+:\s+[A-Z]/i.test(out)) {
    const rest = out.slice(colonIdx + 2).trim();
    if (rest.length >= 60) out = rest;
  }
  return out;
}

function selectUniqueSentences(candidates, headline, maxCount = 4) {
  const kept = [];
  for (const raw of candidates) {
    const s = cleanSpokenScript(raw, 'en');
    if (!s || s.length < 32 || s.length > 260) continue;
    if (BOILERPLATE_PARA_RE.test(s)) continue;
    if (!/[.!?]$/.test(s)) continue;
    // Skip sentences that mostly just repeat the headline
    if (overlapRatio(s, headline) > 0.72) continue;
    // Skip sentences that duplicate one we already kept
    if (kept.some((k) => overlapRatio(s, k) > 0.65)) continue;
    kept.push(s);
    if (kept.length >= maxCount) break;
  }
  return kept;
}

async function fetchSingleFeed(feed) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: { 'User-Agent': CHROME_UA }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    const rawItems = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)];
    const items = [];
    for (const match of rawItems) {
      const block = match[1];
      const rawTitle = stripTags(extractTag(block, 'title'));
      const headline = polishHeadline(rawTitle);
      if (!headline || headline.length < 18 || JUNK_HEADLINE_RE.test(headline)) continue;
      const link = extractTag(block, 'link') || '';
      const pubDate = extractTag(block, 'pubDate');
      const rawDesc = extractTag(block, 'description');
      const rawContent = extractTag(block, 'content:encoded');
      const descText = cleanRssDescriptionPrefix(rawDesc);
      const contentText = cleanRssDescriptionPrefix(rawContent);
      const rssImage = extractRssImage(block);

      // Ignore Google News style duplicate headline <ol><li> lists
      const hasHtmlList = /<li\b/i.test(rawDesc);
      const baseText = hasHtmlList ? '' : (contentText.length > descText.length ? contentText : descText);

      items.push({
        categoryKey: feed.categoryKey,
        sourceName: feed.sourceName,
        headline,
        url: link.startsWith('http') ? link : 'https://news.google.com/',
        pubDate,
        rssText: baseText,
        rssImage
      });
    }
    return items;
  } catch (err) {
    console.warn(`Feed failed (${feed.sourceName} ${feed.categoryKey}): ${err.message}`);
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchBackupGoogleNews(limit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(BACKUP_RSS_URL, {
      signal: controller.signal,
      headers: { 'User-Agent': CHROME_UA }
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const rawItems = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, limit);
    return rawItems.map((match) => {
      const block = match[1];
      const rawTitle = stripTags(extractTag(block, 'title'));
      const parts = rawTitle.split(' - ');
      const sourceName = parts.length > 1 ? parts.pop().trim() : (stripTags(extractTag(block, 'source')) || 'Google News');
      const headline = cleanHeadlineText(parts.join(' - ').trim() || rawTitle);
      return {
        categoryKey: classifyCategory(headline),
        sourceName,
        headline,
        url: extractTag(block, 'link') || 'https://news.google.com/',
        pubDate: extractTag(block, 'pubDate'),
        rssText: '',
        rssImage: extractRssImage(block)
      };
    }).filter((item) => item.headline.length >= 18);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function verifyCategory(headline = '', extra = '', feedCategory = 'india') {
  const text = `${headline} ${extra}`.toLowerCase();
  const hasFinance = /\b(sensex|nifty|rbi|rupee|gdp|market|stock|shares|bank|export|inflation|budget|economy|tax|ipo|dividend|trade|tariff|gst|sebi|mutual fund|crore|billion|million|revenue|profit|fund)\b/.test(text);
  const hasEnt = /\b(birthday|actor|actress|movie|film|bollywood|wedding|trailer|teaser|song|singer|shah rukh|akshay kumar|salman|allu arjun|twinkle khanna|celebrity|box office)\b/.test(text);
  if (feedCategory === 'economy' && !hasFinance && hasEnt) {
    return 'culture';
  }
  if (feedCategory === 'economy' && !hasFinance) {
    const inferred = classifyCategory(headline, extra);
    if (inferred !== 'india') return inferred;
  }
  if (feedCategory === 'sports' && hasEnt && !/\b(cricket|ipl|test|odi|t20|football|hockey|nba|tennis|olympic|match|cup|medal|bcci|goal)\b/.test(text)) {
    return 'culture';
  }
  return feedCategory;
}

function extractEntityPairs(headline = '') {
  const matches = headline.match(/\b[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}\b/g) || [];
  const skip = new Set(['New Delhi', 'New York', 'Prime Minister', 'Chief Minister', 'Supreme Court', 'White House', 'United States', 'United Kingdom', 'World Cup']);
  return matches.filter((p) => !skip.has(p)).map((p) => p.toLowerCase());
}

function scoreStoryImportance(item, nowMs = Date.now()) {
  const text = `${item.headline} ${item.rssText || ''}`.toLowerCase();
  let score = 0;

  if (/\b(rbi|parliament|bill|supreme court|high court|cabinet|pm modi|president|isro|nasa|hubble|fog|flights|trains|snowfall|flood|earthquake|cyclone|missile|strikes|war|inflation|gdp|budget|tariff|cyber|quantum|ai|treaty|summit|border|alert|warning|ceasefire|nuclear|election|test match|world cup|ipl|olympic)\b/.test(text)) {
    score += 35;
  }
  if (/\b(india|indian|delhi|mumbai|kashmir|china|pakistan|bangladesh|russia|ukraine|us|trump|putin|cuba|iran|israel)\b/.test(text)) {
    score += 18;
  }
  if (/\b(leaked|fans|viral|gadgets to look out|rumour|rumor|celebrate|birthday|trailer|message|wish|wife|husband|dating|sneako|exorcism)\b/.test(text)) {
    score -= 22;
  }
  if (item.rssImage && isGoodEditorialImage(upgradeImageToHd(item.rssImage))) {
    score += 10;
  }
  const ts = Date.parse(item.pubDate || '');
  if (Number.isFinite(ts)) {
    const ageHrs = Math.max(0, (nowMs - ts) / 3600000);
    if (ageHrs <= 4) score += 16;
    else if (ageHrs <= 10) score += 10;
    else if (ageHrs <= 20) score += 4;
  }
  return score;
}

function isDuplicateStory(item, chosen) {
  const key = normalizeHeadlineKey(item.headline);
  if (!key) return true;
  const itemEntities = extractEntityPairs(item.headline);
  for (const prev of chosen) {
    if (normalizeHeadlineKey(prev.headline) === key) return true;
    if (overlapRatio(item.headline, prev.headline) >= 0.62) return true;
    if (itemEntities.length > 0) {
      const prevEntities = new Set(extractEntityPairs(prev.headline));
      if (itemEntities.some((e) => prevEntities.has(e))) {
        return true;
      }
    }
  }
  return false;
}

async function fetchDirectStories(limit) {
  const nowMs = Date.now();
  const feedResults = await Promise.all(CATEGORY_FEEDS.map((f) => fetchSingleFeed(f)));
  const buckets = new Map();
  for (const cat of VALID_CATEGORIES) buckets.set(cat, []);

  // Re-verify categories and rank every story by importance before round-robin selection
  CATEGORY_FEEDS.forEach((feed, i) => {
    const items = feedResults[i] || [];
    for (let j = 0; j < items.length; j += 1) {
      const rawItem = items[j];
      const verifiedCat = verifyCategory(rawItem.headline, rawItem.rssText, feed.categoryKey);
      const item = { ...rawItem, categoryKey: verifiedCat };
      const score = scoreStoryImportance(item, nowMs) - j * 0.6;
      buckets.get(verifiedCat).push({ item, score });
    }
  });
  for (const cat of VALID_CATEGORIES) {
    buckets.get(cat).sort((a, b) => b.score - a.score);
  }

  const chosen = [];
  const catPicked = {};

  // Pass 1: round-robin across all 7 categories respecting quotas so Top 10 spans everything
  let addedInPass = true;
  while (chosen.length < limit && addedInPass) {
    addedInPass = false;
    for (const cat of VALID_CATEGORIES) {
      if (chosen.length >= limit) break;
      if ((catPicked[cat] || 0) >= (CATEGORY_QUOTAS[cat] || 2)) continue;
      const bucket = buckets.get(cat);
      while (bucket.length > 0) {
        const { item } = bucket.shift();
        if (!isDuplicateStory(item, chosen)) {
          chosen.push(item);
          catPicked[cat] = (catPicked[cat] || 0) + 1;
          addedInPass = true;
          break;
        }
      }
    }
  }

  // Pass 2: if still under limit, fill from remaining items across buckets
  if (chosen.length < limit) {
    const leftovers = [];
    for (const cat of VALID_CATEGORIES) leftovers.push(...buckets.get(cat));
    leftovers.sort((a, b) => b.score - a.score);
    for (const { item } of leftovers) {
      if (chosen.length >= limit) break;
      if (!isDuplicateStory(item, chosen)) {
        chosen.push(item);
      }
    }
  }

  // Emergency backup only if direct feeds returned < 15 stories
  if (chosen.length < Math.min(15, limit)) {
    const backup = await fetchBackupGoogleNews(limit);
    for (const item of backup) {
      if (chosen.length >= limit) break;
      if (!isDuplicateStory(item, chosen)) {
        chosen.push(item);
      }
    }
  }

  return chosen.map((item, idx) => ({ ...item, id: idx + 1 }));
}

async function fetchArticleDetails(url, rssText, headline) {
  const rssCandidates = splitEnglishSentences(rssText);
  const paraCandidates = [];
  let extraImages = [];

  if (/^https?:\/\//i.test(url) && !url.includes('news.google.com')) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': CHROME_UA,
          Accept: 'text/html,application/xhtml+xml'
        }
      });
      if (res.ok) {
        const html = await res.text();
        extraImages = extractArticleImages(html);
        const paras = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
          .map((m) => stripTags(m[1]))
          .filter((p) => p.length >= 60 && p.length <= 600 && !BOILERPLATE_PARA_RE.test(p))
          .slice(0, 6);
        for (const p of paras) {
          paraCandidates.push(...splitEnglishSentences(p));
        }
      }
    } catch {
      // Fall back cleanly to RSS description sentences
    } finally {
      clearTimeout(timeout);
    }
  }

  // Prefer fuller article sentences while keeping clean RSS lead first if unique
  const combined = [...rssCandidates, ...paraCandidates];
  const unique = selectUniqueSentences(combined, headline, 6);
  if (unique.length >= 1) return { articleSentences: unique, extraImages };

  // Last resort if RSS text had no trailing period
  const fallback = cleanSpokenScript(rssText, 'en');
  if (fallback.length >= 30) {
    return {
      articleSentences: [/[.!?]$/.test(fallback) ? fallback : `${fallback}.`],
      extraImages
    };
  }
  return { articleSentences: [], extraImages };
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

function trimSpokenLine(raw = '', maxChars = 128) {
  let line = stripDatesAndDatelines(cleanSpokenScript(raw, 'en'));
  if (!line) return '';
  if (line.length > maxChars) {
    const windowText = line.slice(0, maxChars);
    const breaks = [
      windowText.lastIndexOf(' — '),
      windowText.lastIndexOf(', which '),
      windowText.lastIndexOf(', while '),
      windowText.lastIndexOf(', with '),
      windowText.lastIndexOf(', as '),
      windowText.lastIndexOf(', after '),
      windowText.lastIndexOf(', where '),
      windowText.lastIndexOf(', including '),
      windowText.lastIndexOf(', following '),
      windowText.lastIndexOf('; ')
    ].filter((idx) => idx >= 52);
    if (breaks.length > 0) {
      const cut = Math.max(...breaks);
      line = `${line.slice(0, cut).trim().replace(/[,;:\s]+$/, '')}.`;
    } else {
      const commaIdx = windowText.lastIndexOf(', ');
      if (commaIdx >= 62) {
        line = `${line.slice(0, commaIdx).trim().replace(/[,;:\s]+$/, '')}.`;
      }
    }
  }
  if (!/[.!?]$/.test(line)) line = `${line}.`;
  return line;
}

function isBrokenDateSentence(line = '') {
  return /\b(?:is|are|was|were|be|set|fixed|scheduled|effective|deadline|ends?|begins?|starts?|closes?|opens?)\s*[.!?]?$/i.test(line.trim());
}

function buildEnglishCopy(item) {
  const cleanHead = cleanHeadlineText(item.headline).replace(/[.!?]+$/, '').trim();
  const sents = Array.isArray(item.articleSentences) ? item.articleSentences : [];

  // Only keep a subheadline if it is brief AND adds genuinely NEW info (never repeats the headline)
  let firstLine = '';
  for (const cand of sents) {
    const trimmed = trimSpokenLine(cand, 128);
    if (
      trimmed &&
      trimmed.length >= 26 &&
      !isBrokenDateSentence(trimmed) &&
      overlapRatio(trimmed, cleanHead) <= 0.45
    ) {
      firstLine = trimmed;
      break;
    }
  }
  const summary = firstLine;

  // Snappy audio brief: headline + 1 brief non-repetitive line (or just headline if none adds new info)
  const script = cleanSpokenScript(
    firstLine ? `${cleanHead}. ${firstLine}` : `${cleanHead}.`,
    'en'
  );

  const bullets = [];
  for (const s of sents) {
    const cleanB = stripDatesAndDatelines(cleanSpokenScript(s, 'en'));
    if (cleanB) bullets.push(cleanB);
    if (bullets.length >= 3) break;
  }
  if (bullets.length === 0) bullets.push(`${cleanHead}.`);
  if (bullets.length < 2) bullets.push(summary || `${cleanHead}.`);
  while (bullets.length < 3) {
    bullets.push(`Further developments continue to unfold around this story.`);
  }

  return { headline: cleanHead, summary, script, bullets: bullets.slice(0, 3) };
}

function parseBatchOutput(joined, expectedLen) {
  const parts = String(joined || '').split(/\s*\|\|\|\s*/).map((s) => s.trim());
  if (parts.length !== expectedLen) return null;
  if (parts.some((p) => !p || !hasDevanagari(p))) return null;
  return parts;
}

async function translateBatchSingleGtx(fields, stats) {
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

async function translateBatchGtx(fields, stats) {
  const query = fields.join(BATCH_SEP);
  if (encodeURIComponent(query).length > 1650 && fields.length > 2) {
    const mid = Math.ceil(fields.length / 2);
    const left = await translateBatchSingleGtx(fields.slice(0, mid), stats);
    if (!left) return null;
    const right = await translateBatchSingleGtx(fields.slice(mid), stats);
    if (!right) return null;
    return [...left, ...right];
  }
  return translateBatchSingleGtx(fields, stats);
}

async function translateBatchSingleClients5(fields, stats) {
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

async function translateBatchClients5(fields, stats) {
  const query = fields.join(BATCH_SEP);
  if (encodeURIComponent(query).length > 1650 && fields.length > 2) {
    const mid = Math.ceil(fields.length / 2);
    const left = await translateBatchSingleClients5(fields.slice(0, mid), stats);
    if (!left) return null;
    const right = await translateBatchSingleClients5(fields.slice(mid), stats);
    if (!right) return null;
    return [...left, ...right];
  }
  return translateBatchSingleClients5(fields, stats);
}

async function translateShortMyMemory(text, stats) {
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

async function translateFieldMyMemory(text, stats) {
  const trimmed = String(text || '').trim();
  if (trimmed.length <= 450) return translateShortMyMemory(trimmed, stats);
  const parts = splitEnglishSentences(trimmed);
  if (parts.length <= 1) return translateShortMyMemory(trimmed, stats);
  const translated = [];
  for (const part of parts) {
    const t = await translateShortMyMemory(part, stats);
    if (t) translated.push(t);
  }
  return translated.join(' ');
}

async function enrichZeroKeyItem(item, stats) {
  const categoryKey = VALID_CATEGORIES.includes(item.categoryKey) ? item.categoryKey : classifyCategory(item.headline);
  const en = buildEnglishCopy(item);
  const hasSummary = Boolean(en.summary);
  const fields = hasSummary
    ? [en.headline, en.summary, en.script, en.bullets[0], en.bullets[1], en.bullets[2]]
    : [en.headline, en.script, en.bullets[0], en.bullets[1], en.bullets[2]];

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
        translated = fields.map(() => '');
      }
    }
  }

  const hiHead = translated[0];
  const hiSummary = hasSummary ? translated[1] : '';
  const offset = hasSummary ? 2 : 1;
  const hiScript = translated[offset];
  const hiB0 = translated[offset + 1];
  const hiB1 = translated[offset + 2];
  const hiB2 = translated[offset + 3];

  const hi = {
    headline: hiHead || item.headline,
    summary: hasSummary ? (hiSummary || '') : '',
    script: hiScript || hiHead || en.script,
    bullets: [
      hiB0 || hiHead || en.bullets[0],
      hiB1 || hiSummary || en.bullets[1],
      hiB2 || en.bullets[2]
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
    const h = String(c.headline || '').trim();
    const s = String(c.summary || '').trim();
    if (!h) return false;
    if (!s || s.length > 180) return false;
    if (lang === 'en' && normalizeHeadlineKey(h) === normalizeHeadlineKey(s)) return false;
    if (!String(c.script || '').trim()) return false;
    if (!Array.isArray(c.bullets) || c.bullets.length !== 3) return false;
    if (c.bullets.some((b) => !String(b || '').trim())) return false;
  }
  return true;
}

function buildEditorialPrompt(payloadItems, wrapInObject = false) {
  const formatLine = wrapInObject
    ? 'Return ONLY a valid JSON object shaped as {"stories": [ ... ]} with one item per input, preserving each exact "id".'
    : 'Return ONLY a valid JSON array with one object per input item, preserving each exact "id".';

  return `You are a warm, sharp friend casually catching a listener up on today's top news for Brief25.
Rewrite each item into a brief, catchy, NON-REPETITIVE headline + subheadline pair — NEVER stiff wire-service copy.

Strict rules:
- Stay 100% factually faithful to each headline and articleSummary. Do NOT invent numbers, quotes, claims, or outcomes.
- ZERO dates, ZERO weekdays ("on Monday", "Dec 28", "in 2026"), ZERO wire-agency tags ("PTI", "Reuters", "ANI"), and ZERO bureaucratic jargon.
- "en.headline": 6-11 words max, catchy, active voice, natural spoken English. No clickbait tails ("Check price", "Here's how", "Live Updates:", ", buy"), no semicolons.
- "en.summary" (subheadline): 10-18 words max (<= 115 characters). MUST NOT repeat the headline's words or main point! Instead give ONE important additional detail from the article (a key number, reason, impact, or what happens next).
- "en.script": strictly the rewritten headline followed by that 1 short subheadline sentence (20-29 words total).
- Do NOT say "Reported by", "According to [outlet]", or read source names/URLs/vertical bars aloud.
- "bullets": array of exactly 3 short factual takeaway strings (also date/agency-free).
- "categoryKey" must be one of: ${VALID_CATEGORIES.join(', ')}.
- "hi" must follow the exact same brief, non-repetitive headline + additional-detail subheadline rule in warm, everyday Devanagari Hindi (like a friendly Hindi radio host, NOT stiff literal translation or Hinglish!).
- ${formatLine}

Schema for each story object:
{
  "id": 1,
  "categoryKey": "india",
  "en": { "headline": "...", "summary": "...", "script": "...", "bullets": ["...", "...", "..."] },
  "hi": { "headline": "...", "summary": "...", "script": "...", "bullets": ["...", "...", "..."] }
}

Input items:
${JSON.stringify(payloadItems, null, 2)}`;
}

const FALLBACK_GEMINI_MODELS = [
  'gemini-flash-latest',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash'
];
const NON_TEXT_GEMINI_RE = /(?:embedding|imagen|veo|tts|audio|image|live|aqa|bison|gecko|learnlm|robotics|computer-use)/i;

function scoreGeminiModel(id = '') {
  const lower = id.toLowerCase();
  if (NON_TEXT_GEMINI_RE.test(lower)) return -1;
  let score = 0;
  if (lower.includes('flash')) score += 100;
  if (lower === 'gemini-flash-latest') score += 45;
  const verMatch = lower.match(/gemini-(\d+(?:\.\d+)?)/);
  if (verMatch) {
    score += Math.round(parseFloat(verMatch[1]) * 20);
  }
  if (lower.includes('flash') && !lower.includes('lite')) score += 10;
  if (lower.includes('lite')) score += 5;
  if (lower.includes('preview') || lower.includes('exp')) score -= 3;
  return score;
}

async function discoverGeminiModels(apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Model list HTTP ${res.status}`);
    }
    const data = await res.json();
    const models = Array.isArray(data?.models) ? data.models : [];
    const ranked = models
      .filter((m) => Array.isArray(m?.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .map((id) => ({ id, score: scoreGeminiModel(id) }))
      .filter((x) => x.id && x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.id);

    const unique = [...new Set([...ranked, ...FALLBACK_GEMINI_MODELS])].slice(0, 8);
    console.log(`GEMINI_MODELS: ${unique.slice(0, 5).join(', ')}`);
    return unique;
  } catch (err) {
    console.warn(`Gemini model discovery failed (${err.message}); using fallback list.`);
    return FALLBACK_GEMINI_MODELS;
  } finally {
    clearTimeout(timeout);
  }
}

function parseAiJsonList(rawText = '') {
  const stripped = String(rawText || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(stripped);
  if (Array.isArray(parsed)) return parsed;
  if (Array.isArray(parsed?.stories)) return parsed.stories;
  throw new Error('AI output was not a JSON array');
}

async function callGeminiBatch(apiKey, batch, candidateModels = FALLBACK_GEMINI_MODELS) {
  const payloadItems = batch.map((item) => ({
    id: item.id,
    headline: item.headline,
    articleSummary: (item.articleSentences || []).slice(0, 5).join(' ')
  }));
  const prompt = buildEditorialPrompt(payloadItems, false);
  const modelsToTry = candidateModels.slice(0, 5);
  let lastErr = 'All Gemini models failed';

  for (const model of modelsToTry) {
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
            temperature: 0.45
          }
        })
      });
      if (res.status === 404 || res.status === 429 || res.status === 503) {
        console.warn(`Gemini ${model} HTTP ${res.status}`);
        lastErr = `Gemini ${model} HTTP ${res.status}`;
        continue;
      }
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`Gemini ${model} HTTP ${res.status} ${errBody.slice(0, 180)}`.trim());
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const list = parseAiJsonList(text);
      console.log(`GEMINI_BATCH_OK: model=${model}, count=${list.length}`);
      return list;
    } catch (err) {
      if (err?.message?.startsWith('Gemini ') && /HTTP (?!404|429|503)/.test(err.message)) {
        throw err;
      }
      lastErr = err?.message || String(err);
      console.warn(`Gemini ${model} failed: ${lastErr}`);
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error(lastErr);
}

async function callGroqBatch(apiKey, batch) {
  const payloadItems = batch.map((item) => ({
    id: item.id,
    headline: item.headline,
    articleSummary: (item.articleSentences || []).slice(0, 5).join(' ')
  }));
  const prompt = buildEditorialPrompt(payloadItems, true);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0.45,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    return parseAiJsonList(content);
  } finally {
    clearTimeout(timeout);
  }
}

async function enrichWithAi(provider, apiKey, items) {
  const enrichedMap = new Map();
  const candidateModels = provider === 'gemini' ? await discoverGeminiModels(apiKey) : [];
  const batchSize = 13;
  for (let i = 0; i < items.length; i += batchSize) {
    if (i > 0 && provider === 'gemini') {
      await new Promise((r) => setTimeout(r, 1500));
    }
    const batch = items.slice(i, i + batchSize);
    const result = provider === 'gemini'
      ? await callGeminiBatch(apiKey, batch, candidateModels)
      : await callGroqBatch(apiKey, batch);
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
  const rawItems = await fetchDirectStories(limit);

  if (rawItems.length < Math.min(10, limit)) {
    console.warn(`REFRESH_SKIPPED: Only ${rawItems.length} stories fetched. Leaving data/edition.json unchanged.`);
    process.exit(0);
  }

  // Extract real article lead paragraphs + extra editorial images in parallel (concurrency 5)
  const items = await runWithConcurrency(rawItems, 5, async (item) => {
    const { articleSentences, extraImages } = await fetchArticleDetails(item.url, item.rssText, item.headline);
    return { ...item, articleSentences, extraImages };
  });

  const withArticleText = items.filter((i) => i.articleSentences.length >= 2).length;
  console.log(`SUMMARIES_EXTRACTED: multi_sentence=${withArticleText}/${items.length}`);

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  let mode = 'zero-key';
  let aiMap = new Map();

  if (geminiKey) {
    try {
      aiMap = await enrichWithAi('gemini', geminiKey, items);
      if (aiMap.size > 0) {
        mode = aiMap.size === items.length ? 'gemini' : 'gemini+zero-key';
      }
    } catch (err) {
      console.warn(`Gemini enrichment failed (${err.message}); trying next option.`);
      aiMap = new Map();
    }
  }

  if (aiMap.size === 0 && groqKey) {
    try {
      aiMap = await enrichWithAi('groq', groqKey, items);
      if (aiMap.size > 0) {
        mode = aiMap.size === items.length ? 'groq' : 'groq+zero-key';
      }
    } catch (err) {
      console.warn(`Groq enrichment failed (${err.message}); falling back to zero-key mode.`);
      aiMap = new Map();
    }
  }

  const translateStats = { gtx: 0, clients5: 0, mymemory: 0, fallback: 0, errors: {} };
  const enrichedList = await runWithConcurrency(items, 2, async (item) => {
    if (aiMap.has(item.id)) {
      return aiMap.get(item.id);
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
    const categoryKey = VALID_CATEGORIES.includes(enriched?.categoryKey) ? enriched.categoryKey : item.categoryKey;
    const { image, images, fallbackImage } = buildStoryImageReel(
      item.rssImage,
      item.extraImages,
      categoryKey,
      catCounts
    );

    const enClean = {
      headline: polishHeadline(enriched.en.headline),
      summary: cleanSpokenScript(enriched.en.summary, 'en'),
      script: cleanSpokenScript(enriched.en.script, 'en'),
      bullets: enriched.en.bullets.map((b) => cleanSpokenScript(b, 'en'))
    };
    const hiClean = {
      headline: polishHeadline(enriched.hi.headline),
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
      image,
      images,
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
    if (stories[1]) {
      console.log('--- SAMPLE STORY 2 (script preview) ---');
      console.log('EN:', stories[1].en.script);
      console.log('HI:', stories[1].hi.script);
    }
    return;
  }

  await fs.writeFile(EDITION_PATH, JSON.stringify(edition, null, 2) + '\n', 'utf8');
  console.log(`REFRESH_OK: mode=${mode}, stories=${stories.length}, edition=${meta.editionId}`);
}

main().catch((err) => {
  console.error('REFRESH_FAILED:', err.message);
  process.exit(1);
});
