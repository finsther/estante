import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, launchEstante} from './launch-estante';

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
  const navigationRail = mainWindow.getByRole('navigation', {name: 'Navegación principal'});
  await expect(mainWindow.getByRole('heading', {name: 'Empieza tu biblioteca'})).toBeVisible();

  await choosePathInNextDialog(application, libraryFolderPath);
  await navigationRail.getByRole('button', {name: 'Añadir juego'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Añadir carpeta de juegos'}).click();

  await expect(mainWindow.getByRole('heading', {name: 'Biblioteca', exact: true})).toBeVisible();
  await expect(mainWindow.getByText('2 juegos')).toBeVisible();
  const gameGrid = mainWindow.getByRole('grid', {name: 'Juegos'});
  await expect(gameGrid.getByRole('row', {name: 'Celeste. Ver en Inicio'})).toBeVisible();
  await expect(gameGrid.getByRole('row', {name: 'Hollow Knight. Ver en Inicio'})).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/library-grid.png'});

  await mainWindow.getByRole('searchbox', {name: 'Buscar en la biblioteca'}).fill('holl');
  await expect(mainWindow.getByText('1 de 2 juegos')).toBeVisible();
  await mainWindow.getByRole('searchbox', {name: 'Buscar en la biblioteca'}).clear();
  await mainWindow.getByRole('radio', {name: 'Lista'}).click();
  await expect(mainWindow.getByRole('rowheader', {name: 'Hollow Knight'})).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/library-list.png'});

  await mainWindow.getByRole('rowheader', {name: 'Celeste'}).click();
  await expect(mainWindow.getByRole('heading', {level: 1, name: 'Celeste'})).toBeVisible();
  await expect(navigationRail.getByRole('link', {name: 'Inicio'})).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(
    mainWindow
      .getByRole('listbox', {name: 'Juegos recientes'})
      .getByRole('option', {name: 'Celeste'}),
  ).toHaveAttribute('aria-selected', 'true');
  await mainWindow.screenshot({path: 'test-results/home-featured-game.png'});

  await mainWindow.getByRole('button', {name: 'Jugar', exact: true}).click();
  await expect(
    mainWindow.getByText('No se pudo abrir Celeste. Revisa que el ejecutable siga en su carpeta.'),
  ).toBeVisible();

  await navigationRail.getByRole('link', {name: 'Ajustes'}).click();
  await expect(mainWindow.getByText(libraryFolderPath, {exact: true})).toBeVisible();
  await expect(mainWindow.getByText(/^Último escaneo:/)).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/settings-folders.png'});

  await choosePathInNextDialog(application, libraryFolderPath);
  await mainWindow.getByRole('button', {name: 'Añadir carpeta', exact: true}).click();
  await expect(mainWindow.getByText('Esa carpeta ya está en tu biblioteca.')).toBeVisible();

  await application.close();
});

test('keeps what was saved about the games of a removed folder for when it is added again', async () => {
  const libraryFolderPath = await mkdtemp(join(tmpdir(), 'estante-games-'));
  await createGameFile(libraryFolderPath, 'Celeste/Celeste.exe');
  const application = await launchEstante();
  const mainWindow = await application.firstWindow();
  const navigationRail = mainWindow.getByRole('navigation', {name: 'Navegación principal'});

  await choosePathInNextDialog(application, libraryFolderPath);
  await navigationRail.getByRole('button', {name: 'Añadir juego'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Añadir carpeta de juegos'}).click();
  await mainWindow.getByRole('button', {name: 'Detalles de Celeste'}).click();
  const favorite = mainWindow
    .getByRole('dialog', {name: 'Detalles del juego'})
    .getByRole('button', {name: 'Favorito: Celeste'});
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await mainWindow.getByRole('button', {name: 'Cerrar detalles'}).click();

  await navigationRail.getByRole('link', {name: 'Ajustes'}).click();
  await mainWindow.getByRole('button', {name: `Quitar ${libraryFolderPath}`}).click();
  const removedMessage = mainWindow.getByText('Se quitó la carpeta y sus juegos de tu biblioteca.');
  await expect(removedMessage).toBeVisible();
  await expect(removedMessage).toBeHidden({timeout: 15_000});
  await navigationRail.getByRole('link', {name: 'Inicio'}).click();
  await expect(mainWindow.getByRole('heading', {name: 'Empieza tu biblioteca'})).toBeVisible();

  await choosePathInNextDialog(application, libraryFolderPath);
  await navigationRail.getByRole('button', {name: 'Añadir juego'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Añadir carpeta de juegos'}).click();
  await mainWindow.getByRole('button', {name: 'Detalles de Celeste'}).click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');

  await application.close();
});
