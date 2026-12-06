import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { beforeAll, describe, expect, it, vi } from 'vitest';

const INDEX_HTML = resolve(process.cwd(), 'index.html');

let source = '';

type Globals = {
  pathname?: string;
  search?: string;
  hash?: string;
  stored?: Record<string, string>;
  storageThrows?: boolean;
  languages?: readonly string[];
  prefersLight?: boolean;
};

type Result = {
  replaced: string | null;
  theme: string | undefined;
  themePref: string | undefined;
};

const run = ({
  pathname = '/',
  search = '',
  hash = '',
  stored = {},
  storageThrows = false,
  languages = ['en-US'],
  prefersLight = false,
}: Globals): Result => {
  const replace = vi.fn();
  const root: { dataset: { theme?: string; themePref?: string } } = {
    dataset: {},
  };

  const localStorageStub = {
    getItem: (key: string): string | null => {
      if (storageThrows) {
        throw new Error('blocked');
      }

      return stored[key] ?? null;
    },
  };

  const invoke = new Function(
    'location',
    'localStorage',
    'navigator',
    'window',
    'document',
    source,
  ) as (
    location: unknown,
    localStorage: unknown,
    navigator: unknown,
    window: unknown,
    document: unknown,
  ) => void;

  invoke(
    { pathname, search, hash, replace },
    localStorageStub,
    { languages },
    { matchMedia: () => ({ matches: prefersLight }) },
    { documentElement: root },
  );

  return {
    replaced: replace.mock.calls[0]?.[0] ?? null,
    theme: root.dataset.theme,
    themePref: root.dataset.themePref,
  };
};

describe('инлайн-скрипт index.html', () => {
  beforeAll(() => {
    const html = readFileSync(INDEX_HTML, 'utf8');
    const match = /<script>([\s\S]*?)<\/script>/.exec(html);

    if (!match?.[1]) {
      throw new Error('В index.html не найден инлайн-скрипт.');
    }

    source = match[1];
  });

  describe('выбор языка', () => {
    it('уводит русский браузер с корня на /ru/', () => {
      expect(run({ languages: ['ru-RU', 'en-US'] }).replaced).toBe('/ru/');
    });

    it('оставляет английский браузер на корне', () => {
      expect(run({ languages: ['en-US'] }).replaced).toBeNull();
    });

    it('игнорирует неподдерживаемые языки и берёт первый знакомый', () => {
      expect(run({ languages: ['de-DE', 'ru'] }).replaced).toBe('/ru/');
      expect(run({ languages: ['de-DE', 'fr'] }).replaced).toBeNull();
    });

    it('подчиняется сохранённому выбору EN даже в русском браузере', () => {
      expect(
        run({ languages: ['ru-RU'], stored: { 'rb-resume-lang': 'en' } })
          .replaced,
      ).toBeNull();
    });

    it('уважает сохранённый выбор RU в английском браузере', () => {
      expect(
        run({ languages: ['en-US'], stored: { 'rb-resume-lang': 'ru' } })
          .replaced,
      ).toBe('/ru/');
    });

    it('считает испорченное значение в storage отсутствующим', () => {
      expect(
        run({ languages: ['ru-RU'], stored: { 'rb-resume-lang': 'de' } })
          .replaced,
      ).toBe('/ru/');
    });

    it('никогда не уводит с /ru/ — явный адрес сильнее', () => {
      expect(
        run({
          pathname: '/ru/',
          languages: ['ru-RU'],
          stored: { 'rb-resume-lang': 'ru' },
        }).replaced,
      ).toBeNull();
    });

    it('переносит query и hash при редиректе', () => {
      expect(
        run({ languages: ['ru'], search: '?a=1', hash: '#toggle-goatcounter' })
          .replaced,
      ).toBe('/ru/?a=1#toggle-goatcounter');
    });

    it('при недоступном storage опирается на язык браузера', () => {
      expect(run({ storageThrows: true, languages: ['ru-RU'] }).replaced).toBe(
        '/ru/',
      );
    });
  });

  describe('тема', () => {
    it('берёт сохранённое значение', () => {
      const result = run({ stored: { 'rb-resume-theme': 'light' } });

      expect(result.theme).toBe('light');
      expect(result.themePref).toBe('light');
    });

    it('иначе следует системной', () => {
      expect(run({ prefersLight: true }).theme).toBe('light');
      expect(run({ prefersLight: false }).theme).toBe('dark');
    });

    it('без сохранённого выбора помечает предпочтение системным', () => {
      expect(run({ prefersLight: true }).themePref).toBe('system');
    });

    it('считает сохранённое system обращением к системной теме', () => {
      const result = run({
        stored: { 'rb-resume-theme': 'system' },
        prefersLight: true,
      });

      expect(result.theme).toBe('light');
      expect(result.themePref).toBe('system');
    });

    it('считает испорченное значение темы отсутствующим', () => {
      const result = run({
        stored: { 'rb-resume-theme': 'neon' },
        prefersLight: true,
      });

      expect(result.theme).toBe('light');
      expect(result.themePref).toBe('system');
    });

    it('не трогает тему, когда уводит на другую локаль', () => {
      const result = run({ languages: ['ru'] });

      expect(result.theme).toBeUndefined();
      expect(result.themePref).toBeUndefined();
    });

    // Пилюля в переключателе темы рисуется селектором по этим атрибутам, так
    // что они обязаны быть в разметке ещё до того, как отработает скрипт.
    it('отдаёт data-theme и data-theme-pref на <html> до выполнения скрипта', () => {
      expect(readFileSync(INDEX_HTML, 'utf8')).toContain(
        '<html lang="en" data-theme="dark" data-theme-pref="system">',
      );
    });
  });
});
