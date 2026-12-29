import {useQuery} from '@tanstack/react-query';
import {Fragment, useState} from 'react';
import {
  Dialog,
  Heading,
  MenuTrigger,
  Modal,
  ModalOverlay,
  TooltipTrigger,
} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {hasEdits} from '../../../shared/model/game-information';
import {gamesQuery} from '../../api/library-queries';
import {ActionMenu} from '../../components/action-menu';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {PlainTooltip} from '../../components/plain-tooltip';
import {useLastDefined} from '../../components/use-last-defined';
import {messages} from '../../messages';
import {animateLaunch} from '../games/animate-launch';
import {FavoriteButton} from '../games/favorite-button';
import {GameCover, GameThumbnail} from '../games/game-cover';
import {useChooseGameImage} from '../games/use-chosen-game-image';
import {useIsGameRunning} from '../games/use-is-game-running';
import {useLaunchGame} from '../games/use-launch-game';
import {AchievementsSection} from './achievements-section';
import {ExecutablePath} from './executable-path';
import styles from './game-details-dialog.module.css';
import {GameCollectionsSection} from './game-collections-section';
import {GameActivity, GameInformation} from './game-information';
import {GameEditor} from './game-editor';
import {GameImagesSection} from './game-images-section';
import {useGameDetailsStore} from './game-details-store';
import {useCoverEntrance} from './use-cover-entrance';
import {useChangeGameExecutable} from './use-change-game-executable';
import {SearchAgainDialog} from './search-again-dialog';
import {METADATA_PROVIDER} from './metadata-provider';
import {useRemoveGame} from './use-remove-game';

const moreActions = [
  {
    key: 'searchAgain',
    label: messages.searchAgain.title(METADATA_PROVIDER),
    iconName: 'manage_search',
  },
  {
    key: 'removeFromLibrary',
    label: messages.gameDetails.removeFromLibrary,
    iconName: 'playlist_remove',
  },
] as const;

