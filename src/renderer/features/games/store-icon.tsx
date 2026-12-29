import type {GameStore} from '../../../shared/model/game';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import styles from './store-icon.module.css';
import {storeLogoPaths} from './store-logo-paths';

interface StoreIconProperties {
  store: GameStore;
  className: string | undefined;
}

export function StoreIcon({store, className}: StoreIconProperties) {
  if (store === 'local') {
    return <Icon name="folder" className={className} />;
  }
  return (
    // The margin around the logo is the one Material Symbols leave around theirs.
    <svg
      className={classNames(styles.logo, className)}
      viewBox="-2 -2 28 28"
      aria-hidden="true"
      data-store={store}
    >
      <path d={storeLogoPaths[store]} />
    </svg>
  );
}
