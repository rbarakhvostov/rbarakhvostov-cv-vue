import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import { getResumeCopy } from '../../locales';
import { getExperienceYears } from '../../utils/experienceYears';
import ResumeSummary from '../ResumeSummary.vue';

describe('ResumeSummary', () => {
  it('highlights the title and years in English and Russian summaries', () => {
    const years = getExperienceYears();
    const en = getResumeCopy('en');
    const ru = getResumeCopy('ru');

    const enWrapper = mount(ResumeSummary, {
      props: { summary: en.summary, newTabHint: en.newTabHint },
    });
    const ruWrapper = mount(ResumeSummary, {
      props: { summary: ru.summary, newTabHint: ru.newTabHint },
    });

    expect(
      enWrapper.findAll('.summary__highlight').map((node) => node.text()),
    ).toEqual(['Senior Frontend Developer', `${years} years`]);
    expect(
      ruWrapper.findAll('.summary__highlight').map((node) => node.text()),
    ).toEqual(['Senior Frontend-разработчик', `${years}-летним`]);
  });

  it('leaves no unresolved placeholder in the rendered summary', () => {
    const wrapper = mount(ResumeSummary, {
      props: {
        summary: getResumeCopy('en').summary,
        newTabHint: getResumeCopy('en').newTabHint,
      },
    });

    expect(wrapper.text()).not.toContain('{years}');
  });
});
