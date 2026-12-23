import { Field } from '@base-ui/react/field';

import styles from './FormField.module.css';

export function FormFieldError({ error }: { error: string | undefined }) {
  if (error) {
    return (
      <Field.Error className={styles.error} match>
        {error}
      </Field.Error>
    );
  }

  return <Field.Error className={styles.error} />;
}
