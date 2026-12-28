import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// Writes one manifest per game, with the fields Estante reads from the ones Epic keeps.
export async function createEpicManifestsFolder(gameNames: readonly string[]): Promise<string> {
  const epicFolderPath = await mkdtemp(join(tmpdir(), 'estante-epic-'));
  const manifestsFolderPath = join(epicFolderPath, 'Manifests');
  await mkdir(manifestsFolderPath);
  for (const name of gameNames) {
    const gameFolderPath = join(epicFolderPath, name);
    await mkdir(gameFolderPath);
    await writeFile(
      join(manifestsFolderPath, `${name}.item`),
      JSON.stringify({
        AppName: `${name}App`,
        CatalogNamespace: 'namespace',
        CatalogItemId: 'item',
        DisplayName: name,
        InstallLocation: gameFolderPath,
        AppCategories: ['public', 'games', 'applications'],
        bIsIncompleteInstall: false,
      }),
    );
  }
  return manifestsFolderPath;
}
