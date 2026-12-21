import {create} from 'zustand';
import type {GameStore} from '../../../shared/model/game';

export const libraryViewModes = ['largeGrid', 'smallGrid', 'list'] as const;

export type LibraryViewMode = (typeof libraryViewModes)[number];

export const librarySortOrders = [
  'name',
  'nameDescending',
  'recentlyPlayed',
  'mostPlayed',
  'recentlyAdded',
] as const;

export type LibrarySortOrder = (typeof librarySortOrders)[number];

interface LibraryViewState {
  viewMode: LibraryViewMode;
  sortOrder: LibrarySortOrder;
  storeFilter: GameStore | undefined;
  genreFilter: string | undefined;
  releaseYearFilter: number | undefined;
  showAs: (viewMode: LibraryViewMode) => void;
  sortBy: (sortOrder: LibrarySortOrder) => void;
  filterByStore: (store: GameStore | undefined) => void;
  filterByGenre: (genre: string | undefined) => void;
  filterByReleaseYear: (releaseYear: number | undefined) => void;
}

export const useLibraryViewStore = create<LibraryViewState>()(set => ({
  viewMode: 'largeGrid',
  sortOrder: 'name',
  storeFilter: undefined,
  genreFilter: undefined,
  releaseYearFilter: undefined,
  showAs: viewMode => {
    set({viewMode});
  },
  sortBy: sortOrder => {
    set({sortOrder});
  },
  filterByStore: storeFilter => {
    set({storeFilter});
  },
  filterByGenre: genreFilter => {
    set({genreFilter});
  },
  filterByReleaseYear: releaseYearFilter => {
    set({releaseYearFilter});
  },
}));
