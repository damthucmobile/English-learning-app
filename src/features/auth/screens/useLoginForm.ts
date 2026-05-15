import { useState, useCallback } from 'react';
import type { TranslationKey } from '@src/i18n';

interface FormValues {
  email: string;
  password: string;
}

interface FormErrors {
  email?: string;
  password?: string;
}

interface UseFormOptions {
  onSubmit: (values: FormValues) => Promise<void>;
  t: (key: TranslationKey) => string;
}

const validate = (values: FormValues, t: UseFormOptions['t']): FormErrors => {
  const errors: FormErrors = {};

  if (!values.email.trim()) {
    errors.email = t('login_errorEmailRequired');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = t('login_errorEmailInvalid');
  }

  if (!values.password) {
    errors.password = t('login_errorPasswordRequired');
  } else if (values.password.length < 6) {
    errors.password = t('login_errorPasswordMinLength');
  }

  return errors;
};

export const useForm = ({ onSubmit, t }: UseFormOptions) => {
  const [values, setValues] = useState<FormValues>({
    email: 'test123@gmail.com',
    password: '1234567890',
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const handleChange = useCallback((field: keyof FormValues, value: string) => {
    setValues(prev => ({ ...prev, [field]: value }));
    // Clear the error for this field as the user types
    setErrors(prev => ({ ...prev, [field]: undefined }));
  }, []);

  const handleSubmit = useCallback(async () => {
    const validationErrors = validate(values, t);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    await onSubmit(values);
  }, [values, onSubmit, t]);

  return { values, errors, handleChange, handleSubmit };
};
