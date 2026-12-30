import type {AchievementProgress} from '../../shared/model/achievement';
import {
  LAUNCH_ARGUMENTS_MAXIMUM_LENGTH,
  type GameStore,
  type MetadataProviderId,
  type OnlineStore,
  type Playtime,
} from '../../shared/model/game';
import {GAME_NAME_MAXIMUM_LENGTH, type GameInformation} from '../../shared/model/game-information';
import type {Messages} from './es-MX';
import {createMessageFormats} from './message-formats';

const locale = 'en-US';
const {
  numberFormat,
  ratingFormat,
  percentFormat,
  playerPercentFormat,
  listFormat,
  dateTimeFormat,
  dateFormat,
  longDayFormat,
  weekdayFormat,
  monthFormat,
  hourFormat,
  relativeDay,
  isOne,
  capitalized,
  isShownAsRelative,
  duration,
  achievementPercentage,
  clockTime,
} = createMessageFormats(locale);

function gameCount(count: number): string {
  return isOne(count)
    ? `${numberFormat.format(count)} game`
    : `${numberFormat.format(count)} games`;
}

function playDuration(milliseconds: number): string {
  return duration(milliseconds) ?? 'Less than 1 min';
}

function lastPlayedDay(lastPlayedAt: Date, now: Date): string {
  return isShownAsRelative(lastPlayedAt, now)
    ? capitalized(relativeDay(lastPlayedAt, now))
    : dateFormat.format(lastPlayedAt);
}

function lastPlayedPhrase(lastPlayedAt: Date, now: Date): string {
  return isShownAsRelative(lastPlayedAt, now)
    ? relativeDay(lastPlayedAt, now)
    : `on ${dateFormat.format(lastPlayedAt)}`;
}

// The total only adds something once there is more than one session.
function lastPlayedLine(playtime: Playtime, now: Date): string {
  if (playtime.lastPlayedAt === null || playtime.lastSessionMilliseconds === null) {
    return '';
  }
  const lastSession = `Played ${lastPlayedPhrase(playtime.lastPlayedAt, now)} · session: ${playDuration(playtime.lastSessionMilliseconds)}`;
  return playtime.sessionCount > 1
    ? `${lastSession} · total: ${playDuration(playtime.totalMilliseconds)}`
    : lastSession;
}

function sessionCount(count: number): string {
  return numberFormat.format(count);
}

function playedTime(milliseconds: number): string {
  return milliseconds === 0 ? '0 min' : playDuration(milliseconds);
}

function playedSessions(count: number): string {
  return isOne(count)
    ? `${numberFormat.format(count)} session`
    : `${numberFormat.format(count)} sessions`;
}

type StatisticsPeriod = 'week' | 'month';

function comparedPeriod(period: StatisticsPeriod, isCurrent: boolean): string {
  return isCurrent ? `by this point last ${period}` : `the previous ${period}`;
}

function achievementProgressText(progress: AchievementProgress): string {
  const {achievedCount, totalCount} = progress;
  return `${numberFormat.format(achievedCount)} of ${numberFormat.format(totalCount)} · ${achievementPercentage(progress)}`;
}

interface ListedAchievementState {
  readonly name: string;
  readonly isAchieved: boolean;
  readonly isRare: boolean;
}

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) {
    return 'Good morning';
  }
  return hour >= 12 && hour < 18 ? 'Good afternoon' : 'Good evening';
}

const stores: Record<GameStore, string> = {
  local: 'Local',
  steam: 'Steam',
  epic: 'Epic Games',
  gog: 'GOG',
};

const metadataProviders: Record<MetadataProviderId, string> = {rawg: 'RAWG'};

// The provider already names its genres in English.
function genreName(genre: string): string {
  return genre;
}

const KICKER_GENRE_COUNT = 2;

function gameKicker({
  genres,
  releaseYear,
}: Pick<GameInformation, 'genres' | 'releaseYear'>): string {
  const parts = genres.slice(0, KICKER_GENRE_COUNT);
  if (releaseYear !== null) {
    parts.push(String(releaseYear));
  }
  return parts.join(' · ');
}

