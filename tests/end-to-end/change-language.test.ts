import {expect, test} from '@playwright/test';
import {createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder} from './steam-folder';

test('follows the language of the system and changes it from Ajustes', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([{appId: '100', name: 'Hollow Knight'}]);

  const firstRun = await launchEstante(userDataPath, {steamFolderPath, systemLocale: 'en-GB'});
  const firstWindow = await firstRun.firstWindow();
  await expect(firstWindow.getByRole('button', {name: 'Play', exact: true})).toBeVisible();
  await firstWindow.screenshot({
    path: 'test-results/english-home.png',
    animations: 'disabled',
  });
  await firstWindow.getByRole('button', {name: 'Details'}).click();
  const details = firstWindow.getByRole('dialog', {name: 'Game details'});
  await expect(details).toBeVisible();
  await firstWindow.screenshot({path: 'test-results/english-details.png', animations: 'disabled'});
  await details.getByRole('button', {name: 'Close details'}).click();
  await firstWindow.getByRole('link', {name: 'Library', exact: true}).click();
  await expect(firstWindow.getByRole('grid', {name: 'Games'})).toBeVisible();
  await firstWindow.screenshot({path: 'test-results/english-library.png', animations: 'disabled'});

  await firstWindow.getByRole('link', {name: 'Settings'}).click();
  const languageButton = firstWindow.getByRole('button', {name: 'Language: Same as Windows'});
  await languageButton.scrollIntoViewIfNeeded();
  await firstWindow.screenshot({path: 'test-results/english-settings.png', animations: 'disabled'});
  await languageButton.click();
  await firstWindow.getByRole('menuitemradio', {name: 'Español'}).click();
  await expect(firstWindow.getByRole('heading', {level: 1, name: 'Ajustes'})).toBeVisible();
  await expect(firstWindow.getByRole('button', {name: 'Idioma: Español'})).toBeVisible();
  expect(await firstWindow.evaluate('document.documentElement.lang')).toBe('es-MX');
  await firstRun.close();

  const secondRun = await launchEstante(userDataPath, {steamFolderPath, systemLocale: 'en-GB'});
  const secondWindow = await secondRun.firstWindow();
  await expect(secondWindow.getByRole('button', {name: 'Jugar', exact: true})).toBeVisible();
  await secondWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(secondWindow.getByRole('grid', {name: 'Juegos'})).toBeVisible();
  await secondRun.close();
});
