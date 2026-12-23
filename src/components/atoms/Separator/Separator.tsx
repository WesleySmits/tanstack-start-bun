import { Separator as BaseSeparator } from '@base-ui/react/separator';
import type { ComponentProps } from 'react';

import { cn } from '../../cn';

import styles from './Separator.module.css';

export type SeparatorProps = Omit<ComponentProps<typeof BaseSeparator>, 'className'> & { className?: string };

export function Separator({ className, ...props }: SeparatorProps) {
  return <BaseSeparator {...props} className={cn(styles.root, className)} />;
}
