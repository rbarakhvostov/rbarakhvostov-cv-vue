import type { Locale, SeoCopy } from '../types';
import {
  fillExperienceYears,
  getExperienceYears,
} from '../utils/experienceYears';

export const SITE_URL = 'https://roman-barakhvostov-cv.netlify.app';

// `lastmod` в sitemap. Двигать при правке контента резюме (`data/`, `locales/`),
// а не при правке вёрстки: дата сборки меняла бы её на каждый деплой, а Google
// перестаёт верить `lastmod`, который систематически расходится с контентом.
export const CONTENT_UPDATED = '2026-12-07';

// Соцсети и сканеры превью кэшируют картинку по URL, поэтому перерисованный
// og-image под старым адресом месяцами показывается старым. Версия —
// первые 8 символов sha256 файла; `__tests__/seo.spec.ts` падает, если файл
// перегенерирован, а версия нет.
export const OG_IMAGE_VERSION = '520c749b';
export const OG_IMAGE_PATH = `/og-image.png?v=${OG_IMAGE_VERSION}`;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export const LOCALES = ['en', 'ru'] as const satisfies readonly Locale[];

export const LOCALE_PATHS = {
  en: '/',
  ru: '/ru/',
} as const satisfies Record<Locale, string>;

export const DEFAULT_LOCALE: Locale = 'en';

export const absoluteUrl = (path: string): string => `${SITE_URL}${path}`;

export const seoCopy = {
  en: {
    title: 'Roman Barakhvostov — Senior Frontend Developer (React)',
    description:
      'Senior Frontend Developer: {years}+ years of React, Next.js, TypeScript and Vue at Alfa-Bank, Senla, GP Solutions and EPAM.',
    ogLocale: 'en_US',
    imageAlt: 'Roman Barakhvostov — Senior Frontend Developer',
    firstName: 'Roman',
    lastName: 'Barakhvostov',
  },
  ru: {
    title: 'Роман Барахвостов — Senior Frontend-разработчик (React)',
    description:
      'Senior Frontend-разработчик: более {years} лет с React, Next.js, TypeScript и Vue в Альфа-Банке, Senla, GP Solutions и EPAM.',
    ogLocale: 'ru_RU',
    imageAlt: 'Роман Барахвостов — Senior Frontend-разработчик',
    firstName: 'Роман',
    lastName: 'Барахвостов',
  },
} as const satisfies Record<Locale, SeoCopy>;

export const getSeoCopy = (locale: Locale): SeoCopy => {
  const copy = seoCopy[locale];

  return {
    ...copy,
    description: fillExperienceYears(copy.description, getExperienceYears()),
  };
};
