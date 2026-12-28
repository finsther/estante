import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, win32} from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  createInMemoryWindowsRegistry,
  type RegistryKeys,
} from '../../testing/in-memory-windows-registry';
import {GOG_GAMES_KEY, GogRegistry} from './gog-registry';
import {RegistryGogLibrary} from './registry-gog-library';

let gamesFolder: string;

function gameKey(gameId: string): string {
  return win32.join(GOG_GAMES_KEY, gameId);
}

function witcher(changes: Record<string, string> = {}): Record<string, string> {
  return {
    gameName: 'The Witcher 3',
    path: gamesFolder,
    exe: String.raw`D:\GOG\The Witcher 3\bin\witcher3.exe`,
    dependsOn: '',
    ...changes,
  };
}

describe('RegistryGogLibrary', () => {
  function list(keys: RegistryKeys) {
    return new RegistryGogLibrary(new GogRegistry(createInMemoryWindowsRegistry(keys))).list();
  }

  beforeEach(async () => {
    gamesFolder = await mkdtemp(join(tmpdir(), 'estante-gog-'));
  });

  afterEach(async () => {
    await rm(gamesFolder, {recursive: true, force: true});
  });

  it('lists the installed games without their add-ons, extras and packs', async () => {
    await expect(
      list({
        [gameKey('1207664643')]: witcher(),
        [gameKey('1427201296')]: witcher({gameName: 'An expansion', dependsOn: '1207664643'}),
        [gameKey('1427201297')]: witcher({gameName: 'Soundtrack', exe: ''}),
        [gameKey('GOGPACK1')]: witcher({gameName: 'A pack'}),
      }),
    ).resolves.toEqual({
      installedGames: [
        {storeGameId: '1207664643', name: 'The Witcher 3', gameFolderPath: gamesFolder},
      ],
      undecidedGameIds: [],
    });
  });

  it('leaves out a game whose folder was deleted', async () => {
    await expect(
      list({[gameKey('1207664643')]: witcher({path: join(gamesFolder, 'missing')})}),
    ).resolves.toEqual({installedGames: [], undecidedGameIds: []});
  });

  it('has no games when GOG never installed any, and is not found outside Windows', async () => {
    await expect(list({})).resolves.toEqual({installedGames: [], undecidedGameIds: []});
    await expect(new RegistryGogLibrary(undefined).list()).resolves.toBeUndefined();
  });
});
