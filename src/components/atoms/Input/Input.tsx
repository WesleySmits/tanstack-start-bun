import { Input as BaseInput } from '@base-ui/react/input';
import type { ComponentProps } from 'react';

import { cn } from '../../cn';

import textControlStyles from '../textControl.module.css';
import styles from './Input.module.css';

export type InputProps = Omit<ComponentProps<typeof BaseInput>, 'className'> & { className?: string };

export function Input({ className, ...props }: InputProps) {
  return <BaseInput {...props} className={cn(textControlStyles.root, styles.root, className)} />;
}
