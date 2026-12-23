import { Radio as BaseRadio } from '@base-ui/react/radio';
import type { ReactNode } from 'react';

import { cn } from '../../cn';

import choiceStyles from '../choice.module.css';
import styles from './Radio.module.css';

export type RadioProps = Omit<BaseRadio.Root.Props<string>, 'className' | 'children'> & {
  children: ReactNode;
  className?: string;
};

export function Radio({ children, className, ...props }: RadioProps) {
  return (
    <label className={cn(choiceStyles.label, props.disabled && choiceStyles.disabled, className)}>
      <BaseRadio.Root {...props} className={cn(choiceStyles.control, styles.control)}>
        <BaseRadio.Indicator className={styles.indicator} />
      </BaseRadio.Root>
      <span>{children}</span>
    </label>
  );
}
