import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const EDITION_PATH = path.join(ROOT, 'data', 'edition.json');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const TEST_PORT = 4188;
const testAgent = new http.Agent({ keepAlive: true });

function httpRequest(pathname, { method = 'GET', timeout = 5000, headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port: TEST_PORT,
        path: pathname,
        method,
        agent: testAgent,
        headers,
        timeout
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            buf: Buffer.concat(chunks)
          });
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error(`Timeout on ${method} ${pathname}`)));
    if (body) req.write(body);
    req.end();
  });
}

function extractVoiceRegexes(source) {
  const maleMatch = source.match(/const MALE_VOICE_RE = (\/.*\/i);/);
  const femaleMatch = source.match(/const FEMALE_VOICE_RE = (\/.*\/i);/);
  assert.ok(maleMatch, 'MALE_VOICE_RE not found');
  assert.ok(femaleMatch, 'FEMALE_VOICE_RE not found');
  // Parse /pattern/flags safely without eval
  const parseLiteral = (lit) => {
    const lastSlash = lit.lastIndexOf('/');
    return new RegExp(lit.slice(1, lastSlash), lit.slice(lastSlash + 1));
  };
  return {
    maleRe: parseLiteral(maleMatch[1]),
    femaleRe: parseLiteral(femaleMatch[1])
  };
}

function splitSentencesMirror(text) {
  const cleaned = String(text || '').trim();
  if (!cleaned) return [];
  const matches = cleaned.match(/(?:[^.!?।]|\.(?=\d))+[.!?।]*/g);
  return matches ? matches.map((s) => s.trim()).filter(Boolean) : [cleaned];
}

describe('Edition Data & Media Integrity', () => {
  test('edition.json contains 25 complete bilingual stories across 7 categories', async () => {
    const edition = JSON.parse(await fs.readFile(EDITION_PATH, 'utf8'));
    assert.equal(edition.stories.length, 25);

    const ids = edition.stories.map((s) => s.id).sort((a, b) => a - b);
    assert.deepEqual(ids, Array.from({ length: 25 }, (_, i) => i + 1));

    const categories = new Set(edition.stories.map((s) => s.categoryKey));
    assert.equal(categories.size, 7);

    for (const story of edition.stories) {
      assert.ok(story.source?.url?.startsWith('https://'), `Story ${story.id} missing https source URL`);
      assert.ok(typeof story.image === 'string' && story.image.length > 0, `Story ${story.id} missing image`);
      assert.ok(Number.isFinite(story.durationSec) && story.durationSec > 0, `Story ${story.id} invalid durationSec`);
      for (const lang of ['en', 'hi']) {
        const copy = story[lang];
        assert.ok(copy?.headline?.trim(), `Story ${story.id} missing ${lang} headline`);
        assert.ok(copy?.summary?.trim(), `Story ${story.id} missing ${lang} summary`);
        assert.ok(copy?.script?.trim(), `Story ${story.id} missing ${lang} script`);
        assert.ok(Array.isArray(copy?.bullets) && copy.bullets.length === 3, `Story ${story.id} ${lang} must have 3 bullets`);
      }
    }
  });

  test('every local story image is a valid JPEG > 100 KB', async () => {
    const edition = JSON.parse(await fs.readFile(EDITION_PATH, 'utf8'));
    const localRefs = new Set();
    for (const s of edition.stories) {
      if (s.image?.startsWith('/images/')) localRefs.add(s.image);
      if (s.fallbackImage?.startsWith('/images/')) localRefs.add(s.fallbackImage);
    }
    assert.ok(localRefs.size >= 12, `Expected at least 12 local images, got ${localRefs.size}`);

    for (const ref of localRefs) {
      const fullPath = path.join(IMAGES_DIR, path.basename(ref));
      const buf = await fs.readFile(fullPath);
      assert.ok(buf.length > 102400, `${ref} should be > 100 KB (got ${buf.length})`);
      assert.equal(buf[0], 0xff, `${ref} invalid JPEG byte 0`);
      assert.equal(buf[1], 0xd8, `${ref} invalid JPEG byte 1`);
      assert.equal(buf[2], 0xff, `${ref} invalid JPEG byte 2`);
    }
  });
});

