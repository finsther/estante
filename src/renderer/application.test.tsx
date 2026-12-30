import {onlineManager, QueryClientProvider} from '@tanstack/react-query';
import {createMemoryHistory} from '@tanstack/react-router';
import {act, render, screen, waitFor, within} from '@testing-library/react';
import {userEvent} from '@testing-library/user-event';
import {beforeEach, describe, expect, it, onTestFinished, vi} from 'vitest';
import type {ApplicationUpdate} from '../shared/model/application-update';
import type {EstanteApi} from '../shared/contract/estante-api';
import type {Achievement, AchievementList} from '../shared/model/achievement';
import {LAUNCH_ARGUMENTS_MAXIMUM_LENGTH, type GameSummary} from '../shared/model/game';
import type {GameCollection} from '../shared/model/game-collection';
import type {PlayHistory} from '../shared/model/play-history';
import type {LibraryFolder, LibraryScanProgress} from '../shared/model/library-folder';
import type {SystemSettings} from '../shared/model/system-settings';
import {createQueryClient} from './api/create-query-client';
import {Application} from './application';
import {useSnackbarStore} from './components/snackbar-store';
import {useGameDetailsStore} from './features/game-details/game-details-store';
import {useFeaturedGameStore} from './features/games/featured-game-store';
import {useLibraryViewStore} from './features/library/library-view-store';
import {createApplicationRouter} from './routing/router';
import {createColorScheme, defaultColorSource} from './theme/color-scheme';
import {uneditedInformation} from './testing/unedited-information';
import {notPlayedYet} from './testing/not-played-yet';

// jsdom cannot decode images, so the color read from a banner is given here.
const bannerSeedColor = '#cf4b42';
vi.mock('./theme/image-seed-color', () => ({
  seedColorOfImage: () => Promise.resolve(bannerSeedColor),
}));

const addedAt = new Date('2026-12-15T10:00:00Z');

const celeste: GameSummary = {
  id: 7,
  ...uneditedInformation({name: 'Celeste'}),
  store: 'local',
  executablePath: 'D:\\Juegos\\Celeste\\Celeste.exe',
  launchArguments: '',
  gameFolderPath: 'D:\\Juegos\\Celeste',
  addedAt,
  bannerUrl: null,
  coverUrl: null,
  isBannerChosen: false,
  hasProviderBanner: false,
  isCoverChosen: false,
  hasProviderCover: false,
  isFavorite: false,
  playtime: notPlayedYet,
  achievementProgress: null,
  metadata: null,
};

const hollowKnight: GameSummary = {
  id: 8,
  ...uneditedInformation({name: 'Hollow Knight'}),
  store: 'local',
  executablePath: 'D:\\Juegos\\Hollow Knight\\hollow_knight.exe',
  launchArguments: '',
  gameFolderPath: 'D:\\Juegos\\Hollow Knight',
  addedAt: new Date('2026-12-15T11:00:00Z'),
  bannerUrl: null,
  coverUrl: null,
  isBannerChosen: false,
  hasProviderBanner: false,
  isCoverChosen: false,
  hasProviderCover: false,
  isFavorite: false,
  playtime: notPlayedYet,
  achievementProgress: null,
  metadata: null,
};

const hades: GameSummary = {
  id: 9,
  ...uneditedInformation({
    name: 'Hades',
    genres: ['Action', 'RPG', 'Indie'],
    developers: ['Supergiant Games'],
    releaseYear: 2020,
    description: 'Defy the god of the dead as you hack and slash out of the Underworld.',
  }),
  store: 'local',
  executablePath: 'D:\\Juegos\\Hades\\Hades.exe',
  launchArguments: '',
  gameFolderPath: 'D:\\Juegos\\Hades',
  addedAt,
  bannerUrl: null,
  coverUrl: null,
  isBannerChosen: false,
  hasProviderBanner: false,
  isCoverChosen: false,
  hasProviderCover: false,
  isFavorite: false,
  playtime: notPlayedYet,
  achievementProgress: null,
  metadata: {
    provider: 'rawg',
    providerGameId: '274755',
    rating: 4.42,
  },
};

const deadCells: GameSummary = {
  ...celeste,
  id: 10,
  name: 'Dead Cells',
  store: 'steam',
  executablePath: null,
  launchArguments: null,
  gameFolderPath: 'D:\\SteamLibrary\\steamapps\\common\\Dead Cells',
};

function listedAchievement(name: string, changes: Partial<Achievement> = {}): Achievement {
  return {
    id: name,
    name,
    description: null,
    isHidden: false,
    isRevealed: false,
    markedAt: null,
    steamUnlock: null,
    playerPercentage: null,
    ...changes,
  };
}

let achievementList: AchievementList;
const markAchievement = vi.fn<EstanteApi['markAchievement']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
// Answers what the main process would list next, so the reveal shows once the list is asked for again.
const revealAchievement = vi.fn<EstanteApi['revealAchievement']>(({achievementId, isRevealed}) => {
  achievementList = {
    ...achievementList,
    achievements: achievementList.achievements.map(achievement =>
      achievement.id === achievementId ? {...achievement, isRevealed} : achievement,
    ),
  };
  for (const listener of libraryChangedListeners) {
    listener();
  }
  return Promise.resolve({ok: true, value: undefined});
});
let libraryChangedListeners: (() => void)[];
let games: GameSummary[];
let playHistory: PlayHistory;
let libraryFolders: LibraryFolder[];
let addLibraryFolderResult: Awaited<ReturnType<EstanteApi['addLibraryFolder']>>;
const syncStoreLibrary = vi.fn<EstanteApi['syncStoreLibrary']>();
let scanProgressListeners: ((progress: LibraryScanProgress) => void)[];
let runningGameIds: number[];
let runningGamesListeners: ((runningGameIds: number[]) => void)[];
let launchGameResult: Awaited<ReturnType<EstanteApi['launchGame']>>;
const launchGame = vi.fn<EstanteApi['launchGame']>(() => Promise.resolve(launchGameResult));
const removeLibraryFolder = vi.fn<EstanteApi['removeLibraryFolder']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
let addGameExecutableResult: Awaited<ReturnType<EstanteApi['addGameExecutable']>>;
const addGameExecutable = vi.fn<EstanteApi['addGameExecutable']>(() =>
  Promise.resolve(addGameExecutableResult),
);
const changeGameExecutable = vi.fn<EstanteApi['changeGameExecutable']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
let chooseGameImageResult: Awaited<ReturnType<EstanteApi['chooseGameImage']>>;
const editGameInformation = vi.fn<EstanteApi['editGameInformation']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
const chooseGameImage = vi.fn<EstanteApi['chooseGameImage']>(() =>
  Promise.resolve(chooseGameImageResult),
);
const removeChosenGameImage = vi.fn<EstanteApi['removeChosenGameImage']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
const showGameInFolder = vi.fn<EstanteApi['showGameInFolder']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
const removeGame = vi.fn<EstanteApi['removeGame']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
const restoreGame = vi.fn<EstanteApi['restoreGame']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
const openGameSourcePage = vi.fn<EstanteApi['openGameSourcePage']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
let searchProviderGamesResult: Awaited<ReturnType<EstanteApi['searchProviderGames']>>;
const searchProviderGames = vi.fn<EstanteApi['searchProviderGames']>(() =>
  Promise.resolve(searchProviderGamesResult),
);
const chooseProviderGame = vi.fn<EstanteApi['chooseProviderGame']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
let hasApiKey: boolean;
const acceptedApiKey = 'accepted-key';
const acceptedClientSecret = 'accepted-secret';
const saveMetadataProviderApiKey = vi.fn<EstanteApi['saveMetadataProviderApiKey']>(({apiKey}) => {
  if (apiKey !== acceptedApiKey) {
    return Promise.resolve({ok: false, error: {code: 'invalidApiKey'}});
  }
  hasApiKey = true;
  return Promise.resolve({ok: true, value: undefined});
});
const removeMetadataProviderApiKey = vi.fn<EstanteApi['removeMetadataProviderApiKey']>(() => {
  hasApiKey = false;
  return Promise.resolve(undefined);
});
let hasCoverProviderCredentials: boolean;
const saveCoverProviderCredentials = vi.fn<EstanteApi['saveCoverProviderCredentials']>(
  ({clientSecret}) => {
    if (clientSecret !== acceptedClientSecret) {
      return Promise.resolve({ok: false, error: {code: 'invalidCredentials'}});
    }
    hasCoverProviderCredentials = true;
    return Promise.resolve({ok: true, value: undefined});
  },
);
const removeCoverProviderCredentials = vi.fn<EstanteApi['removeCoverProviderCredentials']>(() => {
  hasCoverProviderCredentials = false;
  return Promise.resolve(undefined);
});
let applicationUpdate: ApplicationUpdate;
let applicationUpdateListeners: ((update: ApplicationUpdate) => void)[];
const checkForApplicationUpdate = vi.fn<EstanteApi['checkForApplicationUpdate']>(() =>
  Promise.resolve(undefined),
);
const installApplicationUpdate = vi.fn<EstanteApi['installApplicationUpdate']>(() =>
  Promise.resolve({ok: true, value: undefined}),
);
let systemSettings: SystemSettings;
const changeSystemSettings = vi.fn<EstanteApi['changeSystemSettings']>(settingsChange => {
  systemSettings = {...systemSettings, ...settingsChange};
  return Promise.resolve(systemSettings);
});

