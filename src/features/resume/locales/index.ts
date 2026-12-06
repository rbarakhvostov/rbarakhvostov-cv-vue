import type { Locale, ResumeCopy } from '../types';
import {
  fillExperienceYears,
  getExperienceYears,
} from '../utils/experienceYears';
import { en } from './en';
import { ru } from './ru';

export const locales: Record<Locale, ResumeCopy> = {
  en,
  ru,
};

// Стаж подставляется здесь, а не в компонентах: тогда ни один вызывающий код не
// меняется, а число не может разойтись между страницей, JSON-LD и описанием.
export const getResumeCopy = (locale: Locale): ResumeCopy => {
  const copy = locales[locale];
  const years = getExperienceYears();

  return {
    ...copy,
    summary: fillExperienceYears(copy.summary, years),
  };
};
