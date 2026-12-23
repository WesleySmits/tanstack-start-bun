import type { HTMLAttributes } from 'react';

import { cn } from '../../cn';

import styles from './Spinner.module.css';

export type SpinnerProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & { label: string };

export function Spinner({ className, label, ...props }: SpinnerProps) {
  return <span {...props} aria-label={label} className={cn(styles.root, className)} role="status" />;
}
