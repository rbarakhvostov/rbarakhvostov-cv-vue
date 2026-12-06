import { describe, expect, it } from 'vitest';

import { getExperienceYears } from '../../utils/experienceYears';
import { PDF_EXPERIENCE_YEARS } from '../career';

describe('PDF_EXPERIENCE_YEARS', () => {
  // Страница считает стаж от текущей даты, PDF в public/uploads/ — готовые
  // файлы с числом внутри. Разойтись они обязаны 1 января, и это единственное
  // место, где расхождение видно до того, как его увидит читатель резюме.
  // Упало — перезалить оба PDF и поднять константу, а не наоборот.
  it('matches the rendered experience, else the PDFs need re-exporting', () => {
    expect(PDF_EXPERIENCE_YEARS).toBe(getExperienceYears());
  });
});
