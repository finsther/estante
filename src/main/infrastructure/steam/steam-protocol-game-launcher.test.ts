import {beforeEach, describe, expect, it, vi} from 'vitest';
import {SteamProtocolGameLauncher} from './steam-protocol-game-launcher';

const openExternal = vi.hoisted(() => vi.fn<(url: string) => Promise<void>>());
const getApplicationNameForProtocol = vi.hoisted(() => vi.fn<(url: string) => string>());
vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));
vi.mock('electron', () => ({shell: {openExternal}, app: {getApplicationNameForProtocol}}));

function launch(appId: string) {
  return new SteamProtocolGameLauncher().launch({
    store: 'steam',
    storeGameId: appId,
    gameFolderPath: 'D:\\SteamLibrary\\steamapps\\common\\Hollow Knight',
  });
}

const launchFailed = {ok: false, error: {code: 'launchFailed'}};

describe('SteamProtocolGameLauncher', () => {
  beforeEach(() => {
    openExternal.mockReset().mockResolvedValue();
    getApplicationNameForProtocol.mockReset().mockReturnValue('Steam');
  });

  it('asks Steam to run the game', async () => {
    await expect(launch('367520')).resolves.toEqual({ok: true, value: undefined});
    expect(openExternal).toHaveBeenCalledWith('steam://rungameid/367520');
  });

  it.each(['', '0', '-1', '1.5', '367520/../../open/console', '367520 -applaunch', '4294967296'])(
    'refuses the app id "%s"',
    async appId => {
      await expect(launch(appId)).resolves.toEqual(launchFailed);
      expect(openExternal).not.toHaveBeenCalled();
    },
  );

  it('reports that Steam is not installed or does not answer', async () => {
    getApplicationNameForProtocol.mockReturnValue('');
    await expect(launch('367520')).resolves.toEqual(launchFailed);
    expect(openExternal).not.toHaveBeenCalled();

    getApplicationNameForProtocol.mockReturnValue('Steam');
    openExternal.mockRejectedValue(new Error('Failed to open'));
    await expect(launch('367520')).resolves.toEqual(launchFailed);
  });
});
