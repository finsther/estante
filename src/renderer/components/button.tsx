import type {ReactNode} from 'react';
import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProperties,
} from 'react-aria-components';
import styles from './button.module.css';
import {classNames} from './class-names';
import {Icon} from './icon';

type ButtonVariant = 'filled' | 'tertiary' | 'tonal' | 'outlined' | 'text' | 'glassy';

interface ButtonProperties extends Omit<AriaButtonProperties, 'className' | 'children'> {
  variant: ButtonVariant;
  iconName?: string;
  children: ReactNode;
}

export function Button({variant, iconName, children, ...ariaButtonProperties}: ButtonProperties) {
  return (
    <AriaButton {...ariaButtonProperties} className={classNames(styles.button, styles[variant])}>
      {iconName !== undefined && <Icon name={iconName} className={styles.icon} />}
      {children}
    </AriaButton>
  );
}
