import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, launchEstante} from './launch-estante';

async function createGameFolder(libraryFolderPath: string, gameName: string): Promise<void> {
  await mkdir(join(libraryFolderPath, gameName), {recursive: true});
  await writeFile(join(libraryFolderPath, gameName, `${gameName}.exe`), '');
}

test('finds a game from Inicio and features it', async () => {
  const libraryFolderPath = await mkdtemp(join(tmpdir(), 'estante-games-'));
  for (const gameName of ['Celeste', 'Hollow Knight', 'Hades', 'Dead Cells']) {
    await createGameFolder(libraryFolderPath, gameName);
  }

  const application = await launchEstante();
  const mainWindow = await application.firstWindow();
  const navigationRail = mainWindow.getByRole('navigation', {name: 'Navegación principal'});
  await choosePathInNextDialog(application, libraryFolderPath);
  await navigationRail.getByRole('button', {name: 'Añadir juego'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Añadir carpeta de juegos'}).click();
  await expect(mainWindow.getByText('4 juegos')).toBeVisible();
  await navigationRail.getByRole('link', {name: 'Inicio'}).click();
  await expect(mainWindow.getByRole('heading', {level: 1})).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/home-search-bar.png'});

  await mainWindow.keyboard.press('/');
  const search = mainWindow.getByRole('dialog', {name: 'Buscar en tu biblioteca'});
  await expect(search.getByRole('combobox')).toBeFocused();
  await expect(search.getByRole('listbox', {name: 'Recientes'}).getByRole('option')).toHaveCount(4);
  await mainWindow.screenshot({path: 'test-results/home-search-recent.png'});

  await mainWindow.keyboard.type('hollwo');
  await expect(search.getByText('Nada en tu biblioteca coincide con “hollwo”.')).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/home-search-no-results.png'});
  await search.getByRole('button', {name: 'Hollow Knight'}).click();
  await expect(search.getByRole('heading', {name: '1 resultado'})).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/home-search-results.png'});

  await mainWindow.keyboard.press('Enter');
  await expect(search).toBeHidden();
  await expect(mainWindow.getByRole('heading', {level: 1, name: 'Hollow Knight'})).toBeVisible();
  await expect(mainWindow.getByRole('button', {name: 'Jugar', exact: true})).toBeFocused();

  await application.close();
});
