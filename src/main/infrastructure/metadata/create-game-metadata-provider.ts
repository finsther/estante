import axios from 'axios';
import type {GameMetadataProvider} from '../../ports/game-metadata-provider';
import {RAWG_API_URL, RawgGameMetadataProvider} from './rawg-game-metadata-provider';

const REQUEST_TIMEOUT_IN_MILLISECONDS = 10_000;

// Without a RAWG key the library still works; games keep their folder names.
export function createGameMetadataProvider(
  rawgApiKey: string | undefined,
): GameMetadataProvider | undefined {
  if (rawgApiKey === undefined || rawgApiKey === '') {
    return undefined;
  }
  const client = axios.create({
    baseURL: RAWG_API_URL,
    params: {key: rawgApiKey},
    timeout: REQUEST_TIMEOUT_IN_MILLISECONDS,
  });
  return new RawgGameMetadataProvider(client);
}
