import type {AchievementProgress} from '../../shared/model/achievement';
import {
  LAUNCH_ARGUMENTS_MAXIMUM_LENGTH,
  type GameStore,
  type MetadataProviderId,
  type OnlineStore,
  type Playtime,
} from '../../shared/model/game';
import {
  GAME_NAME_MAXIMUM_LENGTH,
  type GameInformation,
  type KnownGenre,
} from '../../shared/model/game-information';
import {createMessageFormats} from './message-formats';

const locale = 'es-MX';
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
    ? `${numberFormat.format(count)} juego`
    : `${numberFormat.format(count)} juegos`;
}

function playDuration(milliseconds: number): string {
  return duration(milliseconds) ?? 'Menos de 1 min';
}

function lastPlayedDay(lastPlayedAt: Date, now: Date): string {
  return isShownAsRelative(lastPlayedAt, now)
    ? capitalized(relativeDay(lastPlayedAt, now))
    : dateFormat.format(lastPlayedAt);
}

function lastPlayedPhrase(lastPlayedAt: Date, now: Date): string {
  return isShownAsRelative(lastPlayedAt, now)
    ? relativeDay(lastPlayedAt, now)
    : `el ${dateFormat.format(lastPlayedAt)}`;
}

// The total only adds something once there is more than one session.
function lastPlayedLine(playtime: Playtime, now: Date): string {
  if (playtime.lastPlayedAt === null || playtime.lastSessionMilliseconds === null) {
    return '';
  }
  const lastSession = `Jugaste ${lastPlayedPhrase(playtime.lastPlayedAt, now)} · sesión de ${playDuration(playtime.lastSessionMilliseconds)}`;
  return playtime.sessionCount > 1
    ? `${lastSession} · ${playDuration(playtime.totalMilliseconds)} en total`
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
    ? `${numberFormat.format(count)} sesión`
    : `${numberFormat.format(count)} sesiones`;
}

type StatisticsPeriod = 'week' | 'month';

function comparedPeriod(period: StatisticsPeriod, isCurrent: boolean): string {
  if (period === 'week') {
    return isCurrent ? 'a estas alturas de la semana anterior' : 'la semana anterior';
  }
  return isCurrent ? 'a estas alturas del mes anterior' : 'el mes anterior';
}

function achievementProgressText(progress: AchievementProgress): string {
  const {achievedCount, totalCount} = progress;
  return `${numberFormat.format(achievedCount)} de ${numberFormat.format(totalCount)} · ${achievementPercentage(progress)}`;
}

interface ListedAchievementState {
  readonly name: string;
  readonly isAchieved: boolean;
  readonly isRare: boolean;
}

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) {
    return 'Buenos días';
  }
  return hour >= 12 && hour < 19 ? 'Buenas tardes' : 'Buenas noches';
}

const stores: Record<GameStore, string> = {
  local: 'Local',
  steam: 'Steam',
  epic: 'Epic Games',
  gog: 'GOG',
};

const metadataProviders: Record<MetadataProviderId, string> = {rawg: 'RAWG'};

// The provider names its genres in English; an unknown one is shown as it comes.
const genreNames: Partial<Record<string, string>> & Record<KnownGenre, string> = {
  Action: 'Acción',
  Adventure: 'Aventura',
  Arcade: 'Arcade',
  'Board Games': 'Juegos de mesa',
  Card: 'Cartas',
  Casual: 'Casual',
  Educational: 'Educativo',
  Family: 'Familiar',
  Fighting: 'Lucha',
  Indie: 'Indie',
  'Massively Multiplayer': 'Multijugador masivo',
  Platformer: 'Plataformas',
  Puzzle: 'Puzles',
  RPG: 'Rol',
  Racing: 'Carreras',
  Shooter: 'Disparos',
  Simulation: 'Simulación',
  Sports: 'Deportes',
  Strategy: 'Estrategia',
};

function genreName(genre: string): string {
  return genreNames[genre] ?? genre;
}

const KICKER_GENRE_COUNT = 2;

