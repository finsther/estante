import axios from 'axios';
import type {ImageDownloader} from '../../ports/image-downloader';
import {AxiosImageDownloader} from './axios-image-downloader';

const REQUEST_TIMEOUT_IN_MILLISECONDS = 30_000;

// A client of its own, so no provider's credentials ever travel to the servers that host the images.
export function createImageDownloader(): ImageDownloader {
  return new AxiosImageDownloader(axios.create({timeout: REQUEST_TIMEOUT_IN_MILLISECONDS}));
}
