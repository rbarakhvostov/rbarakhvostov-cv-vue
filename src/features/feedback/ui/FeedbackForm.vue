<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';

import { useResumeLocale } from '@/features/resume/composables/useResumeLocale';
import { contacts } from '@/features/resume/data/contacts';

import { useFeedbackForm } from '../composables/useFeedbackForm';
import { getFeedbackCopy } from '../locales';
import type {
  FeedbackErrorReason,
  FeedbackToast as FeedbackToastPayload,
} from '../types';
import FeedbackToast from './FeedbackToast.vue';

const { locale } = useResumeLocale();
const copy = computed(() => getFeedbackCopy(locale.value));

const mailtoHref = computed(
  () =>
    contacts.find((contact) => contact.href.startsWith('mailto:'))?.href ??
    'mailto:rbarakhvostov@gmail.com',
);

const {
  name,
  email,
  message,
  botcheck,
  status,
  errorReason,
  fieldErrors,
  submit,
} = useFeedbackForm();

const emailErrorText = computed(() => {
  if (fieldErrors.value.email === 'required') {
    return copy.value.emailRequiredError;
  }

  if (fieldErrors.value.email === 'invalid') {
    return copy.value.emailInvalidError;
  }

  return null;
});

const errorCopyFor = (reason: FeedbackErrorReason | null): string | null => {
  switch (reason) {
    case 'missing-key':
      return copy.value.configErrorMessage;
    case 'network':
      return copy.value.networkErrorMessage;
    case 'server':
      return copy.value.serverErrorMessage;
    default:
      return null;
  }
};

const toast = ref<FeedbackToastPayload | null>(null);
const submitButton = useTemplateRef<HTMLButtonElement>('submit-button');
const nameInput = useTemplateRef<HTMLInputElement>('name-input');
const emailInput = useTemplateRef<HTMLInputElement>('email-input');
const messageInput = useTemplateRef<HTMLTextAreaElement>('message-input');

const focusFirstInvalid = (): void => {
  if (fieldErrors.value.name) {
    nameInput.value?.focus();

    return;
  }

  if (fieldErrors.value.email) {
    emailInput.value?.focus();

    return;
  }

  messageInput.value?.focus();
};

const onSubmit = async (): Promise<void> => {
  await submit();

  if (status.value === 'success') {
    toast.value = { tone: 'success', message: copy.value.successMessage };

    return;
  }

  if (errorReason.value === 'validation') {
    focusFirstInvalid();

    return;
  }

  const errorMessage = errorCopyFor(errorReason.value);

  if (errorMessage) {
    toast.value = {
      tone: 'error',
      message: errorMessage,
      link: { href: mailtoHref.value, label: copy.value.fallbackLinkLabel },
    };
  }
};

const onToastClose = (): void => {
  toast.value = null;
  submitButton.value?.focus({ preventScroll: true });
};
</script>

<template>
  <section class="feedback" data-print-hide aria-labelledby="feedback-heading">
    <div class="feedback__heading">
      <h2 id="feedback-heading">{{ copy.heading }}</h2>
    </div>
    <div class="feedback__rule" />

    <div class="feedback__card">
      <p class="feedback__subheading">{{ copy.subheading }}</p>

      <form class="feedback__form" novalidate @submit.prevent="onSubmit">
        <label class="feedback__honeypot" aria-hidden="true">
          <input
            v-model="botcheck"
            type="checkbox"
            name="botcheck"
            tabindex="-1"
            autocomplete="off"
          />
        </label>

        <div class="feedback__field">
          <label class="feedback__label" for="feedback-name">
            {{ copy.nameLabel }}
            <span class="feedback__required" aria-hidden="true">*</span>
          </label>
          <input
            id="feedback-name"
            ref="name-input"
            v-model="name"
            class="feedback__control"
            type="text"
            name="name"
            required
            autocomplete="name"
            :aria-invalid="fieldErrors.name !== null"
            :aria-describedby="
              fieldErrors.name ? 'feedback-name-error' : undefined
            "
          />
          <p
            v-if="fieldErrors.name"
            id="feedback-name-error"
            class="feedback__field-error"
          >
            {{ copy.nameRequiredError }}
          </p>
        </div>

        <div class="feedback__field">
          <label class="feedback__label" for="feedback-email">
            {{ copy.emailLabel }}
            <span class="feedback__required" aria-hidden="true">*</span>
          </label>
          <input
            id="feedback-email"
            ref="email-input"
            v-model="email"
            class="feedback__control"
            type="email"
            name="email"
            required
            autocomplete="email"
            inputmode="email"
            :aria-invalid="fieldErrors.email !== null"
            :aria-describedby="
              fieldErrors.email ? 'feedback-email-error' : undefined
            "
          />
          <p
            v-if="emailErrorText"
            id="feedback-email-error"
            class="feedback__field-error"
          >
            {{ emailErrorText }}
          </p>
        </div>

        <div class="feedback__field">
          <label class="feedback__label" for="feedback-message">
            {{ copy.messageLabel }}
            <span class="feedback__required" aria-hidden="true">*</span>
          </label>
          <textarea
            id="feedback-message"
            ref="message-input"
            v-model="message"
            class="feedback__control feedback__control--textarea"
            name="message"
            rows="5"
            required
            :aria-invalid="fieldErrors.message !== null"
            :aria-describedby="
              fieldErrors.message ? 'feedback-message-error' : undefined
            "
          />
          <p
            v-if="fieldErrors.message"
            id="feedback-message-error"
            class="feedback__field-error"
          >
            {{ copy.messageRequiredError }}
          </p>
        </div>

        <button
          ref="submit-button"
          class="feedback__submit"
          type="submit"
          :aria-disabled="status === 'sending'"
        >
          {{ status === 'sending' ? copy.sendingLabel : copy.sendLabel }}
        </button>
      </form>
    </div>

    <FeedbackToast
      :toast="toast"
      :close-label="copy.dismissLabel"
      @dismiss="toast = null"
      @close="onToastClose"
    />
  </section>
