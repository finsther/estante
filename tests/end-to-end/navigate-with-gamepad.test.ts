import {expect, test, type Page} from '@playwright/test';
import {launchEstante} from './launch-estante';
import {createSteamFolder, saveSteamAchievements} from './steam-folder';

const buttonIndexes = {
  accept: 0,
  back: 1,
  erase: 2,
  space: 3,
  caretBack: 4,
  caretForward: 5,
  finish: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
};
type ButtonName = keyof typeof buttonIndexes;

// Runs in the page, where a stand-in takes the place of a real controller.
const connectTestGamepad = `
  const testGamepad = {
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: Array.from({length: 17}, () => ({pressed: false})),
  };
  const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
  window.pressTestButton = async buttonIndex => {
    for (const pressed of [true, false]) {
      testGamepad.buttons[buttonIndex].pressed = pressed;
      await nextFrame();
      await nextFrame();
    }
  };
  navigator.getGamepads = () => [testGamepad, null, null, null];
  window.dispatchEvent(new Event('gamepadconnected'));
`;

async function press(mainWindow: Page, ...buttonNames: ButtonName[]): Promise<void> {
  for (const buttonName of buttonNames) {
    await mainWindow.evaluate(`pressTestButton(${String(buttonIndexes[buttonName])})`);
  }
}

