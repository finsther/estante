import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import styles from './game-cover.module.css';

interface GameCoverProperties {
  gameName: string;
  className?: string;
}

// Only the user picks a 2:3 cover, so until then the cover is a tonal tile with the title.
export function GameCover({gameName, className}: GameCoverProperties) {
  return (
    <span className={classNames(styles.cover, className)}>
      <Icon name="add_photo_alternate" className={styles.placeholderIcon} />
      <span className={styles.title}>{gameName}</span>
    </span>
  );
}

export function GameThumbnail({className}: {className?: string}) {
  return (
    <span className={classNames(styles.thumbnail, className)}>
      <Icon name="image" className={styles.thumbnailIcon} />
    </span>
  );
}
