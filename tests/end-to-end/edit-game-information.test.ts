import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {choosePathInNextDialog, createUserDataFolder, launchEstante} from './launch-estante';

test('edits the information of a game, keeps it after a restart and restores the original', async () => {
  const gameFolderPath = join(await mkdtemp(join(tmpdir(), 'estante-games-')), 'celeste-v1.4');
  await mkdir(gameFolderPath);
  const executablePath = join(gameFolderPath, 'Celeste.exe');
  await writeFile(executablePath, '');
  const userDataPath = await createUserDataFolder();

  const application = await launchEstante(userDataPath);
  const mainWindow = await application.firstWindow();
  await choosePathInNextDialog(application, executablePath);
  await mainWindow.getByRole('button', {name: 'Añadir un ejecutable'}).click();
  await mainWindow.getByRole('button', {name: 'Detalles', exact: true}).click();
  await mainWindow.getByRole('button', {name: 'Editar', exact: true}).click();
  await mainWindow.getByRole('textbox', {name: 'Nombre'}).fill('Celeste');
  await mainWindow.getByRole('button', {name: 'Plataformas'}).click();
  await mainWindow.getByRole('button', {name: 'Indie'}).click();
  await mainWindow.getByRole('textbox', {name: 'Lanzamiento'}).fill('2018');
  await mainWindow.getByRole('textbox', {name: 'Desarrollo'}).fill('Maddy Makes Games');
  await mainWindow
    .getByRole('textbox', {name: 'Descripción'})
    .fill('Ayuda a Madeline a llegar a la cima de la montaña Celeste.');
  await mainWindow.screenshot({path: 'test-results/game-editor.png', animations: 'disabled'});
  await mainWindow.getByRole('button', {name: 'Guardar'}).click();

  const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});
  await expect(details.getByRole('heading', {name: 'Celeste', exact: true})).toBeVisible();
  await expect(details.getByText('Editado por ti')).toBeVisible();
  await expect(details.getByText('Plataformas e Indie')).toBeVisible();
  await expect(details.getByRole('button', {name: 'Mostrar más'})).toBeHidden();
  await mainWindow.screenshot({path: 'test-results/game-edited.png', animations: 'disabled'});
  await application.close();

  const reopenedApplication = await launchEstante(userDataPath);
  const reopenedWindow = await reopenedApplication.firstWindow();
  await expect(reopenedWindow.getByRole('heading', {level: 1, name: 'Celeste'})).toBeVisible();
  await expect(reopenedWindow.getByText('Plataformas · Indie · 2018')).toBeVisible();
  await reopenedWindow.screenshot({path: 'test-results/home-edited.png', animations: 'disabled'});
  await reopenedWindow.getByRole('button', {name: 'Detalles', exact: true}).click();
  await reopenedWindow.getByRole('button', {name: 'Editar', exact: true}).click();
  await reopenedWindow.getByRole('button', {name: 'Restaurar datos originales'}).click();
  await reopenedWindow.getByRole('button', {name: 'Guardar'}).click();
  await expect(reopenedWindow.getByRole('heading', {level: 3, name: 'celeste-v1.4'})).toBeVisible();
  await expect(reopenedWindow.getByText('Editado por ti')).toBeHidden();
  await reopenedApplication.close();
});
