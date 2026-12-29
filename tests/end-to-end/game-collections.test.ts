import {expect, test} from '@playwright/test';
import {createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder} from './steam-folder';

test('groups games in a collection, filters Biblioteca by it and keeps it after a restart', async () => {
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
  const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});

  await games.getByRole('row', {name: /Celeste/}).hover();
  await games.getByRole('button', {name: 'Detalles de Celeste'}).click();
  await details.getByRole('button', {name: 'Nueva colección'}).click();
  const newCollection = mainWindow.getByRole('dialog', {name: 'Nueva colección'});
  await newCollection.getByRole('textbox', {name: 'Nombre'}).fill('Pendientes');
  // The presses after the first one find the dialog closing.
  for (let press = 0; press < 3; press += 1) {
    await mainWindow.keyboard.press('Enter');
  }
  await expect(newCollection).toBeHidden();
  await expect(details.getByRole('button', {name: 'Pendientes', pressed: true})).toHaveCount(1);
  await expect(details.getByRole('button', {name: 'Nueva colección'})).toBeFocused();
  await details.getByRole('button', {name: 'Cerrar detalles'}).click();

  await games.getByRole('row', {name: /Hades/}).hover();
  await games.getByRole('button', {name: 'Detalles de Hades'}).click();
  await details.getByRole('button', {name: 'Pendientes', pressed: false}).click();
  await expect(details.getByRole('button', {name: 'Pendientes', pressed: true})).toBeVisible();
  await details.getByRole('button', {name: 'Cerrar detalles'}).click();

  await mainWindow.getByRole('button', {name: 'Colección: sin filtro'}).click();
  await mainWindow.getByRole('menuitemradio', {name: 'Pendientes'}).click();
  await expect(games.getByRole('row')).toHaveCount(2);
  await mainWindow.getByRole('button', {name: 'Opciones de Pendientes'}).click();
  await mainWindow.getByRole('menuitem', {name: 'Cambiar nombre'}).click();
  const rename = mainWindow.getByRole('dialog', {name: 'Cambiar nombre'});
  await rename.getByRole('textbox', {name: 'Nombre'}).fill('Terminados');
  await rename.getByRole('button', {name: 'Guardar'}).click();
  await expect(mainWindow.getByRole('button', {name: 'Colección: Terminados'})).toBeVisible();
  await application.close();

  const reopenedApplication = await launchEstante(userDataPath, {steamFolderPath});
  const reopenedWindow = await reopenedApplication.firstWindow();
  await reopenedWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  const reopenedGames = reopenedWindow.getByRole('grid', {name: 'Juegos'});
  await reopenedWindow.getByRole('button', {name: 'Colección: sin filtro'}).click();
  await reopenedWindow.getByRole('menuitemradio', {name: 'Terminados'}).click();
  await expect(reopenedGames.getByRole('row')).toHaveCount(2);

  await reopenedWindow.getByRole('button', {name: 'Opciones de Terminados'}).click();
  await reopenedWindow.getByRole('menuitem', {name: 'Eliminar colección'}).click();
  const question = reopenedWindow.getByRole('alertdialog');
  await question.getByRole('button', {name: 'Eliminar'}).click();
  await expect(reopenedGames.getByRole('row')).toHaveCount(3);
  await reopenedApplication.close();
});
