import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { OG_IMAGE_VERSION } from '../seo';

const OG_IMAGE = resolve(process.cwd(), 'public/og-image.png');

describe('OG_IMAGE_VERSION', () => {
  // Картинка — готовый файл, его рисует `scripts/build-og-image.mjs` руками.
  // Перерисовали и не подняли версию — соцсети и сканеры продолжат отдавать
  // закэшированную старую по прежнему URL.
  it('matches the committed og-image, else bump it after regenerating', () => {
    const hash = createHash('sha256')
      .update(readFileSync(OG_IMAGE))
      .digest('hex');

    expect(OG_IMAGE_VERSION).toBe(hash.slice(0, 8));
  });
});
