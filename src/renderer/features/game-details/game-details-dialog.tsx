import {useQuery} from '@tanstack/react-query';
import {useState} from 'react';
import {
  Dialog,
  Heading,
  MenuTrigger,
  Modal,
  ModalOverlay,
  TooltipTrigger,
} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {gamesQuery} from '../../api/library-queries';
import {ActionMenu} from '../../components/action-menu';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {PlainTooltip} from '../../components/plain-tooltip';
import {messages} from '../../messages';
import {GameCover, GameThumbnail} from '../games/game-cover';
import {useChooseGameCover, useRemoveGameCover} from '../games/use-game-cover';
import {useIsGameRunning} from '../games/use-is-game-running';
import {useLaunchGame} from '../games/use-launch-game';
import {ExecutablePath} from './executable-path';
import styles from './game-details-dialog.module.css';
import {GameActivity, GameInformation} from './game-information';
import {useGameDetailsStore} from './game-details-store';
import {useChangeGameExecutable} from './use-change-game-executable';
import {SearchAgainDialog} from './search-again-dialog';
import {useRemoveGame} from './use-remove-game';

// The only provider today; its key comes with the build.
const METADATA_PROVIDER = 'rawg';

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
  const launchGame = useLaunchGame();
  const isRunning = useIsGameRunning(game.id);
  const changeExecutable = useChangeGameExecutable();
  const removeGame = useRemoveGame();
  const chooseCover = useChooseGameCover();
  const removeCover = useRemoveGameCover();
  const [isSearchAgainOpen, setIsSearchAgainOpen] = useState(false);
  const storeName = messages.stores[game.store];

  return (
    <>
      <div className={styles.backdrop} aria-hidden="true">
        {game.bannerUrl !== null && (
          <img className={styles.backdropBanner} src={game.bannerUrl} alt="" draggable={false} />
        )}
      </div>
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
          onPress={() => {
            launchGame.mutate(game);
          }}
        >
          {isRunning ? messages.games.playing : messages.games.play}
        </Button>
      </header>
      <div className={styles.body}>
        <GameCover gameName={game.name} coverUrl={game.coverUrl} className={styles.cover}>
          {game.coverUrl === null && (
            <span className={styles.addCover}>
              <Button
                variant="tonal"
                iconName="add_photo_alternate"
                isDisabled={chooseCover.isPending}
                onPress={() => {
                  chooseCover.mutate(game);
                }}
              >
                {messages.gameCover.add}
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
            </div>
          </div>
          <GameInformation game={game} />
          <GameActivity playtime={game.playtime} />
          <section className={styles.section} aria-labelledby="game-files-heading">
            <h4 id="game-files-heading" className={styles.sectionHeading}>
              {messages.gameDetails.filesHeading}
            </h4>
            <div className={styles.fileRow}>
              <Icon name="terminal" className={styles.fileIcon} />
              <div className={styles.file}>
                <small className={styles.fileKind}>
                  {messages.gameDetails.executable(storeName)}
                </small>
                <ExecutablePath path={game.executablePath} />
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
            </div>
          </section>
          <section className={styles.section} aria-labelledby="game-images-heading">
            <h4 id="game-images-heading" className={styles.sectionHeading}>
              {messages.gameCover.heading}
            </h4>
            <div className={styles.imageRow}>
              <GameThumbnail coverUrl={game.coverUrl} />
              <div className={styles.file}>
                <small className={styles.fileKind}>{messages.gameCover.cover}</small>
                <span className={styles.imageState}>
                  {game.coverUrl === null
                    ? messages.gameCover.none
                    : messages.gameCover.chosenByYou}
                </span>
              </div>
            </div>
            <div className={styles.imageActions}>
              <Button
                variant="text"
                iconName="add_photo_alternate"
                isDisabled={chooseCover.isPending}
                onPress={() => {
                  chooseCover.mutate(game);
                }}
              >
                {game.coverUrl === null ? messages.gameCover.add : messages.gameCover.change}
              </Button>
              {game.coverUrl !== null && (
                <Button
                  variant="text"
                  iconName="hide_image"
                  isDisabled={removeCover.isPending}
                  onPress={() => {
                    removeCover.mutate(game);
                  }}
                >
                  {messages.gameCover.remove}
                </Button>
              )}
            </div>
          </section>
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

export function GameDetailsDialog() {
  const openGameId = useGameDetailsStore(state => state.openGameId);
  const closeGameDetails = useGameDetailsStore(state => state.closeGameDetails);
  const games = useQuery(gamesQuery);
  const game = games.data?.find(candidate => candidate.id === openGameId);

  return (
    <ModalOverlay
      className={styles.overlay}
      isOpen={game !== undefined}
      onOpenChange={isOpen => {
        if (!isOpen) {
          closeGameDetails();
        }
      }}
    >
      <Modal className={styles.modal}>
        <Dialog className={styles.dialog}>
          {game !== undefined && <GameDetails game={game} />}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
