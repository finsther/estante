import {net, protocol} from 'electron';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {SAVED_IMAGE_PROTOCOL} from '../../../shared/contract/saved-image-url';
import {isSavedImageFileName} from './saved-image-file-name';

const NOT_FOUND = 404;

// Electron only accepts privileged schemes before the app is ready.
export function registerSavedImageScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {scheme: SAVED_IMAGE_PROTOCOL, privileges: {standard: true, secure: true, corsEnabled: true}},
  ]);
}

export function serveSavedImages(imagesFolderPath: string): void {
  protocol.handle(SAVED_IMAGE_PROTOCOL, async request => {
    const fileName = decodeURIComponent(new URL(request.url).pathname.slice(1));
    if (!isSavedImageFileName(fileName)) {
      return new Response(null, {status: NOT_FOUND});
    }
    const file = await net.fetch(pathToFileURL(join(imagesFolderPath, fileName)).toString());
    // The window reads the banner's pixels to take its colors, which a canvas only allows for images shared with CORS.
    const headers = new Headers(file.headers);
    headers.set('Access-Control-Allow-Origin', '*');
    return new Response(file.body, {status: file.status, headers});
  });
}
