import {gameStores, type GameStore, type GameSummary} from '../../../shared/model/game';
import type {GameCollection} from '../../../shared/model/game-collection';
import {messages} from '../../messages';
import {searchableText} from '../games/searchable-text';
import type {LibrarySortOrder} from './library-view-store';

export interface LibraryFilters {
  readonly searchText: string;
  readonly areOnlyFavoritesShown: boolean;
  readonly gameIdsLeavingFavorites?: ReadonlySet<number>;
  readonly collection: GameCollection | undefined;
  readonly store: GameStore | undefined;
  readonly genre: string | undefined;
  readonly releaseYear: number | undefined;
}

const nameOrder = new Intl.Collator(messages.locale, {numeric: true, sensitivity: 'base'});

type GameOrder = (first: GameSummary, second: GameSummary) => number;

const byName: GameOrder = (first, second) => nameOrder.compare(first.name, second.name);

// Games never played keep their own order by name after the ones that were.
const gameOrders: Record<LibrarySortOrder, GameOrder> = {
  name: byName,
  nameDescending: (first, second) => byName(second, first),
  recentlyPlayed: (first, second) =>
    (second.playtime.lastPlayedAt?.getTime() ?? 0) -
      (first.playtime.lastPlayedAt?.getTime() ?? 0) || byName(first, second),
  mostPlayed: (first, second) =>
    second.playtime.totalMilliseconds - first.playtime.totalMilliseconds || byName(first, second),
  recentlyAdded: (first, second) => second.addedAt.getTime() - first.addedAt.getTime(),
};

export function hasActiveFilters(filters: LibraryFilters): boolean {
  return (
    filters.searchText.trim() !== '' ||
    filters.areOnlyFavoritesShown ||
    filters.collection !== undefined ||
    filters.store !== undefined ||
    filters.genre !== undefined ||
    filters.releaseYear !== undefined
  );
}

export function storesInLibrary(games: readonly GameSummary[]): GameStore[] {
  return gameStores.filter(store => games.some(game => game.store === store));
}

// Sorted by the name shown, which is the Spanish one, not RAWG's English one.
export function genresInLibrary(games: readonly GameSummary[]): string[] {
  const genres = new Set(games.flatMap(game => game.genres));
  return [...genres].toSorted((first, second) =>
    nameOrder.compare(
      messages.gameMetadata.genreName(first),
      messages.gameMetadata.genreName(second),
    ),
  );
}

export function releaseYearsInLibrary(games: readonly GameSummary[]): number[] {
  const releaseYears = new Set(
    games.flatMap(game => (game.releaseYear === null ? [] : [game.releaseYear])),
  );
  return [...releaseYears].toSorted((first, second) => second - first);
}

export function filterAndSortGames(
  games: readonly GameSummary[],
  filters: LibraryFilters,
  sortOrder: LibrarySortOrder,
): GameSummary[] {
  const searchText = searchableText(filters.searchText.trim());
  return games
    .filter(
      game =>
        (!filters.areOnlyFavoritesShown ||
          game.isFavorite ||
          filters.gameIdsLeavingFavorites?.has(game.id) === true) &&
        (filters.collection === undefined || filters.collection.gameIds.includes(game.id)) &&
        (filters.store === undefined || game.store === filters.store) &&
        (filters.genre === undefined || game.genres.includes(filters.genre)) &&
        (filters.releaseYear === undefined || game.releaseYear === filters.releaseYear) &&
        searchableText(game.name).includes(searchText),
    )
    .toSorted(gameOrders[sortOrder]);
}
