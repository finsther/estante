import {useLayoutEffect, useRef, useState, type ReactNode, type Ref} from 'react';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import styles from './game-cover.module.css';

function CoverImage({coverUrl}: {coverUrl: string}) {
  const imageReference = useRef<HTMLImageElement>(null);
  const [loading, setLoading] = useState<'pending' | 'justFinished' | 'finished'>('pending');

  // A cover that is already shown in another place is there from the start.
  useLayoutEffect(() => {
    if (imageReference.current?.complete === true) {
      setLoading('finished');
    }
  }, []);

  return (
    <img
      ref={imageReference}
      className={classNames(styles.image, styles.coverImage)}
      data-loading={loading}
      src={coverUrl}
      alt=""
      draggable={false}
      onLoad={() => {
        setLoading(current => (current === 'pending' ? 'justFinished' : current));
      }}
    />
  );
}

export function coverSelector(gameId: number): string {
  return `[data-cover-of-game="${String(gameId)}"]`;
}

interface GameCoverProperties {
  gameName: string;
  coverUrl: string | null;
  className?: string;
  children?: ReactNode;
  // Where Detalles of this game opens from.
  detailsOrigin?: number;
  ref?: Ref<HTMLSpanElement>;
}

// Only the user picks a 2:3 cover, so until then the cover is a tonal tile with the title.
export function GameCover({
  gameName,
  coverUrl,
  className,
  children,
  detailsOrigin,
  ref,
}: GameCoverProperties) {
  return (
    <span
      ref={ref}
      className={classNames(styles.cover, className)}
      data-cover-of-game={detailsOrigin}
    >
      {coverUrl === null ? (
        <>
          <Icon name="add_photo_alternate" className={styles.placeholderIcon} />
          <span className={styles.title}>{gameName}</span>
        </>
      ) : (
        <CoverImage key={coverUrl} coverUrl={coverUrl} />
      )}
      {children}
    </span>
  );
}

interface GameThumbnailProperties {
  coverUrl: string | null;
  className?: string;
  detailsOrigin?: number;
}

export function GameThumbnail({coverUrl, className, detailsOrigin}: GameThumbnailProperties) {
  return (
    <span className={classNames(styles.thumbnail, className)} data-cover-of-game={detailsOrigin}>
      {coverUrl === null ? (
        <Icon name="image" className={styles.thumbnailIcon} />
      ) : (
        <CoverImage key={coverUrl} coverUrl={coverUrl} />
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
