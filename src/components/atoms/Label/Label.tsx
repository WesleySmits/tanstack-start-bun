import type { ComponentProps } from 'react';

import { cn } from '../../cn';

import styles from './Label.module.css';

export type LabelProps = ComponentProps<'label'> & { htmlFor: string };

export function Label({ children, className, htmlFor, ...props }: LabelProps) {
  return (
    <label {...props} className={cn(styles.root, className)} htmlFor={htmlFor}>
      {children}
    </label>
  );
}
