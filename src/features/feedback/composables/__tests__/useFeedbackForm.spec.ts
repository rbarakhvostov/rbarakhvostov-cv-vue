import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import { WEB3FORMS_ENDPOINT } from '../../data/web3forms';
import { useFeedbackForm } from '../useFeedbackForm';

const mockFetchOnce = (body: unknown, ok = true): void => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok,
      json: () => Promise.resolve(body),
    }),
  );
};

describe('useFeedbackForm', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('blocks submit and reports field errors when required fields are empty', async () => {
    const form = useFeedbackForm();
    vi.stubGlobal('fetch', vi.fn());

    await form.submit();

    expect(form.status.value).toBe('error');
    expect(form.errorReason.value).toBe('validation');
    expect(form.fieldErrors.value).toEqual({
      name: 'required',
      email: 'required',
      message: 'required',
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('reports a missing-key error and never calls fetch when the access key env var is unset', async () => {
    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example.com';
    form.message.value = 'Hello';
    vi.stubGlobal('fetch', vi.fn());
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', '');

    await form.submit();

    expect(form.status.value).toBe('error');
    expect(form.errorReason.value).toBe('missing-key');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('submits successfully and clears the form', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-key');
    mockFetchOnce({ success: true, message: 'ok' });

    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example.com';
    form.message.value = 'Hello there';

    await form.submit();

    expect(fetch).toHaveBeenCalledWith(
      WEB3FORMS_ENDPOINT,
      expect.objectContaining({ method: 'POST', body: expect.any(FormData) }),
    );
    expect(form.status.value).toBe('success');
    expect(form.name.value).toBe('');
    expect(form.email.value).toBe('');
    expect(form.message.value).toBe('');
  });

  it('ignores a second submit while the first request is still in flight', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-key');

    let release = (): void => {};
    const pending = new Promise<void>((resolve) => {
      release = () => resolve();
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => {
        await pending;

        return { ok: true, json: () => Promise.resolve({ success: true }) };
      }),
    );

    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example.com';
    form.message.value = 'Hello there';

    const first = form.submit();

    await nextTick();
    expect(form.status.value).toBe('sending');

    await form.submit();

    expect(fetch).toHaveBeenCalledTimes(1);

    release();
    await first;

    expect(form.status.value).toBe('success');
  });

  it('reports a server error when Web3Forms responds with success: false', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-key');
    mockFetchOnce({ success: false, message: 'invalid access key' });

    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example.com';
    form.message.value = 'Hello there';

    await form.submit();

    expect(form.status.value).toBe('error');
    expect(form.errorReason.value).toBe('server');
  });

  it('reports a network error when fetch rejects', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example.com';
    form.message.value = 'Hello there';

    await form.submit();

    expect(form.status.value).toBe('error');
    expect(form.errorReason.value).toBe('network');
  });

  it('silently succeeds without calling fetch when the honeypot is filled', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn());

    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example.com';
    form.message.value = 'Hello there';
    form.botcheck.value = true;

    await form.submit();

    expect(form.status.value).toBe('success');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('blocks submit when the email is malformed', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn());

    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example';
    form.message.value = 'Hello there';

    await form.submit();

    expect(form.status.value).toBe('error');
    expect(form.errorReason.value).toBe('validation');
    expect(form.fieldErrors.value.email).toBe('invalid');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends the email as the reply-to address', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'test-key');
    mockFetchOnce({ success: true, message: 'ok' });

    const form = useFeedbackForm();
    form.name.value = 'Ada';
    form.email.value = 'ada@example.com';
    form.message.value = 'Hello there';

    await form.submit();

    const [, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    const body = init?.body as FormData;

    expect(body.get('email')).toBe('ada@example.com');
    expect(body.get('replyto')).toBe('ada@example.com');
  });

  it('clears a field error once that field becomes valid again', async () => {
    const form = useFeedbackForm();
    vi.stubGlobal('fetch', vi.fn());

    await form.submit();
    expect(form.fieldErrors.value).toEqual({
      name: 'required',
      email: 'required',
      message: 'required',
    });

    form.name.value = 'Ada Lovelace';
    await nextTick();
    expect(form.fieldErrors.value).toEqual({
      name: null,
      email: 'required',
      message: 'required',
    });

    form.email.value = 'ada@example.com';
    await nextTick();
    expect(form.fieldErrors.value).toEqual({
      name: null,
      email: null,
      message: 'required',
    });

    form.message.value = 'Hello there';
    await nextTick();
    expect(form.fieldErrors.value).toEqual({
      name: null,
      email: null,
      message: null,
    });
  });

  it('downgrades a required email error to invalid while typing', async () => {
    const form = useFeedbackForm();
    vi.stubGlobal('fetch', vi.fn());

    await form.submit();

    form.email.value = 'ada@';
    await nextTick();

    expect(form.fieldErrors.value.email).toBe('invalid');
  });

  it('treats whitespace as still invalid while clearing', async () => {
    const form = useFeedbackForm();
    vi.stubGlobal('fetch', vi.fn());

    await form.submit();

    form.name.value = '   ';
    await nextTick();

    expect(form.fieldErrors.value.name).toBe('required');
  });

  it('does not raise new field errors while typing before a submit', async () => {
    const form = useFeedbackForm();

    form.name.value = 'Ada Lovelace';
    form.message.value = '';
    await nextTick();

    expect(form.fieldErrors.value).toEqual({
      name: null,
      email: null,
      message: null,
    });
  });
});
