import type {PayloadOf, eventChannels} from './event-channels';
import type {RequestOf, ResponseOf} from './request-channel';
import type {requestChannels} from './request-channels';

type RequestChannels = typeof requestChannels;

type Unsubscribe = () => void;

export interface EstanteApi {
  getApplicationInformation(): Promise<ResponseOf<RequestChannels['getApplicationInformation']>>;
  addLibraryFolder(): Promise<ResponseOf<RequestChannels['addLibraryFolder']>>;
  listLibraryFolders(): Promise<ResponseOf<RequestChannels['listLibraryFolders']>>;
  scanLibraryFolder(
    request: RequestOf<RequestChannels['scanLibraryFolder']>,
  ): Promise<ResponseOf<RequestChannels['scanLibraryFolder']>>;
  removeLibraryFolder(
    request: RequestOf<RequestChannels['removeLibraryFolder']>,
  ): Promise<ResponseOf<RequestChannels['removeLibraryFolder']>>;
  listGames(): Promise<ResponseOf<RequestChannels['listGames']>>;
  launchGame(
    request: RequestOf<RequestChannels['launchGame']>,
  ): Promise<ResponseOf<RequestChannels['launchGame']>>;
  addGameExecutable(): Promise<ResponseOf<RequestChannels['addGameExecutable']>>;
  changeGameExecutable(
    request: RequestOf<RequestChannels['changeGameExecutable']>,
  ): Promise<ResponseOf<RequestChannels['changeGameExecutable']>>;
  showGameInFolder(
    request: RequestOf<RequestChannels['showGameInFolder']>,
  ): Promise<ResponseOf<RequestChannels['showGameInFolder']>>;
  removeGame(
    request: RequestOf<RequestChannels['removeGame']>,
  ): Promise<ResponseOf<RequestChannels['removeGame']>>;
  restoreGame(
    request: RequestOf<RequestChannels['restoreGame']>,
  ): Promise<ResponseOf<RequestChannels['restoreGame']>>;
  openGameSourcePage(
    request: RequestOf<RequestChannels['openGameSourcePage']>,
  ): Promise<ResponseOf<RequestChannels['openGameSourcePage']>>;
  onLibraryChanged(listener: () => void): Unsubscribe;
  onScanProgressed(
    listener: (progress: PayloadOf<typeof eventChannels.scanProgressed>) => void,
  ): Unsubscribe;
}
