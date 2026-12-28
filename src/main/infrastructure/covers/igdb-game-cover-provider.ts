import log from 'electron-log/main';
import {z} from 'zod';
import {isSameGameName, searchQueriesFor} from '../../domain/is-same-game-name';
import type {GameCoverProvider, ProviderCover, SearchedGame} from '../../ports/game-cover-provider';
import type {IgdbClient} from './igdb-client';

const IMAGE_URL = 'https://images.igdb.com/igdb/image/upload';
// The only size at least twice as wide as a cover is drawn, so it stays sharp on high-density displays.
const IMAGE_SIZE = 't_1080p';
const SEARCH_RESULT_COUNT = 50;
const MILLISECONDS_PER_SECOND = 1000;
// IGDB's documentation gives no way to escape them.
const CHARACTERS_THAT_END_A_STRING = /["\\]/gu;

const searchResponseSchema = z.array(
  z.object({
    id: z.number().int(),
    name: z.string(),
    alternative_names: z.array(z.object({name: z.string()})).catch([]),
    first_release_date: z.number().nullish().catch(null),
    cover: z.object({image_id: z.string().regex(/^\w+$/)}),
  }),
);

type SearchResult = z.infer<typeof searchResponseSchema>[number];

function yearsApart({first_release_date: releaseDate}: SearchResult, releaseYear: number): number {
  return releaseDate === null || releaseDate === undefined
    ? Number.POSITIVE_INFINITY
    : Math.abs(new Date(releaseDate * MILLISECONDS_PER_SECOND).getUTCFullYear() - releaseYear);
}

// Without a year, IGDB's own order decides, which puts the most similar name first.
function closestInYear(
  results: readonly SearchResult[],
  releaseYear: number | null,
): SearchResult | undefined {
  if (releaseYear === null) {
    return results[0];
  }
  const smallestDistance = Math.min(...results.map(result => yearsApart(result, releaseYear)));
  return results.find(result => yearsApart(result, releaseYear) === smallestDistance);
}

function findMatch(
  results: readonly SearchResult[],
  {name, releaseYear}: SearchedGame,
): SearchResult | undefined {
  const sameName = results.filter(result => isSameGameName(name, result.name));
  const sameAlternativeName = results.filter(result =>
    result.alternative_names.some(alternative => isSameGameName(name, alternative.name)),
  );
  return closestInYear(sameName.length > 0 ? sameName : sameAlternativeName, releaseYear);
}

export class IgdbGameCoverProvider implements GameCoverProvider {
  constructor(private readonly client: Pick<IgdbClient, 'query'>) {}

  async findCover(game: SearchedGame): Promise<ProviderCover | undefined> {
    for (const query of searchQueriesFor(game.name)) {
      const match = findMatch(await this.search(query), game);
      if (match !== undefined) {
        return {
          providerGameId: String(match.id),
          imageUrl: `${IMAGE_URL}/${IMAGE_SIZE}/${match.cover.image_id}.jpg`,
        };
      }
    }
    log.info(`IGDB has no cover for "${game.name}".`);
    return undefined;
  }

  private async search(name: string): Promise<SearchResult[]> {
    const searchedName = name.replaceAll(CHARACTERS_THAT_END_A_STRING, ' ');
    const response = await this.client.query(
      'games',
      [
        `search "${searchedName}";`,
        'fields name, alternative_names.name, first_release_date, cover.image_id;',
        'where cover != null;',
        `limit ${String(SEARCH_RESULT_COUNT)};`,
      ].join(' '),
    );
    return searchResponseSchema.parse(response);
  }
}
