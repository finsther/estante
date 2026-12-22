import log from 'electron-log/main';
import {readdir, readFile, stat} from 'node:fs/promises';
import {join} from 'node:path';
import {z} from 'zod';
import {chooseSpanishText} from '../../domain/choose-spanish-text';
import type {ListedAchievement} from '../../ports/achievement-catalog';
import type {
  SteamAchievementFiles,
  SteamGameAchievements,
  SteamUnlock,
} from '../../ports/steam-achievement-files';
import {parseBinaryKeyValues} from './parse-binary-key-values';

const translatedTextSchema = z
  .object({
    latam: z.string().optional(),
    spanish: z.string().optional(),
    english: z.string().optional(),
  })
  .catch({});

// Achievements are the bits of a few stats; the other stats, such as counters, have none.
const statSchema = z.object({
  bits: z
    .record(
      z.string().regex(/^\d+$/u),
      z.object({
        name: z.string().min(1),
        display: z.object({
          name: translatedTextSchema,
          desc: translatedTextSchema,
          hidden: z.coerce.string().optional(),
        }),
      }),
    )
    .optional(),
});

const listFileSchema = z.record(
  z.string(),
  z.object({stats: z.record(z.string(), statSchema).default({})}),
);

const unlockedStatSchema = z.object({
  data: z.number().int(),
  achievementtimes: z.record(z.string(), z.number().int()).default({}),
});

const unlockFileSchema = z.object({cache: z.record(z.string(), z.unknown())});

interface AchievementBit {
  readonly statId: string;
  readonly bit: string;
  readonly achievement: ListedAchievement;
}

function readAchievementBits(source: Buffer, appId: string): AchievementBit[] {
  const stats = listFileSchema.parse(parseBinaryKeyValues(source))[appId]?.stats ?? {};
  const achievementBits = Object.entries(stats).flatMap(([statId, {bits = {}}]) =>
    Object.entries(bits).map(([bit, {name: id, display}]) => ({
      statId,
      bit,
      achievement: {
        id,
        name: chooseSpanishText(display.name) ?? id,
        description: chooseSpanishText(display.desc),
        isHidden: display.hidden === '1',
      },
    })),
  );
  return [...new Map(achievementBits.map(entry => [entry.achievement.id, entry])).values()];
}

function readUnlocks(source: Buffer, achievementBits: readonly AchievementBit[]): SteamUnlock[] {
  const {cache} = unlockFileSchema.parse(parseBinaryKeyValues(source));
  return achievementBits.flatMap(({statId, bit, achievement}) => {
    const stat = unlockedStatSchema.safeParse(cache[statId]);
    if (!stat.success || ((stat.data.data >>> Number(bit)) & 1) === 0) {
      return [];
    }
    const unlockedAtInSeconds = stat.data.achievementtimes[bit];
    return {
      achievementId: achievement.id,
      unlockedAt: unlockedAtInSeconds === undefined ? null : new Date(unlockedAtInSeconds * 1000),
    };
  });
}

async function readIfPresent(filePath: string): Promise<Buffer | undefined> {
  try {
    return await readFile(filePath);
  } catch {
    return undefined;
  }
}

/*
 * Steam keeps here the achievements of the games it has opened, so they are known without network or account:
 * the list of each game, and what each account that signed in on this computer has unlocked.
 */
export class FileSystemSteamAchievementFiles implements SteamAchievementFiles {
  constructor(private readonly findSteamFolder: () => Promise<string | undefined>) {}

  async read(appId: string): Promise<SteamGameAchievements | undefined> {
    const steamFolderPath = await this.findSteamFolder();
    if (steamFolderPath === undefined) {
      return undefined;
    }
    const statsFolderPath = join(steamFolderPath, 'appcache', 'stats');
    const listFile = await readIfPresent(join(statsFolderPath, `UserGameStatsSchema_${appId}.bin`));
    if (listFile === undefined) {
      return undefined;
    }
    try {
      const achievementBits = readAchievementBits(listFile, appId);
      return {
        achievements: achievementBits.map(({achievement}) => achievement),
        unlocks: await this.readLatestUnlocks(statsFolderPath, appId, achievementBits),
      };
    } catch (error) {
      log.warn(
        `The Steam achievements of app ${appId} could not be read`,
        error instanceof Error ? error.message : error,
      );
      return undefined;
    }
  }

  // The names of these files carry the account they belong to, so they are never logged or kept.
  private async readLatestUnlocks(
    statsFolderPath: string,
    appId: string,
    achievementBits: readonly AchievementBit[],
  ): Promise<SteamUnlock[]> {
    const fileNameEnd = `_${appId}.bin`;
    const fileNames = (await readdir(statsFolderPath)).filter(
      fileName => fileName.startsWith('UserGameStats_') && fileName.endsWith(fileNameEnd),
    );
    const files = await Promise.all(
      fileNames.map(async fileName => {
        const filePath = join(statsFolderPath, fileName);
        return {filePath, modifiedAt: (await stat(filePath)).mtimeMs};
      }),
    );
    // Accounts sharing the computer are not mixed: the one that played last counts.
    for (const {filePath} of files.toSorted(
      (first, second) => second.modifiedAt - first.modifiedAt,
    )) {
      const unlocks = readUnlocks(await readFile(filePath), achievementBits);
      if (unlocks.length > 0) {
        return unlocks;
      }
    }
    return [];
  }
}
