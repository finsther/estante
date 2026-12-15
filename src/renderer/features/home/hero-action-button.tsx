import type {ReactNode} from 'react';
import {Button} from 'react-aria-components';
import {ExpressiveShape} from '../../components/expressive-shape';
import {Icon} from '../../components/icon';
import styles from './hero-action-button.module.css';

interface HeroActionButtonProperties {
  iconName: string;
  onPress: () => void;
  children: ReactNode;
}

export function HeroActionButton({iconName, onPress, children}: HeroActionButtonProperties) {
  return (
    <Button className={styles.heroActionButton} onPress={onPress}>
      <span className={styles.icon}>
        <ExpressiveShape shape="nineSidedCookie" className={styles.shape} />
        <Icon name={iconName} isFilled />
      </span>
      {children}
    </Button>
  );
}
