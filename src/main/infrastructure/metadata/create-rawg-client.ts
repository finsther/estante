import axios, {type AxiosInstance} from 'axios';
import {RAWG_API_URL} from './rawg-game-metadata-provider';

// RAWG's search can take more than 10 seconds to answer.
const REQUEST_TIMEOUT_IN_MILLISECONDS = 30_000;

export function createRawgClient(apiKey: string): AxiosInstance {
  return axios.create({
    baseURL: RAWG_API_URL,
    params: {key: apiKey},
    timeout: REQUEST_TIMEOUT_IN_MILLISECONDS,
  });
}
