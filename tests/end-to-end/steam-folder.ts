import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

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
