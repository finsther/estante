import axios, {type AxiosInstance} from 'axios';
import {z} from 'zod';
import {chooseSpanishText} from '../../domain/choose-spanish-text';
import {isSameGameName, searchQueriesFor} from '../../domain/is-same-game-name';
import type {
  AchievementCatalog,
  AchievementRarity,
  ListedAchievement,
} from '../../ports/achievement-catalog';

export const STORE_SEARCH_URL = 'https://store.steampowered.com/api/storesearch/';
export const GAME_ACHIEVEMENTS_URL =
  'https://api.steampowered.com/IPlayerService/GetGameAchievements/v1/';
const REQUEST_TIMEOUT_IN_MILLISECONDS = 30_000;
// The search finds nothing unless it is told which country's store to look in.
const STORE_COUNTRY = 'MX';

const storeSearchSchema = z.object({
  items: z.array(z.object({type: z.string(), id: z.number().int(), name: z.string()})),
});

// Steam writes the percentage as text; one it does not know is left out instead of losing the whole list.
const playerPercentageSchema = z
  .union([z.number(), z.string().trim().min(1)])
  .pipe(z.coerce.number<string | number>().min(0).max(100))
  .optional()
  .catch(undefined);

// Steam leaves the list out for a game without achievements.
const gameAchievementsSchema = z.object({
  response: z.object({
    achievements: z
      .array(
        z.object({
          internal_name: z.string().min(1),
          localized_name: z.string().optional(),
          localized_desc: z.string().optional(),
          hidden: z.boolean().default(false),
          player_percent_unlocked: playerPercentageSchema,
        }),
      )
      .default([]),
  }),
});

type SteamAchievement = z.infer<typeof gameAchievementsSchema>['response']['achievements'][number];

type SteamLanguage = 'latam' | 'spanish' | 'english';

// Neither address needs a key or an account.
export class SteamWebAchievementCatalog implements AchievementCatalog {
  constructor(private readonly client: AxiosInstance) {}

  async findAppId(gameName: string): Promise<string | undefined> {
    for (const term of searchQueriesFor(gameName)) {
      const {data} = await this.client.get<unknown>(STORE_SEARCH_URL, {
        params: {term, l: 'english', cc: STORE_COUNTRY},
      });
      const match = storeSearchSchema
        .parse(data)
        .items.find(item => item.type === 'app' && isSameGameName(gameName, item.name));
      if (match !== undefined) {
        return String(match.id);
      }
    }
    return undefined;
  }

  async listAchievements(appId: string): Promise<ListedAchievement[]> {
    const [latam, spanish, english] = await Promise.all([
      this.readAchievements(appId, 'latam'),
      this.readAchievements(appId, 'spanish'),
      this.readAchievements(appId, 'english'),
    ]);
    return english.map(achievement => {
      const id = achievement.internal_name;
      const inLatam = latam.find(translated => translated.internal_name === id);
      const inSpanish = spanish.find(translated => translated.internal_name === id);
      return {
        id,
        name:
          chooseSpanishText({
            latam: inLatam?.localized_name,
            spanish: inSpanish?.localized_name,
            english: achievement.localized_name,
          }) ?? id,
        description: chooseSpanishText({
          latam: inLatam?.localized_desc,
          spanish: inSpanish?.localized_desc,
          english: achievement.localized_desc,
        }),
        isHidden: achievement.hidden,
      };
    });
  }

  async listRarities(appId: string): Promise<AchievementRarity[]> {
    const achievements = await this.readAchievements(appId, 'english');
    return achievements.flatMap(
      ({internal_name: achievementId, player_percent_unlocked: playerPercentage}) =>
        playerPercentage === undefined ? [] : [{achievementId, playerPercentage}],
    );
  }

  private async readAchievements(
    appId: string,
    language: SteamLanguage,
  ): Promise<SteamAchievement[]> {
    const {data} = await this.client.get<unknown>(GAME_ACHIEVEMENTS_URL, {
      params: {appid: appId, language},
    });
    return gameAchievementsSchema.parse(data).response.achievements;
  }
}

export function createSteamWebAchievementCatalog(): AchievementCatalog {
  return new SteamWebAchievementCatalog(axios.create({timeout: REQUEST_TIMEOUT_IN_MILLISECONDS}));
}
