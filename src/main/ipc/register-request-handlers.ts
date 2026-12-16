import {app, BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent} from 'electron';
import log from 'electron-log/main';
import type {RequestChannel} from '../../shared/contract/request-channel';
import {requestChannels} from '../../shared/contract/request-channels';
import {failure} from '../../shared/result';
import {
  addLibraryFolder,
  type AddLibraryFolderDependencies,
} from '../application/add-library-folder';
import {launchGame} from '../application/launch-game';
import {removeLibraryFolder} from '../application/remove-library-folder';
import type {ScanLibraryFolder} from '../application/scan-library-folder';
import {mainProcessMessages} from '../messages/es-MX';
import type {GameLauncher} from '../ports/game-launcher';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import {createRequestHandler, type RequestImplementation} from './create-request-handler';
import {isTrustedSender} from './is-trusted-sender';

export interface RequestHandlerDependencies extends AddLibraryFolderDependencies {
  readonly games: GameRepository;
  readonly launcher: GameLauncher;
  readonly events: LibraryEvents;
  readonly scanLibraryFolder: ScanLibraryFolder;
  readonly developmentServerUrl: string | undefined;
}

async function chooseFolder(event: IpcMainInvokeEvent): Promise<string | undefined> {
  const options: Electron.OpenDialogOptions = {
    title: mainProcessMessages.folderPicker.title,
    buttonLabel: mainProcessMessages.folderPicker.confirm,
    properties: ['openDirectory'],
  };
  const ownerWindow = BrowserWindow.fromWebContents(event.sender);
  const selection =
    ownerWindow === null
      ? await dialog.showOpenDialog(options)
      : await dialog.showOpenDialog(ownerWindow, options);
  return selection.canceled ? undefined : selection.filePaths[0];
}

export function registerRequestHandlers(dependencies: RequestHandlerDependencies): void {
  const {libraryFolders, games, launcher, events, scanLibraryFolder, developmentServerUrl} =
    dependencies;

  function scanInBackground(libraryFolderId: number): void {
    scanLibraryFolder(libraryFolderId).catch((error: unknown) => {
      log.error(`Scanning library folder ${String(libraryFolderId)} failed`, error);
    });
  }

  function handle<Channel extends RequestChannel>(
    channel: Channel,
    implementation: RequestImplementation<Channel, IpcMainInvokeEvent>,
  ): void {
    const handler = createRequestHandler(channel, implementation);
    ipcMain.handle(channel.name, (event, rawRequest: unknown) => {
      if (!isTrustedSender(event.senderFrame?.url, developmentServerUrl)) {
        throw new Error(`Rejected ${channel.name} from an untrusted sender`);
      }
      return handler(rawRequest, event);
    });
  }

  handle(requestChannels.getApplicationInformation, () => ({version: app.getVersion()}));

  handle(requestChannels.addLibraryFolder, async (request, event) => {
    const folderPath = await chooseFolder(event);
    if (folderPath === undefined) {
      return failure('selectionCancelled');
    }
    const result = addLibraryFolder(dependencies, folderPath);
    if (result.ok) {
      scanInBackground(result.value.id);
    }
    return result;
  });

  handle(requestChannels.listLibraryFolders, () => libraryFolders.list());

  handle(requestChannels.scanLibraryFolder, ({libraryFolderId}) =>
    scanLibraryFolder(libraryFolderId),
  );

  handle(requestChannels.removeLibraryFolder, ({libraryFolderId}) =>
    removeLibraryFolder({libraryFolders, events}, libraryFolderId),
  );

  handle(requestChannels.listGames, () => games.list());

  handle(requestChannels.launchGame, ({gameId}) => launchGame({games, launcher}, gameId));
}