test('moves through Inicio, Biblioteca and Detalles with a controller', async () => {
  const steamFolderPath = await createSteamFolder([
    {appId: '100', name: 'Celeste'},
    {appId: '200', name: 'Hades'},
    {appId: '300', name: 'Hollow Knight'},
  ]);
  for (const appId of ['100', '200', '300']) {
    await saveSteamAchievements(steamFolderPath, appId, [
      {name: 'Primeros pasos', description: 'Sal de la aldea.'},
      {name: 'Coleccionista', description: 'Reúne todos los mapas.'},
    ]);
  }
  const application = await launchEstante(undefined, {steamFolderPath});
  // Stands in for Steam, which the computer running the test may not have.
  await application.evaluate(({app, shell}) => {
    app.getApplicationNameForProtocol = () => 'Steam';
    shell.openExternal = url => {
      Object.assign(globalThis, {openedUrl: url});
      return Promise.resolve();
    };
  });
  const mainWindow = await application.firstWindow();
  const recentGames = mainWindow.getByRole('listbox', {name: 'Juegos recientes'});
  const featuredGame = mainWindow.getByRole('heading', {level: 1});
  const playButton = mainWindow.getByRole('button', {name: 'Jugar', exact: true});
  await expect(recentGames.getByRole('option')).toHaveCount(3);
  await mainWindow.evaluate(`{${connectTestGamepad}}`);

  await test.step('Inicio', async () => {
    await press(mainWindow, 'down');
    await expect(playButton).toBeFocused();
    await expect(playButton).toHaveAttribute('data-focus-visible');
    await press(mainWindow, 'down');
    await expect(recentGames.getByRole('option').first()).toBeFocused();
    await expect(featuredGame).toHaveText('Celeste');
    await press(mainWindow, 'right');
    await expect(featuredGame).not.toHaveText('Celeste');
    await mainWindow.screenshot({path: 'test-results/gamepad-home.png'});
  });

  await test.step('search', async () => {
    await mainWindow.getByRole('button', {name: 'Buscar en tu biblioteca'}).focus();
    await press(mainWindow, 'accept');
    const search = mainWindow.getByRole('dialog', {name: 'Buscar en tu biblioteca'});
    await expect(search.getByRole('combobox')).toBeFocused();
    const keyboard = mainWindow.getByRole('group', {name: 'Teclado en pantalla'});
    await expect(keyboard).toBeVisible();
    await mainWindow.screenshot({path: 'test-results/gamepad-search-keyboard.png'});
    await press(mainWindow, 'finish');
    await expect(keyboard).toBeHidden();
    await press(mainWindow, 'down');
    await expect(search.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
    await press(mainWindow, 'back');
    await expect(search).toBeHidden();
  });

  await test.step('Biblioteca', async () => {
    const libraryLink = mainWindow.getByRole('link', {name: 'Biblioteca', exact: true});
    await mainWindow.getByRole('link', {name: 'Inicio'}).focus();
    await press(mainWindow, 'down');
    await expect(libraryLink).toBeFocused();
    await press(mainWindow, 'accept');
    await expect(mainWindow.getByRole('heading', {level: 1, name: 'Biblioteca'})).toBeVisible();
    await press(mainWindow, 'right');
    const cards = mainWindow.getByRole('grid', {name: 'Juegos'}).getByRole('row');
    await expect(cards.first()).toBeFocused();
    await press(mainWindow, 'right');
    await expect(cards.nth(1)).toBeFocused();
    await mainWindow.screenshot({path: 'test-results/gamepad-library.png'});
    await press(mainWindow, 'left', 'left');
    await expect(libraryLink).toBeFocused();

    const sortButton = mainWindow.getByRole('button', {name: /^Ordenar por/});
    await sortButton.focus();
    await press(mainWindow, 'accept');
    const sortMenu = mainWindow.getByRole('menu');
    await expect(sortMenu).toBeVisible();
    await press(mainWindow, 'down');
    await expect(sortMenu.locator(':focus')).toHaveCount(1);
    await press(mainWindow, 'back');
    await expect(sortMenu).toBeHidden();
    await expect(sortButton).toBeFocused();

    await press(mainWindow, 'back');
    await expect(playButton).toBeFocused();
  });

  await test.step('Biblioteca as a list', async () => {
    await mainWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
    await mainWindow.getByRole('radio', {name: 'Lista'}).click();
    const firstRow = mainWindow.getByRole('row', {name: /Celeste/});
    await firstRow.focus();
    await press(mainWindow, 'down');
    const secondRow = mainWindow.getByRole('row', {name: /Hades/});
    await expect(secondRow).toBeFocused();
    await expect(secondRow).toHaveAttribute('data-focus-visible');
    await mainWindow.screenshot({path: 'test-results/gamepad-library-list.png'});
    await press(mainWindow, 'accept');
    await expect(featuredGame).toHaveText('Hades');
    await expect(playButton).toBeFocused();
  });

  await test.step('Detalles', async () => {
    await press(mainWindow, 'right', 'accept');
    const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});
    await expect(details).toBeVisible();
    await press(mainWindow, 'down');
    await expect(details.locator(':focus')).toHaveCount(1);
    await details.getByRole('option').first().focus();
    await press(mainWindow, 'right');
    await expect(details.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
    const markAsAchieved = details.getByRole('checkbox', {name: 'Conseguido'});
    await markAsAchieved.focus();
    await press(mainWindow, 'accept');
    await expect(markAsAchieved).toBeChecked();
    await mainWindow.screenshot({path: 'test-results/gamepad-details.png'});
    await details.getByRole('button', {name: 'Cerrar'}).focus();
    await expect(mainWindow.getByRole('tooltip')).toBeVisible();
    await press(mainWindow, 'back');
    await expect(details).toBeHidden();
  });

  await test.step('playing', async () => {
    await expect(mainWindow.getByRole('button', {name: 'Detalles'})).toBeFocused();
    await press(mainWindow, 'left', 'accept');
    await expect
      .poll(() => application.evaluate(() => (globalThis as {openedUrl?: string}).openedUrl))
      .toMatch(/^steam:/);
  });

  await application.close();
});

