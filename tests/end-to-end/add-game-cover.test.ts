import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, launchEstante} from './launch-estante';

const coverImagePath = join(process.cwd(), 'build/icon.png');

test('adds, replaces and removes a cover chosen from disk', async () => {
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

  await choosePathInNextDialog(application, coverImagePath);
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

  await images.getByRole('button', {name: 'Quitar carátula'}).click();
  await expect(mainWindow.getByText('Se quitó la carátula de Celeste.')).toBeVisible();
  await expect(images.getByRole('button', {name: 'Añadir carátula'})).toBeVisible();

  await application.close();
});
