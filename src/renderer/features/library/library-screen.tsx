import {useQuery} from '@tanstack/react-query';
import {useNavigate} from '@tanstack/react-router';
import {useState} from 'react';
import type {GameSummary} from '../../../shared/model/game';
import type {GameCollection} from '../../../shared/model/game-collection';
import {gameCollectionsQuery, gamesQuery} from '../../api/library-queries';
import {Button} from '../../components/button';
import {ExpressiveShape} from '../../components/expressive-shape';
import {Icon} from '../../components/icon';
import {Page} from '../../components/page';
import {messages} from '../../messages';
import {useGameDetailsStore} from '../game-details/game-details-store';
import {useFeaturedGameStore} from '../games/featured-game-store';
import {featuredGame, recentGames} from '../games/recent-games';
import {useAddGameExecutable} from '../games/use-add-game-executable';
import {useLaunchGame} from '../games/use-launch-game';
import {useChooseGameImage} from '../games/use-chosen-game-image';
import {useAddLibraryFolder} from '../library-folders/use-add-library-folder';
import {GameCardGrid} from './game-card-grid';
import {GameTable} from './game-table';
import {
  filterAndSortGames,
  genresInLibrary,
  hasActiveFilters,
  releaseYearsInLibrary,
  storesInLibrary,
} from './library-games';
import styles from './library-screen.module.css';
import {LibraryToolbar} from './library-toolbar';
import {useLibraryViewStore} from './library-view-store';
import {useGamesLeavingFavorites} from './use-games-leaving-favorites';

function EmptyLibrary() {
  const addFolder = useAddLibraryFolder();
  const addExecutable = useAddGameExecutable();

  return (
    <div className={styles.emptyLibrary}>
      <span className={styles.emptyLibraryIcon}>
        <ExpressiveShape shape="nineSidedCookie" className={styles.emptyLibraryShape} />
        <Icon name="sports_esports" isFilled />
      </span>
      <h2 className={styles.emptyLibraryTitle}>{messages.library.emptyLibraryTitle}</h2>
      <p className={styles.emptyLibraryDescription}>{messages.library.emptyLibraryDescription}</p>
      <div className={styles.emptyLibraryActions}>
        <Button
          variant="filled"
          iconName="create_new_folder"
          onPress={() => {
            addFolder.mutate();
          }}
        >
          {messages.library.addGameFolder}
        </Button>
        <Button
          variant="text"
          iconName="add"
          onPress={() => {
            addExecutable.mutate();
          }}
        >
          {messages.games.addExecutable}
        </Button>
      </div>
    </div>
  );
}

function NoMatchingGames({onClearFilters}: {onClearFilters: () => void}) {
  return (
    <div className={styles.noMatches}>
      <Icon name="search_off" className={styles.noMatchesIcon} />
      <p className={styles.noMatchesText}>{messages.library.noMatches}</p>
      <Button variant="tonal" iconName="filter_alt_off" onPress={onClearFilters}>
        {messages.library.clearFilters}
      </Button>
    </div>
  );
}

interface LibraryProperties {
  games: readonly GameSummary[];
  collections: readonly GameCollection[];
}

function Library({games, collections}: LibraryProperties) {
  const navigate = useNavigate();
  const launchGame = useLaunchGame();
  const chooseImage = useChooseGameImage();
  const openGameDetails = useGameDetailsStore(state => state.openGameDetails);
  const {featuredGameId: chosenGameId, featureGame} = useFeaturedGameStore();
  const featuredGameId = featuredGame(recentGames(games, chosenGameId), chosenGameId)?.id;
  const {
    viewMode,
    sortOrder,
    areOnlyFavoritesShown,
    collectionFilter,
    storeFilter,
    genreFilter,
    releaseYearFilter,
    sortBy,
    showOnlyFavorites,
    filterByCollection,
    filterByStore,
    filterByGenre,
    filterByReleaseYear,
  } = useLibraryViewStore();
  const [searchText, setSearchText] = useState('');
  const gameIdsLeavingFavorites = useGamesLeavingFavorites(games);
  const selectedCollection = collections.find(({id}) => id === collectionFilter);
  const filters = {
    searchText,
    areOnlyFavoritesShown,
    gameIdsLeavingFavorites,
    collection: selectedCollection,
    store: storeFilter,
    genre: genreFilter,
    releaseYear: releaseYearFilter,
  };
  const shownGames = filterAndSortGames(games, filters, sortOrder);

  function clearFilters(): void {
    setSearchText('');
    showOnlyFavorites(false);
    filterByCollection(undefined);
    filterByStore(undefined);
    filterByGenre(undefined);
    filterByReleaseYear(undefined);
  }

  function showInHome(game: GameSummary): void {
    featureGame(game.id);
    void navigate({to: '/', state: {shouldFocusPlayButton: true}});
  }

  function play(game: GameSummary): void {
    launchGame.mutate(game);
  }

  function showDetails(game: GameSummary): void {
    openGameDetails(game.id);
  }

  return (
    <Page
      title={messages.library.title}
      supportingText={
        shownGames.length === games.length
          ? messages.library.gameCount(games.length)
          : messages.library.filteredGameCount(shownGames.length, games.length)
      }
      toolbar={
        <LibraryToolbar
          searchText={searchText}
          onSearchTextChange={setSearchText}
          hasFavorites={games.some(game => game.isFavorite)}
          collections={collections}
          selectedCollection={selectedCollection}
          storesInLibrary={storesInLibrary(games)}
          genresInLibrary={genresInLibrary(games)}
          releaseYearsInLibrary={releaseYearsInLibrary(games)}
          hasActiveFilters={hasActiveFilters(filters)}
          onClearFilters={clearFilters}
        />
      }
    >
      {shownGames.length === 0 && <NoMatchingGames onClearFilters={clearFilters} />}
      {shownGames.length > 0 && viewMode === 'list' && (
        <GameTable
          games={shownGames}
          sortOrder={sortOrder}
          onSortOrderChange={sortBy}
          featuredGameId={featuredGameId}
          onShowInHome={showInHome}
          onPlay={play}
          onShowDetails={showDetails}
        />
      )}
      {shownGames.length > 0 && viewMode !== 'list' && (
        <GameCardGrid
          games={shownGames}
          cardSize={viewMode === 'largeGrid' ? 'large' : 'small'}
          featuredGameId={featuredGameId}
          onShowInHome={showInHome}
          onPlay={play}
          onShowDetails={showDetails}
          onAddCover={game => {
            chooseImage.mutate({game, kind: 'cover'});
          }}
        />
      )}
    </Page>
  );
}

export function LibraryScreen() {
  const games = useQuery(gamesQuery);
  const collections = useQuery(gameCollectionsQuery);

  if (games.data === undefined || collections.data === undefined) {
    return null;
  }
  if (games.data.length === 0) {
    return (
      <Page title={messages.library.title} supportingText={messages.library.gameCount(0)}>
        <EmptyLibrary />
      </Page>
    );
  }
  return <Library games={games.data} collections={collections.data} />;
}