test('uses Ajustes and the forms of a game with a controller', async () => {
  const steamFolderPath = await createSteamFolder([{appId: '100', name: 'Celeste'}]);
  const application = await launchEstante(undefined, {steamFolderPath});
  const mainWindow = await application.firstWindow();
  await expect(mainWindow.getByRole('heading', {level: 1, name: 'Celeste'})).toBeVisible();
  // Stands in for RAWG, which needs a key and a connection.
  await application.evaluate(({ipcMain}) => {
    ipcMain.removeHandler('metadata.searchGames');
    ipcMain.handle('metadata.searchGames', () => ({
      ok: true,
      value: [
        {providerGameId: '1', name: 'Celeste', releaseYear: 2018, genres: ['Platformer']},
        {providerGameId: '2', name: 'Celeste Classic', releaseYear: 2015, genres: ['Indie']},
      ],
    }));
  });
  await mainWindow.evaluate(`{${connectTestGamepad}}`);

  await test.step('Ajustes', async () => {
    await mainWindow.getByRole('link', {name: 'Ajustes'}).focus();
    await press(mainWindow, 'accept');
    const keepRunningInTray = mainWindow.getByRole('switch', {
      name: 'Seguir en la bandeja al cerrar',
    });
    const registerOnTwitch = mainWindow.getByRole('button', {name: 'Registrar en Twitch'});
    const language = mainWindow.getByRole('button', {name: /^Idioma:/});
    await mainWindow.getByRole('button', {name: 'Añadir carpeta'}).focus();
    await press(mainWindow, 'down');
    await expect(mainWindow.getByRole('button', {name: 'Buscar juegos de Steam'})).toBeFocused();
    await registerOnTwitch.focus();
    await press(mainWindow, 'down');
    await expect(language).toBeFocused();
    await press(mainWindow, 'down');
    await expect(keepRunningInTray).toBeFocused();
    await expect(keepRunningInTray).toBeChecked();
    await press(mainWindow, 'accept');
    await expect(keepRunningInTray).not.toBeChecked();
    await expect(mainWindow.getByRole('heading', {level: 1, name: 'Ajustes'})).toBeInViewport();
    await mainWindow.screenshot({path: 'test-results/gamepad-settings.png'});
    await press(mainWindow, 'right');
    await expect(keepRunningInTray).toBeFocused();
    await press(mainWindow, 'up', 'up');
    await expect(registerOnTwitch).toBeFocused();
    await press(mainWindow, 'back');
    await expect(mainWindow.getByRole('button', {name: 'Jugar', exact: true})).toBeFocused();
  });

  const details = mainWindow.getByRole('dialog', {name: 'Detalles del juego'});
  await press(mainWindow, 'right', 'accept');
  await expect(details).toBeVisible();

  await test.step('Buscar de nuevo', async () => {
    await details.getByRole('button', {name: 'Más acciones'}).focus();
    await press(mainWindow, 'accept');
    await expect(mainWindow.getByRole('menuitem', {name: 'Buscar de nuevo en RAWG'})).toBeFocused();
    await press(mainWindow, 'accept');
    const searchAgain = mainWindow.getByRole('dialog', {name: 'Buscar de nuevo en RAWG'});
    const gameName = searchAgain.getByRole('searchbox');
    const secondCandidate = searchAgain.getByRole('radio', {name: /Celeste Classic/});
    await expect(secondCandidate).toBeVisible();
    await expect(gameName).toBeFocused();
    await press(mainWindow, 'down', 'down', 'accept');
    await expect(secondCandidate).toBeFocused();
    await expect(secondCandidate).toBeChecked();
    await mainWindow.screenshot({path: 'test-results/gamepad-search-again.png'});
    await press(mainWindow, 'up', 'up');
    await expect(gameName).toBeFocused();
    await press(mainWindow, 'back');
    await expect(searchAgain).toBeHidden();
    await expect(details).toBeVisible();
  });

  await test.step('Editar', async () => {
    await details.getByRole('button', {name: 'Editar'}).focus();
    await press(mainWindow, 'accept');
    const editor = mainWindow.getByRole('dialog', {name: 'Editar detalles'});
    await expect(editor.getByRole('textbox', {name: 'Nombre'})).toBeFocused();
    await press(mainWindow, 'down');
    const genre = editor.locator('button:focus');
    await expect(genre).toHaveAttribute('aria-pressed', 'false');
    await press(mainWindow, 'accept');
    await expect(genre).toHaveAttribute('aria-pressed', 'true');
    await mainWindow.screenshot({path: 'test-results/gamepad-editor.png'});
    await press(mainWindow, 'up', 'up');
    await expect(editor.getByRole('button', {name: 'Guardar'})).toBeFocused();
    await press(mainWindow, 'accept');
    await expect(mainWindow.getByText('Cambios guardados.')).toBeVisible();
  });

  await application.close();
});

