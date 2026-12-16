import {describe, expect, it} from 'vitest';
import {chooseMainExecutable, type ExecutableFile} from './choose-main-executable';

const megabyte = 1024 * 1024;

function executable(relativePath: string, sizeInMegabytes = 1): ExecutableFile {
  return {relativePath, sizeInBytes: sizeInMegabytes * megabyte};
}

describe('chooseMainExecutable', () => {
  it('prefers the executable named like the game folder over a bigger one', () => {
    const chosen = chooseMainExecutable('Hollow Knight', [
      executable('UnityPlayer.exe', 30),
      executable('hollow_knight.exe', 1),
    ]);

    expect(chosen?.relativePath).toBe('hollow_knight.exe');
  });

  it('ignores uninstallers, redistributables and crash reporters', () => {
    const chosen = chooseMainExecutable('Celeste', [
      executable('unins000.exe', 3),
      executable('_CommonRedist/vcredist_x64.exe', 15),
      executable('UnityCrashHandler64.exe', 2),
      executable('Game.exe', 1),
    ]);

    expect(chosen?.relativePath).toBe('Game.exe');
  });

  it('ignores an uninstaller named uninst next to the launcher', () => {
    const chosen = chooseMainExecutable('Neverness To Everness', [
      executable('uninst.exe', 40),
      executable('NTEGlobalLauncher.exe', 8),
    ]);

    expect(chosen?.relativePath).toBe('NTEGlobalLauncher.exe');
  });

  it('understands build suffixes such as Win64 and Shipping', () => {
    const chosen = chooseMainExecutable('Stray', [
      executable('Launcher.exe', 5),
      executable('Hk_project/Binaries/Win64/Stray-Win64-Shipping.exe', 90),
    ]);

    expect(chosen?.relativePath).toBe('Hk_project/Binaries/Win64/Stray-Win64-Shipping.exe');
  });

  it('picks the biggest executable when no name resembles the folder', () => {
    const chosen = chooseMainExecutable('Grand Theft Auto V', [
      executable('PlayGTAV.exe', 1),
      executable('GTA5.exe', 60),
    ]);

    expect(chosen?.relativePath).toBe('GTA5.exe');
  });

  it('returns nothing when the folder only has support executables', () => {
    expect(chooseMainExecutable('Redist', [executable('vc_redist.x64.exe')])).toBeUndefined();
    expect(chooseMainExecutable<ExecutableFile>('Empty', [])).toBeUndefined();
  });
});
