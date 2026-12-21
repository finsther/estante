import type {AxiosInstance} from 'axios';
import log from 'electron-log/main';
import {z} from 'zod';
import type {GameMetadata} from '../../../shared/model/game';
import {alternativeNumberSpelling, isSameGameName} from '../../domain/is-same-game-name';
import type {GameMetadataProvider, ProviderGame} from '../../ports/game-metadata-provider';

export const RAWG_API_URL = 'https://api.rawg.io/api';
const RAWG_GAME_PAGE_URL = 'https://rawg.io/games/';
const SEARCH_RESULT_COUNT = 5;

const namedEntitiesSchema = z.array(z.object({name: z.string()})).catch([]);

const searchResponseSchema = z.object({
  results: z.array(z.object({id: z.number().int(), name: z.string()})),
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
    const searchQueries = [name, alternativeNumberSpelling(name)].filter(
      query => query !== undefined,
    );
    const suggestions: string[] = [];
    for (const query of searchQueries) {
      const results = await this.search(query);
      const match = results.find(result => isSameGameName(name, result.name));
      if (match !== undefined) {
        return this.readGame(match.id);
      }
      suggestions.push(...results.map(result => result.name));
    }
    log.info(`RAWG has no game named "${name}". It suggested: ${suggestions.join(' | ')}`);
    return undefined;
  }

  private async search(query: string): Promise<SearchResult[]> {
    const response = await this.client.get('/games', {
      params: {search: query, search_precise: true, page_size: SEARCH_RESULT_COUNT},
    });
    return searchResponseSchema.parse(response.data).results;
  }

  private async readGame(rawgGameId: number): Promise<ProviderGame> {
    const details = await this.client.get(`/games/${String(rawgGameId)}`);
    const game = gameResponseSchema.parse(details.data);
    return {
      providerGameId: String(game.id),
      sourceUrl: `${RAWG_GAME_PAGE_URL}${game.slug}`,
      metadata: toMetadata(game),
      rawData: details.data,
    };
  }
}
