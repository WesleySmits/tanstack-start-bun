import { Field } from '@base-ui/react/field';
import type { ComponentProps } from 'react';

import { cn } from '../../cn';

import textControlStyles from '../textControl.module.css';
import styles from './Textarea.module.css';

export type TextareaProps = ComponentProps<'textarea'> & Pick<ComponentProps<typeof Field.Control>, 'onValueChange'>;

export function Textarea({
  className,
  defaultValue,
  disabled,
  id,
  name,
  onValueChange,
  required,
  style,
  value,
  ...textareaProps
}: TextareaProps) {
  return (
    <Field.Control
      defaultValue={defaultValue}
      disabled={disabled}
      id={id}
      name={name}
      onValueChange={onValueChange}
      render={<textarea {...textareaProps} className={cn(textControlStyles.root, styles.root, className)} />}
      required={required}
      style={style}
      value={value}
    />
  );
}