describe('Female-Only Voice Classifier & Sentence Splitter', () => {
  const maleSamples = [
    'Microsoft Madhur Online (Natural) - Hindi (India)',
    'Microsoft Hemant - Hindi (India)',
    'Microsoft Prabhat Online (Natural) - English (India)',
    'Microsoft Ravi - English (India)',
    'Rishi (en-IN)',
    'Microsoft David - English (United States)',
    'Microsoft Mark - English (United States)',
    'Google UK English Male',
    'hi-in-x-hie-local',
    'en-in-x-end-network'
  ];

  const femaleSamples = [
    'Microsoft Swara Online (Natural) - Hindi (India)',
    'Microsoft Kalpana - Hindi (India)',
    'Lekha (Enhanced) hi-IN',
    'Google हिन्दी',
    'Microsoft Neerja Online (Natural) - English (India)',
    'Microsoft Heera - English (India)',
    'Veena (en-IN)',
    'hi-in-x-hia-local',
    'en-in-x-ena-local',
    'Google UK English Female'
  ];

  for (const target of [
    { label: 'Web app.js', relPath: 'public/app.js' },
    { label: 'Mobile audioEngine.ts', relPath: 'mobile/src/services/audioEngine.ts' }
  ]) {
    test(`${target.label} rejects all male voices and accepts all female voices`, async () => {
      const src = await fs.readFile(path.join(ROOT, target.relPath), 'utf8');
      const { maleRe, femaleRe } = extractVoiceRegexes(src);

      for (const name of maleSamples) {
        assert.equal(maleRe.test(name.toLowerCase()), true, `${target.label} failed to reject male: ${name}`);
      }
      for (const name of femaleSamples) {
        const lower = name.toLowerCase();
        assert.equal(maleRe.test(lower), false, `${target.label} falsely blocked female: ${name}`);
        assert.equal(femaleRe.test(lower), true, `${target.label} failed to recognize female: ${name}`);
      }
    });
  }

  test('splits both Latin (.!?) and Devanagari danda (।) sentences while keeping decimals intact', () => {
    const en = splitSentencesMirror('Teams completed a 3.2-kilometre span. Second update! Ready for more?');
    assert.deepEqual(en, ['Teams completed a 3.2-kilometre span.', 'Second update!', 'Ready for more?']);

    const hi = splitSentencesMirror('3.2 किलोमीटर हिस्सा पूरा हुआ। दूसरा वाक्य शुरू हुआ। तीसरा समाचार देखिए!');
    assert.deepEqual(hi, ['3.2 किलोमीटर हिस्सा पूरा हुआ।', 'दूसरा वाक्य शुरू हुआ।', 'तीसरा समाचार देखिए!']);
  });
});

