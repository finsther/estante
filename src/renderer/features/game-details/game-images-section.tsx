import type {ReactNode} from 'react';
import type {GameSummary} from '../../../shared/model/game';
import {Button} from '../../components/button';
import {messages} from '../../messages';
import {BannerThumbnail, GameThumbnail} from '../games/game-cover';
import {useChooseGameImage, useRemoveChosenGameImage} from '../games/use-chosen-game-image';
import styles from './game-details-dialog.module.css';
import {METADATA_PROVIDER} from './metadata-provider';

const coverMessages = messages.gameImages.cover;
const bannerMessages = messages.gameImages.banner;

interface ImageSettingProperties {
  name: string;
  state: string;
  thumbnail: ReactNode;
  children: ReactNode;
}

function ImageSetting({name, state, thumbnail, children}: ImageSettingProperties) {
  return (
    <div className={styles.imageSetting}>
      <div className={styles.imageRow}>
        {thumbnail}
        <div className={styles.file}>
          <small className={styles.fileKind}>{name}</small>
          <span className={styles.imageState}>{state}</span>
        </div>
      </div>
      <div className={styles.imageActions}>{children}</div>
    </div>
  );
}

function bannerState(game: GameSummary): string {
  if (game.isBannerChosen) {
    return bannerMessages.chosenByYou;
  }
  return game.hasProviderBanner
    ? bannerMessages.fromProvider(METADATA_PROVIDER)
    : bannerMessages.none;
}

export function GameImagesSection({game}: {game: GameSummary}) {
  const chooseImage = useChooseGameImage();
  const removeImage = useRemoveChosenGameImage();

  return (
    <section className={styles.section} aria-labelledby="game-images-heading">
      <h4 id="game-images-heading" className={styles.sectionHeading}>
        {messages.gameImages.heading}
      </h4>
      <ImageSetting
        name={coverMessages.name}
        state={game.coverUrl === null ? coverMessages.none : coverMessages.chosenByYou}
        thumbnail={<GameThumbnail coverUrl={game.coverUrl} />}
      >
        <Button
          variant="text"
          iconName="add_photo_alternate"
          isDisabled={chooseImage.isPending}
          onPress={() => {
            chooseImage.mutate({game, kind: 'cover'});
          }}
        >
          {game.coverUrl === null ? coverMessages.add : coverMessages.change}
        </Button>
        {game.coverUrl !== null && (
          <Button
            variant="text"
            iconName="hide_image"
            isDisabled={removeImage.isPending}
            onPress={() => {
              removeImage.mutate({game, kind: 'cover'});
            }}
          >
            {coverMessages.remove}
          </Button>
        )}
      </ImageSetting>
      <ImageSetting
        name={bannerMessages.name}
        state={bannerState(game)}
        thumbnail={<BannerThumbnail bannerUrl={game.bannerUrl} />}
      >
        <Button
          variant="text"
          iconName="add_photo_alternate"
          isDisabled={chooseImage.isPending}
          onPress={() => {
            chooseImage.mutate({game, kind: 'banner'});
          }}
        >
          {game.bannerUrl === null ? bannerMessages.add : bannerMessages.change}
        </Button>
        {game.isBannerChosen && (
          <Button
            variant="text"
            iconName={game.hasProviderBanner ? 'restore' : 'hide_image'}
            isDisabled={removeImage.isPending}
            onPress={() => {
              removeImage.mutate({game, kind: 'banner'});
            }}
          >
            {game.hasProviderBanner
              ? bannerMessages.useProviders(METADATA_PROVIDER)
              : bannerMessages.remove}
          </Button>
        )}
      </ImageSetting>
    </section>
  );
}
