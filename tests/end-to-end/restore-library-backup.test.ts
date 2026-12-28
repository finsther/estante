import {expect, test} from '@playwright/test';
import {mkdir, mkdtemp, readdir, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {
  choosePathInNextDialog,
  choosePathInNextSaveDialog,
  createUserDataFolder,
  launchEstante,
} from './launch-estante';
import {createSteamFolder} from './steam-folder';

test('takes a library, its images and its language to another computer', async () => {
  const workFolderPath = await mkdtemp(join(tmpdir(), 'estante-backup-'));
  const gameFolderPath = join(workFolderPath, 'Celeste');
  await mkdir(gameFolderPath);
  const executablePath = join(gameFolderPath, 'Celeste.exe');
  await writeFile(executablePath, '');
  const backupPath = join(workFolderPath, 'Estante 2026-12-28.estante');

  await test.step('save on the first computer', async () => {
    const application = await launchEstante();
    const mainWindow = await application.firstWindow();
    await choosePathInNextDialog(application, executablePath);
    await mainWindow.getByRole('button', {name: 'Añadir un ejecutable'}).click();
    await mainWindow.getByRole('button', {name: 'Detalles', exact: true}).click();
    await choosePathInNextDialog(application, join(process.cwd(), 'build/icon.png'));
    await mainWindow
      .getByRole('region', {name: 'Imágenes'})
      .getByRole('button', {name: 'Añadir carátula'})
      .click();
    await expect(mainWindow.getByText('Se guardó la carátula de Celeste.')).toBeVisible();
    await mainWindow.getByRole('button', {name: 'Cerrar detalles'}).click();

    await mainWindow.getByRole('link', {name: 'Ajustes'}).click();
    await mainWindow.getByRole('button', {name: 'Idioma: El de Windows'}).click();
    await mainWindow.getByRole('menuitemradio', {name: 'English'}).click();
    await choosePathInNextSaveDialog(application, backupPath);
    await mainWindow.getByRole('button', {name: 'Save backup'}).click();
    await expect(mainWindow.getByText('The backup of your library was saved.')).toBeVisible();
    await application.close();
    expect(await readdir(workFolderPath)).toEqual(['Celeste', 'Estante 2026-12-28.estante']);
  });

  await test.step('restore on another one', async () => {
    const userDataPath = await createUserDataFolder();
    const steamFolderPath = await createSteamFolder([{appId: '200', name: 'Hades'}]);
    const application = await launchEstante(userDataPath, {steamFolderPath});
    const mainWindow = await application.firstWindow();
    await expect(mainWindow.getByRole('heading', {level: 1, name: 'Hades'})).toBeVisible();
    await mainWindow.getByRole('link', {name: 'Ajustes'}).click();

    await choosePathInNextDialog(application, executablePath);
    const restoreButton = mainWindow.getByRole('button', {name: 'Restaurar copia'});
    await restoreButton.click();
    await expect(mainWindow.getByText(/^Ese archivo no es una copia de Estante/)).toBeVisible();

    await choosePathInNextDialog(application, backupPath);
    await restoreButton.click();
    const confirmation = mainWindow.getByRole('alertdialog', {name: '¿Restaurar esta copia?'});
    await expect(confirmation.getByText(/con 1 juego\.$/)).toBeVisible();
    await mainWindow.screenshot({
      path: 'test-results/restore-backup.png',
      animations: 'disabled',
    });
    await confirmation.getByRole('button', {name: 'Restaurar'}).click();

    await expect(mainWindow.getByRole('heading', {level: 1, name: 'Settings'})).toBeVisible();
    await mainWindow.getByRole('link', {name: 'Library', exact: true}).click();
    const games = mainWindow.getByRole('grid', {name: 'Games'});
    await expect(games.getByRole('row')).toHaveCount(2);
    await expect(games.getByRole('row', {name: /Celeste/})).toBeVisible();
    await expect(games.getByRole('row', {name: /Hades/})).toBeVisible();
    await expect(
      games.locator('img[src^="estante-image://saved/cover-"]').first(),
    ).toHaveJSProperty('naturalWidth', 512);
    await mainWindow.screenshot({
      path: 'test-results/restored-library.png',
      animations: 'disabled',
    });
    await application.close();
    expect(await readdir(userDataPath)).toContain('replaced-library.estante');
  });
});
