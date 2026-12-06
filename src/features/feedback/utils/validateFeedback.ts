import type { FeedbackFieldError, FeedbackFieldErrors } from '../types';

// Проверка уровня HTML5: что-то до @, что-то после, и точка в домене. Строже
// валидировать адрес на клиенте бессмысленно — настоящую проверку делает
// доставка письма.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const requiredError = (value: string): FeedbackFieldError => {
  return value.trim().length === 0 ? 'required' : null;
};

const emailError = (value: string): FeedbackFieldError => {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return 'required';
  }

  return EMAIL_PATTERN.test(trimmed) ? null : 'invalid';
};

export const validateFeedback = (
  name: string,
  email: string,
  message: string,
): FeedbackFieldErrors => {
  return {
    name: requiredError(name),
    email: emailError(email),
    message: requiredError(message),
  };
};

export const hasFeedbackErrors = (errors: FeedbackFieldErrors): boolean => {
  return Object.values(errors).some((error) => error !== null);
};
