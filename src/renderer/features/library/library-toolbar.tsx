import {useRef} from 'react';
import {
  Button as AriaButton,
  Input,
  MenuTrigger,
  SearchField,
  ToggleButton,
  ToggleButtonGroup,
} from 'react-aria-components';
import type {GameStore} from '../../../shared/model/game';
import type {GameCollection} from '../../../shared/model/game-collection';
import {Button} from '../../components/button';
import {classNames} from '../../components/class-names';
import {Icon} from '../../components/icon';
import {KeyboardKey} from '../../components/keyboard-key';
import {SelectionMenu} from '../../components/selection-menu';
import {useSlashShortcut} from '../../components/use-slash-shortcut';
import {messages} from '../../messages';
import {CollectionFilter} from './collection-filter';
import {FilterChipMenu} from './filter-chip-menu';
import styles from './library-toolbar.module.css';
import {
  librarySortOrders,
  libraryViewModes,
  useLibraryViewStore,
  type LibraryViewMode,
} from './library-view-store';

const viewModeIconNames: Record<LibraryViewMode, string> = {
  largeGrid: 'grid_view',
  smallGrid: 'apps',
  list: 'view_list',
};

const sortOrderOptions = librarySortOrders.map(sortOrder => ({
  key: sortOrder,
  label: messages.library.sortOrders[sortOrder],
}));

interface LibraryToolbarProperties {
  searchText: string;
  onSearchTextChange: (searchText: string) => void;
  hasFavorites: boolean;
  collections: readonly GameCollection[];
  selectedCollection: GameCollection | undefined;
  storesInLibrary: readonly GameStore[];
  genresInLibrary: readonly string[];
  releaseYearsInLibrary: readonly number[];
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function LibraryToolbar({
  searchText,
  onSearchTextChange,
  hasFavorites,
  collections,
  selectedCollection,
  storesInLibrary,
  genresInLibrary,
  releaseYearsInLibrary,
  hasActiveFilters,
  onClearFilters,
}: LibraryToolbarProperties) {
  const {
    viewMode,
    sortOrder,
    areOnlyFavoritesShown,
    storeFilter,
    genreFilter,
    releaseYearFilter,
    showAs,
    sortBy,
    showOnlyFavorites,
    filterByCollection,
    filterByStore,
    filterByGenre,
    filterByReleaseYear,
  } = useLibraryViewStore();
  const searchInputReference = useRef<HTMLInputElement>(null);
  // Selecting the previous search lets the next keys replace it.
  useSlashShortcut(() => {
    searchInputReference.current?.focus();
    searchInputReference.current?.select();
  });

  return (
    <div className={styles.toolbar}>
      <SearchField
        className={styles.searchField}
        aria-label={messages.library.search}
        value={searchText}
        onChange={onSearchTextChange}
      >
        <Icon name="search" />
        <Input
          ref={searchInputReference}
          className={styles.searchInput}
          placeholder={messages.library.search}
        />
        <KeyboardKey className={styles.searchKey} aria-hidden="true">
          /
        </KeyboardKey>
        <AriaButton className={styles.clearSearch} aria-label={messages.library.clearSearch}>
          <Icon name="close" />
        </AriaButton>
      </SearchField>
      <div className={styles.filters} role="group" aria-label={messages.library.filters}>
        {(hasFavorites || areOnlyFavoritesShown) && (
          <ToggleButton
            className={classNames(styles.filterChip, styles.toggleFilterChip)}
            data-active={areOnlyFavoritesShown || undefined}
            isSelected={areOnlyFavoritesShown}
            onChange={showOnlyFavorites}
          >
            <Icon name="check" className={styles.filterChipCheck} />
            {messages.library.favoritesFilter}
          </ToggleButton>
        )}
        {collections.length > 0 && (
          <CollectionFilter
            collections={collections}
            selectedCollection={selectedCollection}
            onSelectionChange={filterByCollection}
          />
        )}
        <FilterChipMenu
          filterName={messages.library.storeFilter}
          noFilterLabel={messages.library.allStores}
          options={storesInLibrary.map(store => ({key: store, label: messages.stores[store]}))}
          selectedKey={storeFilter}
          onSelectionChange={filterByStore}
        />
        {genresInLibrary.length > 0 && (
          <FilterChipMenu
            filterName={messages.library.genreFilter}
            noFilterLabel={messages.library.allGenres}
            options={genresInLibrary.map(genre => ({
              key: genre,
              label: messages.gameMetadata.genreName(genre),
            }))}
            selectedKey={genreFilter}
            onSelectionChange={filterByGenre}
          />
        )}
        {releaseYearsInLibrary.length > 0 && (
          <FilterChipMenu
            filterName={messages.library.releaseYearFilter}
            noFilterLabel={messages.library.allReleaseYears}
            options={releaseYearsInLibrary.map(releaseYear => ({
              key: String(releaseYear),
              label: String(releaseYear),
            }))}
            selectedKey={releaseYearFilter === undefined ? undefined : String(releaseYearFilter)}
            onSelectionChange={releaseYear => {
              filterByReleaseYear(releaseYear === undefined ? undefined : Number(releaseYear));
            }}
          />
        )}
        {hasActiveFilters && (
          <Button variant="text" onPress={onClearFilters}>
            {messages.library.clearFilters}
          </Button>
        )}
      </div>
      <div className={styles.viewOptions}>
        <MenuTrigger>
          <AriaButton
            className={styles.sortButton}
            aria-label={messages.library.sortByLabel(messages.library.sortOrders[sortOrder])}
          >
            <Icon name="sort" className={styles.sortButtonIcon} />
            <span className={styles.sortButtonValue}>{messages.library.sortOrders[sortOrder]}</span>
            <Icon name="arrow_drop_down" className={styles.sortButtonIcon} />
          </AriaButton>
          <SelectionMenu
            label={messages.library.sortBy}
            placement="bottom end"
            options={sortOrderOptions}
            selectedKey={sortOrder}
            onSelect={sortBy}
          />
        </MenuTrigger>
        <ToggleButtonGroup
          className={styles.viewModes}
          aria-label={messages.library.viewMode}
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[viewMode]}
          onSelectionChange={selectedKeys => {
            const selectedViewMode = libraryViewModes.find(mode => selectedKeys.has(mode));
            if (selectedViewMode !== undefined) {
              showAs(selectedViewMode);
            }
          }}
        >
          {libraryViewModes.map(mode => (
            <ToggleButton
              key={mode}
              id={mode}
              className={styles.viewModeButton}
              aria-label={messages.library.viewModes[mode]}
            >
              {({isSelected}) => (
                <Icon
                  name={viewModeIconNames[mode]}
                  isFilled={isSelected}
                  className={styles.viewModeIcon}
                />
              )}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>
    </div>
  );
}
