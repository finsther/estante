import axios from 'axios';
import type {ImageDownloader} from '../../ports/image-downloader';
import {AxiosImageDownloader} from './axios-image-downloader';

const REQUEST_TIMEOUT_IN_MILLISECONDS = 30_000;

// A client of its own, so the RAWG key never travels to the server that hosts the images.
export function createImageDownloader(): ImageDownloader {
  return new AxiosImageDownloader(axios.create({timeout: REQUEST_TIMEOUT_IN_MILLISECONDS}));
}
