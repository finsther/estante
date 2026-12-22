import {expect, test} from '@playwright/test';
import {createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder} from './steam-folder';

test('adds the games installed in Steam and keeps them when Estante opens again', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([
    {appId: '100', name: 'Hollow Knight'},
    {appId: '200', name: 'Celeste'},
    {appId: '228980', name: 'Steamworks Common Redistributables'},
  ]);

  const firstRun = await launchEstante(userDataPath, steamFolderPath);
  const firstWindow = await firstRun.firstWindow();
  await firstWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(firstWindow.getByText('2 juegos')).toBeVisible();
  await firstWindow.getByRole('link', {name: 'Ajustes'}).click();
  await firstWindow.getByRole('button', {name: 'Buscar juegos'}).click();
  await expect(firstWindow.getByText('Tu biblioteca ya tiene tus juegos de Steam.')).toBeVisible();
  await firstWindow.screenshot({path: 'test-results/settings-steam.png', animations: 'disabled'});
  await firstRun.close();

  const secondRun = await launchEstante(userDataPath, steamFolderPath);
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
