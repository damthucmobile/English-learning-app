import { useState, useCallback } from 'react';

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
}

const validate = (values: FormValues): FormErrors => {
  const errors: FormErrors = {};

  if (!values.email.trim()) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    errors.email = 'Enter a valid email address';
  }

  if (!values.password) {
    errors.password = 'Password is required';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }

  return errors;
};

export const useForm = ({ onSubmit }: UseFormOptions) => {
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
    const validationErrors = validate(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    await onSubmit(values);
  }, [values, onSubmit]);

  return { values, errors, handleChange, handleSubmit };
};
