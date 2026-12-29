import {Button as AriaButton} from 'react-aria-components';
import type {PlayedGame} from '../../../shared/model/play-history';
import {Button} from '../../components/button';
import {messages} from '../../messages';
import {GameThumbnail} from '../games/game-cover';
import styles from './most-played-games.module.css';
import type {RankedGame} from './play-statistics';
import {useRankingMovement} from './use-ranking-movement';

const firstGameCount = 5;

export interface MostPlayedGame extends RankedGame {
  readonly game: PlayedGame;
}

interface RankingRowProperties {
  mostPlayedGame: MostPlayedGame;
  rank: number;
  leaderLabel: string;
  // How its time compares with the most played game's.
  share: number;
  onHighlight: () => void;
  onOpen: () => void;
}

function RankingRow({
  mostPlayedGame: {game, milliseconds, sessionCount},
  rank,
  leaderLabel,
  share,
  onHighlight,
  onOpen,
}: RankingRowProperties) {
  const {rowReference, coverReference} = useRankingMovement(rank);
  const isLeader = rank === 0;

  return (
    <li ref={rowReference} className={styles.row} data-leader={isLeader || undefined}>
      <AriaButton
        className={styles.game}
        aria-label={messages.statistics.gameSummary(game.name, milliseconds, sessionCount)}
        onHoverStart={onHighlight}
        onFocus={onHighlight}
        onPress={onOpen}
      >
        <span ref={coverReference} className={styles.cover}>
          <GameThumbnail
            coverUrl={game.coverUrl}
            detailsOrigin={game.id}
            className={styles.coverImage}
          />
        </span>
        <span className={styles.text}>
          {isLeader && <span className={styles.leaderLabel}>{leaderLabel}</span>}
          <span className={styles.name}>{game.name}</span>
          <span className={styles.time}>{messages.statistics.playedTime(milliseconds)}</span>
          <span className={styles.sessions}>
            {messages.statistics.playedSessions(sessionCount)}
          </span>
          <span className={styles.share}>
            <span className={styles.shareIndicator} style={{width: `${String(share * 100)}%`}} />
          </span>
        </span>
      </AriaButton>
    </li>
  );
}

interface MostPlayedGamesProperties {
  games: readonly MostPlayedGame[];
  leaderLabel: string;
  nothingPlayedText: string;
  areAllShown: boolean;
  onAllShownChange: (areAllShown: boolean) => void;
  onHighlight: (gameId: number | undefined) => void;
  onOpen: (game: PlayedGame) => void;
}

export function MostPlayedGames({
  games,
  leaderLabel,
  nothingPlayedText,
  areAllShown,
  onAllShownChange,
  onHighlight,
  onOpen,
}: MostPlayedGamesProperties) {
  const longestTime = games[0]?.milliseconds ?? 0;

  function stopHighlighting(): void {
    onHighlight(undefined);
  }

  return (
    <section className={styles.mostPlayed} aria-labelledby="most-played-title">
      <h3 id="most-played-title" className={styles.title}>
        {messages.statistics.mostPlayed}
      </h3>
      {games.length === 0 && <p className={styles.nothingPlayed}>{nothingPlayedText}</p>}
      <ol className={styles.ranking} onMouseLeave={stopHighlighting} onBlur={stopHighlighting}>
        {games.slice(0, areAllShown ? undefined : firstGameCount).map((mostPlayedGame, rank) => (
          <RankingRow
            key={mostPlayedGame.gameId}
            mostPlayedGame={mostPlayedGame}
            rank={rank}
            leaderLabel={leaderLabel}
            share={longestTime === 0 ? 0 : mostPlayedGame.milliseconds / longestTime}
            onHighlight={() => {
              onHighlight(mostPlayedGame.gameId);
            }}
            onOpen={() => {
              onOpen(mostPlayedGame.game);
            }}
          />
        ))}
      </ol>
      {games.length > firstGameCount && (
        <div className={styles.more}>
          <Button
            variant="text"
            onPress={() => {
              onAllShownChange(!areAllShown);
            }}
          >
            {areAllShown
              ? messages.statistics.showFewerGames
              : messages.statistics.showAllGames(games.length)}
          </Button>
        </div>
      )}
    </section>
  );
}