test('writes with the on-screen keyboard', async () => {
  const steamFolderPath = await createSteamFolder([
    {appId: '100', name: 'Celeste'},
    {appId: '200', name: 'Hades'},
  ]);
  const application = await launchEstante(undefined, {steamFolderPath});
  const mainWindow = await application.firstWindow();
  await expect(mainWindow.getByRole('option')).toHaveCount(2);
  await mainWindow.evaluate(`{${connectTestGamepad}}`);
  const keyboard = mainWindow.getByRole('group', {name: 'Teclado en pantalla'});

  await test.step('Biblioteca', async () => {
    await mainWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
    const search = mainWindow.getByRole('searchbox', {name: 'Buscar en la biblioteca'});
    await search.focus();
    await press(mainWindow, 'accept');
    await expect(keyboard).toBeVisible();
    await expect(search).toBeFocused();
    // From the g in the middle: h, a.
    await press(mainWindow, 'right', 'accept');
    await press(mainWindow, 'left', 'left', 'left', 'left', 'left', 'accept');
    await expect(search).toHaveValue('ha');
    await expect(mainWindow.getByRole('row', {name: /Hades/})).toBeVisible();
    await expect(mainWindow.getByRole('row', {name: /Celeste/})).toBeHidden();
    await mainWindow.screenshot({path: 'test-results/gamepad-library-keyboard.png'});

    await press(mainWindow, 'caretBack', 'erase', 'space', 'caretForward', 'erase');
    await expect(search).toHaveValue(' ');
    await keyboard.getByRole('button', {name: 'ñ'}).click();
    await expect(search).toHaveValue(' ñ');
    await expect(search).toBeFocused();
    await press(mainWindow, 'erase', 'erase', 'back');
    await expect(keyboard).toBeHidden();
    await expect(search).toHaveValue('');
    await expect(mainWindow.getByRole('heading', {level: 1, name: 'Biblioteca'})).toBeVisible();
  });

  await test.step('Editar', async () => {
    await mainWindow.getByRole('row', {name: /Hades/}).hover();
    await mainWindow.getByRole('button', {name: 'Detalles de Hades'}).click();
    await mainWindow.getByRole('button', {name: 'Editar'}).click();
    const editor = mainWindow.getByRole('dialog', {name: 'Editar detalles'});
    const description = editor.getByRole('textbox', {name: 'Descripción'});
    await description.focus();
    await press(mainWindow, 'accept');
    await expect(keyboard).toBeVisible();
    await expect(editor).toBeVisible();
    await keyboard.getByRole('button', {name: 'Mayúsculas'}).click();
    await keyboard.getByRole('button', {name: 'É', exact: true}).click();
    await keyboard.getByRole('button', {name: 'Nueva línea'}).click();
    await keyboard.getByRole('button', {name: 'Ver símbolos'}).click();
    await keyboard.getByRole('button', {name: '™'}).click();
    await expect(description).toHaveValue('É\n™');
    await expect(description).toBeInViewport();
    await mainWindow.screenshot({path: 'test-results/gamepad-editor-keyboard.png'});

    await mainWindow.keyboard.press('a');
    await expect(keyboard).toBeHidden();
    await expect(description).toHaveValue('É\n™a');
  });

  await application.close();
});
