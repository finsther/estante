import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, launchEstante} from './launch-estante';

async function createExecutable(folderPath: string, fileName: string): Promise<string> {
  await mkdir(folderPath, {recursive: true});
  const executablePath = join(folderPath, fileName);
  await writeFile(executablePath, '');
  return executablePath;
}

test('adds a single executable and manages it from Detalles', async () => {
  const gameFolderPath = join(await mkdtemp(join(tmpdir(), 'estante-games-')), 'Celeste');
  const executablePath = await createExecutable(gameFolderPath, 'Celeste.exe');
  const newExecutablePath = await createExecutable(gameFolderPath, 'Celeste-OpenGL.exe');

  const application = await launchEstante();
  const mainWindow = await application.firstWindow();
  const navigationRail = mainWindow.getByRole('navigation', {name: 'Navegación principal'});
  await application.evaluate(({shell}) => {
    const shownItems: string[] = [];
    Object.assign(globalThis, {shownItems});
    shell.showItemInFolder = path => {
      shownItems.push(path);
    };
  });

  await choosePathInNextDialog(application, executablePath);
  await mainWindow.getByRole('button', {name: 'Añadir un ejecutable'}).click();

  await expect(mainWindow.getByRole('heading', {level: 1, name: 'Celeste'})).toBeVisible();
  await expect(mainWindow.getByRole('button', {name: 'Jugar', exact: true})).toBeFocused();

  await mainWindow.getByRole('button', {name: 'Detalles', exact: true}).click();
  const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});
  await expect(details.getByTitle(executablePath)).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/game-details.png', animations: 'disabled'});

  await details.getByRole('button', {name: 'Más acciones'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Buscar de nuevo en RAWG'}).click();
  const searchAgain = mainWindow.getByRole('dialog', {name: 'Buscar de nuevo en RAWG'});
  await expect(searchAgain.getByRole('searchbox', {name: 'Nombre del juego'})).toHaveValue(
    'Celeste',
  );
  await expect(
    searchAgain.getByText(
      'Esta versión de Estante no tiene clave de RAWG, así que no puede buscar ahí.',
    ),
  ).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/search-again.png', animations: 'disabled'});
  await searchAgain.getByRole('button', {name: 'Cancelar'}).click();
  await expect(searchAgain).toBeHidden();

  await details.getByRole('button', {name: 'Abrir ubicación'}).click();
  expect(
    await application.evaluate(() => (globalThis as {shownItems?: string[]}).shownItems),
  ).toEqual([executablePath]);

  await choosePathInNextDialog(application, newExecutablePath);
  await details.getByRole('button', {name: 'Cambiar ejecutable'}).click();
  await expect(mainWindow.getByText('Se cambió el ejecutable de Celeste.')).toBeVisible();
  await expect(details.getByTitle(newExecutablePath)).toBeVisible();

  await details.getByRole('button', {name: 'Más acciones'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Quitar de la biblioteca'}).click();
  await expect(mainWindow.getByRole('heading', {name: 'Empieza tu biblioteca'})).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/home-welcome.png', animations: 'disabled'});
  await mainWindow.getByRole('button', {name: 'Deshacer'}).click();
  await expect(mainWindow.getByRole('heading', {level: 1, name: 'Celeste'})).toBeVisible();

  await choosePathInNextDialog(application, newExecutablePath);
  await navigationRail.getByRole('button', {name: 'Añadir juego'}).click();
  await mainWindow.screenshot({path: 'test-results/add-game-menu.png', animations: 'disabled'});
  await mainWindow.getByRole('menuitem', {name: 'Añadir un ejecutable'}).click();
  await expect(mainWindow.getByText('Ese juego ya está en tu biblioteca.')).toBeVisible();

  await application.close();
});
