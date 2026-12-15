import {expect, test} from '@playwright/test';
import {launchEstante} from './launch-estante';

test('opens the main window with the application name and version', async () => {
  const application = await launchEstante();
  const mainWindow = await application.firstWindow();

  await expect(mainWindow.getByRole('heading', {name: 'Estante'})).toBeVisible();
  await expect(mainWindow.getByText('Versión 0.1.0')).toBeVisible();

  await application.close();
});
