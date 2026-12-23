import { useId } from 'react';
import type { ComponentProps } from 'react';

import { cn } from '../../cn';

import styles from './Select.module.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<
  ComponentProps<'select'>,
  'children' | 'className' | 'defaultValue' | 'multiple' | 'onChange' | 'size' | 'value'
> {
  /** Visible label associated with the select. Option values must be nonempty. */
  label: string;
  options: readonly SelectOption[];
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

export function Select({
  label,
  options,
  placeholder,
  id,
  className,
  onValueChange,
  defaultValue,
  value,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className={styles.root}>
      <label className={styles.label} htmlFor={selectId}>
        {label}
      </label>
      <select
        {...props}
        id={selectId}
        className={cn(styles.trigger, className)}
        value={value}
        defaultValue={initialValue(value, defaultValue, placeholder)}
        onChange={(event) => onValueChange?.(event.currentTarget.value)}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function initialValue(value: string | undefined, defaultValue: string | undefined, placeholder: string | undefined) {
  if (value !== undefined) {
    return undefined;
  }

  return defaultValue ?? (placeholder ? '' : undefined);
}
