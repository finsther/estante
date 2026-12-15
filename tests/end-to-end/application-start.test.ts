import {_electron as electron, expect, test} from '@playwright/test';

test('opens the main window with the application name and version', async () => {
  const application = await electron.launch({args: ['.']});
  const mainWindow = await application.firstWindow();

  await expect(mainWindow.getByRole('heading', {name: 'Estante'})).toBeVisible();
  await expect(mainWindow.getByText('Versión 0.1.0')).toBeVisible();
  await mainWindow.screenshot({path: 'test-results/main-window.png'});

  await application.close();
});
