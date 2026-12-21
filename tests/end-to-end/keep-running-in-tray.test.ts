import {expect, test} from '@playwright/test';
import {launchEstante} from './launch-estante';

test('keeps running in the tray when its window closes, until told otherwise', async () => {
  const application = await launchEstante();
  const mainWindow = await application.firstWindow();
  const navigationRail = mainWindow.getByRole('navigation', {name: 'Navegación principal'});
  const isMainWindowVisible = (): Promise<boolean | undefined> =>
    application.evaluate(electronModule =>
      electronModule.BrowserWindow.getAllWindows()[0]?.isVisible(),
    );
  const closeMainWindow = (): Promise<void> =>
    application.evaluate(electronModule => {
      electronModule.BrowserWindow.getAllWindows()[0]?.close();
    });
  await expect(mainWindow.getByRole('heading', {name: 'Empieza tu biblioteca'})).toBeVisible();

  await closeMainWindow();
  await expect.poll(isMainWindowVisible).toBe(false);

  // Opening Estante again while it runs brings the same window back.
  await application.evaluate(({app}) => app.emit('second-instance'));
  await expect.poll(isMainWindowVisible).toBe(true);

  await navigationRail.getByRole('link', {name: 'Ajustes'}).click();
  const systemCard = mainWindow.getByRole('region', {name: 'Sistema'});
  await systemCard.getByText('Seguir en la bandeja al cerrar').click();
  await expect(
    systemCard.getByRole('switch', {name: 'Seguir en la bandeja al cerrar'}),
  ).not.toBeChecked();
  await expect(systemCard.getByRole('switch', {name: 'Iniciar con Windows'})).toBeDisabled();
  await systemCard.screenshot({path: 'test-results/settings-system.png'});

  await closeMainWindow();
  await expect
    .poll(() =>
      application.evaluate(electronModule => electronModule.BrowserWindow.getAllWindows().length),
    )
    .toBe(0);

  await application.close();
});
