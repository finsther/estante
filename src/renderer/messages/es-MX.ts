import type {GameStore} from '../../shared/model/game';

const locale = 'es-MX';
const pluralRules = new Intl.PluralRules(locale);
const numberFormat = new Intl.NumberFormat(locale);
const dateTimeFormat = new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeStyle: 'short'});
const dateFormat = new Intl.DateTimeFormat(locale, {dateStyle: 'medium'});
const timeFormat = new Intl.DateTimeFormat(locale, {hour: 'numeric', minute: '2-digit'});
const relativeTimeFormat = new Intl.RelativeTimeFormat(locale, {numeric: 'auto'});
const millisecondsPerDay = 24 * 60 * 60 * 1000;

function gameCount(count: number): string {
  return pluralRules.select(count) === 'one'
    ? `${numberFormat.format(count)} juego`
    : `${numberFormat.format(count)} juegos`;
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function relativeDay(date: Date, now: Date): string {
  const dayDifference = Math.round((startOfDay(date) - startOfDay(now)) / millisecondsPerDay);
  return relativeTimeFormat.format(dayDifference, 'day');
}

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour >= 5 && hour < 12) {
    return 'Buenos días';
  }
  return hour >= 12 && hour < 19 ? 'Buenas tardes' : 'Buenas noches';
}

function clockTime(now: Date): {time: string; dayPeriod: string | undefined} {
  const parts = timeFormat.formatToParts(now);
  return {
    time: parts
      .filter(part => part.type !== 'dayPeriod')
      .map(part => part.value)
      .join('')
      .trim(),
    dayPeriod: parts.find(part => part.type === 'dayPeriod')?.value,
  };
}

const stores: Record<GameStore, string> = {local: 'Local'};

export const spanishMexicoMessages = {
  locale,
  stores,
  games: {
    play: 'Jugar',
    playGame: (gameName: string) => `Jugar ${gameName}`,
    launching: (gameName: string) => `Abriendo ${gameName}.`,
    launchErrors: {
      launchFailed: (gameName: string) =>
        `No se pudo abrir ${gameName}. Revisa que el ejecutable siga en su carpeta.`,
      unknownGame: (gameName: string) => `${gameName} ya no está en tu biblioteca.`,
    },
    featuredInHome: 'En Inicio',
    addExecutable: 'Añadir un ejecutable',
    gameAlreadyInLibrary: 'Ese juego ya está en tu biblioteca.',
    addGame: 'Añadir juego',
    details: 'Detalles',
    detailsOf: (gameName: string) => `Detalles de ${gameName}`,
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
    showInFolder: 'Abrir ubicación',
    changeExecutable: 'Cambiar ejecutable',
    executableChanged: (gameName: string) => `Se cambió el ejecutable de ${gameName}.`,
    addedOn: (addedAt: Date) => `Añadido el ${dateFormat.format(addedAt)}`,
  },
  navigation: {
    label: 'Navegación principal',
    home: 'Inicio',
    library: 'Biblioteca',
    settings: 'Ajustes',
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
          'Portadas, descripciones y géneros llegan de RAWG cuando hay conexión. Sin internet, todo sigue funcionando.',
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
    recentGamesHeading: 'Recientes',
    recentGamesLabel: 'Juegos recientes',
    recentGamesHelp: 'Enter o doble clic juega el juego.',
    seeWholeLibrary: 'Ver toda la biblioteca',
    gameCount,
    scrollBackward: 'Desplazar a la izquierda',
    scrollForward: 'Desplazar a la derecha',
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
    storeFilter: 'Tienda',
    allStores: 'Todas',
    filterChipLabel: (filterName: string, selection: string | undefined) =>
      `${filterName}: ${selection ?? 'sin filtro'}`,
    clearFilters: 'Limpiar filtros',
    noMatches: 'Ningún juego coincide con la búsqueda o los filtros.',
    sortBy: 'Ordenar por',
    sortByLabel: (sortOrder: string) => `Ordenar por: ${sortOrder}`,
    sortOrders: {
      name: 'Título (A–Z)',
      nameDescending: 'Título (Z–A)',
      recentlyAdded: 'Añadidos recientemente',
    },
    viewMode: 'Vista',
    viewModes: {
      largeGrid: 'Cuadrícula grande',
      smallGrid: 'Cuadrícula pequeña',
      list: 'Lista',
    },
    games: 'Juegos',
    showInHome: (gameName: string) => `${gameName}. Ver en Inicio`,
    columns: {
      cover: 'Carátula',
      name: 'Título',
      store: 'Tienda',
      addedAt: 'Añadido',
      actions: 'Acciones',
    },
    addedOn: (addedAt: Date) => dateFormat.format(addedAt),
  },
  settings: {
    title: 'Ajustes',
    libraryFolders: {
      heading: 'Carpetas de juegos',
      addFolder: 'Añadir carpeta',
      folderAlreadyAdded: 'Esa carpeta ya está en tu biblioteca.',
      noFolders: 'Añade la carpeta donde guardas tus juegos para empezar.',
      scanAgain: 'Escanear de nuevo',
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
    about: {
      heading: 'Acerca de',
      applicationName: 'Estante',
      version: (version: string) => `Versión ${version}`,
    },
  },
};

export type Messages = typeof spanishMexicoMessages;
