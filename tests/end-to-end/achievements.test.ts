import {expect, test, type ElectronApplication, type Locator, type Page} from '@playwright/test';
import Database from 'better-sqlite3';
import {join} from 'node:path';
import {createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder, saveSteamAchievements} from './steam-folder';

const firstSteps = {name: 'Primeros pasos', description: 'Sal de la aldea.'};
const otherAchievements = [
  {name: 'Coleccionista', description: 'Reúne todos los mapas.'},
  {name: 'Sin daño', description: 'Vence a un jefe sin recibir daño.'},
  {name: 'Explorador', description: 'Visita todas las regiones.'},
  {name: 'Veloz', description: 'Termina el juego en menos de cinco horas.'},
  {name: 'El final', description: 'Descubre qué había debajo.', isHidden: true},
  {name: 'Traición', description: 'Elige al hermano menor.', isHidden: true},
];

async function openAchievements(mainWindow: Page): Promise<Locator> {
  await mainWindow.getByRole('button', {name: 'Detalles'}).click();
  return mainWindow.getByRole('region', {name: 'Logros'});
}

async function takeScreenshot(
  application: ElectronApplication,
  achievements: Locator,
  name: string,
  width: number,
): Promise<void> {
  // Narrower than the smallest window, as the content gets when Windows enlarges it.
  await application.evaluate((electron, windowWidth) => {
    const [applicationWindow] = electron.BrowserWindow.getAllWindows();
    applicationWindow?.setMinimumSize(0, 0);
    applicationWindow?.setContentSize(windowWidth, 860);
  }, width);
  const mainWindow = achievements.page();
  await expect.poll(() => mainWindow.evaluate('window.innerWidth')).toBe(width);
  await achievements.getByText('Pendiente', {exact: true}).scrollIntoViewIfNeeded();
  await mainWindow.screenshot({path: `test-results/${name}.png`, animations: 'disabled'});
}

// Stands in for the percentages Steam answers, so the test needs no network.
function savePlayerPercentages(
  userDataPath: string,
  percentages: Readonly<Record<string, number>>,
): void {
  const database = new Database(join(userDataPath, 'estante.db'));
  const statement = database.prepare(
    'UPDATE achievements SET player_percentage = ? WHERE name = ?',
  );
  for (const [name, percentage] of Object.entries(percentages)) {
    statement.run(percentage, name);
  }
  database.close();
}

test('shows what Steam unlocked and keeps the marks of the user, offline', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([{appId: '100', name: 'Hollow Knight'}]);
  await saveSteamAchievements(steamFolderPath, '100', [
    {...firstSteps, unlockedAt: new Date('2025-03-04T18:00:00Z')},
    ...otherAchievements,
  ]);

  const firstRun = await launchEstante(userDataPath, {steamFolderPath});
  const achievements = await openAchievements(await firstRun.firstWindow());
  const progress = achievements.getByRole('progressbar', {name: 'Progreso'});
  await expect(progress).toHaveAttribute('aria-valuetext', '1 de 7 · 14%');
  await achievements.getByRole('option', {name: 'Primeros pasos, conseguido'}).click();
  await expect(achievements.getByText('Desbloqueado en Steam el 4 mar 2025')).toBeVisible();
  await expect(achievements.getByRole('checkbox')).toHaveCount(0);

  await achievements.getByRole('option', {name: 'Coleccionista'}).click();
  await achievements.getByRole('checkbox', {name: 'Conseguido'}).press('Space');
  await expect(progress).toHaveAttribute('aria-valuetext', '2 de 7 · 28%');
  await expect(achievements.getByText(/Marcado por ti el/)).toBeVisible();
  await firstRun.close();

  await saveSteamAchievements(steamFolderPath, '100', [
    {...firstSteps, unlockedAt: new Date('2025-03-04T18:00:00Z')},
    ...otherAchievements.map(achievement =>
      achievement.name === 'Veloz'
        ? {...achievement, unlockedAt: new Date('2026-12-21T18:00:00Z')}
        : achievement,
    ),
  ]);
  const secondRun = await launchEstante(userDataPath, {steamFolderPath});
  const secondWindow = await secondRun.firstWindow();
  await expect(secondWindow.getByRole('listbox', {name: 'Juegos recientes'})).toBeVisible();
  await secondWindow.screenshot({
    path: 'test-results/achievements-home.png',
    animations: 'disabled',
  });
  const achievementsLater = await openAchievements(secondWindow);
  await expect(achievementsLater.getByRole('progressbar')).toHaveAttribute(
    'aria-valuetext',
    '3 de 7 · 42%',
  );
  await achievementsLater.getByRole('option', {name: 'Veloz, conseguido'}).click();
  await expect(achievementsLater.getByText('Desbloqueado en Steam el 21 dic 2026')).toBeVisible();
  await secondRun.close();
});

test('reveals hidden achievements one by one, remembers it and shows the rare ones', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([{appId: '100', name: 'Hollow Knight'}]);
  await saveSteamAchievements(steamFolderPath, '100', [
    {...firstSteps, unlockedAt: new Date('2025-03-04T18:00:00Z')},
    ...otherAchievements,
  ]);
  const firstRun = await launchEstante(userDataPath, {steamFolderPath});
  await expect(
    (await openAchievements(await firstRun.firstWindow())).getByRole('option'),
  ).toHaveCount(7);
  await firstRun.close();
  savePlayerPercentages(userDataPath, {
    'Primeros pasos': 4.7,
    Coleccionista: 46.5,
    'El final': 7.9,
  });

  const secondRun = await launchEstante(userDataPath, {steamFolderPath});
  const secondWindow = await secondRun.firstWindow();
  const achievements = await openAchievements(secondWindow);
  await achievements.getByRole('option', {name: 'Primeros pasos, conseguido, raro'}).click();
  await expect(achievements.getByText('Raro: lo tiene el 4.7% de los jugadores')).toBeVisible();
  await takeScreenshot(secondRun, achievements, 'achievements', 1280);

  await achievements.getByRole('radio', {name: 'Ocultos 2'}).click();
  const concealed = achievements.getByRole('option', {name: 'Logro oculto', exact: true});
  await expect(concealed).toHaveCount(2);
  await expect(secondWindow.getByText(/El final|Traición/)).toHaveCount(0);
  await takeScreenshot(secondRun, achievements, 'achievements-hidden-narrow', 900);

  await achievements.getByRole('button', {name: 'Revelar este logro'}).press('Enter');
  const revealed = achievements.getByRole('group', {name: 'El final'});
  await expect(revealed).toBeFocused();
  await expect(revealed.getByText('Raro: lo tiene el 7.9% de los jugadores')).toBeVisible();
  await expect(concealed).toHaveCount(1);
  await expect(secondWindow.getByText('Traición')).toHaveCount(0);
  await takeScreenshot(secondRun, achievements, 'achievements-revealed-narrow', 900);
  await secondRun.close();

  const thirdRun = await launchEstante(userDataPath, {steamFolderPath});
  const achievementsLater = await openAchievements(await thirdRun.firstWindow());
  await achievementsLater.getByRole('option', {name: 'El final, raro'}).click();
  await expect(achievementsLater.getByText('Descubre qué había debajo.')).toBeVisible();
  await expect(achievementsLater.getByRole('option', {name: 'Logro oculto'})).toHaveCount(1);

  await achievementsLater.getByRole('button', {name: 'Volver a ocultar'}).click();
  await expect(achievementsLater.getByRole('option', {name: 'Logro oculto'})).toHaveCount(2);
  await thirdRun.close();
});
