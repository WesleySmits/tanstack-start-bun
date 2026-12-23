import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import type { ReactElement, ReactNode } from 'react';

import styles from './Dialog.module.css';

export interface DialogProps {
  /** Button that opens the modal dialog. */
  trigger: ReactElement;
  title: string;
  description?: string;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: BaseDialog.Root.Props['onOpenChange'];
}

export function Dialog({ trigger, title, description, children, ...rootProps }: DialogProps) {
  return (
    <BaseDialog.Root {...rootProps}>
      <BaseDialog.Trigger render={trigger} />
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Popup className={styles.popup}>
          <BaseDialog.Title className={styles.title}>{title}</BaseDialog.Title>
          {description ? (
            <BaseDialog.Description className={styles.description}>{description}</BaseDialog.Description>
          ) : null}
          <div className={styles.content}>{children}</div>
          <BaseDialog.Close className={styles.close} aria-label="Close dialog">
            ×
          </BaseDialog.Close>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
