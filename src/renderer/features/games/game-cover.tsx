import type {ReactNode} from 'react';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import styles from './game-cover.module.css';

interface GameCoverProperties {
  gameName: string;
  coverUrl: string | null;
  className?: string;
  children?: ReactNode;
}

// Only the user picks a 2:3 cover, so until then the cover is a tonal tile with the title.
export function GameCover({gameName, coverUrl, className, children}: GameCoverProperties) {
  return (
    <span className={classNames(styles.cover, className)}>
      {coverUrl === null ? (
        <>
          <Icon name="add_photo_alternate" className={styles.placeholderIcon} />
          <span className={styles.title}>{gameName}</span>
        </>
      ) : (
        <img className={styles.image} src={coverUrl} alt="" draggable={false} />
      )}
      {children}
    </span>
  );
}

interface GameThumbnailProperties {
  coverUrl: string | null;
  className?: string;
}

export function GameThumbnail({coverUrl, className}: GameThumbnailProperties) {
  return (
    <span className={classNames(styles.thumbnail, className)}>
      {coverUrl === null ? (
        <Icon name="image" className={styles.thumbnailIcon} />
      ) : (
        <img className={styles.image} src={coverUrl} alt="" draggable={false} />
      )}
    </span>
  );
}

export function BannerThumbnail({bannerUrl}: {bannerUrl: string | null}) {
  return (
    <span className={classNames(styles.thumbnail, styles.bannerThumbnail)}>
      {bannerUrl === null ? (
        <Icon name="panorama" className={styles.thumbnailIcon} />
      ) : (
        <img className={styles.image} src={bannerUrl} alt="" draggable={false} />
      )}
    </span>
  );
}
