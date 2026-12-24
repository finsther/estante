import {win32} from 'node:path';
import type {WindowsRegistry} from '../infrastructure/system/windows-registry';

export type RegistryKeys = Record<string, Record<string, string>>;

// Both roots share these keys, written with their whole path.
export function createInMemoryWindowsRegistry(keys: RegistryKeys): WindowsRegistry {
  return {
    readText: (...[, keyPath, valueName]) => keys[keyPath]?.[valueName],
    listSubKeyNames: (...[, keyPath]) => {
      const names = Object.keys(keys)
        .filter(key => win32.dirname(key) === keyPath)
        .map(key => win32.basename(key));
      return names.length === 0 ? undefined : names;
    },
  };
}