export const englishMessages: Messages = {
  locale,
  stores,
  games: {
    play: 'Play',
    playing: 'Playing',
    playGame: (gameName: string) => `Play ${gameName}`,
    launching: (gameName: string, store: GameStore) =>
      store === 'local' ? `Opening ${gameName}.` : `Opening ${gameName} in ${stores[store]}.`,
    launchErrors: {
      launchFailed: (gameName: string, store: GameStore) =>
        store === 'local'
          ? `${gameName} could not be opened. Check that its executable is still in its folder.`
          : `${gameName} could not be opened. Check that ${stores[store]} is still installed.`,
      unknownGame: (gameName: string) => `${gameName} is no longer in your library.`,
      alreadyRunning: (gameName: string) => `${gameName} is already open.`,
    },
    favorite: 'Favorite',
    favoriteOf: (gameName: string) => `Favorite: ${gameName}`,
    addToFavorites: 'Add to favorites',
    removeFromFavorites: 'Remove from favorites',
    featuredInHome: 'On Home',
    addExecutable: 'Add an executable',
    gameAlreadyInLibrary: 'That game is already in your library.',
    addGame: 'Add game',
    details: 'Details',
    detailsOf: (gameName: string) => `Details of ${gameName}`,
  },
  gameMetadata: {
    kicker: gameKicker,
    source: (provider: MetadataProviderId) => `Data from ${metadataProviders[provider]}`,
    openSource: (provider: MetadataProviderId, gameName: string) =>
      `View ${gameName} on ${metadataProviders[provider]}`,
    sourceUnavailable: 'The game’s page could not be opened.',
    informationHeading: 'Information',
    genres: 'Genre',
    developers: 'Developer',
    releaseYear: 'Release',
    rating: 'Rating',
    genreName,
    genreList: (genres: readonly string[]) => listFormat.format(genres),
    developerList: (developers: readonly string[]) => listFormat.format(developers),
    ratingValue: (rating: number) => `${ratingFormat.format(rating)} out of 5`,
    showMore: 'Show more',
    showLess: 'Show less',
  },
  gameActivity: {
    heading: 'Your activity',
    playtime: 'Time played',
    lastPlayed: 'Last played',
    lastSession: 'Last session',
    sessions: 'Sessions',
    notPlayedYet: 'You haven’t played it yet. Open it with Play and Estante will count your time.',
    playDuration,
    lastPlayedDay,
    sessionCount,
  },
  achievements: {
    heading: 'Achievements',
    progress: 'Progress',
    progressValue: achievementProgressText,
    achievedCount: (count: number) => numberFormat.format(count),
    totalCount: (count: number) => `of ${numberFormat.format(count)}`,
    percentage: achievementPercentage,
    filtersLabel: 'Filter achievements',
    filters: {
      all: 'All',
      pending: 'Locked',
      achieved: 'Achieved',
      hidden: 'Hidden',
    },
    filterCount: (count: number) => numberFormat.format(count),
    listLabel: 'Achievement list',
    achievementInList: ({name, isAchieved, isRare}: ListedAchievementState) =>
      [name, isAchieved && 'achieved', isRare && 'rare'].filter(Boolean).join(', '),
    concealedName: 'Hidden achievement',
    concealedDescription: 'Its name or description may give away part of the story.',
    reveal: 'Reveal this achievement',
    concealAgain: 'Hide again',
    revealedByYou: 'Revealed by you',
    wasHidden: 'It was a hidden achievement',
    achieved: 'Achieved',
    unlockedInSteam: (unlockedAt: Date | null) =>
      unlockedAt === null
        ? 'Unlocked in Steam'
        : `Unlocked in Steam on ${dateFormat.format(unlockedAt)}`,
    markedByYou: (markedAt: Date) => `Marked by you on ${dateFormat.format(markedAt)}`,
    playerPercentage: (percentage: number) =>
      `${playerPercentFormat.format(percentage / 100)} of players have it`,
    rarePlayerPercentage: (percentage: number) =>
      `Rare: ${playerPercentFormat.format(percentage / 100)} of players have it`,
    legend: {
      steam: 'From Steam',
      marked: 'Marked by you',
      pending: 'Locked',
      concealed: 'Hidden',
      rare: 'Rare',
    },
    noList: {
      pending:
        'Estante will look for this game’s achievements in Steam once there is a connection.',
      notFound: 'Steam has no game with this name, so there is no achievement list.',
      found: 'This game has no achievements in Steam.',
    },
  },
  gameDetails: {
    title: 'Game details',
    close: 'Close details',
    moreActions: 'More actions',
    removeFromLibrary: 'Remove from library',
    gameRemoved: (gameName: string) =>
      `${gameName} was removed from your library. The game is still on your disk.`,
    undo: 'Undo',
    filesHeading: 'Files',
    executable: (storeName: string) => `Executable · ${storeName}`,
    gameFolder: (storeName: string) => `Folder · ${storeName}`,
    showInFolder: 'Open location',
    changeExecutable: 'Change executable',
    executableChanged: (gameName: string) => `The executable of ${gameName} was changed.`,
    addedOn: (addedAt: Date) => `Added on ${dateFormat.format(addedAt)}`,
  },
  gameEditor: {
    open: 'Edit',
    title: 'Edit details',
    cancel: 'Cancel editing',
    save: 'Save',
    saved: 'Changes saved.',
    editedByYou: 'Edited by you',
    name: 'Name',
    nameLength: (length: number) =>
      `${numberFormat.format(length)} of ${numberFormat.format(GAME_NAME_MAXIMUM_LENGTH)}`,
    nameMissing: 'Enter the name of the game.',
    releaseYearInvalid: 'Enter a 4-digit year.',
    developersHelp: 'If there are several, separate them with commas.',
    description: 'Description',
    launchArguments: 'Launch parameters',
    launchArgumentsHelp: String.raw`Passed to the executable exactly as written. Example: -profile "D:\Games\My profile"`,
    launchArgumentsTooLong: `Enter ${numberFormat.format(LAUNCH_ARGUMENTS_MAXIMUM_LENGTH)} characters at most.`,
    restore: (provider: MetadataProviderId | undefined) =>
      provider === undefined
        ? 'Restore original data'
        : `Restore data from ${metadataProviders[provider]}`,
    errors: {unknownGame: 'That game is no longer in your library.'},
  },
  searchAgain: {
    title: (provider: MetadataProviderId) => `Search ${metadataProviders[provider]} again`,
    description: 'Choose the right game.',
    gameName: 'Name of the game',
    clear: 'Clear search',
    candidates: 'Matches',
    current: 'Current',
    candidateDetails: (releaseYear: number | null, genres: readonly string[]) =>
      [releaseYear === null ? '' : String(releaseYear), listFormat.format(genres)]
        .filter(detail => detail !== '')
        .join(' · '),
    typeName: 'Enter the name of the game.',
    searching: (provider: MetadataProviderId) => `Searching ${metadataProviders[provider]}…`,
    noCandidates: (provider: MetadataProviderId) =>
      `${metadataProviders[provider]} has no games with that name.`,
    errors: {
      providerUnavailable: (provider: MetadataProviderId) =>
        `To search ${metadataProviders[provider]}, save your key in Settings.`,
      providerUnreachable: (provider: MetadataProviderId) =>
        `Could not connect to ${metadataProviders[provider]}. Check your connection and try again.`,
      unknownGame: () => 'That game is no longer in your library.',
    },
    cancel: 'Cancel',
    useThisGame: 'Use this data',
    updated: (provider: MetadataProviderId) => `Data updated from ${metadataProviders[provider]}.`,
  },
  navigation: {
    label: 'Main navigation',
    home: 'Home',
    library: 'Library',
    statistics: 'Statistics',
    settings: 'Settings',
    settingsWithUpdateReady: 'Settings, update ready',
    addGameFolder: 'Add game folder',
  },
  home: {
    welcomeKicker: 'Welcome to Estante',
    welcomeTitle: 'Start your library',
    welcomeDescription:
      'Estante gathers the games you have installed in one place. Add the folder where you install them and it takes care of the rest.',
    addGameFolder: 'Add game folder',
    howItWorksHeading: 'How it works',
    stepNumber: (stepNumber: number) => `Step ${numberFormat.format(stepNumber)}`,
    steps: [
      {
        iconName: 'folder_open',
        title: 'Add a folder',
        description:
          'Choose where you install your games. Estante checks the subfolders and finds the executables.',
      },
      {
        iconName: 'auto_awesome',
        title: 'Complete the details',
        description:
          'Save your RAWG key in Settings and Estante will bring descriptions, genres and banners. Everything keeps working without internet.',
      },
      {
        iconName: 'timer',
        title: 'Play from here',
        description: 'Open your games from Estante and keep track of the time you play.',
      },
    ],
    greeting,
    clockTime,
    notPlayedYet: (addedAt: Date, now: Date) =>
      `Not played yet · added ${relativeDay(addedAt, now)}`,
    lastPlayed: lastPlayedLine,
    playingNow: 'Playing now',
    recentGamesHeading: 'Recent',
    recentGamesLabel: 'Recent games',
    recentGamesHelp: 'Enter or double-click plays the game.',
    seeWholeLibrary: 'See the whole library',
    gameCount,
    scrollBackward: 'Scroll left',
    scrollForward: 'Scroll right',
  },
  onScreenKeyboard: {
    title: 'On-screen keyboard',
    letterRows: ["1234567890-'", 'qwertyuiop!?', 'asdfghjkl;:"', 'zxcvbnm,./&'],
    showPage: {letters: 'Show letters', symbols: 'Show symbols'},
    capitals: {off: 'Shift', next: 'Shift: next letter', locked: 'Shift: locked'},
    actions: {
      moveCaretBack: 'Move the cursor left',
      moveCaretForward: 'Move the cursor right',
      insertSpace: 'Space',
      insertLineBreak: 'New line',
      erase: 'Delete',
      finish: 'Done',
    },
  },
  homeSearch: {
    open: 'Search your library',
    placeholder: 'Title, genre, studio or year',
    close: 'Close search',
    clear: 'Clear search',
    recentHeading: 'Recent',
    resultCount: (count: number) =>
      isOne(count)
        ? `${numberFormat.format(count)} result`
        : `${numberFormat.format(count)} results`,
    noResults: (query: string) => `Nothing in your library matches “${query}”.`,
    noResultsAnnouncement: 'No results',
    didYouMeanBefore: 'Did you mean ',
    didYouMeanAfter: '?',
    keys: {
      enter: 'Enter',
      controlEnter: 'Ctrl + Enter',
      shiftEnter: 'Shift + Enter',
      escape: 'Esc',
    },
    keyActions: {
      open: 'open',
      play: 'play',
      details: 'details',
      close: 'close',
    },
  },
  collections: {
    heading: 'Collections',
    create: 'New collection',
    confirmCreate: 'Create',
    rename: 'Rename',
    confirmRename: 'Save',
    remove: 'Delete collection',
    confirmRemove: 'Delete',
    removeQuestion: (collectionName: string) => `Delete the ${collectionName} collection?`,
    removeExplanation: 'Its games stay in your library.',
    actionsOf: (collectionName: string) => `Options for ${collectionName}`,
    name: 'Name',
    cancel: 'Cancel',
    errors: {
      nameAlreadyUsed: 'You already have a collection with that name.',
      unknownCollection: 'That collection no longer exists.',
      unknownGame: 'That game is no longer in your library.',
    },
  },
  library: {
    title: 'Library',
    gameCount,
    filteredGameCount: (shownCount: number, totalCount: number) =>
      `${numberFormat.format(shownCount)} of ${gameCount(totalCount)}`,
    emptyLibraryTitle: 'Your library is empty',
    emptyLibraryDescription:
      'Add the folder where you install your games and Estante will find them. You can also add a single executable.',
    addGameFolder: 'Add game folder',
    search: 'Search the library',
    clearSearch: 'Clear search',
    filters: 'Filters',
    favoritesFilter: 'Favorites',
    collectionFilter: 'Collection',
    allCollections: 'All',
    storeFilter: 'Store',
    allStores: 'All',
    genreFilter: 'Genre',
    allGenres: 'All',
    releaseYearFilter: 'Year',
    allReleaseYears: 'All',
    filterChipLabel: (filterName: string, selection: string | undefined) =>
      `${filterName}: ${selection ?? 'no filter'}`,
    clearFilters: 'Clear filters',
    noMatches: 'No game matches the search or the filters.',
    sortBy: 'Sort by',
    sortByLabel: (sortOrder: string) => `Sort by: ${sortOrder}`,
    sortOrders: {
      name: 'Title (A–Z)',
      nameDescending: 'Title (Z–A)',
      recentlyPlayed: 'Recently played',
      mostPlayed: 'Most played',
      recentlyAdded: 'Recently added',
    },
    viewMode: 'View',
    viewModes: {
      largeGrid: 'Large grid',
      smallGrid: 'Small grid',
      list: 'List',
    },
    games: 'Games',
    notPlayed: 'Not played',
    showInHome: (gameName: string) => `${gameName}. Show on Home`,
    columns: {
      cover: 'Cover',
      name: 'Title',
      store: 'Store',
      playtime: 'Time played',
      lastPlayedAt: 'Last played',
      addedAt: 'Added',
      actions: 'Actions',
    },
    addedOn: (addedAt: Date) => dateFormat.format(addedAt),
  },
  statistics: {
    title: 'Statistics',
    description: 'Counts the games you open from Estante',
    period: 'Period',
    periods: {week: 'Week', month: 'Month'},
    dates: (period: StatisticsPeriod, firstDay: Date, lastDay: Date) =>
      period === 'week'
        ? dateFormat.formatRange(firstDay, lastDay)
        : capitalized(monthFormat.format(firstDay)),
    previous: {week: 'Previous week', month: 'Previous month'},
    next: {week: 'Next week', month: 'Next month'},
    goToCurrent: {week: 'Go to this week', month: 'Go to this month'},
    showWhole: {week: 'See the whole week', month: 'See the whole month'},
    playtime: 'Playtime',
    playtimeByDay: 'Playtime by day',
    playedTime,
    dayName: (day: Date) => capitalized(longDayFormat.format(day)),
    dayOfWeek: (day: Date) => `${weekdayFormat.format(day)} ${numberFormat.format(day.getDate())}`,
    dayOfMonth: (day: Date) => numberFormat.format(day.getDate()),
    today: 'Today',
    playedOn: (day: Date, milliseconds: number) =>
      `${capitalized(longDayFormat.format(day))}: ${milliseconds === 0 ? 'not played' : playDuration(milliseconds)}`,
    notPlayed: 'Not played',
    hours: (hours: number) => hourFormat.format(hours),
    morePlayed: (difference: number, period: StatisticsPeriod, isCurrent: boolean) =>
      `${playDuration(difference)} more than ${comparedPeriod(period, isCurrent)}`,
    lessPlayed: (difference: number, period: StatisticsPeriod, isCurrent: boolean) =>
      `${playDuration(difference)} less than ${comparedPeriod(period, isCurrent)}`,
    samePlayed: (period: StatisticsPeriod, isCurrent: boolean) =>
      `Same as ${comparedPeriod(period, isCurrent)}`,
    shareOf: {
      week: (share: number) => `${percentFormat.format(share)} of the week`,
      month: (share: number) => `${percentFormat.format(share)} of the month`,
    },
    sessions: 'Sessions',
    daysPlayed: 'Days played',
    dayCount: (playedCount: number, totalCount: number) =>
      `${numberFormat.format(playedCount)} of ${numberFormat.format(totalCount)}`,
    longestSession: 'Longest session',
    sessionCount,
    mostPlayed: 'Most played',
    mostPlayedOf: {
      day: 'Most played of the day',
      week: 'Most played of the week',
      month: 'Most played of the month',
    },
    playedSessions,
    gameSummary: (gameName: string, milliseconds: number, count: number) =>
      `${gameName}: ${playDuration(milliseconds)}, ${playedSessions(count)}`,
    nothingPlayed: {
      week: 'You opened no games from Estante this week.',
      month: 'You opened no games from Estante this month.',
    },
    showAllGames: (count: number) => `Show all ${gameCount(count)}`,
    showFewerGames: 'Show less',
    gameNotInLibrary: (gameName: string) => `${gameName} is no longer in your library.`,
    noHistoryTitle: 'Nothing to count yet',
    noHistoryDescription:
      'Open a game from Estante to see here how much you play each day and which games you play most.',
    goToLibrary: 'Go to Library',
  },
  gameImages: {
    heading: 'Images',
    addCoverTo: (gameName: string) => `Add a cover to ${gameName}`,
    unreadableImage: 'That image could not be opened. Choose a JPG or PNG file.',
    cover: {
      name: 'Cover',
      add: 'Add cover',
      change: 'Change cover',
      remove: 'Remove cover',
      useProviders: 'Use the one from IGDB',
      chosenByYou: 'Chosen by you',
      fromProvider: 'From IGDB',
      none: 'Choose a vertical image, like the front of the box.',
      saved: (gameName: string) => `The cover of ${gameName} was saved.`,
      removed: (gameName: string) => `The cover you chose for ${gameName} was removed.`,
    },
    banner: {
      name: 'Banner',
      add: 'Choose banner',
      change: 'Change banner',
      remove: 'Remove banner',
      useProviders: (provider: MetadataProviderId) =>
        `Use the one from ${metadataProviders[provider]}`,
      chosenByYou: 'Chosen by you',
      fromProvider: (provider: MetadataProviderId) => `From ${metadataProviders[provider]}`,
      none: 'Choose a horizontal image, like a screenshot of the game.',
      saved: (gameName: string) => `The banner of ${gameName} was saved.`,
      removed: (gameName: string) => `The banner you chose for ${gameName} was removed.`,
    },
  },
  settings: {
    title: 'Settings',
    libraryFolders: {
      heading: 'Game folders',
      addFolder: 'Add folder',
      folderAlreadyAdded: 'That folder is already in your library.',
      noFolders: 'Add the folder where you keep your games to get started.',
      scanAgain: 'Scan again',
      scanFailed: 'The folder could not be scanned. Try again.',
      scanning: (scannedFolderCount: number, totalFolderCount: number) =>
        `Scanning ${numberFormat.format(scannedFolderCount)} of ${numberFormat.format(totalFolderCount)}`,
      lastScan: (scannedAt: Date) => `Last scan: ${dateTimeFormat.format(scannedAt)}`,
      neverScanned: 'Not scanned yet',
      folderNotFound: 'The folder was not found. Its games are still in your library.',
      noGamesFound:
        'No games were found. Choose the folder that contains the folders of your games.',
      remove: 'Remove from library',
      removeFolder: (folderPath: string) => `Remove ${folderPath}`,
      folderRemoved: 'The folder and its games were removed from your library.',
      undo: 'Undo',
    },
    storeLibraries: {
      heading: 'Stores',
      description:
        'Estante adds the games you have installed every time it opens, without using your accounts.',
      sync: 'Find games',
      syncStore: (store: OnlineStore) => `Find ${stores[store]} games`,
      gamesAdded: (count: number, store: OnlineStore) => {
        if (count === 0) {
          return `There are no new games from ${stores[store]}.`;
        }
        return isOne(count)
          ? `1 game from ${stores[store]} was added.`
          : `${gameCount(count)} from ${stores[store]} were added.`;
      },
      errors: {
        storeNotFound: (store: OnlineStore) => `${stores[store]} was not found on this computer.`,
      },
    },
    system: {
      heading: 'System',
      language: 'Language',
      languageLabel: (language: string) => `Language: ${language}`,
      languages: {system: 'Same as Windows', 'es-MX': 'Español', 'en-US': 'English'},
      keepRunningInTray: 'Stay in the tray when closed',
      keepRunningInTrayDescription:
        'When you close the window, Estante keeps counting the time of your games.',
      openAtLogin: 'Start with Windows',
      openAtLoginDescription: 'Estante opens in the tray when you turn on your computer.',
      openAtLoginUnavailable: 'Available in the installed version.',
    },
    metadataProvider: {
      heading: 'Game data',
      apiKeyTitle: 'RAWG key',
      usingApiKey: 'Using your key.',
      withoutApiKey: 'Without a key, your games get no descriptions, genres or banners.',
      apiKeyLabel: 'Your RAWG key',
      apiKeyDescription: 'It is stored encrypted on this computer.',
      saveApiKey: 'Save key',
      getApiKey: 'Get a key',
      removeApiKey: 'Remove my key',
      apiKeySaved: 'Estante now uses your RAWG key.',
      apiKeyRemoved: 'Your RAWG key was removed.',
      errors: {
        invalidApiKey: 'RAWG does not recognize that key. Check it and try again.',
        secureStorageUnavailable:
          'This computer cannot store the key securely, so it was not saved.',
        providerUnreachable: 'Could not connect to RAWG. Check your connection and try again.',
      },
    },
    coverProvider: {
      heading: 'Covers',
      credentialsTitle: 'IGDB access',
      usingCredentials: 'Missing covers are downloaded automatically.',
      withoutCredentials: 'Without access, you choose the cover of each game by hand.',
      instructions:
        'It is free with your Twitch account, which needs two-factor authentication. Register an application with the redirect URL http://localhost and the client type Confidential, and copy its details here.',
      clientIdLabel: 'Client ID',
      clientSecretLabel: 'Client secret',
      clientSecretDescription: 'Both are stored encrypted on this computer.',
      save: 'Save access',
      getCredentials: 'Register on Twitch',
      remove: 'Remove my access',
      saved: 'Estante now looks for covers on IGDB.',
      removed: 'Your IGDB access was removed.',
      errors: {
        invalidCredentials: 'Twitch does not recognize those details. Check them and try again.',
        secureStorageUnavailable:
          'This computer cannot store your access securely, so it was not saved.',
        providerUnreachable: 'Could not connect to IGDB. Check your connection and try again.',
      },
    },
    backup: {
      heading: 'Backup',
      description:
        'Save your games, time played, marked achievements, edits, images and settings in a file. Your RAWG and IGDB keys are not included.',
      save: 'Save backup',
      restore: 'Restore backup',
      saved: 'The backup of your library was saved.',
      restored: 'Your library was restored.',
      confirmation: {
        title: 'Restore this backup?',
        contents: (savedAt: Date, count: number) =>
          `Backup from ${dateTimeFormat.format(savedAt)} with ${gameCount(count)}.`,
        warning: 'Everything you have in Estante now will be replaced by what is in the backup.',
        cancel: 'Cancel',
        restore: 'Restore',
      },
      errors: {
        backupNotSaved:
          'The backup could not be saved. Check that there is space or choose another folder.',
        invalidBackup: 'That file is not an Estante backup or is damaged.',
        newerBackup: 'That backup is from a newer version. Update Estante to restore it.',
        gameRunning: 'Close the game you have open before restoring the backup.',
        backupNotRestored: 'The backup could not be restored. Your library was left as it was.',
      },
    },
    about: {
      heading: 'About',
      applicationName: 'Estante',
      version: (version: string) => `Version ${version}`,
      update: {
        title: 'Updates',
        statuses: {
          unavailable: 'Available in the installed version.',
          checking: 'Looking for a new version…',
          upToDate: 'You have the latest version.',
          failed: 'The update failed. Check your connection and try again.',
        },
        downloading: (version: string, percentage: number) =>
          `Downloading version ${version}: ${percentFormat.format(percentage / 100)}`,
        ready: (version: string) =>
          `Version ${version} is ready. It installs when you quit Estante, or restart to use it now.`,
        readyAnnouncement: (version: string) => `Version ${version} of Estante is ready.`,
        check: 'Check',
        restart: 'Restart',
        errors: {
          gameRunning: 'Close the game you have open before restarting Estante.',
        },
      },
    },
  },
};
