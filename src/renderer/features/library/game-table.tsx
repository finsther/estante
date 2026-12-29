import {
  Cell,
  Column,
  Row,
  Table,
  TableBody,
  TableHeader,
  type Key,
  type SortDescriptor,
  type SortDirection,
} from 'react-aria-components';
import type {GameSummary} from '../../../shared/model/game';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {useCurrentTime} from '../../components/use-current-time';
import {messages} from '../../messages';
import {animateLaunch} from '../games/animate-launch';
import {FavoriteButton} from '../games/favorite-button';
import {GameThumbnail} from '../games/game-cover';
import {StoreIcon} from '../games/store-icon';
import styles from './game-table.module.css';
import type {LibrarySortOrder} from './library-view-store';
import {useGameMovement} from './use-game-movement';

const columnMessages = messages.library.columns;

// Every column but the name only sorts one way: what was most recent or longest first.
const sortOrderOfColumn: Partial<Record<Key, LibrarySortOrder>> = {
  playtime: 'mostPlayed',
  lastPlayedAt: 'recentlyPlayed',
  addedAt: 'recentlyAdded',
};

function sortDescriptorFor(sortOrder: LibrarySortOrder): SortDescriptor {
  switch (sortOrder) {
    case 'name':
      return {column: 'name', direction: 'ascending'};
    case 'nameDescending':
      return {column: 'name', direction: 'descending'};
    case 'mostPlayed':
      return {column: 'playtime', direction: 'descending'};
    case 'recentlyPlayed':
      return {column: 'lastPlayedAt', direction: 'descending'};
    case 'recentlyAdded':
      return {column: 'addedAt', direction: 'descending'};
  }
}

interface SortableColumnLabelProperties {
  label: string;
  sortDirection: SortDirection | undefined;
}

function SortableColumnLabel({label, sortDirection}: SortableColumnLabelProperties) {
  return (
    <span
      className={styles.sortableColumnLabel}
      data-sorted={sortDirection !== undefined || undefined}
    >
      {label}
      <Icon
        name={sortDirection === 'descending' ? 'arrow_downward' : 'arrow_upward'}
        className={styles.sortIcon}
      />
    </span>
  );
}

interface GameTableProperties {
  games: readonly GameSummary[];
  sortOrder: LibrarySortOrder;
  onSortOrderChange: (sortOrder: LibrarySortOrder) => void;
  featuredGameId: number | undefined;
  onShowInHome: (game: GameSummary) => void;
  onPlay: (game: GameSummary) => void;
  onShowDetails: (game: GameSummary) => void;
}

export function GameTable({
  games,
  sortOrder,
  onSortOrderChange,
  featuredGameId,
  onShowInHome,
  onPlay,
  onShowDetails,
}: GameTableProperties) {
  const now = useCurrentTime();
  const rowsReference = useGameMovement('fade');

  return (
    <Table
      className={styles.table}
      aria-label={messages.library.games}
      sortDescriptor={sortDescriptorFor(sortOrder)}
      onSortChange={({column}) => {
        onSortOrderChange(
          sortOrderOfColumn[column] ?? (sortOrder === 'name' ? 'nameDescending' : 'name'),
        );
      }}
      onRowAction={gameId => {
        const chosenGame = games.find(game => game.id === gameId);
        if (chosenGame !== undefined) {
          onShowInHome(chosenGame);
        }
      }}
    >
      <TableHeader className={styles.header}>
        <Column id="cover" className={styles.coverColumn} textValue={columnMessages.cover} />
        <Column id="name" isRowHeader allowsSorting className={styles.column}>
          {({sortDirection}) => (
            <SortableColumnLabel label={columnMessages.name} sortDirection={sortDirection} />
          )}
        </Column>
        <Column id="store" className={styles.column}>
          {columnMessages.store}
        </Column>
        <Column id="playtime" allowsSorting className={styles.column}>
          {({sortDirection}) => (
            <SortableColumnLabel label={columnMessages.playtime} sortDirection={sortDirection} />
          )}
        </Column>
        <Column id="lastPlayedAt" allowsSorting className={styles.column}>
          {({sortDirection}) => (
            <SortableColumnLabel
              label={columnMessages.lastPlayedAt}
              sortDirection={sortDirection}
            />
          )}
        </Column>
        <Column id="addedAt" allowsSorting className={styles.column}>
          {({sortDirection}) => (
            <SortableColumnLabel label={columnMessages.addedAt} sortDirection={sortDirection} />
          )}
        </Column>
        <Column id="actions" className={styles.actionsColumn} textValue={columnMessages.actions} />
      </TableHeader>
      <TableBody ref={rowsReference} items={games}>
        {game => (
          <Row
            className={styles.row}
            textValue={game.name}
            data-featured={game.id === featuredGameId || undefined}
          >
            <Cell className={styles.cell}>
              <GameThumbnail coverUrl={game.coverUrl} detailsOrigin={game.id} />
            </Cell>
            <Cell className={styles.cell}>
              <span className={styles.name}>
                <span className={styles.nameText}>{game.name}</span>
                {game.isFavorite && (
                  <span
                    role="img"
                    aria-label={messages.games.favorite}
                    className={styles.favoriteMark}
                  >
                    <Icon name="favorite" isFilled className={styles.favoriteIcon} />
                  </span>
                )}
                {game.id === featuredGameId && (
                  <span className={styles.featuredBadge}>
                    <Icon name="home" isFilled className={styles.featuredBadgeIcon} />
                    {messages.games.featuredInHome}
                  </span>
                )}
              </span>
            </Cell>
            <Cell className={styles.cell}>
              <span className={styles.secondaryText}>
                <StoreIcon store={game.store} className={styles.storeIcon} />
                {messages.stores[game.store]}
              </span>
            </Cell>
            <Cell className={styles.cell}>
              <span className={styles.secondaryText}>
                {game.playtime.sessionCount === 0
                  ? messages.library.notPlayed
                  : messages.gameActivity.playDuration(game.playtime.totalMilliseconds)}
              </span>
            </Cell>
            <Cell className={styles.cell}>
              <span className={styles.secondaryText}>
                {game.playtime.lastPlayedAt === null
                  ? messages.library.notPlayed
                  : messages.gameActivity.lastPlayedDay(game.playtime.lastPlayedAt, now)}
              </span>
            </Cell>
            <Cell className={styles.cell}>
              <span className={styles.secondaryText}>{messages.library.addedOn(game.addedAt)}</span>
            </Cell>
            <Cell className={styles.cell}>
              <div className={styles.rowActions}>
                <IconButton
                  variant="filled"
                  iconName="play_arrow"
                  aria-label={messages.games.playGame(game.name)}
                  onPress={event => {
                    animateLaunch(event.target);
                    onPlay(game);
                  }}
                />
                <IconButton
                  variant="tonal"
                  iconName="info"
                  aria-label={messages.games.detailsOf(game.name)}
                  onPress={() => {
                    onShowDetails(game);
                  }}
                />
                <FavoriteButton game={game} variant="tonal" />
              </div>
            </Cell>
          </Row>
        )}
      </TableBody>
    </Table>
  );
}
