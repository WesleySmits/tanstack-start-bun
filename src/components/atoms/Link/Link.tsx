import type { ComponentProps } from 'react';

import { cn } from '../../cn';

import styles from './Link.module.css';

export function Link({ children, className, ...props }: ComponentProps<'a'>) {
  return (
    <a {...props} className={cn(styles.root, className)}>
      {children}
    </a>
  );
}
