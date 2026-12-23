import { Switch as BaseSwitch } from '@base-ui/react/switch';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '../../cn';

import choiceStyles from '../choice.module.css';
import styles from './Switch.module.css';

export type SwitchProps = Omit<ComponentProps<typeof BaseSwitch.Root>, 'className' | 'children'> & {
  children: ReactNode;
  className?: string;
};

export function Switch({ children, className, ...props }: SwitchProps) {
  return (
    <label className={cn(choiceStyles.label, props.disabled && choiceStyles.disabled, className)}>
      <BaseSwitch.Root {...props} className={styles.control}>
        <BaseSwitch.Thumb className={styles.thumb} />
      </BaseSwitch.Root>
      <span>{children}</span>
    </label>
  );
}
