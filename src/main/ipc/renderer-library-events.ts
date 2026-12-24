import {BrowserWindow} from 'electron';
import {
  eventChannels,
  type EventChannel,
  type PayloadOf,
} from '../../shared/contract/event-channels';
import type {ApplicationUpdateEvents} from '../application/application-updates';
import type {PlaytimeEvents} from '../application/playtime-tracker';
import type {LibraryEvents} from '../ports/library-events';

function broadcast<Channel extends EventChannel>(
  channel: Channel,
  payload: PayloadOf<Channel>,
): void {
  const validPayload = channel.payload.parse(payload);
  for (const window of BrowserWindow.getAllWindows()) {
    window.webContents.send(channel.name, validPayload);
  }
}

export const rendererLibraryEvents: LibraryEvents = {
  scanProgressed: progress => {
    broadcast(eventChannels.scanProgressed, progress);
  },
  libraryChanged: () => {
    broadcast(eventChannels.libraryChanged, undefined);
  },
};

export const rendererApplicationUpdateEvents: ApplicationUpdateEvents = {
  applicationUpdateChanged: update => {
    broadcast(eventChannels.applicationUpdateChanged, update);
  },
};

export const rendererPlaytimeEvents: PlaytimeEvents = {
  runningGamesChanged: runningGameIds => {
    broadcast(eventChannels.runningGamesChanged, runningGameIds);
  },
};
