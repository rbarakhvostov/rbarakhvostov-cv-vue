import { CAREER_START_YEAR } from '../data/career';

export const EXPERIENCE_YEARS_TOKEN = '{years}';

export const getExperienceYears = (now: Date = new Date()): number => {
  return now.getFullYear() - CAREER_START_YEAR;
};

export const fillExperienceYears = (value: string, years: number): string => {
  // `split`/`join`, а не `replaceAll`: тот появился только в ES2021, а
  // ослаблять `lib` в tsconfig ради одной подстановки незачем.
  return value.split(EXPERIENCE_YEARS_TOKEN).join(String(years));
};
