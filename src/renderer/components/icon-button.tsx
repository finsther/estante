import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProperties,
} from 'react-aria-components';
import {classNames} from './class-names';
import {Icon} from './icon';
import styles from './icon-button.module.css';

type IconButtonVariant = 'standard' | 'filled' | 'tonal';

interface IconButtonProperties extends Omit<AriaButtonProperties, 'className' | 'children'> {
  variant: IconButtonVariant;
  iconName: string;
  'aria-label': string;
  isDestructive?: boolean;
  className?: string;
}

export function IconButton({
  variant,
  iconName,
  isDestructive = false,
  className,
  ...ariaButtonProperties
}: IconButtonProperties) {
  return (
    <AriaButton
      {...ariaButtonProperties}
      className={classNames(
        styles.iconButton,
        styles[variant],
        isDestructive && styles.destructive,
        className,
      )}
    >
      <Icon name={iconName} isFilled={variant === 'filled'} />
    </AriaButton>
  );
}
