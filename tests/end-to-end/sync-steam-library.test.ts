import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder} from './steam-folder';

test('tells Steam and local games apart in Biblioteca and filters them', async () => {
  const steamFolderPath = await createSteamFolder([
    {appId: '100', name: 'Hollow Knight'},
    {appId: '200', name: 'The Elder Scrolls V Skyrim Special Edition'},
  ]);
  const localGameFolderPath = join(await mkdtemp(join(tmpdir(), 'estante-games-')), 'Celeste');
  await mkdir(localGameFolderPath);
  const executablePath = join(localGameFolderPath, 'Celeste.exe');
  await writeFile(executablePath, '');

  const application = await launchEstante(undefined, {steamFolderPath});
  const mainWindow = await application.firstWindow();
  await expect(mainWindow.getByRole('heading', {level: 1})).toBeVisible();
  await choosePathInNextDialog(application, executablePath);
  await mainWindow.getByRole('button', {name: 'Añadir juego'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Añadir un ejecutable'}).click();
  await mainWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(mainWindow.getByText('3 juegos')).toBeVisible();
  await mainWindow.getByRole('heading', {name: 'Biblioteca', exact: true}).hover();
  await mainWindow.screenshot({
    path: 'test-results/library-stores-grid.png',
    animations: 'disabled',
  });
  await mainWindow.getByRole('row', {name: 'Hollow Knight. Ver en Inicio'}).hover();
  await mainWindow.screenshot({
    path: 'test-results/library-stores-hover.png',
    animations: 'disabled',
  });
  await mainWindow.getByRole('radio', {name: 'Cuadrícula pequeña'}).click();
  await mainWindow.screenshot({
    path: 'test-results/library-stores-small-grid.png',
    animations: 'disabled',
  });
  await mainWindow.getByRole('radio', {name: 'Lista'}).click();

  await mainWindow.getByRole('button', {name: 'Tienda: sin filtro'}).click();
  await mainWindow.getByRole('menuitemradio', {name: 'Steam'}).click();
  await expect(mainWindow.getByText('2 de 3 juegos')).toBeVisible();
  await expect(mainWindow.getByRole('rowheader', {name: 'Celeste'})).toBeHidden();
  await mainWindow.screenshot({
    path: 'test-results/library-stores-list.png',
    animations: 'disabled',
  });
  await application.close();
});

test('adds the games installed in Steam and keeps them when Estante opens again', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([
    {appId: '100', name: 'Hollow Knight'},
    {appId: '200', name: 'Celeste'},
    {appId: '228980', name: 'Steamworks Common Redistributables'},
  ]);

  const firstRun = await launchEstante(userDataPath, {steamFolderPath});
  const firstWindow = await firstRun.firstWindow();
  await firstWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(firstWindow.getByText('2 juegos')).toBeVisible();
  await firstWindow.getByRole('link', {name: 'Ajustes'}).click();
  await firstWindow.getByRole('button', {name: 'Buscar juegos de Steam'}).click();
  await expect(firstWindow.getByText('No hay juegos nuevos de Steam.')).toBeVisible();
  await firstWindow.screenshot({path: 'test-results/settings-stores.png', animations: 'disabled'});
  await firstRun.close();

  const secondRun = await launchEstante(userDataPath, {steamFolderPath});
  const secondWindow = await secondRun.firstWindow();
  await secondWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(secondWindow.getByText('2 juegos')).toBeVisible();
  await secondWindow.getByRole('button', {name: 'Detalles de Celeste'}).click();
  const details = secondWindow.getByRole('dialog', {name: 'Detalles del juego'});
  await expect(details.getByText(/^Steam · Añadido el/)).toBeVisible();
  await secondRun.evaluate(({app, shell}) => {
    const openedAddresses: string[] = [];
    Object.assign(globalThis, {openedAddresses});
    app.getApplicationNameForProtocol = () => 'Steam';
    shell.openExternal = address => {
      openedAddresses.push(address);
      return Promise.resolve();
    };
  });
  await details.getByRole('button', {name: 'Jugar'}).click();
  await expect(secondWindow.getByText('Abriendo Celeste en Steam.')).toBeVisible();
  expect(
    await secondRun.evaluate(() => (globalThis as {openedAddresses?: string[]}).openedAddresses),
  ).toEqual(['steam://rungameid/200']);
  await expect(details.getByRole('button', {name: 'Cambiar ejecutable'})).toBeHidden();
  await secondWindow.screenshot({path: 'test-results/steam-details.png', animations: 'disabled'});
  await secondRun.close();
});
