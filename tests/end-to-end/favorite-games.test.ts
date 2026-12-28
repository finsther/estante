import {expect, test} from '@playwright/test';
import {createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder} from './steam-folder';

test('marks favorites, filters Biblioteca by them and keeps them after a restart', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([
    {appId: '100', name: 'Celeste'},
    {appId: '200', name: 'Hades'},
    {appId: '300', name: 'Hollow Knight'},
  ]);
  const application = await launchEstante(userDataPath, {steamFolderPath});
  const mainWindow = await application.firstWindow();
  await mainWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  const games = mainWindow.getByRole('grid', {name: 'Juegos'});
  const favoritesFilter = mainWindow.getByRole('button', {name: 'Favoritos', exact: true});
  await expect(games.getByRole('row')).toHaveCount(3);
  await expect(favoritesFilter).toBeHidden();

  const hades = games.getByRole('row', {name: /Hades/});
  await hades.hover();
  await hades.getByRole('button', {name: 'Favorito: Hades'}).click();
  await expect(hades.getByRole('button', {name: 'Favorito: Hades', pressed: true})).toBeVisible();
  await expect(mainWindow.getByRole('heading', {level: 1, name: 'Biblioteca'})).toBeVisible();

  await games.getByRole('row', {name: /Celeste/}).hover();
  await games.getByRole('button', {name: 'Detalles de Celeste'}).click();
  const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});
  await details.getByRole('button', {name: 'Favorito: Celeste'}).click();
  await expect(
    details.getByRole('button', {name: 'Favorito: Celeste', pressed: true}),
  ).toBeVisible();
  await details.getByRole('button', {name: 'Cerrar detalles'}).click();

  await favoritesFilter.click();
  await expect(games.getByRole('row')).toHaveCount(2);
  await mainWindow.getByRole('radio', {name: 'Lista'}).click();
  await expect(games.getByRole('img', {name: 'Favorito'})).toHaveCount(2);
  await application.close();

  const reopenedApplication = await launchEstante(userDataPath, {steamFolderPath});
  const reopenedWindow = await reopenedApplication.firstWindow();
  await reopenedWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await reopenedWindow.getByRole('button', {name: 'Favoritos', exact: true}).click();
  await expect(reopenedWindow.getByRole('grid', {name: 'Juegos'}).getByRole('row')).toHaveCount(2);
  await reopenedApplication.close();
});
