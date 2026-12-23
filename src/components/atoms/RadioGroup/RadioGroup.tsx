import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import type { ReactNode } from 'react';

import { cn } from '../../cn';

import styles from './RadioGroup.module.css';

export type RadioGroupProps = Omit<BaseRadioGroup.Props<string>, 'className' | 'children'> & {
  children: ReactNode;
  className?: string;
};

export function RadioGroup({ children, className, ...props }: RadioGroupProps) {
  return (
    <BaseRadioGroup {...props} className={cn(styles.root, className)}>
      {children}
    </BaseRadioGroup>
  );
}
