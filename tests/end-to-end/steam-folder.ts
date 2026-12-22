import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  writeBinaryKeyValues,
  type WritableKeyValues,
} from '../../src/main/testing/write-binary-key-values';

interface SteamGame {
  readonly appId: string;
  readonly name: string;
}

export async function createSteamFolder(games: readonly SteamGame[]): Promise<string> {
  const steamFolderPath = await mkdtemp(join(tmpdir(), 'estante-steam-'));
  const appsFolderPath = join(steamFolderPath, 'steamapps');
  for (const {appId, name} of games) {
    await mkdir(join(appsFolderPath, 'common', name), {recursive: true});
    await writeFile(
      join(appsFolderPath, `appmanifest_${appId}.acf`),
      `"AppState" { "appid" "${appId}" "name" "${name}" "StateFlags" "4" "installdir" "${name}" }`,
    );
  }
  const apps = games.map(({appId}) => `"${appId}" "1024"`).join(' ');
  const escapedPath = steamFolderPath.replaceAll('\\', '\\\\');
  await writeFile(
    join(appsFolderPath, 'libraryfolders.vdf'),
    `"libraryfolders" { "0" { "path" "${escapedPath}" "apps" { ${apps} } } }`,
  );
  return steamFolderPath;
}

interface SteamAchievement {
  readonly name: string;
  readonly description: string;
  readonly isHidden?: boolean;
  readonly unlockedAt?: Date;
}

// Writes what Steam keeps about a game it has opened: its achievements and what the account unlocked.
export async function saveSteamAchievements(
  steamFolderPath: string,
  appId: string,
  achievements: readonly SteamAchievement[],
): Promise<void> {
  const statsFolderPath = join(steamFolderPath, 'appcache', 'stats');
  await mkdir(statsFolderPath, {recursive: true});
  const bits: Record<string, WritableKeyValues> = {};
  const unlockTimes: Record<string, number> = {};
  let unlockedBits = 0;
  for (const [bit, achievement] of achievements.entries()) {
    bits[bit] = {
      name: `ACHIEVEMENT_${String(bit)}`,
      display: {
        name: {english: achievement.name},
        desc: {english: achievement.description},
        hidden: achievement.isHidden === true ? '1' : '0',
      },
    };
    if (achievement.unlockedAt !== undefined) {
      unlockedBits += 2 ** bit;
      unlockTimes[bit] = achievement.unlockedAt.getTime() / 1000;
    }
  }
  await writeFile(
    join(statsFolderPath, `UserGameStatsSchema_${appId}.bin`),
    writeBinaryKeyValues({[appId]: {stats: {1: {type: 'ACHIEVEMENTS', bits}}}}),
  );
  await writeFile(
    join(statsFolderPath, `UserGameStats_1_${appId}.bin`),
    writeBinaryKeyValues({cache: {1: {data: unlockedBits, AchievementTimes: unlockTimes}}}),
  );
}
