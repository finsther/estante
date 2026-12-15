import type {GameStore, GameSummary} from '../../../shared/model/game';
import {messages} from '../../messages';
import type {LibrarySortOrder} from './library-view-store';

export interface LibraryFilters {
  readonly searchText: string;
  readonly store: GameStore | undefined;
}

const nameOrder = new Intl.Collator(messages.locale, {numeric: true, sensitivity: 'base'});

const gameOrders: Record<LibrarySortOrder, (first: GameSummary, second: GameSummary) => number> = {
  name: (first, second) => nameOrder.compare(first.name, second.name),
  nameDescending: (first, second) => nameOrder.compare(second.name, first.name),
  recentlyAdded: (first, second) => second.addedAt.getTime() - first.addedAt.getTime(),
};

function searchable(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase(messages.locale);
}

export function hasActiveFilters(filters: LibraryFilters): boolean {
  return filters.searchText.trim() !== '' || filters.store !== undefined;
}

export function storesInLibrary(games: readonly GameSummary[]): GameStore[] {
  return [...new Set(games.map(game => game.store))];
}

export function filterAndSortGames(
  games: readonly GameSummary[],
  filters: LibraryFilters,
  sortOrder: LibrarySortOrder,
): GameSummary[] {
  const searchText = searchable(filters.searchText.trim());
  return games
    .filter(
      game =>
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- Only the local store exists today; Steam, Epic and GOG join it later.
        (filters.store === undefined || game.store === filters.store) &&
        searchable(game.name).includes(searchText),
    )
    .toSorted(gameOrders[sortOrder]);
}
