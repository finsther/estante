import {mkdir, mkdtemp, rm, utimes, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {writeBinaryKeyValues, type WritableKeyValues} from '../../testing/write-binary-key-values';
import {FileSystemSteamAchievementFiles} from './file-system-steam-achievement-files';

const logWarning = vi.hoisted(() => vi.fn());
vi.mock('electron-log/main', () => ({default: {warn: logWarning}}));

const APP_ID = '100';

const achievementStats: WritableKeyValues = {
  1: {
    type: 'ACHIEVEMENTS',
    bits: {
      0: {
        name: 'FIRST_STEPS',
        display: {
          name: {english: 'First Steps', spanish: 'Primeros pasos', LATAM: 'First Steps'},
          desc: {english: 'Leave the village', spanish: 'Sal de la aldea', token: 'FIRST_DESC'},
          hidden: '0',
        },
      },
      31: {
        name: 'THE_END',
        display: {name: {english: 'The End'}, desc: {english: ''}, hidden: '1'},
      },
    },
  },
  2: {type: 'INT', name: 'deaths'},
};

let steamFolderPath: string;
let statsFolderPath: string;

function steamFiles(): FileSystemSteamAchievementFiles {
  return new FileSystemSteamAchievementFiles(() => Promise.resolve(steamFolderPath));
}

function writeList(stats: WritableKeyValues): Promise<void> {
  return writeFile(
    join(statsFolderPath, `UserGameStatsSchema_${APP_ID}.bin`),
    writeBinaryKeyValues({[APP_ID]: {stats, version: '3'}}),
  );
}

async function writeUnlocks(
  account: string,
  cache: WritableKeyValues,
  modifiedAt: string,
): Promise<void> {
  const filePath = join(statsFolderPath, `UserGameStats_${account}_${APP_ID}.bin`);
  await writeFile(filePath, writeBinaryKeyValues({cache: {crc: 0, PendingChanges: 0, ...cache}}));
  await utimes(filePath, new Date(modifiedAt), new Date(modifiedAt));
}

describe('FileSystemSteamAchievementFiles', () => {
  beforeEach(async () => {
    logWarning.mockClear();
    steamFolderPath = await mkdtemp(join(tmpdir(), 'estante-steam-achievements-'));
    statsFolderPath = join(steamFolderPath, 'appcache', 'stats');
    await mkdir(statsFolderPath, {recursive: true});
  });

  afterEach(async () => {
    await rm(steamFolderPath, {recursive: true});
  });

  it('reads the list of a game in Spanish, without its other stats', async () => {
    await writeList(achievementStats);

    await expect(steamFiles().read(APP_ID)).resolves.toEqual({
      achievements: [
        {
          id: 'FIRST_STEPS',
          name: 'Primeros pasos',
          description: 'Sal de la aldea',
          isHidden: false,
        },
        {id: 'THE_END', name: 'The End', description: null, isHidden: true},
      ],
      unlocks: [],
    });
  });

  it('reads what was unlocked, with its date when Steam keeps it', async () => {
    await writeList(achievementStats);
    await writeUnlocks(
      '1',
      {1: {data: -2_147_483_647, AchievementTimes: {0: 1_700_000_000}}, 2: {data: 9}},
      '2026-12-01T00:00:00Z',
    );

    const saved = await steamFiles().read(APP_ID);

    expect(saved?.unlocks).toEqual([
      {achievementId: 'FIRST_STEPS', unlockedAt: new Date(1_700_000_000_000)},
      {achievementId: 'THE_END', unlockedAt: null},
    ]);
  });

  it('reads only the account that played last and has unlocked something', async () => {
    await writeList(achievementStats);
    await writeUnlocks('1', {1: {data: 1}}, '2026-12-02T00:00:00Z');
    await writeUnlocks('2', {1: {data: -2_147_483_648}}, '2026-12-01T00:00:00Z');
    await writeUnlocks('3', {}, '2026-12-03T00:00:00Z');

    const saved = await steamFiles().read(APP_ID);

    expect(saved?.unlocks.map(({achievementId}) => achievementId)).toEqual(['FIRST_STEPS']);
  });

  it('knows a game without achievements', async () => {
    await writeList({2: {type: 'INT', name: 'deaths'}});

    await expect(steamFiles().read(APP_ID)).resolves.toEqual({achievements: [], unlocks: []});
  });

  it('knows nothing of a game that Steam has not saved', async () => {
    await expect(steamFiles().read(APP_ID)).resolves.toBeUndefined();
    await expect(
      new FileSystemSteamAchievementFiles(() => Promise.resolve(undefined)).read(APP_ID),
    ).resolves.toBeUndefined();
    expect(logWarning).not.toHaveBeenCalled();
  });

  it('gives up on a damaged file without naming the account it belongs to', async () => {
    await writeList(achievementStats);
    await writeFile(join(statsFolderPath, `UserGameStats_987654_${APP_ID}.bin`), 'damaged');

    await expect(steamFiles().read(APP_ID)).resolves.toBeUndefined();
    expect(logWarning).toHaveBeenCalledOnce();
    expect(JSON.stringify(logWarning.mock.calls)).not.toContain('987654');
  });
});
