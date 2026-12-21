import type {AxiosInstance} from 'axios';
import log from 'electron-log/main';
import {z} from 'zod';
import type {GameMetadata, ProviderGameCandidate} from '../../../shared/model/game';
import {isSameGameName, searchQueriesFor, splitEdition} from '../../domain/is-same-game-name';
import type {GameMetadataProvider, ProviderGame} from '../../ports/game-metadata-provider';

export const RAWG_API_URL = 'https://api.rawg.io/api';
const RAWG_GAME_PAGE_URL = 'https://rawg.io/games/';
const SEARCH_RESULT_COUNT = 10;

const namedEntitiesSchema = z.array(z.object({name: z.string()})).catch([]);

const searchResponseSchema = z.object({
  results: z.array(
    z.object({
      id: z.number().int(),
      name: z.string(),
      released: z.string().nullish(),
      genres: namedEntitiesSchema,
    }),
  ),
});

type SearchResult = z.infer<typeof searchResponseSchema>['results'][number];

// RAWG's published schema leaves out fields its responses carry (genres, developers,
// description_raw), so every field beyond the id is optional and a missing one is left empty.
const gameResponseSchema = z.object({
  id: z.number().int(),
  slug: z.string(),
  name: z.string(),
  released: z.string().nullish(),
  description_raw: z.string().nullish(),
  rating: z.number().nullish(),
  genres: namedEntitiesSchema,
  developers: namedEntitiesSchema,
  background_image: z
    .url({protocol: /^https$/})
    .nullish()
    .catch(null),
});

type GameResponse = z.infer<typeof gameResponseSchema>;

function releaseYearOf(released: string | null | undefined): number | null {
  const year = Number.parseInt(released?.slice(0, 4) ?? '', 10);
  return Number.isNaN(year) ? null : year;
}

function toMetadata(game: GameResponse): GameMetadata {
  const description = game.description_raw?.trim() ?? '';
  return {
    provider: 'rawg',
    name: game.name,
    genres: game.genres.map(genre => genre.name),
    developers: game.developers.map(developer => developer.name),
    releaseYear: releaseYearOf(game.released),
    description: description === '' ? null : description,
    // RAWG uses 0 for a game nobody has rated yet.
    rating:
      game.rating === undefined || game.rating === null || game.rating === 0 ? null : game.rating,
  };
}

export class RawgGameMetadataProvider implements GameMetadataProvider {
  readonly id = 'rawg';

  constructor(private readonly client: AxiosInstance) {}

  async findGame(name: string): Promise<ProviderGame | undefined> {
    const searchedResults: SearchResult[] = [];
    for (const query of searchQueriesFor(name)) {
      const results = await this.search(query);
      const match = results.find(result => isSameGameName(name, result.name));
      if (match !== undefined) {
        return this.readGame(String(match.id));
      }
      searchedResults.push(...results);
    }

    const editionMatch = await this.searchEditionOfFoundBaseGame(name, searchedResults);
    if (editionMatch !== undefined) {
      return this.readGame(String(editionMatch.id));
    }

    const suggestions = [...new Set(searchedResults.map(result => result.name))];
    log.info(
      suggestions.length === 0
        ? `RAWG returned no results for "${name}".`
        : `RAWG has no game named "${name}". It suggested: ${suggestions.join(' | ')}`,
    );
    return undefined;
  }

  // RAWG finds "GTA 3" as "Grand Theft Auto III" but not its Definitive Edition, which only shows up
  // when the base game is searched for by its full name.
  private async searchEditionOfFoundBaseGame(
    name: string,
    searchedResults: readonly SearchResult[],
  ): Promise<SearchResult | undefined> {
    const editionName = splitEdition(name);
    if (editionName === undefined) {
      return undefined;
    }
    const baseGame = searchedResults.find(result =>
      isSameGameName(editionName.baseName, result.name),
    );
    if (baseGame === undefined) {
      return undefined;
    }
    const results = await this.search(baseGame.name);
    return results.find(result => isSameGameName(name, result.name));
  }

  async searchGames(query: string): Promise<ProviderGameCandidate[]> {
    const results = await this.search(query);
    return results.map(result => ({
      providerGameId: String(result.id),
      name: result.name,
      releaseYear: releaseYearOf(result.released),
      genres: result.genres.map(genre => genre.name),
    }));
  }

  async readGame(providerGameId: string): Promise<ProviderGame> {
    const details = await this.client.get(`/games/${encodeURIComponent(providerGameId)}`);
    const game = gameResponseSchema.parse(details.data);
    return {
      providerGameId: String(game.id),
      sourceUrl: `${RAWG_GAME_PAGE_URL}${game.slug}`,
      metadata: toMetadata(game),
      bannerImageUrl: game.background_image ?? null,
      rawData: details.data,
    };
  }

  private async search(query: string): Promise<SearchResult[]> {
    const response = await this.client.get('/games', {
      params: {search: query, search_precise: true, page_size: SEARCH_RESULT_COUNT},
    });
    return searchResponseSchema.parse(response.data).results;
  }
}
