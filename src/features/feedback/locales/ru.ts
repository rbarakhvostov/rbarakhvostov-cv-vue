import type { FeedbackCopy } from '../types';

export const ru: FeedbackCopy = {
  heading: 'ОБРАТНАЯ СВЯЗЬ',
  subheading: 'Есть вопрос? Напишите напрямую.',
  nameLabel: 'Имя',
  emailLabel: 'Email',
  messageLabel: 'Сообщение',
  nameRequiredError: 'Пожалуйста, укажите имя.',
  emailRequiredError: 'Укажите email, чтобы я мог ответить.',
  emailInvalidError: 'Введите корректный email.',
  messageRequiredError: 'Пожалуйста, введите сообщение.',
  sendLabel: 'Отправить',
  sendingLabel: 'Отправка…',
  successMessage: 'Спасибо! Ваше сообщение отправлено.',
  networkErrorMessage:
    'Не удалось связаться с сервером. Проверьте соединение и попробуйте снова, либо напишите мне напрямую:',
  configErrorMessage:
    'Форма обратной связи ещё не настроена. Пожалуйста, напишите мне напрямую:',
  serverErrorMessage:
    'Не удалось отправить сообщение. Попробуйте ещё раз, либо напишите мне напрямую:',
  fallbackLinkLabel: 'rbarakhvostov@gmail.com',
  dismissLabel: 'Закрыть уведомление',
};
