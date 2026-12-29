import type {ReactNode, Ref} from 'react';
import {Button, type PressEvent} from 'react-aria-components';
import {ExpressiveShape} from '../../components/expressive-shape';
import {Icon} from '../../components/icon';
import styles from './hero-action-button.module.css';

interface HeroActionButtonProperties {
  iconName: string;
  onPress: (event: PressEvent) => void;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export function HeroActionButton({iconName, onPress, children, ref}: HeroActionButtonProperties) {
  return (
    <Button ref={ref} className={styles.heroActionButton} onPress={onPress}>
      <span className={styles.icon}>
        <ExpressiveShape shape="nineSidedCookie" className={styles.shape} />
        <Icon name={iconName} isFilled />
      </span>
      {children}
    </Button>
  );
}
