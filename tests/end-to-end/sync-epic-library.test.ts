import {expect, test} from '@playwright/test';
import {createEpicManifestsFolder} from './epic-manifests-folder';
import {launchEstante} from './launch-estante';
import {createSteamFolder} from './steam-folder';

test('adds the games installed in Epic Games next to the ones of Steam and opens them', async () => {
  const application = await launchEstante(undefined, {
    steamFolderPath: await createSteamFolder([{appId: '100', name: 'Hollow Knight'}]),
    epicManifestsFolderPath: await createEpicManifestsFolder(['Celeste']),
  });
  const mainWindow = await application.firstWindow();
  await mainWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(mainWindow.getByText('2 juegos')).toBeVisible();
  await expect(mainWindow.getByText('Epic Games')).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/library-epic.png', animations: 'disabled'});

  await application.evaluate(({app, shell}) => {
    const openedAddresses: string[] = [];
    Object.assign(globalThis, {openedAddresses});
    app.getApplicationNameForProtocol = () => 'Epic Games Launcher';
    shell.openExternal = address => {
      openedAddresses.push(address);
      return Promise.resolve();
    };
  });
  await mainWindow.getByRole('button', {name: 'Detalles de Celeste'}).click();
  const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});
  await details.getByRole('button', {name: 'Jugar'}).click();
  await expect(mainWindow.getByText('Abriendo Celeste en Epic Games.')).toBeVisible();
  expect(
    await application.evaluate(() => (globalThis as {openedAddresses?: string[]}).openedAddresses),
  ).toEqual([
    'com.epicgames.launcher://apps/namespace%3Aitem%3ACelesteApp?action=launch&silent=true',
  ]);
  await application.close();
});
