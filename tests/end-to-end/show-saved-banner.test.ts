import {expect, test} from '@playwright/test';
import Database from 'better-sqlite3';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, createUserDataFolder, launchEstante} from './launch-estante';

const bannerSourceUrl = 'https://media.rawg.io/media/games/1f4/hades.jpg';
const bannerFileName = 'banner-1-1766318400000.png';

function primaryColorIn(rootStyle: string | null): string | undefined {
  return /--md-sys-color-primary: (#[0-9a-f]{6})/.exec(rootStyle ?? '')?.[1];
}

test('shows the saved banner on Inicio and behind Detalles and wears its colors', async () => {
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
  const defaultPrimaryColor = primaryColorIn(
    await firstWindow.locator('html').getAttribute('style'),
  );
  expect(defaultPrimaryColor).toBeDefined();
  const bannerInBase64 = await firstRun.evaluate(drawLandscapeImage);
  await firstRun.close();

  await saveBanner(userDataPath, Buffer.from(bannerInBase64, 'base64'));

  const application = await launchEstante(userDataPath);
  const mainWindow = await application.firstWindow();
  const banner = mainWindow.locator(`img[src="estante-image://saved/${bannerFileName}"]`);
  await expect(banner).toHaveJSProperty('naturalWidth', 1920);
  await expect
    .poll(async () => primaryColorIn(await mainWindow.locator('html').getAttribute('style')))
    .not.toBe(defaultPrimaryColor);
  await mainWindow.screenshot({path: 'test-results/home-banner.png', animations: 'disabled'});

  await mainWindow.getByRole('button', {name: 'Detalles', exact: true}).click();
  await expect(mainWindow.getByRole('dialog', {name: 'Detalles del juego'})).toBeVisible();
  // Inicio, behind Detalles and its Imágenes row.
  await expect(banner).toHaveCount(3);
  await mainWindow.screenshot({path: 'test-results/details-banner.png', animations: 'disabled'});
  await application.close();
});

// Stands in for a RAWG banner, so the test needs no network: dark on the left, bright on the right.
function drawLandscapeImage({nativeImage}: typeof import('electron')): string {
  const width = 1920;
  const height = 1080;
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const brightness = (x / width + y / height) / 2;
      pixels[offset] = Math.round(60 + 80 * brightness);
      pixels[offset + 1] = Math.round(30 + 180 * brightness);
      pixels[offset + 2] = Math.round(70 + 185 * brightness);
      pixels[offset + 3] = 255;
    }
  }
  return nativeImage.createFromBitmap(pixels, {width, height}).toPNG().toString('base64');
}

async function saveBanner(userDataPath: string, bytes: Buffer): Promise<void> {
  await mkdir(join(userDataPath, 'images'), {recursive: true});
  await writeFile(join(userDataPath, 'images', bannerFileName), bytes);
  const database = new Database(join(userDataPath, 'estante.db'));
  database
    .prepare(
      `INSERT INTO provider_data (game_id, provider, provider_game_id, source_url, metadata, banner_image_url, fetched_at)
       VALUES (1, 'rawg', '274755', 'https://rawg.io/games/hades', ?, ?, ?)`,
    )
    .run(
      JSON.stringify({
        provider: 'rawg',
        name: 'Hades',
        genres: ['Action', 'RPG'],
        developers: ['Supergiant Games'],
        releaseYear: 2020,
        description: 'Defy the god of the dead as you hack and slash out of the Underworld.',
        rating: 4.42,
      }),
      bannerSourceUrl,
      Date.now(),
    );
  database
    .prepare(
      `INSERT INTO game_images (game_id, kind, source_url, file_name, saved_at) VALUES (1, 'banner', ?, ?, ?)`,
    )
    .run(bannerSourceUrl, bannerFileName, Date.now());
  database.close();
}