let collections: GameCollection[];
const createGameCollection = vi.fn<EstanteApi['createGameCollection']>();
const renameGameCollection = vi.fn<EstanteApi['renameGameCollection']>();
const removeGameCollection = vi.fn<EstanteApi['removeGameCollection']>();
const setGameInCollection = vi.fn<EstanteApi['setGameInCollection']>();
const setFavoriteGame = vi.fn<EstanteApi['setFavoriteGame']>();
const saveLibraryBackup = vi.fn<EstanteApi['saveLibraryBackup']>();
const chooseLibraryBackup = vi.fn<EstanteApi['chooseLibraryBackup']>();
const restoreLibraryBackup = vi.fn<EstanteApi['restoreLibraryBackup']>();
const estanteApi: EstanteApi = {
  getApplicationInformation: () => Promise.resolve({version: '0.1.0'}),
  insertText: () => Promise.resolve(undefined),
  pressEditingKey: () => Promise.resolve(undefined),
  addLibraryFolder: () => Promise.resolve(addLibraryFolderResult),
  listLibraryFolders: () => Promise.resolve(libraryFolders),
  scanLibraryFolder: () => Promise.resolve({ok: true, value: {addedGameCount: 0}}),
  removeLibraryFolder,
  syncStoreLibrary,
  listGames: () => Promise.resolve(games),
  getPlayHistory: () => Promise.resolve(playHistory),
  launchGame,
  addGameExecutable,
  changeGameExecutable,
  editGameInformation,
  chooseGameImage,
  removeChosenGameImage,
  showGameInFolder,
  removeGame,
  restoreGame,
  openGameSourcePage,
  searchProviderGames,
  chooseProviderGame,
  listAchievements: () => Promise.resolve(achievementList),
  revealAchievement,
  markAchievement,
  getMetadataProviderSettings: () => Promise.resolve({hasApiKey}),
  saveMetadataProviderApiKey,
  removeMetadataProviderApiKey,
  openMetadataProviderApiKeyPage: () => Promise.resolve(undefined),
  getCoverProviderSettings: () => Promise.resolve({hasCredentials: hasCoverProviderCredentials}),
  saveCoverProviderCredentials,
  removeCoverProviderCredentials,
  openCoverProviderCredentialsPage: () => Promise.resolve(undefined),
  getSystemSettings: () => Promise.resolve(systemSettings),
  changeSystemSettings,
  setFavoriteGame,
  listGameCollections: () => Promise.resolve(collections),
  createGameCollection,
  renameGameCollection,
  removeGameCollection,
  setGameInCollection,
  saveLibraryBackup,
  chooseLibraryBackup,
  restoreLibraryBackup,
  getApplicationUpdate: () => Promise.resolve(applicationUpdate),
  checkForApplicationUpdate,
  installApplicationUpdate,
  onApplicationUpdateChanged: listener => {
    applicationUpdateListeners.push(listener);
    return () => undefined;
  },
  onLibraryChanged: listener => {
    libraryChangedListeners.push(listener);
    return () => undefined;
  },
  onScanProgressed: listener => {
    scanProgressListeners.push(listener);
    return () => undefined;
  },
  listRunningGames: () => Promise.resolve(runningGameIds),
  onRunningGamesChanged: listener => {
    runningGamesListeners.push(listener);
    return () => undefined;
  },
};

function renderApplication(path = '/'): void {
  const router = createApplicationRouter(createMemoryHistory({initialEntries: [path]}));
  render(
    <QueryClientProvider client={createQueryClient()}>
      <Application router={router} />
    </QueryClientProvider>,
  );
}

function expectInOrder(
  container: HTMLElement,
  role: 'option' | 'row' | 'rowheader' | 'menuitemradio',
  accessibleNames: (string | RegExp)[],
): void {
  expect(within(container).getAllByRole(role)).toEqual(
    accessibleNames.map(name => within(container).getByRole(role, {name})),
  );
}

function searchBar(): HTMLElement {
  return screen.getByRole('button', {name: 'Buscar en tu biblioteca'});
}

async function openSearch(): Promise<HTMLElement> {
  await userEvent.click(await screen.findByRole('button', {name: 'Buscar en tu biblioteca'}));
  return screen.getByRole('dialog', {name: 'Buscar en tu biblioteca'});
}

function navigationRail(): HTMLElement {
  return screen.getByRole('navigation', {name: 'Navegación principal'});
}

