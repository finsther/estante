export const spanishMainProcessMessages = {
  folderPicker: {
    title: 'Elige la carpeta donde guardas tus juegos',
    confirm: 'Añadir carpeta',
  },
  executablePicker: {
    title: 'Elige el ejecutable del juego',
    confirm: 'Añadir juego',
    changeTitle: 'Elige el nuevo ejecutable del juego',
    changeConfirm: 'Usar este ejecutable',
    fileTypeName: 'Programas',
  },
  imagePicker: {
    titles: {
      cover: 'Elige la carátula del juego',
      banner: 'Elige el banner del juego',
    },
    confirm: 'Usar esta imagen',
    fileTypeName: 'Imágenes',
  },
  backupPicker: {
    saveTitle: 'Elige dónde guardar la copia',
    saveConfirm: 'Guardar copia',
    openTitle: 'Elige la copia que quieres restaurar',
    openConfirm: 'Elegir copia',
    fileTypeName: 'Copias de Estante',
  },
  tray: {
    tooltip: 'Estante',
    open: 'Abrir Estante',
    quit: 'Salir de Estante',
  },
  databaseError: {
    title: 'Estante no pudo abrir tu biblioteca',
    detail:
      'Tu biblioteca quedó como estaba antes de abrir Estante. Revisa los registros en la carpeta logs para saber qué pasó.',
  },
};

export type MainProcessMessages = typeof spanishMainProcessMessages;
