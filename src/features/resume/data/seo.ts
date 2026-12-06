import type { Locale, SeoCopy } from '../types';
import {
  fillExperienceYears,
  getExperienceYears,
} from '../utils/experienceYears';

export const SITE_URL = 'https://roman-barakhvostov-cv.netlify.app';

// `lastmod` в sitemap. Двигать при правке контента резюме (`data/`, `locales/`),
// а не при правке вёрстки: дата сборки меняла бы её на каждый деплой, а Google
// перестаёт верить `lastmod`, который систематически расходится с контентом.
export const CONTENT_UPDATED = '2026-11-26';

export const OG_IMAGE_PATH = '/og-image.png';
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
    title: 'Roman Barakhvostov — Senior Frontend Developer (React, Next.js)',
    description:
      'Senior Frontend Developer with {years}+ years building production UIs in React, Next.js, TypeScript and Vue. Experience at Alfa-Bank, Senla, GP Solutions and EPAM.',
    ogLocale: 'en_US',
    imageAlt: 'Roman Barakhvostov — Senior Frontend Developer',
    firstName: 'Roman',
    lastName: 'Barakhvostov',
  },
  ru: {
    title: 'Роман Барахвостов — Senior Frontend-разработчик (React, Next.js)',
    description:
      'Senior Frontend-разработчик, более {years} лет в продакшене: React, Next.js, TypeScript, Vue. Опыт работы в Альфа-Банке, Senla, GP Solutions и EPAM. Резюме и контакты.',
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
