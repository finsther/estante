import type {ReactNode} from 'react';
import {Tooltip, type TooltipProps} from 'react-aria-components';
import styles from './plain-tooltip.module.css';

interface PlainTooltipProperties extends Omit<TooltipProps, 'className' | 'children'> {
  children: ReactNode;
}

export function PlainTooltip({children, ...tooltipProperties}: PlainTooltipProperties) {
  return (
    <Tooltip offset={8} {...tooltipProperties} className={styles.plainTooltip}>
      {children}
    </Tooltip>
  );
}
