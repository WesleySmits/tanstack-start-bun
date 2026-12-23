import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { useId } from 'react';
import type { ReactElement } from 'react';

import { cn } from '../../cn';

import popupStyles from '../popup.module.css';
import styles from './Tooltip.module.css';

export interface TooltipProps {
  /** Focusable element that reveals the tooltip. */
  trigger: ReactElement;
  content: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: BaseTooltip.Root.Props['onOpenChange'];
}

export function Tooltip({ trigger, content, ...rootProps }: TooltipProps) {
  const contentId = useId();

  return (
    <BaseTooltip.Provider>
      <BaseTooltip.Root {...rootProps}>
        <BaseTooltip.Trigger render={trigger} aria-describedby={contentId} />
        <BaseTooltip.Portal>
          <BaseTooltip.Positioner className={popupStyles.positioner} sideOffset={8}>
            <BaseTooltip.Popup id={contentId} role="tooltip" className={cn(popupStyles.popup, styles.popup)}>
              {content}
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      </BaseTooltip.Root>
    </BaseTooltip.Provider>
  );
}
