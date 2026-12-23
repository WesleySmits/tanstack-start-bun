import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps } from 'react';

import { cn } from '../../cn';

import styles from './Button.module.css';

export type ButtonProps = Omit<ComponentProps<typeof BaseButton>, 'className'> & {
  className?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
};

export function Button({
  'aria-busy': ariaBusy,
  className,
  disabled,
  loading = false,
  size = 'md',
  type = 'button',
  variant = 'primary',
  children,
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      {...props}
      aria-busy={loading ? true : ariaBusy}
      className={cn(styles.root, styles[variant], styles[size], className)}
      data-loading={loading || undefined}
      disabled={loading ? true : disabled}
      type={type}
    >
      {children}
    </BaseButton>
  );
}
