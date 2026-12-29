import {expect, test} from '@playwright/test';
import {launchEstante} from './launch-estante';

test('opens on Inicio and moves between the navigation rail destinations', async () => {
  const application = await launchEstante();
  const mainWindow = await application.firstWindow();
  const navigationRail = mainWindow.getByRole('navigation', {name: 'Navegación principal'});

  await expect(mainWindow.getByRole('heading', {name: 'Empieza tu biblioteca'})).toBeVisible();
  await expect(navigationRail.getByRole('link', {name: 'Inicio'})).toHaveAttribute(
    'aria-current',
    'page',
  );
  await mainWindow.screenshot({path: 'test-results/home-welcome.png'});

  await navigationRail.getByRole('link', {name: 'Ajustes'}).click();
  await expect(mainWindow.getByRole('heading', {name: 'Ajustes'})).toBeVisible();
  await expect(mainWindow.getByText('Versión 0.10.0')).toBeVisible();

  await navigationRail.getByRole('link', {name: 'Biblioteca'}).click();
  await expect(mainWindow.getByRole('heading', {name: 'Biblioteca', exact: true})).toBeVisible();
  await expect(mainWindow.getByRole('heading', {name: 'Tu biblioteca está vacía'})).toBeVisible();

  await application.close();
});
