import {expect, test} from '@playwright/test';
import {createUserDataFolder, launchEstante} from './launch-estante';
import {createSteamFolder, saveSteamAchievements} from './steam-folder';

const firstSteps = {name: 'Primeros pasos', description: 'Sal de la aldea.'};
const otherAchievements = [
  {name: 'Coleccionista', description: 'Reúne todos los mapas.'},
  {name: 'Sin daño', description: 'Vence a un jefe sin recibir daño.'},
  {name: 'Explorador', description: 'Visita todas las regiones.'},
  {name: 'Veloz', description: 'Termina el juego en menos de cinco horas.'},
  {name: 'Artesano', description: 'Mejora el aguijón al máximo.'},
  {name: 'El final', description: 'Descubre qué había debajo.', isHidden: true},
];

test('shows what Steam unlocked and keeps the marks of the user, offline', async () => {
  const userDataPath = await createUserDataFolder();
  const steamFolderPath = await createSteamFolder([{appId: '100', name: 'Hollow Knight'}]);
  await saveSteamAchievements(steamFolderPath, '100', [
    {...firstSteps, unlockedAt: new Date('2025-03-04T18:00:00Z')},
    ...otherAchievements,
  ]);

  const firstRun = await launchEstante(userDataPath, steamFolderPath);
  const firstWindow = await firstRun.firstWindow();
  await firstWindow.getByRole('button', {name: 'Detalles'}).click();
  const achievements = firstWindow.getByRole('region', {name: 'Logros'});
  await expect(achievements.getByText('1 de 7 · 14%')).toBeVisible();
  await expect(achievements.getByText('Desbloqueado en Steam el 4 mar 2025')).toBeVisible();
  await achievements.getByRole('checkbox', {name: /^Coleccionista/}).press('Space');
  await expect(achievements.getByText('2 de 7 · 28%')).toBeVisible();
  await expect(achievements.getByText(/Marcado por ti el/)).toBeVisible();
  await achievements.scrollIntoViewIfNeeded();
  await firstWindow.screenshot({
    path: 'test-results/achievements.png',
    animations: 'disabled',
  });
  await achievements.getByRole('button', {name: 'Mostrar 1 logro oculto'}).click();
  await expect(achievements.getByText('Descubre qué había debajo.')).toBeVisible();
  await achievements.getByRole('button', {name: 'Volver a ocultar'}).scrollIntoViewIfNeeded();
  await firstWindow.screenshot({
    path: 'test-results/achievements-all.png',
    animations: 'disabled',
  });
  await firstRun.close();

  const secondRun = await launchEstante(userDataPath, steamFolderPath);
  const secondWindow = await secondRun.firstWindow();
  await expect(secondWindow.getByRole('listbox', {name: 'Juegos recientes'})).toBeVisible();
  await secondWindow.screenshot({
    path: 'test-results/achievements-home.png',
    animations: 'disabled',
  });
  await saveSteamAchievements(steamFolderPath, '100', [
    {...firstSteps, unlockedAt: new Date('2025-03-04T18:00:00Z')},
    ...otherAchievements.map(achievement =>
      achievement.name === 'Veloz'
        ? {...achievement, unlockedAt: new Date('2026-12-21T18:00:00Z')}
        : achievement,
    ),
  ]);
  await secondWindow.getByRole('button', {name: 'Detalles'}).click();
  await expect(secondWindow.getByText('3 de 7 · 42%')).toBeVisible();
  await expect(secondWindow.getByText('Desbloqueado en Steam el 21 dic 2026')).toBeVisible();
  await secondRun.close();
});
