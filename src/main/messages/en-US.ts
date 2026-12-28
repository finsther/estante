import type {MainProcessMessages} from './es-MX';

export const englishMainProcessMessages: MainProcessMessages = {
  folderPicker: {
    title: 'Choose the folder where you keep your games',
    confirm: 'Add folder',
  },
  executablePicker: {
    title: 'Choose the game’s executable',
    confirm: 'Add game',
    changeTitle: 'Choose the game’s new executable',
    changeConfirm: 'Use this executable',
    fileTypeName: 'Programs',
  },
  imagePicker: {
    titles: {
      cover: 'Choose the game’s cover',
      banner: 'Choose the game’s banner',
    },
    confirm: 'Use this image',
    fileTypeName: 'Images',
  },
  backupPicker: {
    saveTitle: 'Choose where to save the backup',
    saveConfirm: 'Save backup',
    openTitle: 'Choose the backup you want to restore',
    openConfirm: 'Choose backup',
    fileTypeName: 'Estante backups',
  },
  tray: {
    tooltip: 'Estante',
    open: 'Open Estante',
    quit: 'Quit Estante',
  },
  databaseError: {
    title: 'Estante could not open your library',
    detail:
      'Your library is as it was before you opened Estante. Check the files in the logs folder to find out what happened.',
  },
};
