import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chooseFolderInNextDialog, launchEstante} from './launch-estante';

async function createGameFile(libraryFolderPath: string, relativePath: string): Promise<void> {
  const filePath = join(libraryFolderPath, relativePath);
  await mkdir(join(filePath, '..'), {recursive: true});
  await writeFile(filePath, '');
}

test('adds a folder and finds the games inside it', async () => {
  const libraryFolderPath = await mkdtemp(join(tmpdir(), 'estante-games-'));
  await createGameFile(libraryFolderPath, 'Celeste/Celeste.exe');
  await createGameFile(libraryFolderPath, 'Celeste/unins000.exe');
  await createGameFile(libraryFolderPath, 'Hollow Knight/hollow_knight.exe');
  await createGameFile(libraryFolderPath, 'Drivers/readme.txt');

  const application = await launchEstante();
  const mainWindow = await application.firstWindow();
  await expect(
    mainWindow.getByText('Añade la carpeta donde guardas tus juegos para empezar.'),
  ).toBeVisible();

  await chooseFolderInNextDialog(application, libraryFolderPath);
  await mainWindow.getByRole('button', {name: 'Añadir carpeta'}).click();

  await expect(mainWindow.getByText(libraryFolderPath, {exact: true})).toBeVisible();
  await expect(mainWindow.getByRole('heading', {name: '2 juegos'})).toBeVisible();
  await expect(mainWindow.getByText('Celeste', {exact: true})).toBeVisible();
  await expect(mainWindow.getByText('Hollow Knight', {exact: true})).toBeVisible();
  await expect(mainWindow.getByText(/^Último escaneo:/)).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/library-after-scan.png'});

  await chooseFolderInNextDialog(application, libraryFolderPath);
  await mainWindow.getByRole('button', {name: 'Añadir carpeta'}).click();
  await expect(mainWindow.getByText('Esa carpeta ya está en tu biblioteca.')).toBeVisible();

  await application.close();
});
