import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, launchEstante} from './launch-estante';

const imagePath = join(process.cwd(), 'build/icon.png');

test('chooses a cover and a banner from disk and shows them on Inicio', async () => {
  const workFolderPath = await mkdtemp(join(tmpdir(), 'estante-games-'));
  const gameFolderPath = join(workFolderPath, 'Celeste');
  await mkdir(gameFolderPath);
  const executablePath = join(gameFolderPath, 'Celeste.exe');
  await writeFile(executablePath, '');
  const notAnImagePath = join(workFolderPath, 'notas.png');
  await writeFile(notAnImagePath, 'Solo texto');

  const application = await launchEstante();
  const mainWindow = await application.firstWindow();
  await choosePathInNextDialog(application, executablePath);
  await mainWindow.getByRole('button', {name: 'Añadir un ejecutable'}).click();
  await mainWindow.getByRole('button', {name: 'Detalles', exact: true}).click();
  const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});
  const images = details.getByRole('region', {name: 'Imágenes'});

  await choosePathInNextDialog(application, imagePath);
  await images.getByRole('button', {name: 'Añadir carátula'}).click();

  await expect(mainWindow.getByText('Se guardó la carátula de Celeste.')).toBeVisible();
  await expect(images.getByText('Elegida por ti')).toBeVisible();
  const coverImage = details.locator('img[src^="estante-image://saved/cover-"]').first();
  await expect(coverImage).toHaveJSProperty('naturalWidth', 512);
  await mainWindow.screenshot({path: 'test-results/game-details-cover.png'});

  await choosePathInNextDialog(application, notAnImagePath);
  await images.getByRole('button', {name: 'Cambiar carátula'}).click();
  await expect(
    mainWindow.getByText('No se pudo abrir esa imagen. Elige un archivo JPG o PNG.'),
  ).toBeVisible();
  await expect(images.getByText('Elegida por ti')).toBeVisible();

  await details.getByRole('button', {name: 'Cerrar detalles'}).click();
  await expect(details).toBeHidden();
  // Without a banner, Inicio draws its background from the cover.
  await expect(mainWindow.locator('img[src^="estante-image://saved/cover-"]')).not.toHaveCount(0);
  await mainWindow.screenshot({path: 'test-results/home-cover-backdrop.png'});

  await mainWindow.getByRole('button', {name: 'Detalles', exact: true}).click();
  await choosePathInNextDialog(application, imagePath);
  await images.getByRole('button', {name: 'Elegir banner'}).click();
  await expect(mainWindow.getByText('Se guardó el banner de Celeste.')).toBeVisible();
  await expect(images.getByText('Elegido por ti')).toBeVisible();
  await expect(
    details.locator('img[src^="estante-image://saved/chosen-banner-"]').first(),
  ).toHaveJSProperty('naturalWidth', 512);
  await details.getByRole('region', {name: 'Imágenes'}).screenshot({
    path: 'test-results/game-details-images.png',
  });

  await images.getByRole('button', {name: 'Quitar banner'}).click();
  await expect(mainWindow.getByText('Se quitó el banner que elegiste para Celeste.')).toBeVisible();
  await images.getByRole('button', {name: 'Quitar carátula'}).click();
  await expect(
    mainWindow.getByText('Se quitó la carátula que elegiste para Celeste.'),
  ).toBeVisible();
  await expect(images.getByRole('button', {name: 'Añadir carátula'})).toBeVisible();
  await expect(images.getByRole('button', {name: 'Elegir banner'})).toBeVisible();

  await application.close();
});
