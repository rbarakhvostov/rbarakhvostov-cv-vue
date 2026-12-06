export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

type BuildWeb3FormsFormDataParams = {
  accessKey: string;
  name: string;
  email: string;
  message: string;
};

export const buildWeb3FormsFormData = ({
  accessKey,
  name,
  email,
  message,
}: BuildWeb3FormsFormDataParams): FormData => {
  const formData = new FormData();

  formData.append('access_key', accessKey);
  formData.append('subject', `CV feedback from ${name} <${email}>`);
  formData.append('from_name', name);
  formData.append('name', name);
  // `email` Web3Forms подставляет в reply-to сам, но полагаться на неявное
  // соглашение сервиса не стоит — адрес уходит и явным полем.
  formData.append('email', email);
  formData.append('replyto', email);
  formData.append('message', message);

  return formData;
};