function gameKicker({
  genres,
  releaseYear,
}: Pick<GameInformation, 'genres' | 'releaseYear'>): string {
  const parts = genres.slice(0, KICKER_GENRE_COUNT).map(genreName);
  if (releaseYear !== null) {
    parts.push(String(releaseYear));
  }
  return parts.join(' · ');
}

export const spanishMexicoMessages = {
  locale,
  stores,
  games: {
    play: 'Jugar',
    playing: 'Jugando',
    playGame: (gameName: string) => `Jugar ${gameName}`,
    launching: (gameName: string, store: GameStore) =>
      store === 'local' ? `Abriendo ${gameName}.` : `Abriendo ${gameName} en ${stores[store]}.`,
    launchErrors: {
      launchFailed: (gameName: string, store: GameStore) =>
        store === 'local'
          ? `No se pudo abrir ${gameName}. Revisa que el ejecutable siga en su carpeta.`
          : `No se pudo abrir ${gameName}. Revisa que ${stores[store]} siga instalado.`,
      unknownGame: (gameName: string) => `${gameName} ya no está en tu biblioteca.`,
      alreadyRunning: (gameName: string) => `${gameName} ya está abierto.`,
    },
    favorite: 'Favorito',
    favoriteOf: (gameName: string) => `Favorito: ${gameName}`,
    addToFavorites: 'Añadir a favoritos',
    removeFromFavorites: 'Quitar de favoritos',
    featuredInHome: 'En Inicio',
    addExecutable: 'Añadir un ejecutable',
    gameAlreadyInLibrary: 'Ese juego ya está en tu biblioteca.',
    addGame: 'Añadir juego',
    details: 'Detalles',
    detailsOf: (gameName: string) => `Detalles de ${gameName}`,
  },
  gameMetadata: {
    kicker: gameKicker,
    source: (provider: MetadataProviderId) => `Datos de ${metadataProviders[provider]}`,
    openSource: (provider: MetadataProviderId, gameName: string) =>
      `Ver ${gameName} en ${metadataProviders[provider]}`,
    sourceUnavailable: 'No se pudo abrir la página del juego.',
    informationHeading: 'Información',
    genres: 'Género',
    developers: 'Desarrollo',
    releaseYear: 'Lanzamiento',
    rating: 'Valoración',
    genreName,
    genreList: (genres: readonly string[]) => listFormat.format(genres.map(genreName)),
    developerList: (developers: readonly string[]) => listFormat.format(developers),
    ratingValue: (rating: number) => `${ratingFormat.format(rating)} de 5`,
    showMore: 'Mostrar más',
    showLess: 'Mostrar menos',
  },
  gameActivity: {
    heading: 'Tu actividad',
    playtime: 'Tiempo jugado',
    lastPlayed: 'Última vez',
    lastSession: 'Última sesión',
    sessions: 'Sesiones',
    notPlayedYet: 'Aún no lo has jugado. Ábrelo con Jugar y Estante contará tu tiempo.',
    playDuration,
    lastPlayedDay,
    sessionCount,
  },
  achievements: {
    heading: 'Logros',
    progress: 'Progreso',
    progressValue: achievementProgressText,
    achievedCount: (count: number) => numberFormat.format(count),
    totalCount: (count: number) => `de ${numberFormat.format(count)}`,
    percentage: achievementPercentage,
    filtersLabel: 'Filtrar logros',
    filters: {
      all: 'Todos',
      pending: 'Pendientes',
      achieved: 'Conseguidos',
      hidden: 'Ocultos',
    },
    filterCount: (count: number) => numberFormat.format(count),
    listLabel: 'Lista de logros',
    achievementInList: ({name, isAchieved, isRare}: ListedAchievementState) =>
      [name, isAchieved && 'conseguido', isRare && 'raro'].filter(Boolean).join(', '),
    concealedName: 'Logro oculto',
    concealedDescription: 'Su nombre o su descripción puede contar parte de la historia.',
    reveal: 'Revelar este logro',
    concealAgain: 'Volver a ocultar',
    revealedByYou: 'Revelado por ti',
    wasHidden: 'Era un logro oculto',
    achieved: 'Conseguido',
    unlockedInSteam: (unlockedAt: Date | null) =>
      unlockedAt === null
        ? 'Desbloqueado en Steam'
        : `Desbloqueado en Steam el ${dateFormat.format(unlockedAt)}`,
    markedByYou: (markedAt: Date) => `Marcado por ti el ${dateFormat.format(markedAt)}`,
    playerPercentage: (percentage: number) =>
      `Lo tiene el ${playerPercentFormat.format(percentage / 100)} de los jugadores`,
    rarePlayerPercentage: (percentage: number) =>
      `Raro: lo tiene el ${playerPercentFormat.format(percentage / 100)} de los jugadores`,
    legend: {
      steam: 'De Steam',
      marked: 'Marcado por ti',
      pending: 'Pendiente',
      concealed: 'Oculto',
      rare: 'Raro',
    },
    noList: {
      pending: 'Estante buscará en Steam los logros de este juego cuando haya conexión.',
      notFound: 'Steam no tiene un juego con este nombre, así que no hay lista de logros.',
      found: 'Este juego no tiene logros en Steam.',
    },
  },
  gameDetails: {
    title: 'Detalles del juego',
    close: 'Cerrar detalles',
    moreActions: 'Más acciones',
    removeFromLibrary: 'Quitar de la biblioteca',
    gameRemoved: (gameName: string) =>
      `Se quitó ${gameName} de la biblioteca. El juego sigue en el disco.`,
    undo: 'Deshacer',
    filesHeading: 'Archivos',
    executable: (storeName: string) => `Ejecutable · ${storeName}`,
    gameFolder: (storeName: string) => `Carpeta · ${storeName}`,
    showInFolder: 'Abrir ubicación',
    changeExecutable: 'Cambiar ejecutable',
    executableChanged: (gameName: string) => `Se cambió el ejecutable de ${gameName}.`,
    addedOn: (addedAt: Date) => `Añadido el ${dateFormat.format(addedAt)}`,
  },
  gameEditor: {
    open: 'Editar',
    title: 'Editar detalles',
    cancel: 'Cancelar edición',
    save: 'Guardar',
    saved: 'Cambios guardados.',
    editedByYou: 'Editado por ti',
    name: 'Nombre',
    nameLength: (length: number) =>
      `${numberFormat.format(length)} de ${numberFormat.format(GAME_NAME_MAXIMUM_LENGTH)}`,
    nameMissing: 'Escribe el nombre del juego.',
    releaseYearInvalid: 'Escribe un año de 4 cifras.',
    developersHelp: 'Si son varios, sepáralos con comas.',
    description: 'Descripción',
    launchArguments: 'Parámetros de inicio',
    launchArgumentsHelp: String.raw`Se pasan al ejecutable tal como los escribes. Ejemplo: -profile "D:\Juegos\Mi perfil"`,
    launchArgumentsTooLong: `Escribe ${numberFormat.format(LAUNCH_ARGUMENTS_MAXIMUM_LENGTH)} caracteres como máximo.`,
    restore: (provider: MetadataProviderId | undefined) =>
      provider === undefined
        ? 'Restaurar datos originales'
        : `Restaurar datos de ${metadataProviders[provider]}`,
    errors: {unknownGame: 'Ese juego ya no está en tu biblioteca.'},
  },
  searchAgain: {
    title: (provider: MetadataProviderId) => `Buscar de nuevo en ${metadataProviders[provider]}`,
    description: 'Elige el juego correcto.',
    gameName: 'Nombre del juego',
    clear: 'Borrar búsqueda',
    candidates: 'Coincidencias',
    current: 'Actual',
    candidateDetails: (releaseYear: number | null, genres: readonly string[]) =>
      [releaseYear === null ? '' : String(releaseYear), listFormat.format(genres.map(genreName))]
        .filter(detail => detail !== '')
        .join(' · '),
    typeName: 'Escribe el nombre del juego.',
    searching: (provider: MetadataProviderId) => `Buscando en ${metadataProviders[provider]}…`,
    noCandidates: (provider: MetadataProviderId) =>
      `${metadataProviders[provider]} no tiene juegos con ese nombre.`,
    errors: {
      providerUnavailable: (provider: MetadataProviderId) =>
        `Para buscar en ${metadataProviders[provider]}, guarda tu clave en Ajustes.`,
      providerUnreachable: (provider: MetadataProviderId) =>
        `No se pudo conectar con ${metadataProviders[provider]}. Revisa tu conexión e inténtalo de nuevo.`,
      unknownGame: () => 'Ese juego ya no está en tu biblioteca.',
    },
    cancel: 'Cancelar',
    useThisGame: 'Usar estos datos',
    updated: (provider: MetadataProviderId) =>
      `Datos actualizados desde ${metadataProviders[provider]}.`,
  },
  navigation: {
    label: 'Navegación principal',
    home: 'Inicio',
    library: 'Biblioteca',
    statistics: 'Estadísticas',
    settings: 'Ajustes',
    settingsWithUpdateReady: 'Ajustes, actualización lista',
    addGameFolder: 'Añadir carpeta de juegos',
  },
  home: {
    welcomeKicker: 'Te damos la bienvenida a Estante',
    welcomeTitle: 'Empieza tu biblioteca',
    welcomeDescription:
      'Estante reúne en un solo lugar los juegos que tienes instalados. Añade la carpeta donde los instalas y él se encarga del resto.',
    addGameFolder: 'Añadir carpeta de juegos',
    howItWorksHeading: 'Cómo funciona',
    stepNumber: (stepNumber: number) => `Paso ${numberFormat.format(stepNumber)}`,
    steps: [
      {
        iconName: 'folder_open',
        title: 'Añade una carpeta',
        description:
          'Elige dónde instalas tus juegos. Estante revisa las subcarpetas y detecta los ejecutables.',
      },
      {
        iconName: 'auto_awesome',
        title: 'Completa los datos',
        description:
          'Guarda tu clave de RAWG en Ajustes y Estante traerá descripciones, géneros y banners. Sin internet, todo sigue funcionando.',
      },
      {
        iconName: 'timer',
        title: 'Juega desde aquí',
        description: 'Lanza tus juegos desde Estante y lleva la cuenta de tu tiempo de juego.',
      },
    ],
    greeting,
    clockTime,
    notPlayedYet: (addedAt: Date, now: Date) =>
      `Aún no lo has jugado · añadido ${relativeDay(addedAt, now)}`,
    lastPlayed: lastPlayedLine,
    playingNow: 'Jugando ahora',
    recentGamesHeading: 'Recientes',
    recentGamesLabel: 'Juegos recientes',
    recentGamesHelp: 'Enter o doble clic juega el juego.',
    seeWholeLibrary: 'Ver toda la biblioteca',
    gameCount,
    scrollBackward: 'Desplazar a la izquierda',
    scrollForward: 'Desplazar a la derecha',
  },
  onScreenKeyboard: {
    title: 'Teclado en pantalla',
    letterRows: ['1234567890áé', 'qwertyuiopíó', 'asdfghjklñúü', 'zxcvbnm,.¿?'],
    showPage: {letters: 'Ver letras', symbols: 'Ver símbolos'},
    capitals: {
      off: 'Mayúsculas',
      next: 'Mayúsculas: siguiente letra',
      locked: 'Mayúsculas: fijas',
    },
    actions: {
      moveCaretBack: 'Mover el cursor a la izquierda',
      moveCaretForward: 'Mover el cursor a la derecha',
      insertSpace: 'Espacio',
      insertLineBreak: 'Nueva línea',
      erase: 'Borrar',
      finish: 'Listo',
    },
  },
  homeSearch: {
    open: 'Buscar en tu biblioteca',
    placeholder: 'Título, género, estudio o año',
    close: 'Cerrar búsqueda',
    clear: 'Borrar búsqueda',
    recentHeading: 'Recientes',
    resultCount: (count: number) =>
      isOne(count)
        ? `${numberFormat.format(count)} resultado`
        : `${numberFormat.format(count)} resultados`,
    noResults: (query: string) => `Nada en tu biblioteca coincide con “${query}”.`,
    noResultsAnnouncement: 'Sin resultados',
    didYouMeanBefore: '¿Quisiste decir ',
    didYouMeanAfter: '?',
    keys: {
      enter: 'Enter',
      controlEnter: 'Ctrl + Enter',
      shiftEnter: 'Mayús + Enter',
      escape: 'Esc',
    },
    keyActions: {
      open: 'abrir',
      play: 'jugar',
      details: 'detalles',
      close: 'cerrar',
    },
  },
  collections: {
    heading: 'Colecciones',
    create: 'Nueva colección',
    confirmCreate: 'Crear',
    rename: 'Cambiar nombre',
    confirmRename: 'Guardar',
    remove: 'Eliminar colección',
    confirmRemove: 'Eliminar',
    removeQuestion: (collectionName: string) => `¿Eliminar la colección ${collectionName}?`,
    removeExplanation: 'Sus juegos se quedan en tu biblioteca.',
    actionsOf: (collectionName: string) => `Opciones de ${collectionName}`,
    name: 'Nombre',
    cancel: 'Cancelar',
    errors: {
      nameAlreadyUsed: 'Ya tienes una colección con ese nombre.',
      unknownCollection: 'Esa colección ya no existe.',
      unknownGame: 'Ese juego ya no está en tu biblioteca.',
    },
  },
  library: {
    title: 'Biblioteca',
    gameCount,
    filteredGameCount: (shownCount: number, totalCount: number) =>
      `${numberFormat.format(shownCount)} de ${gameCount(totalCount)}`,
    emptyLibraryTitle: 'Tu biblioteca está vacía',
    emptyLibraryDescription:
      'Añade la carpeta donde instalas tus juegos y Estante los encontrará. También puedes añadir un ejecutable suelto.',
    addGameFolder: 'Añadir carpeta de juegos',
    search: 'Buscar en la biblioteca',
    clearSearch: 'Borrar búsqueda',
    filters: 'Filtros',
    favoritesFilter: 'Favoritos',
    collectionFilter: 'Colección',
    allCollections: 'Todas',
    storeFilter: 'Tienda',
    allStores: 'Todas',
    genreFilter: 'Género',
    allGenres: 'Todos',
    releaseYearFilter: 'Año',
    allReleaseYears: 'Todos',
    filterChipLabel: (filterName: string, selection: string | undefined) =>
      `${filterName}: ${selection ?? 'sin filtro'}`,
    clearFilters: 'Limpiar filtros',
    noMatches: 'Ningún juego coincide con la búsqueda o los filtros.',
    sortBy: 'Ordenar por',
    sortByLabel: (sortOrder: string) => `Ordenar por: ${sortOrder}`,
    sortOrders: {
      name: 'Título (A–Z)',
      nameDescending: 'Título (Z–A)',
      recentlyPlayed: 'Jugados recientemente',
      mostPlayed: 'Más tiempo jugado',
      recentlyAdded: 'Añadidos recientemente',
    },
    viewMode: 'Vista',
    viewModes: {
      largeGrid: 'Cuadrícula grande',
      smallGrid: 'Cuadrícula pequeña',
      list: 'Lista',
    },
    games: 'Juegos',
    notPlayed: 'Sin jugar',
    showInHome: (gameName: string) => `${gameName}. Ver en Inicio`,
    columns: {
      cover: 'Carátula',
      name: 'Título',
      store: 'Tienda',
      playtime: 'Tiempo jugado',
      lastPlayedAt: 'Última vez',
      addedAt: 'Añadido',
      actions: 'Acciones',
    },
    addedOn: (addedAt: Date) => dateFormat.format(addedAt),
  },
  statistics: {
    title: 'Estadísticas',
    description: 'Cuenta los juegos que abres desde Estante',
    period: 'Periodo',
    periods: {week: 'Semana', month: 'Mes'},
    dates: (period: StatisticsPeriod, firstDay: Date, lastDay: Date) =>
      period === 'week'
        ? dateFormat.formatRange(firstDay, lastDay)
        : capitalized(monthFormat.format(firstDay)),
    previous: {week: 'Semana anterior', month: 'Mes anterior'},
    next: {week: 'Semana siguiente', month: 'Mes siguiente'},
    goToCurrent: {week: 'Ir a esta semana', month: 'Ir a este mes'},
    showWhole: {week: 'Ver toda la semana', month: 'Ver todo el mes'},
    playtime: 'Tiempo jugado',
    playtimeByDay: 'Tiempo jugado por día',
    playedTime,
    dayName: (day: Date) => capitalized(longDayFormat.format(day)),
    dayOfWeek: (day: Date) => `${weekdayFormat.format(day)} ${numberFormat.format(day.getDate())}`,
    dayOfMonth: (day: Date) => numberFormat.format(day.getDate()),
    today: 'Hoy',
    playedOn: (day: Date, milliseconds: number) =>
      `${capitalized(longDayFormat.format(day))}: ${milliseconds === 0 ? 'sin juego' : playDuration(milliseconds)}`,
    notPlayed: 'Sin juego',
    hours: (hours: number) => hourFormat.format(hours),
    morePlayed: (difference: number, period: StatisticsPeriod, isCurrent: boolean) =>
      `${playDuration(difference)} más que ${comparedPeriod(period, isCurrent)}`,
    lessPlayed: (difference: number, period: StatisticsPeriod, isCurrent: boolean) =>
      `${playDuration(difference)} menos que ${comparedPeriod(period, isCurrent)}`,
    samePlayed: (period: StatisticsPeriod, isCurrent: boolean) =>
      `Igual que ${comparedPeriod(period, isCurrent)}`,
    shareOf: {
      week: (share: number) => `${percentFormat.format(share)} de la semana`,
      month: (share: number) => `${percentFormat.format(share)} del mes`,
    },
    sessions: 'Sesiones',
    daysPlayed: 'Días con juego',
    dayCount: (playedCount: number, totalCount: number) =>
      `${numberFormat.format(playedCount)} de ${numberFormat.format(totalCount)}`,
    longestSession: 'Sesión más larga',
    sessionCount,
    mostPlayed: 'Más jugados',
    mostPlayedOf: {
      day: 'El más jugado del día',
      week: 'El más jugado de la semana',
      month: 'El más jugado del mes',
    },
    playedSessions,
    gameSummary: (gameName: string, milliseconds: number, count: number) =>
      `${gameName}: ${playDuration(milliseconds)}, ${playedSessions(count)}`,
    nothingPlayed: {
      week: 'Esta semana no abriste ningún juego desde Estante.',
      month: 'Este mes no abriste ningún juego desde Estante.',
    },
    showAllGames: (count: number) => `Mostrar los ${gameCount(count)}`,
    showFewerGames: 'Mostrar menos',
    gameNotInLibrary: (gameName: string) => `${gameName} ya no está en tu biblioteca.`,
    noHistoryTitle: 'Aún no hay nada que contar',
    noHistoryDescription:
      'Abre un juego desde Estante y aquí verás cuánto juegas cada día y cuáles juegas más.',
    goToLibrary: 'Ir a la Biblioteca',
  },
  gameImages: {
    heading: 'Imágenes',
    addCoverTo: (gameName: string) => `Añadir carátula a ${gameName}`,
    unreadableImage: 'No se pudo abrir esa imagen. Elige un archivo JPG o PNG.',
    cover: {
      name: 'Carátula',
      add: 'Añadir carátula',
      change: 'Cambiar carátula',
      remove: 'Quitar carátula',
      useProviders: 'Usar la de IGDB',
      chosenByYou: 'Elegida por ti',
      fromProvider: 'De IGDB',
      none: 'Elige una imagen vertical, como la portada de la caja.',
      saved: (gameName: string) => `Se guardó la carátula de ${gameName}.`,
      removed: (gameName: string) => `Se quitó la carátula que elegiste para ${gameName}.`,
    },
    banner: {
      name: 'Banner',
      add: 'Elegir banner',
      change: 'Cambiar banner',
      remove: 'Quitar banner',
      useProviders: (provider: MetadataProviderId) => `Usar el de ${metadataProviders[provider]}`,
      chosenByYou: 'Elegido por ti',
      fromProvider: (provider: MetadataProviderId) => `De ${metadataProviders[provider]}`,
      none: 'Elige una imagen horizontal, como una captura del juego.',
      saved: (gameName: string) => `Se guardó el banner de ${gameName}.`,
      removed: (gameName: string) => `Se quitó el banner que elegiste para ${gameName}.`,
    },
  },
  settings: {
    title: 'Ajustes',
    libraryFolders: {
      heading: 'Carpetas de juegos',
      addFolder: 'Añadir carpeta',
      folderAlreadyAdded: 'Esa carpeta ya está en tu biblioteca.',
      noFolders: 'Añade la carpeta donde guardas tus juegos para empezar.',
      scanAgain: 'Escanear de nuevo',
      scanFailed: 'No se pudo escanear la carpeta. Inténtalo de nuevo.',
      scanning: (scannedFolderCount: number, totalFolderCount: number) =>
        `Escaneando ${numberFormat.format(scannedFolderCount)} de ${numberFormat.format(totalFolderCount)}`,
      lastScan: (scannedAt: Date) => `Último escaneo: ${dateTimeFormat.format(scannedAt)}`,
      neverScanned: 'Aún sin escanear',
      folderNotFound: 'No se encontró la carpeta. Sus juegos siguen en tu biblioteca.',
      noGamesFound:
        'No se encontraron juegos. Elige la carpeta que contiene las carpetas de tus juegos.',
      remove: 'Quitar de la biblioteca',
      removeFolder: (folderPath: string) => `Quitar ${folderPath}`,
      folderRemoved: 'Se quitó la carpeta y sus juegos de tu biblioteca.',
      undo: 'Deshacer',
    },
    storeLibraries: {
      heading: 'Tiendas',
      description:
        'Estante añade los juegos que tienes instalados cada vez que se abre, sin usar tus cuentas.',
      sync: 'Buscar juegos',
      syncStore: (store: OnlineStore) => `Buscar juegos de ${stores[store]}`,
      gamesAdded: (count: number, store: OnlineStore) =>
        count === 0
          ? `No hay juegos nuevos de ${stores[store]}.`
          : isOne(count)
            ? `Se añadió 1 juego de ${stores[store]}.`
            : `Se añadieron ${gameCount(count)} de ${stores[store]}.`,
      errors: {
        storeNotFound: (store: OnlineStore) => `No se encontró ${stores[store]} en este equipo.`,
      },
    },
    system: {
      heading: 'Sistema',
      language: 'Idioma',
      languageLabel: (language: string) => `Idioma: ${language}`,
      languages: {system: 'El de Windows', 'es-MX': 'Español', 'en-US': 'English'},
      keepRunningInTray: 'Seguir en la bandeja al cerrar',
      keepRunningInTrayDescription:
        'Al cerrar la ventana, Estante sigue contando el tiempo de tus juegos.',
      openAtLogin: 'Iniciar con Windows',
      openAtLoginDescription: 'Estante se abre en la bandeja al encender tu computadora.',
      openAtLoginUnavailable: 'Disponible en la versión instalada.',
    },
    metadataProvider: {
      heading: 'Datos de juegos',
      apiKeyTitle: 'Clave de RAWG',
      usingApiKey: 'Usando tu clave.',
      withoutApiKey: 'Sin clave, tus juegos no reciben descripciones, géneros ni banners.',
      apiKeyLabel: 'Tu clave de RAWG',
      apiKeyDescription: 'Se guarda cifrada en este equipo.',
      saveApiKey: 'Guardar clave',
      getApiKey: 'Conseguir una clave',
      removeApiKey: 'Quitar mi clave',
      apiKeySaved: 'Estante ya usa tu clave de RAWG.',
      apiKeyRemoved: 'Se quitó tu clave de RAWG.',
      errors: {
        invalidApiKey: 'RAWG no reconoce esa clave. Revísala e inténtalo de nuevo.',
        secureStorageUnavailable:
          'Este equipo no puede guardar la clave de forma segura, así que no se guardó.',
        providerUnreachable:
          'No se pudo conectar con RAWG. Revisa tu conexión e inténtalo de nuevo.',
      },
    },
    coverProvider: {
      heading: 'Carátulas',
      credentialsTitle: 'Acceso a IGDB',
      usingCredentials: 'Las carátulas que falten se descargan solas.',
      withoutCredentials: 'Sin acceso, eliges a mano la carátula de cada juego.',
      instructions:
        'Es gratis con tu cuenta de Twitch, que necesita la verificación en dos pasos. Registra una aplicación con la URL de redireccionamiento http://localhost y el tipo de cliente Confidencial, y copia aquí sus datos.',
      clientIdLabel: 'ID de cliente',
      clientSecretLabel: 'Secreto de cliente',
      clientSecretDescription: 'Los dos se guardan cifrados en este equipo.',
      save: 'Guardar acceso',
      getCredentials: 'Registrar en Twitch',
      remove: 'Quitar mi acceso',
      saved: 'Estante ya busca carátulas en IGDB.',
      removed: 'Se quitó tu acceso a IGDB.',
      errors: {
        invalidCredentials: 'Twitch no reconoce esos datos. Revísalos e inténtalo de nuevo.',
        secureStorageUnavailable:
          'Este equipo no puede guardar tu acceso de forma segura, así que no se guardó.',
        providerUnreachable:
          'No se pudo conectar con IGDB. Revisa tu conexión e inténtalo de nuevo.',
      },
    },
    backup: {
      heading: 'Copia de seguridad',
      description:
        'Guarda en un archivo tus juegos, tiempo jugado, logros marcados, ediciones, imágenes y ajustes. Tus claves de RAWG e IGDB no se incluyen.',
      save: 'Guardar copia',
      restore: 'Restaurar copia',
      saved: 'Se guardó la copia de tu biblioteca.',
      restored: 'Se restauró tu biblioteca.',
      confirmation: {
        title: '¿Restaurar esta copia?',
        contents: (savedAt: Date, count: number) =>
          `Copia del ${dateTimeFormat.format(savedAt)} con ${gameCount(count)}.`,
        warning: 'Todo lo que tienes ahora en Estante se reemplazará por lo que hay en la copia.',
        cancel: 'Cancelar',
        restore: 'Restaurar',
      },
      errors: {
        backupNotSaved:
          'No se pudo guardar la copia. Revisa que haya espacio o elige otra carpeta.',
        invalidBackup: 'Ese archivo no es una copia de Estante o está dañado.',
        newerBackup: 'Esa copia es de una versión más nueva. Actualiza Estante para restaurarla.',
        gameRunning: 'Cierra el juego que tienes abierto antes de restaurar la copia.',
        backupNotRestored: 'No se pudo restaurar la copia. Tu biblioteca quedó como estaba.',
      },
    },
    about: {
      heading: 'Acerca de',
      applicationName: 'Estante',
      version: (version: string) => `Versión ${version}`,
      update: {
        title: 'Actualizaciones',
        statuses: {
          unavailable: 'Disponibles en la versión instalada.',
          checking: 'Buscando una versión nueva…',
          upToDate: 'Tienes la versión más reciente.',
          failed: 'No se pudo actualizar. Revisa tu conexión e inténtalo de nuevo.',
        },
        downloading: (version: string, percentage: number) =>
          `Descargando la versión ${version}: ${percentFormat.format(percentage / 100)}`,
        ready: (version: string) =>
          `La versión ${version} está lista. Se instala al salir de Estante, o reinicia para usarla ya.`,
        readyAnnouncement: (version: string) => `La versión ${version} de Estante está lista.`,
        check: 'Buscar',
        restart: 'Reiniciar',
        errors: {
          gameRunning: 'Cierra el juego que tienes abierto antes de reiniciar Estante.',
        },
      },
    },
  },
};

export type Messages = typeof spanishMexicoMessages;
