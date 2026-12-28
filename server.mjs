import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = process.argv.includes('--lan') ? '0.0.0.0' : (process.env.HOST || '127.0.0.1');
const PORT = Number(process.env.PORT) || 4175;
const PUBLIC_DIR = path.join(__dirname, 'public');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const EDITION_PATH = path.join(__dirname, 'data', 'edition.json');
const CURATED_BACKUP_PATH = path.join(__dirname, 'data', 'edition.curated.json');
const VOICE_SAMPLE_DIR = path.join(__dirname, 'data', 'voice-samples');
const VOICE_SAMPLE_PATH = path.join(VOICE_SAMPLE_DIR, 'speaker.wav');
const CLONER_DIR = path.join(__dirname, 'voice-cloner');
const CLONER_PYTHON = path.join(CLONER_DIR, '.venv', 'Scripts', 'python.exe');
const CLONER_SCRIPT = path.join(CLONER_DIR, 'clone_tts.py');
const CLONER_JOBS_PATH = path.join(CLONER_DIR, '.batch-job.json');
const MAX_AUDIO_BYTES = 15 * 1024 * 1024;
const MAX_SAMPLE_BYTES = 25 * 1024 * 1024;

let engineCheckCache = null;
const cloneJob = {
  running: false,
  total: 0,
  completed: 0,
  currentStoryId: null,
  currentLang: null,
  phase: 'idle',
  errors: [],
  startedAt: null,
  finishedAt: null,
  child: null
};

