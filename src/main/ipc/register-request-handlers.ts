import {app, ipcMain} from 'electron';
import type {RequestChannel, RequestOf, ResponseOf} from '../../shared/contract/request-channel';
import {requestChannels} from '../../shared/contract/request-channels';
import {createRequestHandler} from './create-request-handler';
import {isTrustedSender} from './is-trusted-sender';

export function registerRequestHandlers(developmentServerUrl: string | undefined): void {
  function handle<Channel extends RequestChannel>(
    channel: Channel,
    implementation: (
      request: RequestOf<Channel>,
    ) => ResponseOf<Channel> | Promise<ResponseOf<Channel>>,
  ): void {
    const handler = createRequestHandler(channel, implementation);
    ipcMain.handle(channel.name, (event, rawRequest: unknown) => {
      if (!isTrustedSender(event.senderFrame?.url, developmentServerUrl)) {
        throw new Error(`Rejected ${channel.name} from an untrusted sender`);
      }
      return handler(rawRequest);
    });
  }

  handle(requestChannels.getApplicationInformation, () => ({version: app.getVersion()}));
}
