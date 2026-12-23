import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { ReactElement } from 'react';

import { cn } from '../../cn';

import popupStyles from '../popup.module.css';
import styles from './Menu.module.css';

export interface MenuItem {
  id: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface MenuProps {
  /** Button that opens the action menu. */
  trigger: ReactElement;
  items: readonly MenuItem[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: BaseMenu.Root.Props['onOpenChange'];
}

export function Menu({ trigger, items, ...rootProps }: MenuProps) {
  return (
    <BaseMenu.Root {...rootProps}>
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner className={popupStyles.positioner} sideOffset={6}>
          <BaseMenu.Popup className={cn(popupStyles.popup, styles.popup)}>
            {items.map((item) => (
              <BaseMenu.Item key={item.id} className={popupStyles.item} disabled={item.disabled} onClick={item.onClick}>
                {item.label}
              </BaseMenu.Item>
            ))}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}
