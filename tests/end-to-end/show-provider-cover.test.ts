import {expect, test} from '@playwright/test';
import Database from 'better-sqlite3';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, createUserDataFolder, launchEstante} from './launch-estante';

const coverSourceUrl = 'https://images.igdb.com/igdb/image/upload/t_1080p/hadescover.jpg';
const coverFileName = 'provider-cover-1-1766318400000.png';

test('shows the cover saved from IGDB and where to get access to it', async () => {
  const userDataPath = await createUserDataFolder();
  const gameFolderPath = join(await mkdtemp(join(tmpdir(), 'estante-games-')), 'Hades');
  await mkdir(gameFolderPath, {recursive: true});
  const executablePath = join(gameFolderPath, 'Hades.exe');
  await writeFile(executablePath, '');

  const firstRun = await launchEstante(userDataPath);
  const firstWindow = await firstRun.firstWindow();
  await choosePathInNextDialog(firstRun, executablePath);
  await firstWindow.getByRole('button', {name: 'Añadir un ejecutable'}).click();
  await expect(firstWindow.getByRole('heading', {level: 1, name: 'Hades'})).toBeVisible();
  const coverInBase64 = await firstRun.evaluate(({nativeImage}) => {
    const size = {width: 810, height: 1080};
    const pixels = Buffer.alloc(size.width * size.height * 4, Buffer.from([60, 70, 200, 255]));
    return nativeImage.createFromBitmap(pixels, size).toPNG().toString('base64');
  });
  await firstRun.close();

  await saveProviderCover(userDataPath, Buffer.from(coverInBase64, 'base64'));

  const application = await launchEstante(userDataPath);
  const mainWindow = await application.firstWindow();
  await mainWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(
    mainWindow.locator(`img[src="estante-image://saved/${coverFileName}"]`),
  ).toHaveJSProperty('naturalWidth', 810);

  await mainWindow.getByRole('link', {name: 'Ajustes'}).click();
  const coverCard = mainWindow.getByRole('region', {name: 'Carátulas'});
  await expect(
    coverCard.getByText('Sin acceso, eliges a mano la carátula de cada juego.'),
  ).toBeVisible();
  await expect(coverCard.getByRole('button', {name: 'Guardar acceso'})).toBeDisabled();
  await coverCard.scrollIntoViewIfNeeded();
  await mainWindow.screenshot({path: 'test-results/settings-covers.png', animations: 'disabled'});
  await application.close();
});

async function saveProviderCover(userDataPath: string, bytes: Buffer): Promise<void> {
  await mkdir(join(userDataPath, 'images'), {recursive: true});
  await writeFile(join(userDataPath, 'images', coverFileName), bytes);
  const database = new Database(join(userDataPath, 'estante.db'));
  database
    .prepare(
      `INSERT INTO cover_searches (game_id, searched_name, searched_at, provider_game_id, image_url)
       VALUES (1, 'Hades', ?, '113112', ?)`,
    )
    .run(Date.now(), coverSourceUrl);
  database
    .prepare(
      `INSERT INTO game_images (game_id, kind, source_url, file_name, saved_at) VALUES (1, 'providerCover', ?, ?, ?)`,
    )
    .run(coverSourceUrl, coverFileName, Date.now());
  database.close();
}
