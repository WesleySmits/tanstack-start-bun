import type { ReactNode } from 'react';

import { cn } from '../../cn';
import { Button, type ButtonProps } from '../Button/Button';

import styles from './IconButton.module.css';

export type IconButtonProps = Omit<ButtonProps, 'aria-label' | 'children'> & {
  label: string;
  children: ReactNode;
};

export function IconButton({ children, className, label, ...props }: IconButtonProps) {
  return (
    <Button {...props} aria-label={label} className={cn(styles.root, className)}>
      {children}
    </Button>
  );
}