async function checkClonerEngine() {
  if (!existsSync(CLONER_PYTHON)) {
    engineCheckCache = { engineReady: false, device: null, engineError: 'Local XTTS-v2 environment not installed yet.' };
    return engineCheckCache;
  }
  if (engineCheckCache?.engineReady) return engineCheckCache;
  return new Promise((resolve) => {
    const proc = spawn(CLONER_PYTHON, [CLONER_SCRIPT, '--check'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    proc.stdout.on('data', (d) => { out += d.toString(); });
    proc.on('error', (err) => {
      engineCheckCache = { engineReady: false, device: null, engineError: err.message };
      resolve(engineCheckCache);
    });
    proc.on('close', () => {
      try {
        const line = out.trim().split(/\r?\n/).pop() || '{}';
        const parsed = JSON.parse(line);
        engineCheckCache = {
          engineReady: Boolean(parsed.ok),
          device: parsed.device || null,
          engineError: parsed.ok ? null : (parsed.error || 'XTTS-v2 check failed')
        };
      } catch {
        engineCheckCache = { engineReady: false, device: null, engineError: 'Invalid check output from clone_tts.py' };
      }
      resolve(engineCheckCache);
    });
  });
}

function publicCloneJobState() {
  return {
    running: cloneJob.running,
    total: cloneJob.total,
    completed: cloneJob.completed,
    currentStoryId: cloneJob.currentStoryId,
    currentLang: cloneJob.currentLang,
    phase: cloneJob.phase,
    errors: cloneJob.errors.slice(-5),
    startedAt: cloneJob.startedAt,
    finishedAt: cloneJob.finishedAt
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webm': 'audio/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.mp4': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/opus',
  '.wav': 'audio/wav',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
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
  india: '/images/story-14.jpg',
  economy: '/images/story-15.jpg',
  tech: '/images/story-08.jpg',
  world: '/images/story-18.jpg',
  sports: '/images/story-05.jpg',
  science: '/images/story-06.jpg',
  culture: '/images/story-07.jpg'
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

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(body);
}

async function readEditionFile() {
  const raw = await fs.readFile(EDITION_PATH, 'utf8');
  return JSON.parse(raw);
}

async function writeEditionFile(edition) {
  await fs.writeFile(EDITION_PATH, JSON.stringify(edition, null, 2) + '\n', 'utf8');
}

function readRawBody(req, maxBytes = MAX_AUDIO_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function audioExtensionFromContentType(contentType = '') {
  const ct = contentType.toLowerCase();
  if (ct.includes('audio/mp4') || ct.includes('m4a') || ct.includes('aac')) return '.m4a';
  if (ct.includes('audio/mpeg') || ct.includes('mp3')) return '.mp3';
  if (ct.includes('audio/wav') || ct.includes('wave')) return '.wav';
  if (ct.includes('audio/ogg') || ct.includes('opus')) return '.ogg';
  return '.webm';
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

async function removeExistingAudioFiles(storyId, lang, exceptFileName = null) {
  try {
    const files = await fs.readdir(AUDIO_DIR);
    const prefix = `story-${pad2(storyId)}-${lang}.`;
    await Promise.all(
      files
        .filter((f) => f.startsWith(prefix) && f !== exceptFileName)
        .map((f) => fs.unlink(path.join(AUDIO_DIR, f)).catch(() => {}))
    );
  } catch {
    // Directory may not exist yet
  }
}

function decodeXmlEntities(text = '') {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const match = block.match(re);
  return match ? decodeXmlEntities(match[1]) : '';
}

function extractRssImage(block) {
  const match = block.match(/<(?:media:content|media:thumbnail|enclosure)\b[^>]*\burl=["']([^"']+)["']/i);
  if (match && /^https?:\/\//i.test(match[1])) {
    return decodeXmlEntities(match[1]);
  }
  return '';
}

function classifyCategory(title) {
  const lower = title.toLowerCase();
  if (/(sensex|nifty|rbi|rupee|gdp|market|stock|bank|export|inflation|budget|economy|tax)/.test(lower)) return 'economy';
  if (/(ai |artificial intelligence|chip|semiconductor|app|google|apple|microsoft|startup|cyber|tech|5g|cloud)/.test(lower)) return 'tech';
  if (/(cricket|ipl|bcci|kohli|rohit|hockey|olympic|badminton|football|chess|match|test|cup)/.test(lower)) return 'sports';
  if (/(isro|nasa|space|satellite|climate|research|science|rocket|moon|solar|quantum)/.test(lower)) return 'science';
  if (/(film|cinema|festival|music|book|art|heritage|award|culture|actor|temple)/.test(lower)) return 'culture';
  if (/(us |china|uk |europe|russia|ukraine|un |g20|global|japan|israel|iran|world|summit)/.test(lower)) return 'world';
  return 'india';
}

function splitHeadlineAndSource(rawTitle, rawSource) {
  const parts = rawTitle.split(' - ');
  if (parts.length > 1) {
    const sourceFromTitle = parts.pop().trim();
    return {
      headline: parts.join(' - ').trim(),
      sourceName: rawSource || sourceFromTitle || 'Google News India'
    };
  }
  return { headline: rawTitle.trim(), sourceName: rawSource || 'Google News India' };
}

async function fetchLiveEdition() {
  const rssUrl = 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(rssUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Brief25Prototype/0.1' }
    });
    if (!response.ok) throw new Error(`RSS status ${response.status}`);
    const xml = await response.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 25);
    if (items.length < 5) throw new Error('Insufficient RSS items');

    const stories = items.map((match, index) => {
      const block = match[1];
      const rawTitle = extractTag(block, 'title');
      const rawSource = extractTag(block, 'source');
      const link = extractTag(block, 'link') || 'https://news.google.com/';
      const { headline, sourceName } = splitHeadlineAndSource(rawTitle, rawSource);
      const categoryKey = classifyCategory(headline);
      const rssImage = extractRssImage(block);
      const fallbackImage = CATEGORY_IMAGES[categoryKey] || '/images/story-14.jpg';
      const summary = `Reported by ${sourceName}. Open the original article for full coverage and live updates.`;

      return {
        id: index + 1,
        categoryKey,
        category: CATEGORY_LABELS[categoryKey],
        publishedAgo: { en: 'Live RSS', hi: 'लाइव आरएसएस' },
        durationSec: 26,
        image: rssImage || fallbackImage,
        fallbackImage,
        source: { name: sourceName, url: link },
        visual: {
          motif: MOTIFS[categoryKey],
          palette: PALETTES[categoryKey]
        },
        en: {
          headline,
          summary,
          script: `${headline}. ${summary}`,
          bullets: [
            `Source: ${sourceName}.`,
            'Pulled directly from Google News India live RSS feed.',
            'Switch to the curated edition for full bilingual Hindi and English scripts.'
          ]
        },
        hi: {
          headline,
          summary: `${sourceName} की रिपोर्ट। विस्तृत जानकारी के लिए मूल समाचार देखें।`,
          script: `${headline}। यह लाइव आरएसएस समाचार ${sourceName} से लिया गया है। पूर्ण हिंदी स्क्रिप्ट के लिए क्यूरेटेड संस्करण देखें।`,
          bullets: [
            `स्रोत: ${sourceName}।`,
            'यह शीर्षक गूगल न्यूज़ इंडिया की लाइव आरएसएस फ़ीड से आया है।',
            'पूर्ण हिंदी और अंग्रेज़ी ऑडियो स्क्रिप्ट के लिए क्यूरेटेड संस्करण चुनें।'
          ]
        }
      };
    });

    return {
      editionId: `live-${new Date().toISOString().slice(0, 10)}`,
      date: new Date().toISOString().slice(0, 10),
      editionLabel: {
        en: 'Live RSS Feed • India',
        hi: 'लाइव आरएसएस फ़ीड • भारत'
      },
      updatedAt: new Date().toISOString(),
      liveMode: true,
      liveFallback: false,
      stories
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function serveStatic(req, res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : (pathname === '/studio' ? '/studio.html' : pathname);
  let decoded;
  try {
    decoded = decodeURIComponent(safePath);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const normalized = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.resolve(PUBLIC_DIR, `.${path.sep}${normalized}`);

  if (!fullPath.startsWith(PUBLIC_DIR + path.sep) && fullPath !== PUBLIC_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  try {
    const stat = await fs.stat(fullPath);
    if (!stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isFresh = ext === '.html' || ext === '.js' || ext === '.css' || pathname.startsWith('/audio/');
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'Cache-Control': isFresh ? 'no-cache' : 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*'
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = createReadStream(fullPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Internal Server Error');
    });
    stream.pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
}

async function fetchRssItems(rssUrl) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(rssUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Brief25Studio/0.1' }
    });
    if (!response.ok) throw new Error(`RSS status ${response.status}`);
    const xml = await response.text();
    return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 25).map((m) => {
      const block = m[1];
      const rawTitle = extractTag(block, 'title');
      const rawSource = extractTag(block, 'source');
      const link = extractTag(block, 'link') || 'https://news.google.com/';
      const { headline, sourceName } = splitHeadlineAndSource(rawTitle, rawSource);
      return { headline, sourceName, link, rssImage: extractRssImage(block) };
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function buildDailyBilingualEdition() {
  const enItems = await fetchRssItems('https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en');
  if (enItems.length < 5) throw new Error('Insufficient English RSS headlines');
  let hiItems = [];
  try {
    hiItems = await fetchRssItems('https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi');
  } catch {
    hiItems = [];
  }

  const now = new Date();
  const isoDate = now.toISOString().slice(0, 10);
  const enDate = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const hiDate = now.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' });

  const stories = enItems.map((enItem, idx) => {
    const categoryKey = classifyCategory(enItem.headline);
    const fallbackImage = CATEGORY_IMAGES[categoryKey] || '/images/story-14.jpg';
    const hiItem = hiItems[idx];
    const enSummary = `Reported by ${enItem.sourceName}. Tap source for full details and live updates.`;
    const hiHeadline = hiItem?.headline || enItem.headline;
    const hiSource = hiItem?.sourceName || enItem.sourceName;
    const hiSummary = `${hiSource} की ताज़ा रिपोर्ट। विस्तार से पढ़ने के लिए स्रोत खोलें।`;

    return {
      id: idx + 1,
      categoryKey,
      category: CATEGORY_LABELS[categoryKey],
      publishedAgo: { en: 'Today', hi: 'आज' },
      durationSec: 28,
      image: enItem.rssImage || fallbackImage,
      fallbackImage,
      source: { name: enItem.sourceName, url: enItem.link },
      visual: {
        motif: MOTIFS[categoryKey],
        palette: PALETTES[categoryKey]
      },
      en: {
        headline: enItem.headline,
        summary: enSummary,
        script: `${enItem.headline}. ${enSummary}`,
        bullets: [
          `Source: ${enItem.sourceName}.`,
          'Drafted from today’s Google News India RSS feed.',
          'Edit this script inside /studio anytime before recording.'
        ]
      },
      hi: {
        headline: hiHeadline,
        summary: hiSummary,
        script: `${hiHeadline}। ${hiSummary}`,
        bullets: [
          `स्रोत: ${hiSource}।`,
          'आज की गूगल न्यूज़ इंडिया हिंदी फ़ीड से तैयार ड्राफ्ट।',
          'रिकॉर्ड करने से पहले /studio में स्क्रिप्ट सुधार सकते हैं।'
        ]
      }
    };
  });

  return {
    editionId: `daily-${isoDate}`,
    date: isoDate,
    editionLabel: {
      en: `${enDate} • Daily Edition`,
      hi: `${hiDate} • दैनिक संस्करण`
    },
    updatedAt: now.toISOString(),
    stories
  };
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const { pathname, searchParams } = reqUrl;

  if (pathname.startsWith('/api/studio/') && req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  // Voice Clone: Status check
  if (pathname === '/api/studio/voice-clone/status' && req.method === 'GET') {
    try {
      let hasSample = false;
      let sampleBytes = 0;
      let sampleUpdatedAt = null;
      try {
        const stat = await fs.stat(VOICE_SAMPLE_PATH);
        if (stat.isFile() && stat.size > 0) {
          hasSample = true;
          sampleBytes = stat.size;
          sampleUpdatedAt = stat.mtime.toISOString();
        }
      } catch {
        // No sample uploaded yet
      }
      const engine = await checkClonerEngine();
      sendJson(res, 200, {
        ok: true,
        hasSample,
        sampleBytes,
        sampleUpdatedAt,
        engineReady: engine.engineReady,
        device: engine.device,
        engineError: engine.engineError,
        setupCommand: '.\\voice-cloner\\setup.ps1',
        job: publicCloneJobState()
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  // Voice Clone: Upload / fetch / delete reference speaker.wav
  if (pathname === '/api/studio/voice-sample') {
    if (req.method === 'GET' || req.method === 'HEAD') {
      try {
        const stat = await fs.stat(VOICE_SAMPLE_PATH);
        res.writeHead(200, {
          'Content-Type': 'audio/wav',
          'Content-Length': stat.size,
          'Cache-Control': 'no-cache',
          'Access-Control-Allow-Origin': '*'
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        createReadStream(VOICE_SAMPLE_PATH).pipe(res);
      } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('No voice sample saved');
      }
      return;
    }

    if (req.method === 'POST') {
      try {
        const body = await readRawBody(req, MAX_SAMPLE_BYTES);
        if (body.length < 44) {
          sendJson(res, 400, { ok: false, error: 'Voice sample is empty or too short' });
          return;
        }
        await fs.mkdir(VOICE_SAMPLE_DIR, { recursive: true });
        await fs.writeFile(VOICE_SAMPLE_PATH, body);
        sendJson(res, 200, {
          ok: true,
          sampleUrl: '/api/studio/voice-sample',
          bytes: body.length
        });
      } catch (err) {
        sendJson(res, err.statusCode === 413 ? 413 : 500, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'DELETE') {
      await fs.unlink(VOICE_SAMPLE_PATH).catch(() => {});
      sendJson(res, 200, { ok: true });
      return;
    }

    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  // Voice Clone: Cancel active generation batch
  if (pathname === '/api/studio/voice-clone/cancel' && req.method === 'POST') {
    if (cloneJob.running && cloneJob.child) {
      cloneJob.child.kill();
      cloneJob.running = false;
      cloneJob.phase = 'canceled';
      cloneJob.finishedAt = new Date().toISOString();
      cloneJob.child = null;
    }
    sendJson(res, 200, { ok: true, job: publicCloneJobState() });
    return;
  }

  // Voice Clone: Start background XTTS-v2 generation batch
  if (pathname === '/api/studio/voice-clone/generate' && req.method === 'POST') {
    if (cloneJob.running) {
      sendJson(res, 409, { ok: false, error: 'A voice generation job is already running.' });
      return;
    }

    if (!existsSync(VOICE_SAMPLE_PATH)) {
      sendJson(res, 400, { ok: false, error: 'Please record or upload your voice sample first.' });
      return;
    }

    if (!existsSync(CLONER_PYTHON)) {
      sendJson(res, 503, {
        ok: false,
        error: 'Local XTTS-v2 engine is not installed yet. Run .\\voice-cloner\\setup.ps1 in PowerShell.',
        setupCommand: '.\\voice-cloner\\setup.ps1'
      });
      return;
    }

    try {
      const raw = await readRawBody(req, 256 * 1024);
      const payload = JSON.parse(raw.toString('utf8'));
      const storyIds = Array.isArray(payload.storyIds)
        ? [...new Set(payload.storyIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
        : [];
      const langParam = payload.lang || 'en';
      const targetLangs = langParam === 'both' ? ['en', 'hi'] : (langParam === 'hi' ? ['hi'] : ['en']);

      if (storyIds.length === 0) {
        sendJson(res, 400, { ok: false, error: 'Provide at least one valid storyId.' });
        return;
      }

      const edition = await readEditionFile();
      const jobs = [];
      for (const storyId of storyIds) {
        const story = edition.stories.find((s) => s.id === storyId);
        if (!story) continue;
        for (const lang of targetLangs) {
          const text = story[lang]?.script?.trim();
          if (!text) continue;
          const fileName = `story-${pad2(storyId)}-${lang}.wav`;
          jobs.push({
            storyId,
            lang,
            text,
            outPath: path.join(AUDIO_DIR, fileName)
          });
        }
      }

      if (jobs.length === 0) {
        sendJson(res, 400, { ok: false, error: 'No matching stories found for generation.' });
        return;
      }

      await fs.mkdir(AUDIO_DIR, { recursive: true });
      await fs.writeFile(
        CLONER_JOBS_PATH,
        JSON.stringify({ samplePath: VOICE_SAMPLE_PATH, jobs }, null, 2),
        'utf8'
      );

      cloneJob.running = true;
      cloneJob.total = jobs.length;
      cloneJob.completed = 0;
      cloneJob.currentStoryId = jobs[0].storyId;
      cloneJob.currentLang = jobs[0].lang;
      cloneJob.phase = 'loading';
      cloneJob.errors = [];
      cloneJob.startedAt = new Date().toISOString();
      cloneJob.finishedAt = null;

      const proc = spawn(CLONER_PYTHON, [CLONER_SCRIPT, '--batch', CLONER_JOBS_PATH], {
        stdio: ['ignore', 'pipe', 'pipe']
      });
      cloneJob.child = proc;

      let lineBuf = '';
      proc.stdout.on('data', async (chunk) => {
        lineBuf += chunk.toString('utf8');
        const lines = lineBuf.split(/\r?\n/);
        lineBuf = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('{')) continue;
          try {
            const evt = JSON.parse(trimmed);
            if (evt.event === 'loading') {
              cloneJob.phase = `loading (${evt.device || 'cpu'})`;
            } else if (evt.event === 'story_start') {
              cloneJob.phase = 'generating';
              cloneJob.currentStoryId = evt.storyId;
              cloneJob.currentLang = evt.lang;
            } else if (evt.event === 'story_done') {
              cloneJob.completed += 1;
              const wavName = `story-${pad2(evt.storyId)}-${evt.lang}.wav`;
              await removeExistingAudioFiles(evt.storyId, evt.lang, wavName).catch(() => {});
              const freshEdition = await readEditionFile();
              const targetStory = freshEdition.stories.find((s) => s.id === evt.storyId);
              if (targetStory && targetStory[evt.lang]) {
                targetStory[evt.lang].audioUrl = `/audio/${wavName}`;
                await writeEditionFile(freshEdition);
              }
            } else if (evt.event === 'story_error' || evt.event === 'fatal') {
              cloneJob.errors.push(evt.error || 'Unknown generation error');
            }
          } catch {
            // Ignore non-JSON log lines from TTS library
          }
        }
      });

      proc.stderr.on('data', (chunk) => {
        const msg = chunk.toString('utf8').trim();
        if (msg && /error|exception|traceback/i.test(msg)) {
          cloneJob.errors.push(msg.slice(0, 240));
        }
      });

      proc.on('close', () => {
        cloneJob.running = false;
        cloneJob.child = null;
        if (cloneJob.phase !== 'canceled') {
          cloneJob.phase = cloneJob.errors.length > 0 && cloneJob.completed === 0 ? 'failed' : 'done';
        }
        cloneJob.finishedAt = new Date().toISOString();
        fs.unlink(CLONER_JOBS_PATH).catch(() => {});
      });

      sendJson(res, 202, { ok: true, total: jobs.length, message: 'Voice generation started.' });
    } catch (err) {
      cloneJob.running = false;
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  // Creator Studio: Save or delete recorded voiceover audio
  if (pathname === '/api/studio/audio') {
    const storyId = Number(searchParams.get('storyId'));
    const lang = searchParams.get('lang');
    if (!Number.isInteger(storyId) || storyId <= 0 || (lang !== 'en' && lang !== 'hi')) {
      sendJson(res, 400, { ok: false, error: 'Valid storyId and lang (en|hi) are required' });
      return;
    }

    if (req.method === 'POST') {
      try {
        const body = await readRawBody(req, MAX_AUDIO_BYTES);
        if (body.length === 0) {
          sendJson(res, 400, { ok: false, error: 'Empty audio body' });
          return;
        }
        const edition = await readEditionFile();
        const story = edition.stories.find((s) => s.id === storyId);
        if (!story) {
          sendJson(res, 404, { ok: false, error: `Story ${storyId} not found` });
          return;
        }

        const ext = audioExtensionFromContentType(req.headers['content-type'] || '');
        const fileName = `story-${pad2(storyId)}-${lang}${ext}`;
        await fs.mkdir(AUDIO_DIR, { recursive: true });
        await removeExistingAudioFiles(storyId, lang);
        await fs.writeFile(path.join(AUDIO_DIR, fileName), body);

        const audioUrl = `/audio/${fileName}`;
        story[lang] = { ...story[lang], audioUrl };
        await writeEditionFile(edition);

        sendJson(res, 200, { ok: true, storyId, lang, audioUrl, bytes: body.length });
      } catch (err) {
        const status = err.statusCode === 413 ? 413 : 500;
        sendJson(res, status, { ok: false, error: err.message });
      }
      return;
    }

    if (req.method === 'DELETE') {
      try {
        const edition = await readEditionFile();
        const story = edition.stories.find((s) => s.id === storyId);
        if (!story) {
          sendJson(res, 404, { ok: false, error: `Story ${storyId} not found` });
          return;
        }
        await removeExistingAudioFiles(storyId, lang);
        if (story[lang]) {
          delete story[lang].audioUrl;
        }
        await writeEditionFile(edition);
        sendJson(res, 200, { ok: true, storyId, lang });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err.message });
      }
      return;
    }

    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  // Creator Studio: Fetch fresh bilingual daily draft from Google News India RSS
  if (pathname === '/api/studio/refresh-rss' && req.method === 'POST') {
    try {
      const fresh = await buildDailyBilingualEdition();
      await writeEditionFile(fresh);
      sendJson(res, 200, {
        ok: true,
        count: fresh.stories.length,
        date: fresh.date,
        liveUsed: true
      });
    } catch (err) {
      sendJson(res, 503, {
        ok: false,
        error: `Could not fetch live RSS feeds right now (${err.message}). Keeping current edition.`
      });
    }
    return;
  }

  // Creator Studio: Restore curated sample edition backup
  if (pathname === '/api/studio/restore-curated' && req.method === 'POST') {
    try {
      const raw = await fs.readFile(CURATED_BACKUP_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      await writeEditionFile(parsed);
      sendJson(res, 200, { ok: true, restored: true, count: parsed.stories?.length || 0 });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  // Creator Studio: Edit story headline / summary / script
  if (pathname === '/api/studio/script' && req.method === 'POST') {
    try {
      const raw = await readRawBody(req, 256 * 1024);
      const payload = JSON.parse(raw.toString('utf8'));
      const storyId = Number(payload.storyId);
      const lang = payload.lang;
      if (!Number.isInteger(storyId) || storyId <= 0 || (lang !== 'en' && lang !== 'hi')) {
        sendJson(res, 400, { ok: false, error: 'Valid storyId and lang (en|hi) are required' });
        return;
      }
      const edition = await readEditionFile();
      const story = edition.stories.find((s) => s.id === storyId);
      if (!story) {
        sendJson(res, 404, { ok: false, error: `Story ${storyId} not found` });
        return;
      }
      if (typeof payload.headline === 'string' && payload.headline.trim()) {
        story[lang].headline = payload.headline.trim();
      }
      if (typeof payload.summary === 'string' && payload.summary.trim()) {
        story[lang].summary = payload.summary.trim();
      }
      if (typeof payload.script === 'string' && payload.script.trim()) {
        story[lang].script = payload.script.trim();
      }
      await writeEditionFile(edition);
      sendJson(res, 200, { ok: true, storyId, lang });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  if (pathname === '/api/health') {
    try {
      const edition = await readEditionFile();
      sendJson(res, 200, {
        ok: true,
        service: 'brief25',
        storyCount: Array.isArray(edition.stories) ? edition.stories.length : 0,
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/stories') {
    const wantsLive = searchParams.get('live') === '1';
    if (wantsLive) {
      try {
        const liveEdition = await fetchLiveEdition();
        sendJson(res, 200, liveEdition);
        return;
      } catch (err) {
        const fallback = await readEditionFile();
        sendJson(res, 200, {
          ...fallback,
          liveMode: false,
          liveFallback: true,
          liveError: err.message
        });
        return;
      }
    }

    try {
      const edition = await readEditionFile();
      sendJson(res, 200, { ...edition, liveMode: false, liveFallback: false });
    } catch (err) {
      sendJson(res, 500, { error: 'Failed to load edition data', details: err.message });
    }
    return;
  }

  await serveStatic(req, res, pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`Brief25 prototype listening at http://${HOST}:${PORT}`);
});
