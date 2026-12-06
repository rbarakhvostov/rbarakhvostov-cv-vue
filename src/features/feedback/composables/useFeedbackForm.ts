import { ref, watch } from 'vue';

import { buildWeb3FormsFormData, WEB3FORMS_ENDPOINT } from '../data/web3forms';
import type {
  FeedbackErrorReason,
  FeedbackFieldErrors,
  FeedbackStatus,
  Web3FormsResponse,
} from '../types';
import { hasFeedbackErrors, validateFeedback } from '../utils/validateFeedback';

const NO_FIELD_ERRORS: FeedbackFieldErrors = {
  name: null,
  email: null,
  message: null,
};

export const useFeedbackForm = () => {
  const name = ref('');
  const email = ref('');
  const message = ref('');
  const botcheck = ref(false);

  const status = ref<FeedbackStatus>('idle');
  const errorReason = ref<FeedbackErrorReason | null>(null);
  const fieldErrors = ref<FeedbackFieldErrors>({ ...NO_FIELD_ERRORS });

  watch([name, email, message], ([nextName, nextEmail, nextMessage]) => {
    const current = fieldErrors.value;

    if (!hasFeedbackErrors(current)) {
      return;
    }

    const errors = validateFeedback(nextName, nextEmail, nextMessage);
    fieldErrors.value = {
      name: current.name && errors.name,
      email: current.email && errors.email,
      message: current.message && errors.message,
    };
  });

  const submit = async (): Promise<void> => {
    if (status.value === 'sending') {
      return;
    }

    if (botcheck.value) {
      status.value = 'success';
      errorReason.value = null;

      return;
    }

    const errors = validateFeedback(name.value, email.value, message.value);
    fieldErrors.value = errors;

    if (hasFeedbackErrors(errors)) {
      status.value = 'error';
      errorReason.value = 'validation';

      return;
    }

    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

    if (!accessKey) {
      status.value = 'error';
      errorReason.value = 'missing-key';

      return;
    }

    status.value = 'sending';
    errorReason.value = null;

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: buildWeb3FormsFormData({
          accessKey,
          name: name.value,
          email: email.value,
          message: message.value,
        }),
      });

      const data = (await response.json()) as Web3FormsResponse;

      if (!response.ok || !data.success) {
        status.value = 'error';
        errorReason.value = 'server';

        return;
      }

      status.value = 'success';
      errorReason.value = null;
      name.value = '';
      email.value = '';
      message.value = '';
      fieldErrors.value = { ...NO_FIELD_ERRORS };
    } catch {
      status.value = 'error';
      errorReason.value = 'network';
    }
  };

  return {
    name,
    email,
    message,
    botcheck,
    status,
    errorReason,
    fieldErrors,
    submit,
  };
};
