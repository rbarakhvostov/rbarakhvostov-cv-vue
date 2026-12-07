import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const STAMP = resolve(process.cwd(), 'scripts/pdf-stamp.json');

type Stamp = {
  files: readonly string[];
  hash: string;
};

const isStamp = (value: unknown): value is Stamp => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const stamp = value as Record<string, unknown>;

  return (
    Array.isArray(stamp.files) &&
    stamp.files.every((file) => typeof file === 'string') &&
    typeof stamp.hash === 'string'
  );
};

// Список файлов берём из самого стампа, а не повторяем здесь: иначе два списка
// разъехались бы, и guard замолчал бы ровно на том модуле, который забыли
// добавить в тест.
const hashContent = (files: readonly string[]): string => {
  const hash = createHash('sha256');

  for (const file of files) {
    hash.update(file);
    hash.update(readFileSync(resolve(process.cwd(), file)));
  }

  return hash.digest('hex').slice(0, 16);
};

describe('pdf-stamp.json', () => {
  // PDF в public/uploads/ печатаются из тех же модулей, но файлами, поэтому
  // правка текста без перепечатки проходит молча — пока не упадёт здесь.
  // Чинится прогоном `npm run build:pdf`, а не правкой стампа руками.
  it('matches the resume sources, else the PDFs need rebuilding', () => {
    const parsed: unknown = JSON.parse(readFileSync(STAMP, 'utf8'));

    expect(isStamp(parsed)).toBe(true);

    const stamp = parsed as Stamp;

    expect(
      hashContent(stamp.files),
      'resume text changed since the PDFs were printed — run `npm run build:pdf`',
    ).toBe(stamp.hash);
  });
});
