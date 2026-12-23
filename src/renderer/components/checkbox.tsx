import type {ReactNode} from 'react';
import {
  CheckboxButton,
  CheckboxField,
  type CheckboxFieldProps as AriaCheckboxFieldProperties,
} from 'react-aria-components';
import styles from './checkbox.module.css';
import {classNames} from './class-names';
import {Icon} from './icon';

interface CheckboxProperties extends Omit<AriaCheckboxFieldProperties, 'children' | 'className'> {
  children?: ReactNode;
  className?: string;
}

// The children are inside the button, so a whole row can be pressed.
export function Checkbox({children, className, ...fieldProperties}: CheckboxProperties) {
  return (
    <CheckboxField {...fieldProperties}>
      <CheckboxButton className={classNames(styles.checkbox, className)}>
        <span className={styles.box}>
          <Icon name="check" className={styles.checkmark} />
        </span>
        {children}
      </CheckboxButton>
    </CheckboxField>
  );
}
