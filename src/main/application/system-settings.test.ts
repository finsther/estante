import {describe, expect, it} from 'vitest';
import type {LoginItem} from '../ports/login-item';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {changeSystemSettings, readInterfaceLanguage, readSystemSettings} from './system-settings';

class FakeLoginItem implements LoginItem {
  openAtLogin = false;

  constructor(private readonly available: boolean) {}

  isAvailable(): boolean {
    return this.available;
  }

  isOpenAtLogin(): boolean {
    return this.openAtLogin;
  }

  setOpenAtLogin(openAtLogin: boolean): void {
    this.openAtLogin = openAtLogin;
  }
}

async function createDependencies(loginItemAvailable = true) {
  const {settings} = await createInMemoryLibrary();
  return {settings, loginItem: new FakeLoginItem(loginItemAvailable)};
}

describe('system settings', () => {
  it('keeps Estante running in the tray until told otherwise', async () => {
    const dependencies = await createDependencies();

    expect(readSystemSettings(dependencies)).toEqual({
      language: 'system',
      keepRunningInTray: true,
      openAtLogin: false,
      canOpenAtLogin: true,
    });
  });

  it('remembers each change and leaves the other setting as it was', async () => {
    const dependencies = await createDependencies();

    changeSystemSettings(dependencies, {keepRunningInTray: false});
    const settings = changeSystemSettings(dependencies, {openAtLogin: true});

    expect(settings).toEqual({
      language: 'system',
      keepRunningInTray: false,
      openAtLogin: true,
      canOpenAtLogin: true,
    });
    expect(readSystemSettings(dependencies).keepRunningInTray).toBe(false);
  });

  it('does not touch opening at login where it cannot be set', async () => {
    const dependencies = await createDependencies(false);
    dependencies.loginItem.openAtLogin = true;

    const settings = changeSystemSettings(dependencies, {openAtLogin: false});

    expect(dependencies.loginItem.openAtLogin).toBe(true);
    expect(settings).toEqual({
      language: 'system',
      keepRunningInTray: true,
      openAtLogin: false,
      canOpenAtLogin: false,
    });
  });

  it('speaks the language of the system until the user chooses one', async () => {
    const dependencies = await createDependencies();
    const {settings} = dependencies;

    expect(readInterfaceLanguage(settings, ['es-ES'])).toBe('es-MX');
    changeSystemSettings(dependencies, {language: 'en-US'});
    expect(readInterfaceLanguage(settings, ['es-ES'])).toBe('en-US');
    changeSystemSettings(dependencies, {language: 'system'});
    expect(readInterfaceLanguage(settings, ['es-ES'])).toBe('es-MX');
  });

  it('falls back to the default when a saved value no longer fits', async () => {
    const dependencies = await createDependencies();
    dependencies.settings.save('keepRunningInTray', 'yes');

    expect(readSystemSettings(dependencies).keepRunningInTray).toBe(true);
  });
});
