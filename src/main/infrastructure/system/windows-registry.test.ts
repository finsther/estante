import koffi from 'koffi';
import {describe, expect, it} from 'vitest';
import {NativeWindowsRegistry, registryPrototypes} from './windows-registry';

const missingKey = String.raw`Software\EstanteMissing`;

describe('registryPrototypes', () => {
  it.each(Object.values(registryPrototypes))('koffi understands %s', prototype => {
    expect(() => koffi.proto(prototype.replace('__stdcall ', ''))).not.toThrow();
  });
});

describe.runIf(process.platform === 'win32')('NativeWindowsRegistry', () => {
  const registry = process.platform === 'win32' ? new NativeWindowsRegistry() : undefined;

  it('reads a text value of the current user and of the computer', () => {
    expect(registry?.readText('currentUser', 'Environment', 'TEMP')).toMatch(/temp/iu);
    expect(
      registry?.readText(
        'localMachine',
        String.raw`SOFTWARE\Microsoft\Windows NT\CurrentVersion`,
        'ProductName',
      ),
    ).toMatch(/windows/iu);
  });

  it('lists the keys inside another', () => {
    expect(registry?.listSubKeyNames('localMachine', String.raw`SOFTWARE\WOW6432Node`)).toContain(
      'Microsoft',
    );
  });

  it('finds nothing under a key that does not exist', () => {
    expect(registry?.readText('currentUser', missingKey, 'Path')).toBeUndefined();
    expect(registry?.listSubKeyNames('currentUser', missingKey)).toBeUndefined();
  });
});
