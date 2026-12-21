import axios, {AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig} from 'axios';
import {describe, expect, it, vi} from 'vitest';
import {AxiosImageDownloader} from './axios-image-downloader';

vi.mock('electron-log/main', () => ({default: {info: vi.fn()}}));

const imageUrl = 'https://media.rawg.io/media/games/1f4/hades.jpg';

function downloaderAnswering(answer: (config: InternalAxiosRequestConfig) => Promise<unknown>) {
  const adapter = vi.fn<AxiosAdapter>(config => answer(config) as ReturnType<AxiosAdapter>);
  return new AxiosImageDownloader(axios.create({adapter}));
}

function answerWith(contentType: string, status = 200) {
  return (config: InternalAxiosRequestConfig) => {
    const response = {
      data: new Uint8Array([0xff, 0xd8, 0xff]).buffer,
      status,
      statusText: '',
      headers: {'content-type': contentType},
      config,
    };
    return status === 200
      ? Promise.resolve(response)
      : Promise.reject(
          new AxiosError(
            'Request failed with status code 404',
            'ERR_BAD_REQUEST',
            config,
            {},
            response,
          ),
        );
  };
}

describe('AxiosImageDownloader', () => {
  it('downloads an image and names its file type', async () => {
    const downloader = downloaderAnswering(answerWith('image/jpeg'));

    await expect(downloader.download(imageUrl)).resolves.toEqual({
      bytes: new Uint8Array([0xff, 0xd8, 0xff]),
      fileExtension: 'jpg',
    });
  });

  it('leaves out an answer that is not an image', async () => {
    const downloader = downloaderAnswering(answerWith('text/html; charset=utf-8'));

    await expect(downloader.download(imageUrl)).resolves.toBeUndefined();
  });

  it('leaves out an image the server no longer has', async () => {
    const downloader = downloaderAnswering(answerWith('text/html', 404));

    await expect(downloader.download(imageUrl)).resolves.toBeUndefined();
  });

  it('rejects when the server cannot be reached', async () => {
    const downloader = downloaderAnswering(config =>
      Promise.reject(new AxiosError('getaddrinfo ENOTFOUND', 'ENOTFOUND', config)),
    );

    await expect(downloader.download(imageUrl)).rejects.toThrow('ENOTFOUND');
  });
});
