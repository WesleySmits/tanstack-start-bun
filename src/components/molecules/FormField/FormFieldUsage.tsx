import { Input } from '../../atoms/Input/Input';
import { FormField } from './FormField';
import type { FormFieldProps } from './FormField';

export function FormFieldUsage(props: Omit<FormFieldProps, 'children'>) {
  return (
    <FormField {...props}>
      <Input autoComplete="email" required={props.required} type="email" />
    </FormField>
  );
}
