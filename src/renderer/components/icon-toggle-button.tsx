import {
  ToggleButton,
  type ToggleButtonProps as AriaToggleButtonProperties,
} from 'react-aria-components';
import {classNames} from './class-names';
import {Icon} from './icon';
import styles from './icon-button.module.css';

interface IconToggleButtonProperties extends Omit<
  AriaToggleButtonProperties,
  'className' | 'children'
> {
  variant: 'standard' | 'tonal';
  iconName: string;
  'aria-label': string;
  className?: string | undefined;
}

// The label stays the same in both states: assistive technology tells whether it is pressed.
export function IconToggleButton({
  variant,
  iconName,
  className,
  ...toggleButtonProperties
}: IconToggleButtonProperties) {
  return (
    <ToggleButton
      {...toggleButtonProperties}
      className={classNames(styles.iconButton, styles[variant], styles.toggle, className)}
    >
      {({isSelected}) => <Icon name={iconName} isFilled={isSelected} />}
    </ToggleButton>
  );
}
