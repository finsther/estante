import {AxiosError, type AxiosInstance, isAxiosError} from 'axios';
import log from 'electron-log/main';
import type {DownloadedImage, ImageDownloader} from '../../ports/image-downloader';

// Only formats every Chromium canvas decodes, since the window reads the banner's colors from one.
const FILE_EXTENSIONS_BY_CONTENT_TYPE = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
]);

// RAWG's documentation allows images of up to 20 MB.
const MAXIMUM_IMAGE_SIZE_IN_BYTES = 20 * 1024 * 1024;

export class AxiosImageDownloader implements ImageDownloader {
  constructor(private readonly client: AxiosInstance) {}

  async download(imageUrl: string): Promise<DownloadedImage | undefined> {
    try {
      const response = await this.client.get<ArrayBuffer>(imageUrl, {
        responseType: 'arraybuffer',
        maxContentLength: MAXIMUM_IMAGE_SIZE_IN_BYTES,
      });
      const contentType = String(response.headers['content-type'] ?? '')
        .split(';')[0]
        ?.trim();
      const fileExtension = FILE_EXTENSIONS_BY_CONTENT_TYPE.get(contentType ?? '');
      if (fileExtension === undefined) {
        log.info(`${imageUrl} is not an image: it answered with "${String(contentType)}".`);
        return undefined;
      }
      return {bytes: new Uint8Array(response.data), fileExtension};
    } catch (error) {
      if (isAnswerWithoutImage(error)) {
        log.info(`${imageUrl} could not be downloaded: ${error.message}`);
        return undefined;
      }
      throw error;
    }
  }
}

function isAnswerWithoutImage(error: unknown): error is AxiosError {
  return (
    isAxiosError(error) &&
    (error.response !== undefined || error.code === AxiosError.ERR_BAD_RESPONSE)
  );
}
