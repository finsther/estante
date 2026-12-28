import {expect, test} from '@playwright/test';
import Database from 'better-sqlite3';
import {join} from 'node:path';
import {createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder} from './steam-folder';

const daysPerWeek = 7;

// Whatever day the test runs, last week is over and has a Tuesday and a Thursday.
function lastWeek(dayAfterMonday: number, hour: number, minute = 0): Date {
  const now = new Date();
  const daysSinceMonday = (now.getDay() + daysPerWeek - 1) % daysPerWeek;
  const day = now.getDate() - daysSinceMonday - daysPerWeek + dayAfterMonday;
  return new Date(now.getFullYear(), now.getMonth(), day, hour, minute);
}

interface SavedSession {
  readonly gameName: string;
  readonly startedAt: Date;
  readonly endedAt: Date;
}

function savePlaySessions(userDataPath: string, sessions: readonly SavedSession[]): void {
  const database = new Database(join(userDataPath, 'estante.db'));
  const insertSession = database.prepare(
    `INSERT INTO play_sessions (game_id, started_at, ended_at)
     SELECT id, ?, ? FROM games WHERE store_name = ?`,
  );
  for (const {gameName, startedAt, endedAt} of sessions) {
    insertSession.run(startedAt.getTime(), endedAt.getTime(), gameName);
  }
  database.close();
}

test('shows how much was played last week, day by day and game by game', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([
    {appId: '100', name: 'Celeste'},
    {appId: '200', name: 'Hades'},
  ]);
  const firstRun = await launchEstante(userDataPath, {steamFolderPath});
  const firstWindow = await firstRun.firstWindow();
  await firstWindow.getByRole('link', {name: 'Biblioteca', exact: true}).click();
  await expect(firstWindow.getByRole('grid', {name: 'Juegos'}).getByRole('row')).toHaveCount(2);
  await firstWindow.getByRole('link', {name: 'Estadísticas'}).click();
  await expect(
    firstWindow.getByRole('heading', {name: 'Aún no hay nada que contar'}),
  ).toBeVisible();
  await firstRun.close();

  savePlaySessions(userDataPath, [
    {gameName: 'Celeste', startedAt: lastWeek(1, 18), endedAt: lastWeek(1, 19, 30)},
    // Crosses midnight, so half an hour belongs to Friday.
    {gameName: 'Hades', startedAt: lastWeek(3, 21), endedAt: lastWeek(4, 0, 30)},
  ]);

  const application = await launchEstante(userDataPath, {steamFolderPath});
  const mainWindow = await application.firstWindow();
  await mainWindow.getByRole('link', {name: 'Estadísticas'}).click();
  await expect(mainWindow.getByText('Esta semana no abriste ningún juego')).toBeVisible();
  await mainWindow.getByRole('button', {name: 'Semana anterior'}).click();

  const playtime = mainWindow.getByRole('region', {name: 'Tiempo jugado'});
  const ranking = mainWindow.getByRole('region', {name: 'Más jugados'}).getByRole('listitem');
  await expect(playtime.getByText('5 h', {exact: true})).toHaveCount(2);
  await expect(playtime.getByText('3 de 7')).toBeVisible();
  await expect(ranking).toHaveCount(2);
  await expect(ranking.first()).toContainText('Hades');
  await mainWindow.screenshot({path: 'test-results/statistics.png', animations: 'disabled'});

  await playtime.getByRole('button', {name: /^Martes/}).click();
  await expect(playtime.getByText('30% de la semana')).toBeVisible();
  await expect(ranking).toHaveCount(1);
  await expect(ranking.first()).toContainText('Celeste');
  await mainWindow.getByRole('button', {name: 'Ver toda la semana'}).click();
  await expect(ranking).toHaveCount(2);

  await ranking.first().getByRole('button').click();
  await expect(mainWindow.getByRole('dialog', {name: 'Detalles del juego'})).toBeVisible();
  await application.close();
});