function GameDetails({game}: {game: GameSummary}) {
  const closeGameDetails = useGameDetailsStore(state => state.closeGameDetails);
  const {startEditing, hasStoppedEditing} = useGameDetailsStore();
  const launchGame = useLaunchGame();
  const isRunning = useIsGameRunning(game.id);
  const changeExecutable = useChangeGameExecutable();
  const removeGame = useRemoveGame();
  const chooseImage = useChooseGameImage();
  const coverReference = useCoverEntrance(game.id, !hasStoppedEditing);
  const [isSearchAgainOpen, setIsSearchAgainOpen] = useState(false);
  const storeName = messages.stores[game.store];

  return (
    <>
      <header className={styles.topBar}>
        <TooltipTrigger delay={500}>
          <IconButton
            variant="standard"
            iconName="close"
            aria-label={messages.gameDetails.close}
            slot="close"
          />
          <PlainTooltip placement="bottom">{messages.gameDetails.close}</PlainTooltip>
        </TooltipTrigger>
        <Heading slot="title" level={2} className={styles.dialogTitle}>
          {messages.gameDetails.title}
        </Heading>
        <FavoriteButton game={game} variant="standard" />
        <Button
          variant="text"
          iconName="edit"
          // Back from the editor, the focus returns to where it was opened.
          autoFocus={hasStoppedEditing}
          onPress={startEditing}
        >
          {messages.gameEditor.open}
        </Button>
        <MenuTrigger>
          <TooltipTrigger delay={500}>
            <IconButton
              variant="standard"
              iconName="more_vert"
              aria-label={messages.gameDetails.moreActions}
            />
            <PlainTooltip placement="bottom">{messages.gameDetails.moreActions}</PlainTooltip>
          </TooltipTrigger>
          <ActionMenu
            label={messages.gameDetails.moreActions}
            items={moreActions}
            placement="bottom end"
            onAction={action => {
              if (action === 'searchAgain') {
                setIsSearchAgainOpen(true);
              } else {
                closeGameDetails();
                removeGame.mutate(game);
              }
            }}
          />
        </MenuTrigger>
        <Button
          variant="filled"
          iconName={isRunning ? 'sports_esports' : 'play_arrow'}
          onPress={event => {
            animateLaunch(event.target);
            launchGame.mutate(game);
          }}
        >
          {isRunning ? messages.games.playing : messages.games.play}
        </Button>
      </header>
      <div className={styles.body}>
        <GameCover
          ref={coverReference}
          gameName={game.name}
          coverUrl={game.coverUrl}
          className={styles.cover}
        >
          {game.coverUrl === null && (
            <span className={styles.addCover}>
              <Button
                variant="tonal"
                iconName="add_photo_alternate"
                isDisabled={chooseImage.isPending}
                onPress={() => {
                  chooseImage.mutate({game, kind: 'cover'});
                }}
              >
                {messages.gameImages.cover.add}
              </Button>
            </span>
          )}
        </GameCover>
        <div className={styles.information}>
          <div className={styles.heading}>
            <GameThumbnail coverUrl={game.coverUrl} className={styles.smallCover} />
            <div>
              <h3 className={styles.gameName} title={game.name}>
                {game.name}
              </h3>
              <p className={styles.subtitle}>
                {storeName} · {messages.gameDetails.addedOn(game.addedAt)}
              </p>
              {hasEdits(game.originalInformation, game) && (
                <p className={styles.edited}>
                  <Icon name="edit" className={styles.editedIcon} />
                  {messages.gameEditor.editedByYou}
                </p>
              )}
            </div>
          </div>
          <GameInformation game={game} />
          <GameActivity playtime={game.playtime} />
          <GameCollectionsSection gameId={game.id} />
          <AchievementsSection gameId={game.id} />
          <section className={styles.section} aria-labelledby="game-files-heading">
            <h4 id="game-files-heading" className={styles.sectionHeading}>
              {messages.gameDetails.filesHeading}
            </h4>
            <div className={styles.fileRow}>
              <Icon
                name={game.executablePath === null ? 'folder' : 'terminal'}
                className={styles.fileIcon}
              />
              <div className={styles.file}>
                <small className={styles.fileKind}>
                  {game.executablePath === null
                    ? messages.gameDetails.gameFolder(storeName)
                    : messages.gameDetails.executable(storeName)}
                </small>
                <ExecutablePath path={game.executablePath ?? game.gameFolderPath} />
              </div>
            </div>
            <div className={styles.fileActions}>
              <Button
                variant="text"
                iconName="folder_open"
                onPress={() => {
                  void window.estante.showGameInFolder({gameId: game.id});
                }}
              >
                {messages.gameDetails.showInFolder}
              </Button>
              {game.executablePath !== null && (
                <Button
                  variant="text"
                  iconName="swap_horiz"
                  isDisabled={changeExecutable.isPending}
                  onPress={() => {
                    changeExecutable.mutate(game);
                  }}
                >
                  {messages.gameDetails.changeExecutable}
                </Button>
              )}
            </div>
          </section>
          <GameImagesSection game={game} />
        </div>
      </div>
      <SearchAgainDialog
        isOpen={isSearchAgainOpen}
        game={game}
        provider={METADATA_PROVIDER}
        onClose={() => {
          setIsSearchAgainOpen(false);
        }}
      />
    </>
  );
}

function GameBackdrop({game}: {game: GameSummary}) {
  // Blurred this much, a cover makes as good a backdrop as a banner.
  const backdropUrl = game.bannerUrl ?? game.coverUrl;

  return (
    <div className={styles.backdrop} aria-hidden="true">
      {backdropUrl !== null && (
        <img className={styles.backdropBanner} src={backdropUrl} alt="" draggable={false} />
      )}
    </div>
  );
}

export function GameDetailsDialog() {
  const openGameId = useGameDetailsStore(state => state.openGameId);
  const {isEditing, stopEditing, closeGameDetails} = useGameDetailsStore();
  const games = useQuery(gamesQuery);
  const openGame = games.data?.find(candidate => candidate.id === openGameId);
  const game = useLastDefined(openGame);

  return (
    <ModalOverlay
      className={styles.overlay}
      isOpen={openGame !== undefined}
      // While it closes, a second press must not reach its buttons.
      inert={openGame === undefined}
      onOpenChange={isOpen => {
        if (isOpen) {
          return;
        }
        if (isEditing) {
          stopEditing();
        } else {
          closeGameDetails();
        }
      }}
    >
      <Modal className={styles.modal}>
        <Dialog className={styles.dialog}>
          {game !== undefined && (
            <Fragment key={game.id}>
              <GameBackdrop game={game} />
              {isEditing ? <GameEditor game={game} /> : <GameDetails game={game} />}
            </Fragment>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
