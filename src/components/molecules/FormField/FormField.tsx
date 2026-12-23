import { Field } from '@base-ui/react/field';
import type { ReactNode } from 'react';

import { FormFieldError } from './FormFieldError';

import styles from './FormField.module.css';

export interface FormFieldProps {
  children: ReactNode;
  description?: string;
  error?: string;
  label: string;
  name: string;
  required?: boolean;
}

export function FormField({ children, description, error, label, name, required = false }: FormFieldProps) {
  return (
    <Field.Root className={styles.root} invalid={error ? true : undefined} name={name}>
      <Field.Label className={styles.label}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </Field.Label>
      {children}
      {description ? <Field.Description className={styles.description}>{description}</Field.Description> : null}
      <FormFieldError error={error} />
    </Field.Root>
  );
}
