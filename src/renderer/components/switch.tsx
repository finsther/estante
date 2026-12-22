import type {ReactNode} from 'react';
import {
  SwitchButton,
  SwitchField,
  type SwitchFieldProps as AriaSwitchFieldProperties,
} from 'react-aria-components';
import {classNames} from './class-names';
import {Icon} from './icon';
import styles from './switch.module.css';

interface SwitchProperties extends Omit<AriaSwitchFieldProperties, 'children' | 'className'> {
  children: ReactNode;
  className?: string;
}

// The children come first so a whole settings row can be pressed, with the track at its end.
export function Switch({children, className, ...fieldProperties}: SwitchProperties) {
  return (
    <SwitchField {...fieldProperties}>
      <SwitchButton className={classNames(styles.switch, className)}>
        {children}
        <span className={styles.track}>
          <span className={styles.handle}>
            <Icon name="check" className={styles.handleIcon} />
          </span>
        </span>
      </SwitchButton>
    </SwitchField>
  );
}
