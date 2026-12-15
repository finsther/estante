const locale = 'es-MX';
const pluralRules = new Intl.PluralRules(locale);
const numberFormat = new Intl.NumberFormat(locale);
const dateTimeFormat = new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeStyle: 'short'});

export const spanishMexicoMessages = {
  locale,
  application: {
    name: 'Estante',
    version: (version: string) => `Versión ${version}`,
  },
  library: {
    foldersHeading: 'Carpetas',
    addFolder: 'Añadir carpeta',
    folderAlreadyAdded: 'Esa carpeta ya está en tu biblioteca.',
    noFolders: 'Añade la carpeta donde guardas tus juegos para empezar.',
    scanAgain: 'Escanear de nuevo',
    scanning: (scannedFolderCount: number, totalFolderCount: number) =>
      `Escaneando ${numberFormat.format(scannedFolderCount)} de ${numberFormat.format(totalFolderCount)}`,
    lastScan: (scannedAt: Date) => `Último escaneo: ${dateTimeFormat.format(scannedAt)}`,
    neverScanned: 'Aún sin escanear',
    folderNotFound: 'No se encontró la carpeta. Sus juegos siguen en tu biblioteca.',
    gamesHeading: (gameCount: number) =>
      pluralRules.select(gameCount) === 'one'
        ? `${numberFormat.format(gameCount)} juego`
        : `${numberFormat.format(gameCount)} juegos`,
    noGames: 'Todavía no hay juegos.',
  },
};

export type Messages = typeof spanishMexicoMessages;
