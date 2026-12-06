import { describe, expect, it } from 'vitest';

import { CAREER_START_YEAR } from '../../data/career';
import { fillExperienceYears, getExperienceYears } from '../experienceYears';

describe('getExperienceYears', () => {
  it('counts whole years since the first job', () => {
    expect(getExperienceYears(new Date(2026, 5, 15))).toBe(
      2026 - CAREER_START_YEAR,
    );
  });

  // Даты собираются в локальном времени: `getFullYear` тоже локальный, и
  // UTC-литерал в часовом поясе впереди Гринвича уехал бы на год вперёд.
  it('rolls over on 1 January', () => {
    expect(getExperienceYears(new Date(2026, 11, 31, 23, 59, 59))).toBe(6);
    expect(getExperienceYears(new Date(2027, 0, 1))).toBe(7);
  });

  it('defaults to the current date', () => {
    expect(getExperienceYears()).toBe(
      new Date().getFullYear() - CAREER_START_YEAR,
    );
  });
});

describe('fillExperienceYears', () => {
  it('replaces every token occurrence', () => {
    expect(fillExperienceYears('{years} and {years}', 7)).toBe('7 and 7');
  });

  it('leaves a string without the token alone', () => {
    expect(fillExperienceYears('no token here', 7)).toBe('no token here');
  });
});
