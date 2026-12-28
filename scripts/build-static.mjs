import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const EDITION_PATH = path.join(ROOT, 'data', 'edition.json');
const DIST_DIR = path.join(ROOT, 'dist');

// Public read-only player files ONLY — never bundle /studio into public hosting
const SHELL_FILES = [
  'index.html',
  'styles.css',
  'app.js',
  'manifest.json',
  'sw.js',
  'privacy.html'
];

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  let count = 0;
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      count += await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
      count += 1;
    }
  }
  return count;
}

async function main() {
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(DIST_DIR, { recursive: true });

  let fileCount = 0;
  for (const file of SHELL_FILES) {
    await fs.copyFile(path.join(PUBLIC_DIR, file), path.join(DIST_DIR, file));
    fileCount += 1;
  }

  // Copy images/
  const imagesSrc = path.join(PUBLIC_DIR, 'images');
  try {
    fileCount += await copyDir(imagesSrc, path.join(DIST_DIR, 'images'));
  } catch {
    // No images folder
  }

  // Copy audio/ if any recorded clips exist
  let audioCount = 0;
  const audioSrc = path.join(PUBLIC_DIR, 'audio');
  try {
    const audioFiles = (await fs.readdir(audioSrc)).filter((f) => !f.startsWith('.'));
    if (audioFiles.length > 0) {
      await fs.mkdir(path.join(DIST_DIR, 'audio'), { recursive: true });
      for (const f of audioFiles) {
        await fs.copyFile(path.join(audioSrc, f), path.join(DIST_DIR, 'audio', f));
        audioCount += 1;
        fileCount += 1;
      }
    }
  } catch {
    // No recorded audio yet
  }

  // Copy edition.json for static hosting
  const editionRaw = await fs.readFile(EDITION_PATH, 'utf8');
  const edition = JSON.parse(editionRaw);
  await fs.writeFile(path.join(DIST_DIR, 'edition.json'), JSON.stringify(edition, null, 2) + '\n', 'utf8');
  fileCount += 1;

  // Cloudflare Pages headers (UTF-8, CORS, smart caching)
  const headers = `/*
  Access-Control-Allow-Origin: *
  X-Content-Type-Options: nosniff

/index.html
  Cache-Control: no-cache

/edition.json
  Content-Type: application/json; charset=utf-8
  Cache-Control: no-cache

/sw.js
  Cache-Control: no-cache

/app.js
  Cache-Control: no-cache

/styles.css
  Cache-Control: no-cache

/audio/*
  Cache-Control: no-cache

/images/*
  Cache-Control: public, max-age=86400
`;
  await fs.writeFile(path.join(DIST_DIR, '_headers'), headers, 'utf8');
  fileCount += 1;

  // Disable Jekyll processing on GitHub Pages
  await fs.writeFile(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');
  fileCount += 1;

  console.log(
    `BUILD_STATIC_OK: ${fileCount} files, ${edition.stories?.length || 0} stories, ${audioCount} audio clips -> dist/`
  );
}

main().catch((err) => {
  console.error('BUILD_STATIC_FAILED:', err);
  process.exit(1);
});
