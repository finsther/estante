import {
  Cell,
  Column,
  Row,
  Table,
  TableBody,
  TableHeader,
  type SortDescriptor,
  type SortDirection,
} from 'react-aria-components';
import type {GameStore, GameSummary} from '../../../shared/model/game';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {messages} from '../../messages';
import {GameThumbnail} from '../games/game-cover';
import styles from './game-table.module.css';
import type {LibrarySortOrder} from './library-view-store';

const columnMessages = messages.library.columns;

const storeIconNames: Record<GameStore, string> = {local: 'folder'};

function sortDescriptorFor(sortOrder: LibrarySortOrder): SortDescriptor {
  return sortOrder === 'recentlyAdded'
    ? {column: 'addedAt', direction: 'descending'}
    : {column: 'name', direction: sortOrder === 'name' ? 'ascending' : 'descending'};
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
  return (
    <Table
      className={styles.table}
      aria-label={messages.library.games}
      sortDescriptor={sortDescriptorFor(sortOrder)}
      onSortChange={({column}) => {
        if (column === 'addedAt') {
          onSortOrderChange('recentlyAdded');
        } else {
          onSortOrderChange(sortOrder === 'name' ? 'nameDescending' : 'name');
        }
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
        <Column id="addedAt" allowsSorting className={styles.column}>
          {({sortDirection}) => (
            <SortableColumnLabel label={columnMessages.addedAt} sortDirection={sortDirection} />
          )}
        </Column>
        <Column id="actions" className={styles.actionsColumn} textValue={columnMessages.actions} />
      </TableHeader>
      <TableBody items={games}>
        {game => (
          <Row
            className={styles.row}
            textValue={game.name}
            data-featured={game.id === featuredGameId || undefined}
          >
            <Cell className={styles.cell}>
              <GameThumbnail />
            </Cell>
            <Cell className={styles.cell}>
              <span className={styles.name}>
                <span className={styles.nameText}>{game.name}</span>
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
                <Icon name={storeIconNames[game.store]} className={styles.storeIcon} />
                {messages.stores[game.store]}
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
                  onPress={() => {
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
              </div>
            </Cell>
          </Row>
        )}
      </TableBody>
    </Table>
  );
}