describe('Application', () => {
  beforeEach(() => {
    games = [];
    playHistory = {sessions: [], games: []};
    collections = [];
    achievementList = {status: 'pending', achievements: []};
    markAchievement.mockClear();
    revealAchievement.mockClear();
    libraryChangedListeners = [];
    libraryFolders = [
      {id: 1, path: 'D:\\Juegos', addedAt, lastScannedAt: null, isFound: true, gameCount: 0},
    ];
    addLibraryFolderResult = {ok: false, error: {code: 'selectionCancelled'}};
    syncStoreLibrary.mockReset().mockResolvedValue({ok: true, value: {addedGameCount: 0}});
    scanProgressListeners = [];
    runningGameIds = [];
    runningGamesListeners = [];
    launchGameResult = {ok: true, value: undefined};
    searchProviderGamesResult = {ok: true, value: []};
    chooseGameImageResult = {ok: true, value: undefined};
    hasApiKey = false;
    hasCoverProviderCredentials = false;
    systemSettings = {
      language: 'system',
      keepRunningInTray: true,
      openAtLogin: false,
      canOpenAtLogin: true,
    };
    changeSystemSettings.mockClear();
    applicationUpdate = {status: 'upToDate'};
    applicationUpdateListeners = [];
    checkForApplicationUpdate.mockClear();
    installApplicationUpdate.mockClear();
    launchGame.mockClear();
    removeLibraryFolder.mockClear();
    addGameExecutableResult = {ok: false, error: {code: 'selectionCancelled'}};
    for (const gameAction of [
      addGameExecutable,
      changeGameExecutable,
      editGameInformation,
      chooseGameImage,
      removeChosenGameImage,
      showGameInFolder,
      removeGame,
      restoreGame,
      openGameSourcePage,
      searchProviderGames,
      chooseProviderGame,
      saveMetadataProviderApiKey,
      removeMetadataProviderApiKey,
      saveCoverProviderCredentials,
      removeCoverProviderCredentials,
    ]) {
      gameAction.mockClear();
    }
    useSnackbarStore.setState({message: undefined});
    useFeaturedGameStore.setState({featuredGameId: undefined});
    useGameDetailsStore.getState().closeGameDetails();
    useLibraryViewStore.setState({
      viewMode: 'largeGrid',
      sortOrder: 'name',
      areOnlyFavoritesShown: false,
      collectionFilter: undefined,
      storeFilter: undefined,
      genreFilter: undefined,
      releaseYearFilter: undefined,
    });
    Object.defineProperty(window, 'estante', {value: estanteApi, configurable: true});
  });

  async function openAchievements(achievements: Achievement[]): Promise<HTMLElement> {
    games = [deadCells];
    achievementList = {status: 'found', achievements};
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    return screen.findByRole('region', {name: 'Logros'});
  }

  it('tells the achievements unlocked in Steam from the ones the user marks', async () => {
    const achievements = await openAchievements([
      listedAchievement('Primeros pasos', {
        steamUnlock: {unlockedAt: new Date('2025-03-04T20:00:00Z')},
      }),
      listedAchievement('Coleccionista', {markedAt: new Date('2026-12-20T20:00:00Z')}),
      listedAchievement('Sin daño', {description: 'Vence a un jefe sin recibir daño.'}),
    ]);

    expect(
      within(achievements)
        .getByRole('progressbar', {name: 'Progreso'})
        .getAttribute('aria-valuetext'),
    ).toBe('2 de 3 · 66%');

    const pending = within(achievements).getByRole('group', {name: 'Sin daño'});
    expect(within(pending).getByText('Vence a un jefe sin recibir daño.')).toBeDefined();
    await userEvent.click(within(pending).getByRole('checkbox', {name: 'Conseguido'}));

    await userEvent.click(
      within(achievements).getByRole('option', {name: 'Primeros pasos, conseguido'}),
    );
    const unlocked = within(achievements).getByRole('group', {name: 'Primeros pasos'});
    expect(within(unlocked).getByText('Desbloqueado en Steam el 4 mar 2025')).toBeDefined();
    expect(within(unlocked).queryByRole('checkbox')).toBeNull();

    await userEvent.click(
      within(achievements).getByRole('option', {name: 'Coleccionista, conseguido'}),
    );
    const marked = within(achievements).getByRole('group', {name: 'Coleccionista'});
    expect(within(marked).getByText('Marcado por ti el 20 dic 2026')).toBeDefined();
    await userEvent.click(within(marked).getByRole('checkbox', {name: 'Conseguido'}));

    expect(markAchievement.mock.calls).toEqual([
      [{gameId: deadCells.id, achievementId: 'Sin daño', isMarked: true}],
      [{gameId: deadCells.id, achievementId: 'Coleccionista', isMarked: false}],
    ]);
  });

  it('reveals one hidden achievement with the keyboard and gives nothing away before', async () => {
    const achievements = await openAchievements([
      listedAchievement('Uno'),
      listedAchievement('El final', {
        id: 'HIDDEN_1',
        isHidden: true,
        description: 'Descubre qué había debajo.',
        playerPercentage: 2,
      }),
      listedAchievement('Traición', {
        id: 'HIDDEN_2',
        isHidden: true,
        description: 'Elige al hermano menor.',
      }),
    ]);
    expect(within(achievements).getAllByRole('option', {name: 'Logro oculto'})).toHaveLength(2);

    await userEvent.click(within(achievements).getByRole('option', {name: 'Uno'}));
    await userEvent.keyboard('{ArrowRight}');
    const concealed = within(achievements).getByRole('group', {name: 'Logro oculto'});
    expect(within(concealed).queryByRole('checkbox')).toBeNull();
    // Neither the text nor any attribute.
    expect(document.body.innerHTML).not.toMatch(/El final|debajo|Traición|hermano|raro\b|2%/i);

    await userEvent.tab({shift: true});
    expect(document.activeElement?.textContent).toContain('Revelar este logro');
    await userEvent.keyboard('{Enter}');

    const revealed = await within(achievements).findByRole('group', {name: 'El final'});
    expect(revealAchievement.mock.calls).toEqual([
      [{gameId: deadCells.id, achievementId: 'HIDDEN_1', isRevealed: true}],
    ]);
    expect(document.activeElement).toBe(revealed);
    expect(within(revealed).getByText('Descubre qué había debajo.')).toBeDefined();
    expect(within(revealed).getByText('Raro: lo tiene el 2% de los jugadores')).toBeDefined();
    expect(within(achievements).getByRole('option', {name: 'El final, raro'})).toBeDefined();
    expect(within(achievements).getByRole('option', {name: 'Logro oculto'})).toBeDefined();
    expect(document.body.innerHTML).not.toMatch(/Traición|hermano/i);

    await userEvent.click(within(revealed).getByRole('button', {name: 'Volver a ocultar'}));
    await within(achievements).findByRole('group', {name: 'Logro oculto'});
    expect(document.body.innerHTML).not.toMatch(/El final|debajo/i);
  });

  it('filters the achievements and shows one of the chosen group', async () => {
    const achievements = await openAchievements([
      listedAchievement('Uno'),
      listedAchievement('Dos', {markedAt: addedAt}),
      listedAchievement('Tres'),
      listedAchievement('Era secreto', {isHidden: true, steamUnlock: {unlockedAt: null}}),
    ]);
    const filters = within(achievements).getByRole('radiogroup', {name: 'Filtrar logros'});
    expect(within(achievements).getAllByRole('option')).toHaveLength(4);
    expect(
      within(filters).getByRole<HTMLButtonElement>('radio', {name: 'Ocultos 0'}).disabled,
    ).toBe(true);

    await userEvent.click(within(filters).getByRole('radio', {name: 'Conseguidos 2'}));

    expect(
      within(achievements)
        .getAllByRole('option')
        .map(option => option.getAttribute('aria-label')),
    ).toEqual(['Dos, conseguido', 'Era secreto, conseguido']);
    expect(within(achievements).getByRole('group', {name: 'Dos'})).toBeDefined();
    await userEvent.click(
      within(achievements).getByRole('option', {name: 'Era secreto, conseguido'}),
    );
    expect(within(achievements).getByText('Era un logro oculto')).toBeDefined();
    expect(within(achievements).getByText('Desbloqueado en Steam')).toBeDefined();
  });

  it.each([
    ['pending', 'Estante buscará en Steam los logros de este juego cuando haya conexión.'],
    ['notFound', 'Steam no tiene un juego con este nombre, así que no hay lista de logros.'],
    ['found', 'Este juego no tiene logros en Steam.'],
  ] as const)('explains why there are no achievements when they are %s', async (status, text) => {
    games = [celeste];
    achievementList = {status, achievements: []};
    renderApplication();

    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));

    expect(await screen.findByText(text)).toBeDefined();
    expect(screen.queryByText('Progreso')).toBeNull();
  });

  it('shows the progress on the Recientes covers of games with something achieved', async () => {
    games = [
      {...celeste, achievementProgress: {achievedCount: 0, totalCount: 30}},
      {...hollowKnight, achievementProgress: {achievedCount: 21, totalCount: 63}},
      hades,
    ];
    renderApplication();

    const recentGames = await screen.findByRole('listbox', {name: 'Juegos recientes'});

    expect(
      within(recentGames)
        .getAllByRole('progressbar', {hidden: true})
        .map(bar => bar.getAttribute('aria-valuetext')),
    ).toEqual(['21 de 63 · 33%']);
  });

  it('opens on Inicio with the welcome when the library is empty', async () => {
    renderApplication();

    expect(await screen.findByRole('heading', {name: 'Empieza tu biblioteca'})).toBeDefined();
    expect(
      within(navigationRail()).getByRole('link', {name: 'Inicio'}).getAttribute('aria-current'),
    ).toBe('page');
  });

  it('features the most recently added game on Inicio and plays it', async () => {
    games = [celeste, hollowKnight];
    renderApplication();

    expect(await screen.findByRole('heading', {level: 1, name: 'Hollow Knight'})).toBeDefined();
    const recentGames = screen.getByRole('listbox', {name: 'Juegos recientes'});
    expectInOrder(recentGames, 'option', ['Hollow Knight', 'Celeste']);

    await userEvent.click(screen.getByRole('button', {name: 'Jugar'}));

    expect(launchGame).toHaveBeenCalledWith({gameId: hollowKnight.id});
    expect(await screen.findByText('Abriendo Hollow Knight.')).toBeDefined();
  });

  it('features the cover picked on the Recientes shelf', async () => {
    games = [celeste, hollowKnight];
    renderApplication();
    const recentGames = await screen.findByRole('listbox', {name: 'Juegos recientes'});

    await userEvent.click(within(recentGames).getByRole('option', {name: 'Celeste'}));

    expect(await screen.findByRole('heading', {level: 1, name: 'Celeste'})).toBeDefined();
  });

  it('says so when a game cannot be opened', async () => {
    games = [celeste];
    launchGameResult = {ok: false, error: {code: 'launchFailed'}};
    renderApplication();

    await userEvent.click(await screen.findByRole('button', {name: 'Jugar'}));

    expect(
      await screen.findByText(
        'No se pudo abrir Celeste. Revisa que el ejecutable siga en su carpeta.',
      ),
    ).toBeDefined();
  });

  it('walks through the section on screen before the next rail destination with Tab', async () => {
    games = [celeste, hollowKnight];
    renderApplication();
    await screen.findByRole('heading', {level: 1, name: 'Hollow Knight'});
    const homeLink = within(navigationRail()).getByRole('link', {name: 'Inicio'});
    const libraryLink = within(navigationRail()).getByRole('link', {name: 'Biblioteca'});
    const seeWholeLibraryLink = screen.getByRole('link', {name: /Ver toda la biblioteca/});
    act(() => {
      homeLink.focus();
    });

    await userEvent.tab();
    expect(document.activeElement).toBe(searchBar());
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Jugar'}));
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Detalles'}));
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByRole('option', {name: 'Hollow Knight'}));
    await userEvent.tab();
    expect(document.activeElement).toBe(seeWholeLibraryLink);
    await userEvent.tab();
    expect(document.activeElement).toBe(libraryLink);

    await userEvent.tab({shift: true});
    expect(document.activeElement).toBe(seeWholeLibraryLink);
  });

  it('opens the search with / and goes back where it was with Esc', async () => {
    games = [celeste, hollowKnight];
    renderApplication();
    await screen.findByRole('heading', {level: 1, name: 'Hollow Knight'});
    const playButton = screen.getByRole('button', {name: 'Jugar'});
    act(() => {
      playButton.focus();
    });

    await userEvent.keyboard('/');

    const search = screen.getByRole('dialog', {name: 'Buscar en tu biblioteca'});
    expect(document.activeElement).toBe(within(search).getByRole('combobox'));
    expectInOrder(within(search).getByRole('listbox', {name: 'Recientes'}), 'option', [
      'Hollow Knight',
      'Celeste',
    ]);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(playButton);
    });
  });

  it('finds a game by genre and features it on Inicio with Enter', async () => {
    games = [celeste, hollowKnight, hades];
    renderApplication();
    const search = await openSearch();

    await userEvent.keyboard('rol');

    expect(within(search).getByRole('heading', {name: '1 resultado'})).toBeDefined();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', {level: 1, name: 'Hades'})).toBeDefined();
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Jugar'}));
    });
  });

  it('plays the chosen game with Ctrl + Enter and opens Detalles with Mayús + Enter', async () => {
    games = [celeste, hollowKnight];
    renderApplication();
    await openSearch();

    await userEvent.keyboard('{ArrowDown}{Control>}{Enter}{/Control}');
    expect(launchGame).toHaveBeenCalledWith({gameId: celeste.id});

    await openSearch();
    await userEvent.keyboard('{ArrowUp}{Shift>}{Enter}{/Shift}');
    expect(screen.getByRole('dialog', {name: 'Detalles del juego'})).toBeDefined();
    expect(screen.getByRole('heading', {level: 3, name: 'Celeste'})).toBeDefined();
  });

  it('offers the closest name when nothing matches the search', async () => {
    games = [celeste, hades];
    renderApplication();
    const search = await openSearch();

    await userEvent.keyboard('hadse');

    expect(within(search).getByText('Nada en tu biblioteca coincide con “hadse”.')).toBeDefined();
    await userEvent.click(within(search).getByRole('button', {name: 'Hades'}));
    expect(within(search).getByRole('option', {name: /Hades/})).toBeDefined();
  });

  it('moves to Biblioteca from the navigation rail', async () => {
    games = [celeste];
    renderApplication();
    await screen.findByRole('heading', {level: 1, name: 'Celeste'});

    await userEvent.click(within(navigationRail()).getByRole('link', {name: 'Biblioteca'}));

    expect(await screen.findByRole('heading', {name: 'Biblioteca'})).toBeDefined();
    expect(screen.getByText('1 juego')).toBeDefined();
    expect(
      within(navigationRail()).getByRole('link', {name: 'Biblioteca'}).getAttribute('aria-current'),
    ).toBe('page');
  });

  it('offers to add a folder when the library is empty', async () => {
    renderApplication('/library');

    expect(await screen.findByRole('heading', {name: 'Tu biblioteca está vacía'})).toBeDefined();
    expect(
      within(screen.getByRole('main')).getByRole('button', {name: 'Añadir carpeta de juegos'}),
    ).toBeDefined();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('searches the library and clears the search', async () => {
    games = [celeste, hollowKnight];
    renderApplication('/library');
    const gameGrid = await screen.findByRole('grid', {name: 'Juegos'});

    await userEvent.type(screen.getByRole('searchbox', {name: 'Buscar en la biblioteca'}), 'holl');

    expectInOrder(gameGrid, 'row', ['Hollow Knight. Ver en Inicio']);
    expect(screen.getByText('1 de 2 juegos')).toBeDefined();

    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('Ningún juego coincide con la búsqueda o los filtros.')).toBeDefined();

    await userEvent.click(
      within(screen.getByRole('group', {name: 'Filtros'})).getByRole('button', {
        name: 'Limpiar filtros',
      }),
    );
    expect(await screen.findByText('2 juegos')).toBeDefined();
  });

  it('filters the library by genre and clears the filter', async () => {
    games = [celeste, hollowKnight, hades];
    renderApplication('/library');
    const gameGrid = await screen.findByRole('grid', {name: 'Juegos'});

    await userEvent.click(screen.getByRole('button', {name: 'Género: sin filtro'}));
    const genres = await screen.findByRole('menu');
    expectInOrder(genres, 'menuitemradio', ['Todos', 'Acción', 'Indie', 'Rol']);
    await userEvent.click(within(genres).getByRole('menuitemradio', {name: 'Rol'}));

    expectInOrder(gameGrid, 'row', ['Hades. Ver en Inicio']);
    expect(screen.getByText('1 de 3 juegos')).toBeDefined();
    expect(screen.getByRole('button', {name: 'Género: Rol'})).toBeDefined();

    await userEvent.click(screen.getByRole('button', {name: 'Limpiar filtros'}));
    expect(await screen.findByText('3 juegos')).toBeDefined();
    expect(screen.getByRole('button', {name: 'Género: sin filtro'})).toBeDefined();
  });

  it('filters the library by store together with the genre', async () => {
    games = [celeste, deadCells, hades];
    renderApplication('/library');
    const gameGrid = await screen.findByRole('grid', {name: 'Juegos'});
    expect(within(gameGrid).getAllByText('Local')).toHaveLength(2);
    expect(within(gameGrid).getAllByText('Steam')).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', {name: 'Tienda: sin filtro'}));
    const stores = await screen.findByRole('menu');
    expectInOrder(stores, 'menuitemradio', ['Todas', 'Local', 'Steam']);
    await userEvent.click(within(stores).getByRole('menuitemradio', {name: 'Steam'}));
    expectInOrder(gameGrid, 'row', ['Dead Cells. Ver en Inicio']);

    await userEvent.click(screen.getByRole('button', {name: 'Género: sin filtro'}));
    await userEvent.click(await screen.findByRole('menuitemradio', {name: 'Rol'}));
    expect(screen.getByText('Ningún juego coincide con la búsqueda o los filtros.')).toBeDefined();
  });

  it('filters the library by release year', async () => {
    games = [celeste, hollowKnight, hades];
    renderApplication('/library');
    const gameGrid = await screen.findByRole('grid', {name: 'Juegos'});

    await userEvent.click(screen.getByRole('button', {name: 'Año: sin filtro'}));
    await userEvent.click(await screen.findByRole('menuitemradio', {name: '2020'}));

    expectInOrder(gameGrid, 'row', ['Hades. Ver en Inicio']);
    expect(screen.getByRole('button', {name: 'Año: 2020'})).toBeDefined();
  });

  it('moves to the library search with / and selects what was searched', async () => {
    games = [celeste, hollowKnight];
    renderApplication('/library');
    const gameGrid = await screen.findByRole('grid', {name: 'Juegos'});
    const search = screen.getByRole('searchbox', {name: 'Buscar en la biblioteca'});

    await userEvent.keyboard('/');
    expect(document.activeElement).toBe(search);
    await userEvent.keyboard('holl');
    expectInOrder(gameGrid, 'row', ['Hollow Knight. Ver en Inicio']);

    await userEvent.tab();
    await userEvent.keyboard('/');
    expect(document.activeElement).toBe(search);
    await userEvent.keyboard('cel');
    expect(search).toHaveProperty('value', 'cel');
  });

  it('sorts the library by the most recently added', async () => {
    games = [celeste, hollowKnight];
    renderApplication('/library');
    const gameGrid = await screen.findByRole('grid', {name: 'Juegos'});
    expectInOrder(gameGrid, 'row', ['Celeste. Ver en Inicio', 'Hollow Knight. Ver en Inicio']);

    await userEvent.click(screen.getByRole('button', {name: 'Ordenar por: Título (A–Z)'}));
    await userEvent.click(screen.getByRole('menuitemradio', {name: 'Añadidos recientemente'}));

    expectInOrder(gameGrid, 'row', ['Hollow Knight. Ver en Inicio', 'Celeste. Ver en Inicio']);
  });

  it('shows the library as a sortable list', async () => {
    games = [celeste, hollowKnight];
    renderApplication('/library');
    await screen.findByRole('grid', {name: 'Juegos'});

    await userEvent.click(screen.getByRole('radio', {name: 'Lista'}));
    const gameTable = screen.getByRole('grid', {name: 'Juegos'});
    await userEvent.click(within(gameTable).getByRole('columnheader', {name: 'Título'}));

    expectInOrder(gameTable, 'rowheader', [/^Hollow Knight/, 'Celeste']);
  });

  it('opens a game from Biblioteca on Inicio', async () => {
    games = [celeste, hollowKnight];
    renderApplication('/library');
    const gameGrid = await screen.findByRole('grid', {name: 'Juegos'});

    await userEvent.click(within(gameGrid).getByRole('row', {name: 'Celeste. Ver en Inicio'}));

    expect(await screen.findByRole('heading', {level: 1, name: 'Celeste'})).toBeDefined();
    expect(
      within(navigationRail()).getByRole('link', {name: 'Inicio'}).getAttribute('aria-current'),
    ).toBe('page');
    expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Jugar'}));
  });

  it('lists the library folders and the version in Ajustes', async () => {
    renderApplication('/settings');

    expect(await screen.findByText('D:\\Juegos')).toBeDefined();
    expect(screen.getByText('Aún sin escanear')).toBeDefined();
    expect(await screen.findByText('Versión 0.1.0')).toBeDefined();
  });

  it('shows scan progress on the folder being scanned', async () => {
    renderApplication('/settings');
    await screen.findByText('D:\\Juegos');

    act(() => {
      for (const listener of scanProgressListeners) {
        listener({libraryFolderId: 1, scannedFolderCount: 3, totalFolderCount: 12});
      }
    });

    expect(screen.getByText('Escaneando 3 de 12')).toBeDefined();
    expect(screen.getByRole('button', {name: 'Escanear de nuevo'}).hasAttribute('disabled')).toBe(
      true,
    );
  });

  it('explains which folder to choose when a scanned folder has no games', async () => {
    libraryFolders = [
      {id: 1, path: 'D:\\PC Games', addedAt, lastScannedAt: addedAt, isFound: true, gameCount: 0},
    ];
    renderApplication('/settings');

    expect(
      await screen.findByText(
        'No se encontraron juegos. Elige la carpeta que contiene las carpetas de tus juegos.',
      ),
    ).toBeDefined();
  });

  it('removes a folder only once the undo message is gone', async () => {
    renderApplication('/settings');
    await screen.findByText('D:\\Juegos');

    await userEvent.click(screen.getByRole('button', {name: 'Quitar D:\\Juegos'}));
    expect(screen.queryByText('D:\\Juegos')).toBeNull();
    expect(screen.getByText('Se quitó la carpeta y sus juegos de tu biblioteca.')).toBeDefined();

    await userEvent.click(screen.getByRole('button', {name: 'Deshacer'}));
    expect(screen.getByText('D:\\Juegos')).toBeDefined();
    expect(removeLibraryFolder).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', {name: 'Quitar D:\\Juegos'}));
    act(() => {
      useSnackbarStore.getState().dismiss();
    });
    expect(removeLibraryFolder).toHaveBeenCalledWith({libraryFolderId: 1});
  });

  it('looks for the games of each store again from Ajustes', async () => {
    renderApplication('/settings');

    syncStoreLibrary.mockResolvedValue({ok: true, value: {addedGameCount: 2}});
    await userEvent.click(await screen.findByRole('button', {name: 'Buscar juegos de Steam'}));
    expect(await screen.findByText('Se añadieron 2 juegos de Steam.')).toBeDefined();
    expect(syncStoreLibrary).toHaveBeenLastCalledWith({store: 'steam'});

    syncStoreLibrary.mockResolvedValue({ok: true, value: {addedGameCount: 0}});
    await userEvent.click(screen.getByRole('button', {name: 'Buscar juegos de GOG'}));
    expect(await screen.findByText('No hay juegos nuevos de GOG.')).toBeDefined();
    expect(syncStoreLibrary).toHaveBeenLastCalledWith({store: 'gog'});

    syncStoreLibrary.mockResolvedValue({ok: false, error: {code: 'storeNotFound'}});
    await userEvent.click(screen.getByRole('button', {name: 'Buscar juegos de Epic Games'}));
    expect(await screen.findByText('No se encontró Epic Games en este equipo.')).toBeDefined();
    expect(syncStoreLibrary).toHaveBeenLastCalledWith({store: 'epic'});
  });

  it('marks a favorite in Detalles and filters Biblioteca by favorites', async () => {
    useGameDetailsStore.setState({openGameId: undefined});
    games = [celeste, hollowKnight];
    setFavoriteGame.mockReset().mockImplementation(({gameId, isFavorite}) => {
      games = games.map(game => (game.id === gameId ? {...game, isFavorite} : game));
      for (const listener of libraryChangedListeners) {
        listener();
      }
      return Promise.resolve({ok: true, value: undefined});
    });
    renderApplication('/library');
    await screen.findByRole('row', {name: /Celeste/});
    expect(screen.queryByRole('button', {name: 'Favoritos'})).toBeNull();

    await userEvent.click(screen.getByRole('button', {name: 'Detalles de Celeste'}));
    const details = await screen.findByRole('dialog', {name: 'Detalles del juego'});
    const favorite = within(details).getByRole('button', {name: 'Favorito: Celeste'});
    expect(favorite.getAttribute('aria-pressed')).toBe('false');
    await userEvent.click(favorite);
    await waitFor(() => {
      expect(favorite.getAttribute('aria-pressed')).toBe('true');
    });
    await userEvent.click(within(details).getByRole('button', {name: 'Cerrar detalles'}));

    await userEvent.click(await screen.findByRole('button', {name: 'Favoritos'}));
    expect(screen.getByRole('row', {name: /Celeste/})).toBeDefined();
    expect(screen.queryByRole('row', {name: /Hollow Knight/})).toBeNull();
    await userEvent.click(screen.getByRole('button', {name: 'Limpiar filtros'}));
    expect(await screen.findByRole('row', {name: /Hollow Knight/})).toBeDefined();
  });

  function changeCollections(changedCollections: GameCollection[]) {
    collections = changedCollections;
    for (const listener of libraryChangedListeners) {
      listener();
    }
    return Promise.resolve({ok: true, value: undefined} as const);
  }

  it('creates a collection in Detalles and changes the ones a game is in', async () => {
    games = [celeste];
    collections = [{id: 1, name: 'Con amigos', gameIds: []}];
    setGameInCollection.mockImplementation(() =>
      changeCollections([{id: 1, name: 'Con amigos', gameIds: [celeste.id]}]),
    );
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    const section = await screen.findByRole('region', {name: 'Colecciones'});

    await userEvent.click(await within(section).findByRole('button', {name: 'Con amigos'}));
    expect(setGameInCollection).toHaveBeenCalledWith({
      gameId: celeste.id,
      collectionId: 1,
      isInCollection: true,
    });
    expect(
      await within(section).findByRole('button', {name: 'Con amigos', pressed: true}),
    ).toBeDefined();

    createGameCollection.mockResolvedValueOnce({ok: false, error: {code: 'nameAlreadyUsed'}});
    await userEvent.click(within(section).getByRole('button', {name: 'Nueva colección'}));
    const dialog = await screen.findByRole('dialog', {name: 'Nueva colección'});
    const create = within(dialog).getByRole<HTMLButtonElement>('button', {name: 'Crear'});
    expect(create.disabled).toBe(true);
    await userEvent.keyboard('con amigos{Enter}');
    expect(
      await within(dialog).findByText('Ya tienes una colección con ese nombre.'),
    ).toBeDefined();

    createGameCollection.mockImplementation(({gameId, name}) =>
      changeCollections([...collections, {id: 2, name, gameIds: [gameId]}]),
    );
    const name = within(dialog).getByRole('textbox', {name: 'Nombre'});
    await userEvent.clear(name);
    await userEvent.type(name, ' Pendientes ');
    await userEvent.click(create);
    expect(createGameCollection).toHaveBeenLastCalledWith({gameId: celeste.id, name: 'Pendientes'});
    await waitFor(() => {
      expect(screen.queryByRole('dialog', {name: 'Nueva colección'})).toBeNull();
    });
    expect(
      await within(section).findByRole('button', {name: 'Pendientes', pressed: true}),
    ).toBeDefined();
  });

  it('filters Biblioteca by a collection, renames it and removes it', async () => {
    games = [celeste, hollowKnight];
    collections = [{id: 1, name: 'Pendientes', gameIds: [celeste.id]}];
    renameGameCollection.mockImplementation(({name}) =>
      changeCollections(collections.map(collection => ({...collection, name}))),
    );
    removeGameCollection.mockImplementation(() => changeCollections([]));
    renderApplication('/library');

    await userEvent.click(await screen.findByRole('button', {name: 'Colección: sin filtro'}));
    await userEvent.click(await screen.findByRole('menuitemradio', {name: 'Pendientes'}));
    expect(screen.getByRole('row', {name: /Celeste/})).toBeDefined();
    expect(screen.queryByRole('row', {name: /Hollow Knight/})).toBeNull();

    await userEvent.click(screen.getByRole('button', {name: 'Opciones de Pendientes'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: 'Cambiar nombre'}));
    const nameDialog = await screen.findByRole('dialog', {name: 'Cambiar nombre'});
    const name = within(nameDialog).getByRole('textbox', {name: 'Nombre'});
    await userEvent.clear(name);
    await userEvent.type(name, 'Terminados{Enter}');
    expect(renameGameCollection).toHaveBeenCalledWith({collectionId: 1, name: 'Terminados'});

    await userEvent.click(await screen.findByRole('button', {name: 'Opciones de Terminados'}));
    await userEvent.click(await screen.findByRole('menuitem', {name: 'Eliminar colección'}));
    const question = await screen.findByRole('alertdialog', {
      name: '¿Eliminar la colección Terminados?',
    });
    expect(removeGameCollection).not.toHaveBeenCalled();
    await userEvent.click(within(question).getByRole('button', {name: 'Eliminar'}));
    expect(await screen.findByRole('row', {name: /Hollow Knight/})).toBeDefined();
    expect(screen.queryByRole('button', {name: /^Colección/})).toBeNull();
  });

  it('saves a backup and says why it could not', async () => {
    saveLibraryBackup.mockResolvedValueOnce({ok: true, value: undefined});
    renderApplication('/settings');
    const save = await screen.findByRole('button', {name: 'Guardar copia'});

    await userEvent.click(save);
    expect(await screen.findByText('Se guardó la copia de tu biblioteca.')).toBeDefined();

    saveLibraryBackup.mockResolvedValueOnce({ok: false, error: {code: 'backupNotSaved'}});
    await userEvent.click(save);
    expect(await screen.findByText(/^No se pudo guardar la copia/)).toBeDefined();
  });

  it('restores a backup only after showing what it holds', async () => {
    restoreLibraryBackup.mockReset().mockResolvedValue({ok: true, value: undefined});
    chooseLibraryBackup.mockReset().mockResolvedValue({
      ok: true,
      value: {savedAt: new Date(2026, 11, 28, 11, 6), gameCount: 45},
    });
    renderApplication('/settings');
    const restore = await screen.findByRole('button', {name: 'Restaurar copia'});

    await userEvent.click(restore);
    const confirmation = await screen.findByRole('alertdialog', {name: '¿Restaurar esta copia?'});
    expect(within(confirmation).getByText(/28 dic 2026.* con 45 juegos\.$/)).toBeDefined();
    await userEvent.click(within(confirmation).getByRole('button', {name: 'Cancelar'}));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(restoreLibraryBackup).not.toHaveBeenCalled();

    await userEvent.click(restore);
    await userEvent.click(await screen.findByRole('button', {name: 'Restaurar'}));
    expect(await screen.findByText('Se restauró tu biblioteca.')).toBeDefined();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('says why a backup cannot be used', async () => {
    chooseLibraryBackup.mockReset().mockResolvedValue({ok: false, error: {code: 'newerBackup'}});
    renderApplication('/settings');

    await userEvent.click(await screen.findByRole('button', {name: 'Restaurar copia'}));
    expect(await screen.findByText(/^Esa copia es de una versión más nueva/)).toBeDefined();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('changes the language of the interface', async () => {
    renderApplication('/settings');

    await userEvent.click(await screen.findByRole('button', {name: 'Idioma: El de Windows'}));
    await userEvent.click(await screen.findByRole('menuitemradio', {name: 'English'}));

    expect(changeSystemSettings).toHaveBeenCalledWith({language: 'en-US'});
    expect(await screen.findByRole('button', {name: 'Idioma: English'})).toBeDefined();
  });

  it('lets Estante quit when its window closes and start with Windows', async () => {
    renderApplication('/settings');
    const keepRunningInTray = await screen.findByRole('switch', {
      name: 'Seguir en la bandeja al cerrar',
    });
    const openAtLogin = screen.getByRole('switch', {name: 'Iniciar con Windows'});
    expect(keepRunningInTray).toHaveProperty('checked', true);
    expect(openAtLogin).toHaveProperty('checked', false);

    await userEvent.click(keepRunningInTray);
    await userEvent.click(openAtLogin);

    expect(changeSystemSettings).toHaveBeenCalledWith({keepRunningInTray: false});
    expect(changeSystemSettings).toHaveBeenCalledWith({openAtLogin: true});
    await waitFor(() => {
      expect(keepRunningInTray).toHaveProperty('checked', false);
    });
    expect(openAtLogin).toHaveProperty('checked', true);
  });

  it('offers starting with Windows only in the installed app', async () => {
    systemSettings = {
      language: 'system',
      keepRunningInTray: true,
      openAtLogin: false,
      canOpenAtLogin: false,
    };
    renderApplication('/settings');

    expect(await screen.findByRole('switch', {name: 'Iniciar con Windows'})).toHaveProperty(
      'disabled',
      true,
    );
    expect(
      screen.getByRole('switch', {description: 'Disponible en la versión instalada.'}),
    ).toBeDefined();
  });

  function showApplicationUpdate(update: ApplicationUpdate): void {
    act(() => {
      for (const listener of applicationUpdateListeners) {
        listener(update);
      }
    });
  }

  it('looks for a new version and follows its download until it can restart', async () => {
    renderApplication('/settings');
    expect(await screen.findByText('Tienes la versión más reciente.')).toBeDefined();

    await userEvent.click(screen.getByRole('button', {name: 'Buscar'}));
    expect(checkForApplicationUpdate).toHaveBeenCalledOnce();

    showApplicationUpdate({status: 'downloading', version: '0.8.0', percentage: 42});
    expect(await screen.findByText(/^Descargando la versión 0\.8\.0: 42\s?%$/)).toBeDefined();
    expect(screen.getByRole('button', {name: 'Buscar'})).toHaveProperty('disabled', true);

    showApplicationUpdate({status: 'ready', version: '0.8.0'});
    const about = screen.getByRole('region', {name: 'Acerca de'});
    await userEvent.click(await within(about).findByRole('button', {name: 'Reiniciar'}));
    expect(installApplicationUpdate).toHaveBeenCalledOnce();
  });

  it('announces a version that is ready anywhere and marks Ajustes', async () => {
    renderApplication();
    await screen.findByRole('heading', {name: 'Empieza tu biblioteca'});
    expect(within(navigationRail()).getByRole('link', {name: 'Ajustes'})).toBeDefined();

    showApplicationUpdate({status: 'ready', version: '0.8.0'});

    expect(screen.getByText('La versión 0.8.0 de Estante está lista.')).toBeDefined();
    expect(
      await within(navigationRail()).findByRole('link', {name: 'Ajustes, actualización lista'}),
    ).toBeDefined();
    await userEvent.click(screen.getByRole('button', {name: 'Reiniciar'}));
    expect(installApplicationUpdate).toHaveBeenCalledOnce();
  });

  it('asks to close the open game before restarting to update', async () => {
    applicationUpdate = {status: 'ready', version: '0.8.0'};
    installApplicationUpdate.mockResolvedValueOnce({ok: false, error: {code: 'gameRunning'}});
    renderApplication('/settings');

    await userEvent.click(await screen.findByRole('button', {name: 'Reiniciar'}));

    expect(
      await screen.findByText('Cierra el juego que tienes abierto antes de reiniciar Estante.'),
    ).toBeDefined();
  });

  it('offers no updates outside the installed app', async () => {
    applicationUpdate = {status: 'unavailable'};
    renderApplication('/settings');

    expect(await screen.findByText('Disponibles en la versión instalada.')).toBeDefined();
    expect(screen.queryByRole('button', {name: 'Buscar'})).toBeNull();
  });

  it('keeps the RAWG key only once RAWG accepts it, and can forget it', async () => {
    renderApplication('/settings');
    const withoutApiKeyMessage =
      'Sin clave, tus juegos no reciben descripciones, géneros ni banners.';
    const apiKeyField = await screen.findByLabelText('Tu clave de RAWG');
    expect(await screen.findByText(withoutApiKeyMessage)).toBeDefined();

    await userEvent.type(apiKeyField, 'mistyped-key{Enter}');
    expect(
      await screen.findByText('RAWG no reconoce esa clave. Revísala e inténtalo de nuevo.'),
    ).toBeDefined();
    expect(screen.getByText(withoutApiKeyMessage)).toBeDefined();

    await userEvent.clear(apiKeyField);
    await userEvent.type(apiKeyField, acceptedApiKey);
    await userEvent.click(screen.getByRole('button', {name: 'Guardar clave'}));
    expect(await screen.findByText('Usando tu clave.')).toBeDefined();
    expect(screen.getByText('Estante ya usa tu clave de RAWG.')).toBeDefined();
    expect(apiKeyField).toHaveProperty('value', '');

    await userEvent.click(screen.getByRole('button', {name: 'Quitar mi clave'}));
    expect(await screen.findByText(withoutApiKeyMessage)).toBeDefined();
    expect(removeMetadataProviderApiKey).toHaveBeenCalledWith({provider: 'rawg'});
  });

  it('keeps the access to IGDB only once Twitch accepts it, and can forget it', async () => {
    renderApplication('/settings');
    const card = await screen.findByRole('region', {name: 'Carátulas'});
    const withoutCredentialsMessage = 'Sin acceso, eliges a mano la carátula de cada juego.';
    expect(await within(card).findByText(withoutCredentialsMessage)).toBeDefined();
    const save = within(card).getByRole('button', {name: 'Guardar acceso'});
    const clientSecretField = within(card).getByLabelText('Secreto de cliente');

    await userEvent.type(within(card).getByLabelText('ID de cliente'), ' client-id ');
    expect(save).toHaveProperty('disabled', true);
    await userEvent.type(clientSecretField, 'mistyped-secret');
    await userEvent.click(save);
    expect(
      await within(card).findByText(
        'Twitch no reconoce esos datos. Revísalos e inténtalo de nuevo.',
      ),
    ).toBeDefined();

    await userEvent.clear(clientSecretField);
    await userEvent.type(clientSecretField, acceptedClientSecret);
    await userEvent.click(save);

    expect(
      await within(card).findByText('Las carátulas que falten se descargan solas.'),
    ).toBeDefined();
    expect(saveCoverProviderCredentials).toHaveBeenLastCalledWith({
      clientId: 'client-id',
      clientSecret: acceptedClientSecret,
    });
    expect(clientSecretField).toHaveProperty('value', '');

    await userEvent.click(within(card).getByRole('button', {name: 'Quitar mi acceso'}));
    expect(await within(card).findByText(withoutCredentialsMessage)).toBeDefined();
    expect(removeCoverProviderCredentials).toHaveBeenCalledOnce();
  });

  it('takes a folder that is already in the library to Ajustes and says so', async () => {
    addLibraryFolderResult = {ok: false, error: {code: 'folderAlreadyAdded'}};
    renderApplication();
    await screen.findByRole('heading', {name: 'Empieza tu biblioteca'});

    await userEvent.click(within(navigationRail()).getByRole('button', {name: 'Añadir juego'}));
    await userEvent.click(screen.getByRole('menuitem', {name: 'Añadir carpeta de juegos'}));

    expect(await screen.findByRole('heading', {name: 'Ajustes'})).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('Esa carpeta ya está en tu biblioteca.');
  });

  it('adds a single executable and features it on Inicio', async () => {
    addGameExecutable.mockImplementationOnce(() => {
      games = [celeste];
      return Promise.resolve({ok: true, value: {gameId: celeste.id}});
    });
    renderApplication();
    await screen.findByRole('heading', {name: 'Empieza tu biblioteca'});

    await userEvent.click(screen.getByRole('button', {name: 'Añadir un ejecutable'}));

    expect(await screen.findByRole('heading', {level: 1, name: 'Celeste'})).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Jugar'}));
  });

  it('says so when the chosen executable is already in the library', async () => {
    games = [celeste];
    addGameExecutableResult = {ok: false, error: {code: 'gameAlreadyInLibrary'}};
    renderApplication('/library');
    await screen.findByRole('heading', {name: 'Biblioteca'});

    await userEvent.click(within(navigationRail()).getByRole('button', {name: 'Añadir juego'}));
    await userEvent.click(screen.getByRole('menuitem', {name: 'Añadir un ejecutable'}));

    expect(await screen.findByText('Ese juego ya está en tu biblioteca.')).toBeDefined();
  });

  it('shows the executable of a game in Detalles and changes it', async () => {
    games = [celeste];
    renderApplication();
    await screen.findByRole('heading', {level: 1, name: 'Celeste'});
    const detailsButton = screen.getByRole('button', {name: 'Detalles'});

    await userEvent.click(detailsButton);

    const details = screen.getByRole('dialog', {name: 'Detalles del juego'});
    expect(within(details).getByTitle('D:\\Juegos\\Celeste\\Celeste.exe')).toBeDefined();
    await userEvent.click(within(details).getByRole('button', {name: 'Abrir ubicación'}));
    expect(showGameInFolder).toHaveBeenCalledWith({gameId: celeste.id});
    await userEvent.click(within(details).getByRole('button', {name: 'Cambiar ejecutable'}));
    expect(changeGameExecutable).toHaveBeenCalledWith({gameId: celeste.id});
    expect(await screen.findByText('Se cambió el ejecutable de Celeste.')).toBeDefined();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(detailsButton);
    });
  });

  it('edits the information of a game and saves only on Guardar', async () => {
    games = [hades];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    const editor = within(screen.getByRole('dialog', {name: 'Editar detalles'}));
    const name = editor.getByRole('textbox', {name: 'Nombre'});
    expect(document.activeElement).toBe(name);

    await userEvent.type(name, ' (GOG)');
    await userEvent.click(editor.getByRole('button', {name: 'Indie'}));
    await userEvent.click(editor.getByRole('button', {name: 'Aventura'}));
    await userEvent.type(editor.getByRole('textbox', {name: 'Desarrollo'}), ', Otro Estudio');
    await userEvent.clear(editor.getByRole('textbox', {name: 'Descripción'}));
    expect(editGameInformation).not.toHaveBeenCalled();
    await userEvent.click(editor.getByRole('button', {name: 'Guardar'}));

    expect(editGameInformation).toHaveBeenCalledWith({
      gameId: hades.id,
      information: {
        name: 'Hades (GOG)',
        genres: ['Action', 'RPG', 'Adventure'],
        developers: ['Supergiant Games', 'Otro Estudio'],
        releaseYear: 2020,
        description: null,
      },
      launchArguments: '',
    });
    expect(await screen.findByText('Cambios guardados.')).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole('button', {name: 'Editar'}));
  });

  it('keeps the data that arrives while a game is being edited', async () => {
    games = [{...hades, ...uneditedInformation({name: 'hades-v1.2'})}];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    const name = screen.getByRole('textbox', {name: 'Nombre'});
    await userEvent.clear(name);
    await userEvent.type(name, 'Mi Hades');

    games = [hades];
    act(() => {
      for (const listener of libraryChangedListeners) {
        listener();
      }
    });
    await screen.findByDisplayValue('Supergiant Games');
    await userEvent.click(screen.getByRole('button', {name: 'Guardar'}));

    expect(editGameInformation).toHaveBeenCalledWith({
      gameId: hades.id,
      information: {...hades.originalInformation, name: 'Mi Hades'},
      launchArguments: '',
    });
  });

  it('does not save a game without a name or with an incomplete year', async () => {
    games = [hades];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    const save = screen.getByRole('button', {name: 'Guardar'});
    const name = screen.getByRole('textbox', {name: 'Nombre'});
    const releaseYear = screen.getByRole('textbox', {name: 'Lanzamiento'});

    await userEvent.clear(name);
    expect(screen.getByText('Escribe el nombre del juego.')).toBeDefined();
    expect(save).toHaveProperty('disabled', true);
    await userEvent.type(name, 'Hades');
    await userEvent.type(releaseYear, '{Backspace}');
    expect(screen.getByText('Escribe un año de 4 cifras.')).toBeDefined();
    expect(save).toHaveProperty('disabled', true);
    await userEvent.clear(releaseYear);
    expect(save).toHaveProperty('disabled', false);
  });

  it('marks an edited game and can restore what RAWG says, but not its launch parameters', async () => {
    games = [{...hades, name: 'Mi Hades', releaseYear: 2018, launchArguments: '-windowed'}];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    expect(screen.getByText('Editado por ti')).toBeDefined();
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    const restore = screen.getByRole('button', {name: 'Restaurar datos de RAWG'});

    await userEvent.click(restore);
    expect(restore).toHaveProperty('disabled', true);
    await userEvent.click(screen.getByRole('button', {name: 'Guardar'}));

    expect(editGameInformation).toHaveBeenCalledWith({
      gameId: hades.id,
      information: hades.originalInformation,
      launchArguments: '-windowed',
    });
  });

  it('saves the launch parameters of a game with their quotes and spaces', async () => {
    games = [celeste];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    const launchArguments = String.raw`-profile "D:\Mis juegos\Celeste\perfil"`;

    await userEvent.type(
      screen.getByRole('textbox', {name: 'Parámetros de inicio'}),
      launchArguments,
    );
    expect(screen.getByRole('button', {name: 'Restaurar datos originales'})).toHaveProperty(
      'disabled',
      true,
    );
    await userEvent.click(screen.getByRole('button', {name: 'Guardar'}));

    expect(editGameInformation).toHaveBeenCalledWith({
      gameId: celeste.id,
      information: celeste.originalInformation,
      launchArguments,
    });
  });

  it('does not cut or save launch parameters that are too long', async () => {
    games = [celeste];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    const field = screen.getByRole('textbox', {name: 'Parámetros de inicio'});
    const tooLongArguments = 'a'.repeat(LAUNCH_ARGUMENTS_MAXIMUM_LENGTH + 1);

    await userEvent.click(field);
    await userEvent.paste(tooLongArguments);

    expect(field).toHaveProperty('value', tooLongArguments);
    expect(screen.getByText('Escribe 1,024 caracteres como máximo.')).toBeDefined();
    expect(screen.getByRole('button', {name: 'Guardar'})).toHaveProperty('disabled', true);
  });

  it('offers no launch parameters for a game its store opens', async () => {
    games = [deadCells];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    expect(screen.queryByRole('textbox', {name: 'Parámetros de inicio'})).toBeNull();
    await userEvent.click(screen.getByRole('button', {name: 'Guardar'}));

    expect(editGameInformation).toHaveBeenCalledOnce();
    expect(editGameInformation.mock.lastCall?.[0]).not.toHaveProperty('launchArguments');
  });

  it('leaves the editor with Escape without closing Detalles or saving', async () => {
    games = [celeste];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    expect(screen.queryByText('Editado por ti')).toBeNull();
    await userEvent.click(screen.getByRole('button', {name: 'Editar'}));
    await userEvent.type(screen.getByRole('textbox', {name: 'Nombre'}), ' 2{Escape}');

    const details = await screen.findByRole('dialog', {name: 'Detalles del juego'});
    expect(within(details).getByRole('heading', {level: 3, name: 'Celeste'})).toBeDefined();
    expect(editGameInformation).not.toHaveBeenCalled();
  });

  it('leaves the executable of a Steam game to Steam', async () => {
    games = [deadCells];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    const details = screen.getByRole('dialog', {name: 'Detalles del juego'});

    expect(within(details).getByText('Carpeta · Steam')).toBeDefined();
    expect(within(details).getByTitle(deadCells.gameFolderPath)).toBeDefined();
    expect(within(details).queryByRole('button', {name: 'Cambiar ejecutable'})).toBeNull();
    await userEvent.click(within(details).getByRole('button', {name: 'Jugar'}));
    expect(await screen.findByText('Abriendo Dead Cells en Steam.')).toBeDefined();

    launchGameResult = {ok: false, error: {code: 'launchFailed'}};
    await userEvent.click(within(details).getByRole('button', {name: 'Jugar'}));
    expect(
      await screen.findByText('No se pudo abrir Dead Cells. Revisa que Steam siga instalado.'),
    ).toBeDefined();
  });

  it('adds a cover from Detalles and says when the image cannot be opened', async () => {
    games = [celeste];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    const images = within(screen.getByRole('dialog', {name: 'Detalles del juego'})).getByRole(
      'region',
      {name: 'Imágenes'},
    );
    expect(
      within(images).getByText('Elige una imagen vertical, como la portada de la caja.'),
    ).toBeDefined();
    expect(within(images).queryByRole('button', {name: 'Quitar carátula'})).toBeNull();

    await userEvent.click(within(images).getByRole('button', {name: 'Añadir carátula'}));

    expect(chooseGameImage).toHaveBeenCalledWith({gameId: celeste.id, kind: 'cover'});
    expect(await screen.findByText('Se guardó la carátula de Celeste.')).toBeDefined();

    chooseGameImageResult = {ok: false, error: {code: 'unreadableImage'}};
    await userEvent.click(within(images).getByRole('button', {name: 'Añadir carátula'}));

    expect(
      await screen.findByText('No se pudo abrir esa imagen. Elige un archivo JPG o PNG.'),
    ).toBeDefined();
  });

  it('shows the chosen cover and can remove it', async () => {
    const coverUrl = 'estante-image://saved/cover-1-1.jpg';
    games = [{...celeste, coverUrl, isCoverChosen: true}];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    const details = screen.getByRole('dialog', {name: 'Detalles del juego'});
    const images = within(details).getByRole('region', {name: 'Imágenes'});

    expect(details.querySelector(`img[src="${coverUrl}"]`)).not.toBeNull();
    expect(within(images).getByText('Elegida por ti')).toBeDefined();
    expect(within(details).queryByRole('button', {name: 'Añadir carátula'})).toBeNull();
    await userEvent.click(within(images).getByRole('button', {name: 'Quitar carátula'}));

    expect(removeChosenGameImage).toHaveBeenCalledWith({gameId: celeste.id, kind: 'cover'});
    expect(
      await screen.findByText('Se quitó la carátula que elegiste para Celeste.'),
    ).toBeDefined();
  });

  it.each([
    {isCoverChosen: false, state: 'De IGDB'},
    {isCoverChosen: true, state: 'Elegida por ti'},
  ])('says where the cover comes from: $state', async ({isCoverChosen, state}) => {
    const coverUrl = 'estante-image://saved/provider-cover-1-1.jpg';
    games = [{...celeste, coverUrl, isCoverChosen, hasProviderCover: true}];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    const images = within(screen.getByRole('dialog', {name: 'Detalles del juego'})).getByRole(
      'region',
      {name: 'Imágenes'},
    );
    const useProviderCover = within(images).queryByRole('button', {name: 'Usar la de IGDB'});

    expect(within(images).getByText(state)).toBeDefined();
    expect(within(images).getByRole('button', {name: 'Cambiar carátula'})).toBeDefined();
    expect(within(images).queryByRole('button', {name: 'Quitar carátula'})).toBeNull();
    expect(useProviderCover !== null).toBe(isCoverChosen);
    if (useProviderCover !== null) {
      await userEvent.click(useProviderCover);
      expect(removeChosenGameImage).toHaveBeenCalledWith({gameId: celeste.id, kind: 'cover'});
    }
  });

  it("chooses a banner and brings back the provider's", async () => {
    const bannerUrl = 'estante-image://saved/banner-1-1.jpg';
    games = [{...celeste, bannerUrl, hasProviderBanner: true}];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    const images = within(screen.getByRole('dialog', {name: 'Detalles del juego'})).getByRole(
      'region',
      {name: 'Imágenes'},
    );
    expect(within(images).getByText('De RAWG')).toBeDefined();
    expect(within(images).queryByRole('button', {name: 'Usar el de RAWG'})).toBeNull();

    await userEvent.click(within(images).getByRole('button', {name: 'Cambiar banner'}));

    expect(chooseGameImage).toHaveBeenCalledWith({gameId: celeste.id, kind: 'banner'});
    expect(await screen.findByText('Se guardó el banner de Celeste.')).toBeDefined();
  });

  it('offers to use the provider banner again once the user chose one', async () => {
    games = [
      {
        ...celeste,
        bannerUrl: 'estante-image://saved/chosen-banner-1-1.png',
        isBannerChosen: true,
        hasProviderBanner: true,
      },
    ];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    const images = within(screen.getByRole('dialog', {name: 'Detalles del juego'})).getByRole(
      'region',
      {name: 'Imágenes'},
    );
    expect(within(images).getByText('Elegido por ti')).toBeDefined();

    await userEvent.click(within(images).getByRole('button', {name: 'Usar el de RAWG'}));

    expect(removeChosenGameImage).toHaveBeenCalledWith({gameId: celeste.id, kind: 'banner'});
    expect(await screen.findByText('Se quitó el banner que elegiste para Celeste.')).toBeDefined();
  });

  it('offers a cover only on the Biblioteca cards that have none', async () => {
    games = [celeste, {...hollowKnight, coverUrl: 'estante-image://saved/cover-2-1.png'}];
    renderApplication('/library');
    const addCover = await screen.findByRole('button', {name: 'Añadir carátula a Celeste'});

    expect(screen.queryByRole('button', {name: 'Añadir carátula a Hollow Knight'})).toBeNull();
    await userEvent.click(addCover);

    expect(chooseGameImage).toHaveBeenCalledWith({gameId: celeste.id, kind: 'cover'});
  });

  it('shows Jugando while the game runs and its time once it ends', async () => {
    games = [celeste];
    runningGameIds = [celeste.id];
    renderApplication();

    expect(await screen.findByRole('button', {name: 'Jugando'})).toBeDefined();
    await userEvent.click(screen.getByRole('button', {name: 'Detalles'}));
    const details = screen.getByRole('dialog', {name: 'Detalles del juego'});
    expect(within(details).getByRole('button', {name: 'Jugando'})).toBeDefined();
    expect(within(details).getByText(/Aún no lo has jugado/)).toBeDefined();

    games = [
      {
        ...celeste,
        playtime: {
          ...notPlayedYet,
          totalMilliseconds: 45 * 60_000,
          sessionCount: 1,
          lastPlayedAt: new Date(),
          lastSessionMilliseconds: 45 * 60_000,
        },
      },
    ];
    act(() => {
      for (const listener of runningGamesListeners) {
        listener([]);
      }
    });

    expect(await within(details).findByRole('button', {name: 'Jugar'})).toBeDefined();
    const activity = await within(details).findByRole('region', {name: 'Tu actividad'});
    expect(within(activity).getAllByText('45 min')).toHaveLength(2);
    expect(within(activity).getByText('Hoy')).toBeDefined();
  });

  it('adds up the time played in Detalles', async () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60_000);
    games = [
      {
        ...celeste,
        playtime: {
          totalMilliseconds: (3 * 60 + 20) * 60_000,
          sessionCount: 4,
          lastPlayedAt: yesterday,
          lastSessionMilliseconds: 65 * 60_000,
        },
      },
    ];
    renderApplication();
    await screen.findByRole('heading', {level: 1, name: 'Celeste'});

    await userEvent.click(screen.getByRole('button', {name: 'Detalles'}));

    const activity = screen.getByRole('region', {name: 'Tu actividad'});
    expect(within(activity).getByText('3 h y 20 min')).toBeDefined();
    expect(within(activity).getByText('Ayer')).toBeDefined();
    expect(within(activity).getByText('1 h y 5 min')).toBeDefined();
    expect(within(activity).getByText('4')).toBeDefined();
  });

  it('says on Inicio when the game was last played and for how long', async () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60_000);
    games = [
      {
        ...celeste,
        playtime: {
          totalMilliseconds: (3 * 60 + 20) * 60_000,
          sessionCount: 4,
          lastPlayedAt: yesterday,
          lastSessionMilliseconds: 65 * 60_000,
        },
      },
    ];
    renderApplication();

    expect(
      await screen.findByText('Jugaste ayer · sesión de 1 h y 5 min · 3 h y 20 min en total'),
    ).toBeDefined();
  });

  it('says on Inicio that the game is being played', async () => {
    games = [celeste];
    runningGameIds = [celeste.id];
    renderApplication();

    expect(await screen.findByText('Jugando ahora')).toBeDefined();
  });

  it('sorts the library list by time played', async () => {
    games = [
      celeste,
      {
        ...hollowKnight,
        playtime: {
          totalMilliseconds: 90 * 60_000,
          sessionCount: 2,
          lastPlayedAt: new Date(),
          lastSessionMilliseconds: 30 * 60_000,
        },
      },
    ];
    useLibraryViewStore.setState({viewMode: 'list'});
    renderApplication('/library');
    const gameTable = await screen.findByRole('grid', {name: 'Juegos'});

    await userEvent.click(within(gameTable).getByRole('columnheader', {name: 'Tiempo jugado'}));

    expectInOrder(gameTable, 'rowheader', [/^Hollow Knight/, 'Celeste']);
    expect(within(gameTable).getByRole('gridcell', {name: '1 h y 30 min'})).toBeDefined();
    expect(within(gameTable).getAllByRole('gridcell', {name: 'Sin jugar'})).toHaveLength(2);
  });

  it('opens a game without a network', async () => {
    onlineManager.setOnline(false);
    onTestFinished(() => {
      onlineManager.setOnline(true);
    });
    games = [celeste];
    renderApplication();

    await userEvent.click(await screen.findByRole('button', {name: 'Jugar'}));

    expect(launchGame).toHaveBeenCalledWith({gameId: celeste.id});
  });

  it('says a game is already open instead of opening it twice', async () => {
    games = [celeste];
    launchGameResult = {ok: false, error: {code: 'alreadyRunning'}};
    renderApplication();

    await userEvent.click(await screen.findByRole('button', {name: 'Jugar'}));

    expect(await screen.findByText('Celeste ya está abierto.')).toBeDefined();
  });

  it('removes a game from the library in Detalles and brings it back with Deshacer', async () => {
    games = [celeste, hollowKnight];
    renderApplication('/library');

    await userEvent.click(await screen.findByRole('button', {name: 'Detalles de Celeste'}));
    await userEvent.click(screen.getByRole('button', {name: 'Más acciones'}));
    await userEvent.click(screen.getByRole('menuitem', {name: 'Quitar de la biblioteca'}));

    expect(removeGame).toHaveBeenCalledWith({gameId: celeste.id});
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(
      await screen.findByText('Se quitó Celeste de la biblioteca. El juego sigue en el disco.'),
    ).toBeDefined();
    await userEvent.click(screen.getByRole('button', {name: 'Deshacer'}));
    expect(restoreGame).toHaveBeenCalledWith({gameId: celeste.id});
  });

  it('shows the genres, year and description from RAWG on Inicio and links to RAWG', async () => {
    games = [hades];
    renderApplication();

    await screen.findByRole('heading', {level: 1, name: 'Hades'});
    expect(screen.getByText('Acción · Rol · 2020')).toBeDefined();
    expect(screen.getByText(hades.description ?? '')).toBeDefined();
    await userEvent.click(screen.getByRole('link', {name: 'Ver Hades en RAWG'}));
    expect(openGameSourcePage).toHaveBeenCalledWith({gameId: hades.id, provider: 'rawg'});
  });

  it('shows what RAWG knows about a game in Detalles', async () => {
    // jsdom lays nothing out, so the description is told to be longer than its place.
    const scrollHeight = vi
      .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
      .mockReturnValue(200);
    onTestFinished(() => {
      scrollHeight.mockRestore();
    });
    games = [hades];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));

    const information = within(screen.getByRole('dialog')).getByRole('region', {
      name: 'Información',
    });
    expect(within(information).getByText('Acción, Rol e Indie')).toBeDefined();
    expect(within(information).getByText('Supergiant Games')).toBeDefined();
    expect(within(information).getByText('2020')).toBeDefined();
    expect(within(information).getByText('4.4 de 5')).toBeDefined();
    const showMore = within(information).getByRole('button', {name: 'Mostrar más'});
    await userEvent.click(showMore);
    expect(showMore.getAttribute('aria-expanded')).toBe('true');
    expect(within(information).getByRole('link', {name: 'Ver Hades en RAWG'})).toBeDefined();
  });

  it('shows the banner saved from RAWG on Inicio and behind Detalles', async () => {
    const bannerUrl = 'estante-image://saved/banner-9-1766318400000.jpg';
    games = [{...hades, bannerUrl, hasProviderBanner: true}];
    renderApplication();

    await screen.findByRole('heading', {level: 1, name: 'Hades'});
    expect(document.querySelectorAll(`img[src="${bannerUrl}"]`)).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', {name: 'Detalles'}));
    const details = await screen.findByRole('dialog');
    expect(document.querySelectorAll(`img[src="${bannerUrl}"]`)).toHaveLength(3);
    expect(within(details).getByText('De RAWG')).toBeDefined();
  });

  it('wears the colors of the banner of the game on Inicio and of the game open in Detalles', async () => {
    const primaryColorOf = (seedColor: string) =>
      createColorScheme({kind: 'gameImage', seedColor}, 'standard')['--md-sys-color-primary'];
    const shownPrimaryColor = () =>
      document.documentElement.style.getPropertyValue('--md-sys-color-primary');
    games = [{...hades, bannerUrl: 'estante-image://saved/banner-9-1766318400000.jpg'}, celeste];
    renderApplication();

    await screen.findByRole('heading', {level: 1, name: 'Hades'});
    await waitFor(() => {
      expect(shownPrimaryColor()).toBe(primaryColorOf(bannerSeedColor));
    });
    await userEvent.click(screen.getByRole('link', {name: 'Biblioteca'}));
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles de Celeste'}));
    await waitFor(() => {
      expect(shownPrimaryColor()).toBe(primaryColorOf(defaultColorSource.seedColor));
    });
  });

  it('searches RAWG again from Detalles and uses the chosen game', async () => {
    games = [hades];
    searchProviderGamesResult = {
      ok: true,
      value: [
        {providerGameId: '274755', name: 'Hades', releaseYear: 2020, genres: ['Action']},
        {providerGameId: '980', name: 'Hades II', releaseYear: 2025, genres: ['Action', 'RPG']},
      ],
    };
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Más acciones'}));
    await userEvent.click(screen.getByRole('menuitem', {name: 'Buscar de nuevo en RAWG'}));

    const searchAgain = screen.getByRole('dialog', {name: 'Buscar de nuevo en RAWG'});
    expect(within(searchAgain).getByRole('searchbox', {name: 'Nombre del juego'})).toHaveProperty(
      'value',
      'Hades',
    );
    const currentGame = await within(searchAgain).findByRole('radio', {
      name: 'Hades Actual 2020 · Acción',
    });
    expect(currentGame).toHaveProperty('checked', true);
    expect(searchProviderGames).toHaveBeenCalledWith({provider: 'rawg', query: 'Hades'});
    const useThisGame = within(searchAgain).getByRole('button', {name: 'Usar estos datos'});
    expect(useThisGame.hasAttribute('disabled')).toBe(true);

    await userEvent.click(
      within(searchAgain).getByRole('radio', {name: 'Hades II 2025 · Acción y Rol'}),
    );
    await userEvent.click(useThisGame);

    expect(chooseProviderGame).toHaveBeenCalledWith({
      gameId: hades.id,
      provider: 'rawg',
      providerGameId: '980',
    });
    expect(await screen.findByText('Datos actualizados desde RAWG.')).toBeDefined();
    expect(screen.queryByRole('dialog', {name: 'Buscar de nuevo en RAWG'})).toBeNull();
  });

  it('asks for a key when there is none to search RAWG with', async () => {
    games = [celeste];
    searchProviderGamesResult = {ok: false, error: {code: 'providerUnavailable'}};
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));
    await userEvent.click(screen.getByRole('button', {name: 'Más acciones'}));
    await userEvent.click(screen.getByRole('menuitem', {name: 'Buscar de nuevo en RAWG'}));

    expect(
      await screen.findByText('Para buscar en RAWG, guarda tu clave en Ajustes.'),
    ).toBeDefined();
  });

  it('shows no RAWG information for a game it does not know', async () => {
    games = [celeste];
    renderApplication();
    await userEvent.click(await screen.findByRole('button', {name: 'Detalles'}));

    expect(screen.queryByRole('region', {name: 'Información'})).toBeNull();
    expect(screen.queryByRole('link', {name: /RAWG/})).toBeNull();
    expect(document.querySelector('img[src^="estante-image:"]')).toBeNull();
  });

  describe('Estadísticas', () => {
    // A Saturday.
    const now = new Date(2026, 11, 26, 18, 0);

    function playSession(game: GameSummary, day: number, hour: number, minutes: number) {
      const startedAt = new Date(2026, 11, day, hour);
      return {
        gameId: game.id,
        startedAt,
        endedAt: new Date(startedAt.getTime() + minutes * 60_000),
      };
    }

    async function openStatistics(sessions: PlayHistory['sessions']): Promise<void> {
      games = [celeste, hades];
      playHistory = {sessions, games: [celeste, hades, hollowKnight]};
      renderApplication();
      await userEvent.click(await screen.findByRole('link', {name: 'Estadísticas'}));
      await screen.findByRole('heading', {level: 2});
    }

    function rankedGames(): (string | null)[] {
      const ranking = screen.getByRole('region', {name: 'Más jugados'});
      return within(ranking)
        .queryAllByRole('listitem')
        .map(row => within(row).getByRole('button').getAttribute('aria-label'));
    }

    function playtime(): HTMLElement {
      return screen.getByRole('region', {name: 'Tiempo jugado'});
    }

    beforeEach(() => {
      vi.useFakeTimers({now, toFake: ['Date']});
      onTestFinished(() => {
        vi.useRealTimers();
      });
    });

    it('adds up the week, compares it with the last one and ranks its games', async () => {
      await openStatistics([
        playSession(celeste, 15, 20, 60),
        playSession(celeste, 21, 20, 45),
        playSession(hades, 25, 20, 120),
        playSession(celeste, 25, 23, 30),
      ]);

      expect(screen.getByRole('heading', {level: 2, name: /21.27 de dic de 2026/})).toBeDefined();
      await waitFor(() => {
        expect(within(playtime()).getAllByText('3 h y 15 min')).toHaveLength(2);
      });
      expect(
        within(playtime()).getByText('2 h y 15 min más que a estas alturas de la semana anterior'),
      ).toBeDefined();
      expect(within(playtime()).getByText('2 de 7')).toBeDefined();
      expect(rankedGames()).toEqual(['Hades: 2 h, 1 sesión', 'Celeste: 1 h y 15 min, 2 sesiones']);
      expect(screen.getByText('El más jugado de la semana')).toBeDefined();
    });

    it('shows one day of the week and the whole week again', async () => {
      await openStatistics([playSession(celeste, 21, 20, 60), playSession(hades, 25, 20, 180)]);
      const monday = screen.getByRole('button', {name: 'Lunes, 21 de diciembre: 1 h'});
      const emptyDay = screen.getByRole('button', {name: 'Martes, 22 de diciembre: sin juego'});
      expect(emptyDay.hasAttribute('disabled')).toBe(true);

      await userEvent.click(monday);
      expect(monday.getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByRole('heading', {level: 3, name: 'Lunes, 21 de diciembre'})).toBeDefined();
      expect(screen.getByText('25% de la semana')).toBeDefined();
      expect(rankedGames()).toEqual(['Celeste: 1 h, 1 sesión']);

      await userEvent.click(screen.getByRole('button', {name: 'Ver toda la semana'}));
      expect(monday.getAttribute('aria-pressed')).toBe('false');
      expect(rankedGames()).toHaveLength(2);
    });

    it('goes back to the first week with games and by months', async () => {
      await openStatistics([playSession(celeste, 8, 20, 60), playSession(hades, 25, 20, 180)]);
      expect(screen.getByRole('button', {name: 'Semana siguiente'})).toHaveProperty(
        'disabled',
        true,
      );

      await userEvent.click(screen.getByRole('button', {name: 'Semana anterior'}));
      expect(rankedGames()).toEqual([]);
      expect(screen.getByText('Esta semana no abriste ningún juego desde Estante.')).toBeDefined();

      await userEvent.click(screen.getByRole('button', {name: 'Semana anterior'}));
      expect(rankedGames()).toEqual(['Celeste: 1 h, 1 sesión']);
      expect(screen.getByRole('button', {name: 'Semana anterior'})).toHaveProperty(
        'disabled',
        true,
      );

      await userEvent.click(screen.getByRole('radio', {name: 'Mes'}));
      expect(screen.getByRole('heading', {level: 2, name: 'Diciembre de 2026'})).toBeDefined();
      expect(rankedGames()).toHaveLength(2);

      await userEvent.click(screen.getByRole('radio', {name: 'Semana'}));
      expect(screen.getByRole('heading', {level: 2, name: /21.27 de dic de 2026/})).toBeDefined();
    });

    it('opens the details of a game and tells when it left the library', async () => {
      await openStatistics([
        playSession(celeste, 21, 20, 60),
        playSession(hollowKnight, 25, 20, 180),
      ]);

      await userEvent.click(screen.getByRole('button', {name: /^Hollow Knight/}));
      expect(await screen.findByText('Hollow Knight ya no está en tu biblioteca.')).toBeDefined();
      await userEvent.click(screen.getByRole('button', {name: /^Celeste/}));
      expect(await screen.findByRole('dialog', {name: 'Detalles del juego'})).toBeDefined();
    });

    it('wears the colors of the most played game', async () => {
      const {seedColor} = defaultColorSource;
      const primaryColorOf = (color: string) =>
        createColorScheme({kind: 'gameImage', seedColor: color}, 'standard')[
          '--md-sys-color-primary'
        ];
      const shownPrimaryColor = () =>
        document.documentElement.style.getPropertyValue('--md-sys-color-primary');
      await openStatistics([playSession(celeste, 21, 20, 60)]);
      expect(shownPrimaryColor()).toBe(primaryColorOf(seedColor));

      playHistory = {
        sessions: [playSession(celeste, 21, 20, 60), playSession(hades, 25, 20, 180)],
        games: [celeste, {...hades, bannerUrl: 'estante-image://saved/banner-9-1766318400000.jpg'}],
      };
      act(() => {
        for (const listener of runningGamesListeners) {
          listener([]);
        }
      });
      await waitFor(() => {
        expect(shownPrimaryColor()).toBe(primaryColorOf(bannerSeedColor));
      });

      await userEvent.click(screen.getByRole('link', {name: 'Biblioteca'}));
      await waitFor(() => {
        expect(shownPrimaryColor()).toBe(primaryColorOf(seedColor));
      });
    });

    it('invites to play when there is no history yet', async () => {
      await openStatistics([]);

      expect(screen.getByRole('heading', {name: 'Aún no hay nada que contar'})).toBeDefined();
      await userEvent.click(screen.getByRole('button', {name: 'Ir a la Biblioteca'}));
      expect(await screen.findByRole('heading', {level: 1, name: 'Biblioteca'})).toBeDefined();
    });
  });
});
