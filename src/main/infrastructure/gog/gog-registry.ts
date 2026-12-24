import {normalize, win32} from 'node:path';
import type {WindowsRegistry} from '../system/windows-registry';

// GOG's installers are 32-bit programs, so Windows keeps what they write apart.
const GOG_KEY = String.raw`SOFTWARE\WOW6432Node\GOG.com`;
export const GOG_GAMES_KEY = win32.join(GOG_KEY, 'Games');
const GALAXY_PATHS_KEY = win32.join(GOG_KEY, 'GalaxyClient', 'paths');
const GALAXY_EXECUTABLE_NAME = 'GalaxyClient.exe';

const GAME_ID = /^\d+$/u;

export interface GogGame {
  readonly gameId: string;
  readonly name: string;
  readonly gameFolderPath: string;
}

export interface GogStartCommand {
  readonly executablePath: string;
  readonly commandLineArguments: string;
  readonly workingFolderPath: string;
}

// What GOG Galaxy and GOG's offline installers write down about each game, in the same place.
export class GogRegistry {
  constructor(
    private readonly registry: WindowsRegistry,
    private readonly gamesKey = GOG_GAMES_KEY,
  ) {}

  listGames(): GogGame[] {
    const gameIds = this.registry.listSubKeyNames('localMachine', this.gamesKey) ?? [];
    return gameIds
      .filter(gameId => GAME_ID.test(gameId))
      .flatMap(gameId => {
        const name = this.readGameText(gameId, 'gameName');
        const gameFolderPath = this.readGameText(gameId, 'path');
        // An add-on names the game it depends on, and extras such as soundtracks have nothing to run.
        const isGame =
          this.readGameText(gameId, 'dependsOn') === undefined &&
          this.readGameText(gameId, 'exe') !== undefined;
        return isGame && name !== undefined && gameFolderPath !== undefined
          ? [{gameId, name, gameFolderPath: normalize(gameFolderPath)}]
          : [];
      });
  }

  findStartCommand(gameId: string): GogStartCommand | undefined {
    const executablePath = this.readGameText(gameId, 'exe');
    return executablePath === undefined
      ? undefined
      : {
          executablePath,
          commandLineArguments: this.readGameText(gameId, 'launchParam') ?? '',
          workingFolderPath:
            this.readGameText(gameId, 'workingDir') ?? win32.dirname(executablePath),
        };
  }

  findGalaxyPath(): string | undefined {
    const galaxyFolderPath = this.registry.readText('localMachine', GALAXY_PATHS_KEY, 'client');
    return galaxyFolderPath === undefined || galaxyFolderPath === ''
      ? undefined
      : win32.join(galaxyFolderPath, GALAXY_EXECUTABLE_NAME);
  }

  // GOG leaves a value empty when it has nothing to say.
  private readGameText(gameId: string, valueName: string): string | undefined {
    const text = this.registry.readText(
      'localMachine',
      win32.join(this.gamesKey, gameId),
      valueName,
    );
    return text === '' ? undefined : text;
  }
}
