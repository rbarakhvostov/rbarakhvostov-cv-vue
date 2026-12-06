import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import ResumeToolbar from '../ResumeToolbar.vue';

describe('ResumeToolbar', () => {
  it('paints only the theme toggle from the document theme', () => {
    const wrapper = mount(ResumeToolbar);
    const [langToggle, themeToggle] = wrapper.findAll('.segmented');

    // Локаль известна серверу, поэтому языковому переключателю проп не нужен.
    expect(langToggle?.classes()).not.toContain('segmented--theme');
    expect(themeToggle?.classes()).toContain('segmented--theme');

    expect(
      themeToggle
        ?.findAll('button')
        .map((button) => button.attributes('data-value')),
    ).toEqual(['light', 'dark', 'system']);

    wrapper.unmount();
  });

  it('gives every theme segment an accessible name and an icon', () => {
    const wrapper = mount(ResumeToolbar);
    const [, themeToggle] = wrapper.findAll('.segmented');

    themeToggle?.findAll('button').forEach((button) => {
      expect(button.attributes('aria-label')).toBeTruthy();
      expect(button.find('svg').attributes('aria-hidden')).toBe('true');
    });

    wrapper.unmount();
  });
});