describe('HTTP Server Integration & Security', () => {
  let child;

  before(async () => {
    child = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], {
      env: { ...process.env, HOST: '127.0.0.1', PORT: String(TEST_PORT) },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    child.stdout?.resume();
    child.stderr?.resume();
    for (let i = 0; i < 20; i++) {
      try {
        const r = await httpRequest('/api/health');
        if (r.status === 200) return;
      } catch {
        // retry until ready
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    throw new Error('Test server failed to start');
  });

  after(() => {
    testAgent.destroy();
    if (child && !child.killed) child.kill();
  });

  test('GET /api/health returns ok, brief25, storyCount 25, and CORS header', async () => {
    const res = await httpRequest('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], '*');
    assert.match(res.headers['content-type'] || '', /application\/json;\s*charset=utf-8/i);
    const body = JSON.parse(res.buf.toString('utf8'));
    assert.equal(body.ok, true);
    assert.equal(body.service, 'brief25');
    assert.equal(body.storyCount, 25);
  });

  test('GET /api/stories serves 25 bilingual UTF-8 stories with CORS', async () => {
    const res = await httpRequest('/api/stories');
    assert.equal(res.status, 200);
    assert.equal(res.headers['access-control-allow-origin'], '*');
    const data = JSON.parse(res.buf.toString('utf8'));
    assert.equal(data.stories.length, 25);
    assert.match(data.stories[0].hi.headline, /हाई-स्पीड रेल/);
    assert.match(data.stories[24].hi.script, /ब्रीफ25/);
  });

  test('GET /api/stories?live=1 returns valid 25-story payload or curated fallback', async () => {
    const res = await httpRequest('/api/stories?live=1', { timeout: 6000 });
    assert.equal(res.status, 200);
    const data = JSON.parse(res.buf.toString('utf8'));
    assert.ok(Array.isArray(data.stories) && data.stories.length >= 5);
    assert.equal(typeof data.liveFallback, 'boolean');
  });

  test('static shell assets and all 12 local JPGs return 200 with exact MIME types', async () => {
    const checks = [
      ['/', /text\/html/i, 'Brief25'],
      ['/styles.css', /text\/css/i, '.slide-photo'],
      ['/app.js', /javascript/i, 'MALE_VOICE_RE'],
      ['/manifest.json', /application\/json/i, 'Brief25'],
      ['/sw.js', /javascript/i, 'brief25-shell-v13'],
      ['/studio', /text\/html/i, 'Brief25 Studio'],
      ['/privacy.html', /text\/html/i, 'Brief25 Privacy Policy']
    ];
    for (const [pathname, mimeRe, needle] of checks) {
      const res = await httpRequest(pathname);
      assert.equal(res.status, 200, `${pathname} expected 200`);
      assert.match(res.headers['content-type'] || '', mimeRe);
      assert.ok(res.buf.toString('utf8').includes(needle), `${pathname} missing ${needle}`);
    }

    const files = (await fs.readdir(IMAGES_DIR)).filter((f) => /^story-\d+\.jpg$/i.test(f));
    assert.equal(files.length, 12);
    for (const file of files) {
      const res = await httpRequest(`/images/${file}`);
      assert.equal(res.status, 200, `/images/${file} expected 200`);
      assert.equal(res.headers['content-type'], 'image/jpeg');
      assert.ok(res.buf.length > 102400);
    }
  });

  test('security & negative routes: blocks path traversal, rejects POST, 404s missing files', async () => {
    const trav = await httpRequest('/%2e%2e/package.json');
    assert.ok(trav.status === 403 || trav.status === 404, `Traversal should be 403/404, got ${trav.status}`);

    const post = await httpRequest('/api/stories', { method: 'POST' });
    assert.equal(post.status, 405);

    const missing = await httpRequest('/images/does-not-exist.png');
    assert.equal(missing.status, 404);
  });

  test('Creator Studio API: validates input, uploads audio, serves it, and deletes cleanly', async () => {
    const audioDir = path.join(ROOT, 'public', 'audio');
    const editionBackup = await fs.readFile(EDITION_PATH, 'utf8');
    const existingStory1 = [];
    try {
      const entries = await fs.readdir(audioDir);
      for (const name of entries) {
        if (/^story-01-en\./i.test(name)) {
          existingStory1.push({ name, buf: await fs.readFile(path.join(audioDir, name)) });
        }
      }
    } catch {
      // No audio directory yet
    }

    try {
      const bad = await httpRequest('/api/studio/audio?storyId=abc&lang=fr', { method: 'POST' });
      assert.equal(bad.status, 400);

      const fakeAudio = Buffer.from('FAKE_WEBM_AUDIO_BYTES_FOR_TEST');
      const upload = await httpRequest('/api/studio/audio?storyId=1&lang=en', {
        method: 'POST',
        headers: {
          'Content-Type': 'audio/webm',
          'Content-Length': String(fakeAudio.length)
        },
        body: fakeAudio
      });
      assert.equal(upload.status, 200);
      const upJson = JSON.parse(upload.buf.toString('utf8'));
      assert.equal(upJson.ok, true);
      assert.equal(upJson.audioUrl, '/audio/story-01-en.webm');

      const served = await httpRequest('/audio/story-01-en.webm');
      assert.equal(served.status, 200);
      assert.equal(served.headers['content-type'], 'audio/webm');
      assert.equal(served.buf.toString('utf8'), 'FAKE_WEBM_AUDIO_BYTES_FOR_TEST');

      const del = await httpRequest('/api/studio/audio?storyId=1&lang=en', { method: 'DELETE' });
      assert.equal(del.status, 200);
      const delJson = JSON.parse(del.buf.toString('utf8'));
      assert.equal(delJson.ok, true);

      const afterDel = await httpRequest('/audio/story-01-en.webm');
      assert.equal(afterDel.status, 404);

      const edition = JSON.parse(await fs.readFile(EDITION_PATH, 'utf8'));
      assert.equal(edition.stories[0].en.audioUrl, undefined);
    } finally {
      await fs.writeFile(EDITION_PATH, editionBackup, 'utf8');
      if (existingStory1.length > 0) {
        await fs.mkdir(audioDir, { recursive: true });
        for (const item of existingStory1) {
          await fs.writeFile(path.join(audioDir, item.name), item.buf);
        }
      }
    }
  });

  test('Voice Clone Studio API: status, sample upload/serve/delete, and missing-engine guard', async () => {
    const statusRes = await httpRequest('/api/studio/voice-clone/status');
    assert.equal(statusRes.status, 200);
    const status = JSON.parse(statusRes.buf.toString('utf8'));
    assert.equal(status.ok, true);
    assert.equal(typeof status.hasSample, 'boolean');
    assert.equal(typeof status.engineReady, 'boolean');
    assert.ok(status.job);

    // Ensure clean starting state before testing sample flow
    await httpRequest('/api/studio/voice-sample', { method: 'DELETE' });

    const genNoSample = await httpRequest('/api/studio/voice-clone/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: Buffer.from(JSON.stringify({ storyIds: [1], lang: 'en' }))
    });
    assert.equal(genNoSample.status, 400);

    // Upload minimal valid 44-byte RIFF/WAV header
    const wavHeader = Buffer.alloc(44);
    wavHeader.write('RIFF', 0);
    wavHeader.writeUInt32LE(36, 4);
    wavHeader.write('WAVE', 8);
    wavHeader.write('fmt ', 12);
    wavHeader.writeUInt32LE(16, 16);
    wavHeader.writeUInt16LE(1, 20);
    wavHeader.writeUInt16LE(1, 22);
    wavHeader.writeUInt32LE(22050, 24);
    wavHeader.writeUInt32LE(44100, 28);
    wavHeader.writeUInt16LE(2, 32);
    wavHeader.writeUInt16LE(16, 34);
    wavHeader.write('data', 36);
    wavHeader.writeUInt32LE(0, 40);

    const up = await httpRequest('/api/studio/voice-sample', {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav', 'Content-Length': String(wavHeader.length) },
      body: wavHeader
    });
    assert.equal(up.status, 200);

    const getSample = await httpRequest('/api/studio/voice-sample');
    assert.equal(getSample.status, 200);
    assert.equal(getSample.headers['content-type'], 'audio/wav');

    // Without .venv installed, generate should cleanly return 503 with setup command hint
    if (!status.engineReady) {
      const genNoEngine = await httpRequest('/api/studio/voice-clone/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: Buffer.from(JSON.stringify({ storyIds: [1], lang: 'en' }))
      });
      assert.equal(genNoEngine.status, 503);
      assert.match(genNoEngine.buf.toString('utf8'), /setup\.ps1/);
    }

    const del = await httpRequest('/api/studio/voice-sample', { method: 'DELETE' });
    assert.equal(del.status, 200);

    const missingSample = await httpRequest('/api/studio/voice-sample');
    assert.equal(missingSample.status, 404);
  });

  test('static dist/ build contains public player + privacy policy and excludes /studio', async () => {
    const distDir = path.join(ROOT, 'dist');
    const mustExist = [
      'index.html',
      'styles.css',
      'app.js',
      'sw.js',
      'manifest.json',
      'privacy.html',
      'edition.json',
      '_headers',
      '.nojekyll',
      path.join('images', 'story-05.jpg'),
      path.join('audio', 'story-01-en.mp3'),
      path.join('audio', 'story-01-hi.mp3')
    ];
    for (const rel of mustExist) {
      const stat = await fs.stat(path.join(distDir, rel));
      assert.ok(stat.isFile() && (rel === '.nojekyll' || stat.size > 0), `dist/${rel} missing or empty`);
    }
    const studioInDist = await fs.stat(path.join(distDir, 'studio.html')).catch(() => null);
    assert.equal(studioInDist, null, 'studio.html must NOT be bundled into public dist/');
  });

  test('GitHub Pages workflow configures daily 6 AM IST schedule and refresh pipeline', async () => {
    const wfPath = path.join(ROOT, '.github', 'workflows', 'deploy-pages.yml');
    const wf = await fs.readFile(wfPath, 'utf8');
    assert.match(wf, /cron:\s*["']15 0 \* \* \*["']/);
    assert.match(wf, /workflow_dispatch:/);
    assert.match(wf, /refresh-daily-edition\.mjs/);
    assert.match(wf, /GEMINI_API_KEY:\s*\$\{\{\s*secrets\.GEMINI_API_KEY\s*\}\}/);
    assert.match(wf, /GROQ_API_KEY:\s*\$\{\{\s*secrets\.GROQ_API_KEY\s*\}\}/);
    assert.match(wf, /generate-female-audio\.py --force --no-curated --concurrency 3/);
  });

  test('Web player fixes SVG play/pause toggle, adds volume/mute controls, and sanitizes speech', async () => {
    const html = await fs.readFile(path.join(ROOT, 'public', 'index.html'), 'utf8');
    const appJs = await fs.readFile(path.join(ROOT, 'public', 'app.js'), 'utf8');
    assert.ok(html.includes('id="volumeSlider"'), 'index.html missing volumeSlider');
    assert.ok(html.includes('id="muteBtn"'), 'index.html missing muteBtn');
    assert.ok(html.includes('id="settingsVolumeSlider"'), 'index.html missing settingsVolumeSlider');
    assert.ok(appJs.includes("toggleAttribute('hidden'"), 'app.js must toggle hidden attribute for SVGs');
    assert.equal(appJs.includes('el.playIcon.hidden ='), false, 'must not assign .hidden on SVGElement');
    assert.equal(appJs.includes('el.pauseIcon.hidden ='), false, 'must not assign .hidden on SVGElement');
    assert.ok(appJs.includes('function sanitizeForSpeech('), 'app.js missing sanitizeForSpeech');

    const ttsPy = await fs.readFile(path.join(ROOT, 'scripts', 'generate-female-audio.py'), 'utf8');
    assert.ok(ttsPy.includes('def sanitize_for_tts('), 'generate-female-audio.py missing sanitize_for_tts');

    const refreshJs = await fs.readFile(path.join(ROOT, 'scripts', 'refresh-daily-edition.mjs'), 'utf8');
    assert.ok(refreshJs.includes('livemint.com/rss/'), 'refresh script should use Livemint direct RSS');
    assert.ok(refreshJs.includes('feeds.feedburner.com/ndtv'), 'refresh script should use NDTV direct RSS');
    assert.ok(refreshJs.includes('feeds.bbci.co.uk/news/'), 'refresh script should use BBC direct RSS');
    assert.equal(refreshJs.includes('Reported by ${item.sourceName}'), false, 'must not inject Reported by filler');
    assert.equal(refreshJs.includes('In related coverage,'), false, 'must not inject In related coverage filler');

    assert.equal(html.includes('id="liveCaptionBar"'), false, 'duplicate liveCaptionBar must be removed');
    assert.ok(appJs.includes('function renderWordTokens('), 'app.js missing renderWordTokens');
    assert.ok(appJs.includes('function buildWordTimeline('), 'app.js missing buildWordTimeline');
    assert.ok(appJs.includes('function startBackdropSlideshow('), 'app.js missing startBackdropSlideshow');
    assert.ok(appJs.includes('function getStoryImageReel('), 'app.js missing getStoryImageReel');
    assert.ok(ttsPy.includes('boundary="WordBoundary"'), 'generate-female-audio.py must request WordBoundary timestamps');

    const stylesCss = await fs.readFile(path.join(ROOT, 'public', 'styles.css'), 'utf8');
    assert.ok(stylesCss.includes('.slide-photo-layer'), 'styles.css missing .slide-photo-layer');
    assert.ok(stylesCss.includes('@keyframes kbPanRight'), 'styles.css missing Ken Burns keyframes');
    assert.ok(refreshJs.includes('function polishHeadline('), 'refresh script missing polishHeadline');
    assert.ok(refreshJs.includes('buildStoryImageReel('), 'refresh script missing buildStoryImageReel');
    assert.ok(refreshJs.includes('function upgradeImageToHd('), 'refresh script missing upgradeImageToHd');
    assert.ok(refreshJs.includes('function imageCanonicalKey('), 'refresh script missing imageCanonicalKey');
    assert.ok(refreshJs.includes('function stripDatesAndDatelines('), 'refresh script missing stripDatesAndDatelines');
    assert.ok(refreshJs.includes('async function callGroqBatch('), 'refresh script missing callGroqBatch');
    assert.ok(refreshJs.includes('overlapRatio(trimmed, cleanHead) <= 0.45'), 'refresh script missing non-repetitive subheadline guard');
    assert.ok(refreshJs.includes('function scoreStoryImportance('), 'refresh script missing importance ranker');
    assert.ok(refreshJs.includes('function verifyCategory('), 'refresh script missing category verifier');
    assert.ok(refreshJs.includes('function fixUnmatchedQuotes('), 'refresh script missing unmatched quote cleaner');
    assert.ok(appJs.includes('layer.naturalWidth < 760'), 'app.js missing HD naturalWidth guard');
    assert.ok(html.includes('property="og:title"'), 'index.html missing og:title');
    assert.ok(html.includes('property="og:image"'), 'index.html missing og:image');
    assert.ok(html.includes('href="./privacy.html"'), 'index.html missing Privacy Policy link in Settings');

    const storageTs = await fs.readFile(path.join(ROOT, 'mobile', 'src', 'services', 'storage.ts'), 'utf8');
    const storySlideTsx = await fs.readFile(path.join(ROOT, 'mobile', 'src', 'components', 'StorySlide.tsx'), 'utf8');
    assert.ok(storageTs.includes('https://sabhishek78.github.io/brief25'), 'mobile default serverUrl must point to live site');
    assert.equal(storySlideTsx.includes('liveCaptionBar'), false, 'mobile StorySlide must not render duplicate liveCaptionBar');
  });
});
