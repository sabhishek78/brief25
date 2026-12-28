import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const MOBILE_ROOT = path.join(ROOT, 'mobile');

describe('Web <-> Mobile Data & Asset Parity', () => {
  test('mobile/src/data/edition.json matches root data/edition.json', async () => {
    const webEdition = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'edition.json'), 'utf8'));
    const mobileEdition = JSON.parse(
      await fs.readFile(path.join(MOBILE_ROOT, 'src', 'data', 'edition.json'), 'utf8')
    );

    assert.equal(mobileEdition.stories.length, webEdition.stories.length);
    for (let i = 0; i < webEdition.stories.length; i++) {
      assert.equal(mobileEdition.stories[i].id, webEdition.stories[i].id);
      assert.equal(mobileEdition.stories[i].en.headline, webEdition.stories[i].en.headline);
      assert.equal(mobileEdition.stories[i].hi.headline, webEdition.stories[i].hi.headline);
      assert.equal(mobileEdition.stories[i].image, webEdition.stories[i].image);
    }
  });

  test('all local JPGs exist in mobile/assets/images and localImages.ts', async () => {
    const mobileEdition = JSON.parse(
      await fs.readFile(path.join(MOBILE_ROOT, 'src', 'data', 'edition.json'), 'utf8')
    );
    const mapSrc = await fs.readFile(
      path.join(MOBILE_ROOT, 'src', 'data', 'localImages.ts'),
      'utf8'
    );

    const localRefs = new Set();
    for (const s of mobileEdition.stories) {
      if (s.image?.startsWith('/images/')) localRefs.add(s.image);
      if (s.fallbackImage?.startsWith('/images/')) localRefs.add(s.fallbackImage);
    }

    for (const ref of localRefs) {
      const fileName = path.basename(ref);
      const buf = await fs.readFile(path.join(MOBILE_ROOT, 'assets', 'images', fileName));
      assert.ok(buf.length > 102400, `mobile asset ${fileName} too small`);
      assert.equal(buf[0], 0xff);
      assert.equal(buf[1], 0xd8);
      assert.ok(mapSrc.includes(`'${ref}':`), `localImages.ts missing mapping for ${ref}`);
    }
  });
});

describe('Expo Native & EAS Configuration', () => {
  test('app.json configures Brief25 branding, dark theme, and background audio', async () => {
    const cfg = JSON.parse(await fs.readFile(path.join(MOBILE_ROOT, 'app.json'), 'utf8'));
    const expo = cfg.expo;
    assert.equal(expo.name, 'Brief25');
    assert.equal(expo.slug, 'brief25');
    assert.equal(expo.userInterfaceStyle, 'dark');
    assert.ok(expo.ios?.infoPlist?.UIBackgroundModes?.includes('audio'));
    assert.ok(expo.android?.permissions?.includes('FOREGROUND_SERVICE_MEDIA_PLAYBACK'));
    assert.ok(expo.plugins?.includes('expo-audio'));
  });

  test('eas.json configures development, preview APK, and production profiles', async () => {
    const eas = JSON.parse(await fs.readFile(path.join(MOBILE_ROOT, 'eas.json'), 'utf8'));
    assert.ok(eas.build?.development);
    assert.equal(eas.build?.preview?.android?.buildType, 'apk');
    assert.ok(eas.build?.production);
  });
});
