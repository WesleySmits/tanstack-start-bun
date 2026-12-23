import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../cn';

import choiceStyles from '../choice.module.css';
import styles from './Checkbox.module.css';

export type CheckboxProps = Omit<ComponentProps<typeof BaseCheckbox.Root>, 'className' | 'children'> & {
  children: ReactNode;
  className?: string;
};

export function Checkbox({ children, className, ...props }: CheckboxProps) {
  return (
    <label className={cn(choiceStyles.label, props.disabled && choiceStyles.disabled, className)}>
      <BaseCheckbox.Root {...props} className={cn(choiceStyles.control, styles.control)}>
        <BaseCheckbox.Indicator className={styles.indicator}>✓</BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      <span>{children}</span>
    </label>
  );
}