</template>

<style scoped>
.feedback {
  margin-top: clamp(40px, 6vw, 64px);
}

.feedback__heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: clamp(4px, 1vw, 12px);
}

.feedback__heading h2 {
  margin: 0;
  color: color-mix(in srgb, var(--color-text) 72%, transparent);
  font-size: 14px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.feedback__rule {
  height: 1px;
  margin-bottom: clamp(16px, 2.5vw, 20px);
  background: linear-gradient(
    to right,
    transparent,
    var(--color-divider) 48px,
    var(--color-divider) calc(100% - 48px),
    transparent
  );
}

.feedback__card {
  padding: clamp(24px, 4vw, 36px);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--color-accent) 6%, var(--color-bg));
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-text) 24%, transparent);
}

.feedback__subheading {
  margin: 0 0 clamp(16px, 2.5vw, 24px);
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: clamp(15.5px, 1.8vw, 17.5px);
}

.feedback__form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 480px;
}

.feedback__honeypot {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

.feedback__field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.feedback__label {
  font-size: 13px;
  font-weight: 500;
}

.feedback__required {
  color: var(--color-form-danger);
}

.feedback__control {
  box-sizing: border-box;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--color-control-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text);
  font: inherit;
  transition: var(--control-transition);
}

.feedback__control--textarea {
  height: auto;
  padding: 8px 12px;
  resize: vertical;
}

.feedback__control:hover {
  border-color: color-mix(in srgb, var(--color-text) 72%, transparent);
}

.feedback__control:focus-visible {
  border-color: var(--color-accent);
  outline: 1px solid var(--color-accent);
  outline-offset: 0;
}

.feedback__field-error {
  margin: 0;
  color: var(--color-form-danger);
  font-size: 12.5px;
}

.feedback__submit {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding: 0 20px;
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-md);
  background: var(--color-accent);
  color: var(--color-bg);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
  transition: var(--control-transition);
}

.feedback__submit[aria-disabled='true'] {
  border-color: transparent;
  background: color-mix(in srgb, var(--color-text) 70%, var(--color-bg));
  color: var(--color-bg);
  box-shadow: none;
  cursor: not-allowed;
}

.feedback__submit:hover:not([aria-disabled='true']) {
  box-shadow: 0 0 0 4px var(--control-wash-strong);
}

.feedback__submit:active:not([aria-disabled='true']) {
  border-color: color-mix(in srgb, var(--color-text) 86%, var(--color-bg));
  background: color-mix(in srgb, var(--color-text) 86%, var(--color-bg));
  box-shadow: none;
}

@media (forced-colors: active) {
  .feedback__card {
    border: 1px solid CanvasText;
  }

  .feedback__rule {
    background: CanvasText;
  }

  .feedback__submit {
    border: 2px solid ButtonText;
  }

  .feedback__submit[aria-disabled='true'] {
    border-color: GrayText;
    color: GrayText;
  }
}
</style>
