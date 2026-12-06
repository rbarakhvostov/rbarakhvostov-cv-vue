import { describe, expect, it } from 'vitest';

import { hasFeedbackErrors, validateFeedback } from '../validateFeedback';

describe('validateFeedback', () => {
  it('flags empty and whitespace-only fields as required', () => {
    expect(validateFeedback('', '', '')).toEqual({
      name: 'required',
      email: 'required',
      message: 'required',
    });
    expect(validateFeedback('   ', '   ', '   ')).toEqual({
      name: 'required',
      email: 'required',
      message: 'required',
    });
  });

  it('accepts trimmed non-empty fields', () => {
    expect(validateFeedback('Ada', 'ada@example.com', 'Hi there')).toEqual({
      name: null,
      email: null,
      message: null,
    });
  });

  it('flags a malformed email as invalid rather than required', () => {
    for (const value of [
      'ada',
      'ada@',
      '@example.com',
      'ada@example',
      'a b@c.d',
    ]) {
      expect(validateFeedback('Ada', value, 'Hi there').email).toBe('invalid');
    }
  });

  it('ignores surrounding whitespace in the email', () => {
    expect(
      validateFeedback('Ada', '  ada@example.com  ', 'Hi').email,
    ).toBeNull();
  });
});

describe('hasFeedbackErrors', () => {
  it('is true if any field is invalid', () => {
    expect(
      hasFeedbackErrors({ name: 'required', email: null, message: null }),
    ).toBe(true);
    expect(
      hasFeedbackErrors({ name: null, email: 'invalid', message: null }),
    ).toBe(true);
    expect(hasFeedbackErrors({ name: null, email: null, message: null })).toBe(
      false,
    );
  });
});
