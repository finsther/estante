import {beforeEach, describe, expect, it, vi} from 'vitest';
import {EpicProtocolGameLauncher} from './epic-protocol-game-launcher';

const openExternal = vi.hoisted(() => vi.fn<(url: string) => Promise<void>>());
const getApplicationNameForProtocol = vi.hoisted(() => vi.fn<(url: string) => string>());
vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));
vi.mock('electron', () => ({shell: {openExternal}, app: {getApplicationNameForProtocol}}));

function launch(storeGameId: string) {
  return new EpicProtocolGameLauncher().launch({
    store: 'epic',
    storeGameId,
    gameFolderPath: 'D:\\Epic\\Celeste',
  });
}

describe('EpicProtocolGameLauncher', () => {
  beforeEach(() => {
    openExternal.mockReset().mockResolvedValue();
    getApplicationNameForProtocol.mockReset().mockReturnValue('Epic Games Launcher');
  });

  it('asks Epic Games to run the game with the address of its shortcuts', async () => {
    await expect(launch('namespace:item:Celeste')).resolves.toEqual({ok: true, value: undefined});
    expect(openExternal).toHaveBeenCalledWith(
      'com.epicgames.launcher://apps/namespace%3Aitem%3ACeleste?action=launch&silent=true',
    );
  });

  it('keeps what a manifest says inside the name of the game', async () => {
    await launch('namespace:item:Celeste?action=uninstall&x=/../');

    expect(openExternal).toHaveBeenCalledWith(
      'com.epicgames.launcher://apps/namespace%3Aitem%3ACeleste%3Faction%3Duninstall%26x%3D%2F..%2F?action=launch&silent=true',
    );
  });

  it('reports that Epic Games is not installed', async () => {
    getApplicationNameForProtocol.mockReturnValue('');

    await expect(launch('namespace:item:Celeste')).resolves.toEqual({
      ok: false,
      error: {code: 'launchFailed'},
    });
    expect(openExternal).not.toHaveBeenCalled();
  });
});
