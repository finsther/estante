import {useState} from 'react';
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
  onChange,
  ...toggleButtonProperties
}: IconToggleButtonProperties) {
  // The change is animated once it is shown, and only when it was made here.
  const [pressedState, setPressedState] = useState<boolean>();

  return (
    <ToggleButton
      {...toggleButtonProperties}
      className={classNames(styles.iconButton, styles[variant], styles.toggle, className)}
      data-just-changed={pressedState === toggleButtonProperties.isSelected || undefined}
      onChange={isSelected => {
        setPressedState(isSelected);
        onChange?.(isSelected);
      }}
    >
      {({isSelected}) => (
        <Icon name={iconName} isFilled={isSelected} className={styles.toggleIcon} />
      )}
    </ToggleButton>
  );
}
