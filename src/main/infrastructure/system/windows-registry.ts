import koffi from 'koffi';

export type RegistryRoot = 'currentUser' | 'localMachine';

export interface WindowsRegistry {
  readText(root: RegistryRoot, keyPath: string, valueName: string): string | undefined;
  // Undefined when the key does not exist.
  listSubKeyNames(root: RegistryRoot, keyPath: string): string[] | undefined;
}

// HKEY_CURRENT_USER and HKEY_LOCAL_MACHINE, sign-extended to the width of a handle.
const ROOT_HANDLES: Record<RegistryRoot, number> = {
  currentUser: 0x80_00_00_01 - 2 ** 32,
  localMachine: 0x80_00_00_02 - 2 ** 32,
};
const RRF_RT_REG_SZ = 0x2;
const KEY_READ = 0x2_00_19;
const ERROR_SUCCESS = 0;
const ERROR_FILE_NOT_FOUND = 2;
const ERROR_NO_MORE_ITEMS = 259;
const VALUE_CAPACITY_IN_BYTES = 65_536;
// Windows limits the name of a key to 255 characters and ends it with a null one.
const KEY_NAME_CAPACITY = 256;
const BYTES_PER_UTF16_CODE_UNIT = 2;

interface RegistryFunctions {
  getValue(
    key: number,
    keyPath: string,
    valueName: string,
    flags: number,
    type: null,
    value: Buffer,
    size: [number],
  ): number;
  openKey(
    key: number,
    keyPath: string,
    options: number,
    desiredAccess: number,
    openedKey: [number],
  ): number;
  enumerateKey(
    key: number,
    index: number,
    name: Buffer,
    nameLength: [number],
    reserved: null,
    className: null,
    classNameLength: null,
    lastWriteTime: null,
  ): number;
  closeKey(key: number): number;
}

export const registryPrototypes: Record<keyof RegistryFunctions, string> = {
  getValue:
    'int32_t __stdcall RegGetValueW(intptr key, const char16_t *keyPath, const char16_t *valueName, uint32_t flags, uint32_t *type, _Out_ void *value, _Inout_ uint32_t *size)',
  openKey:
    'int32_t __stdcall RegOpenKeyExW(intptr key, const char16_t *keyPath, uint32_t options, uint32_t desiredAccess, _Out_ intptr *openedKey)',
  enumerateKey:
    'int32_t __stdcall RegEnumKeyExW(intptr key, uint32_t index, _Out_ void *name, _Inout_ uint32_t *nameLength, uint32_t *reserved, void *className, uint32_t *classNameLength, void *lastWriteTime)',
  closeKey: 'int32_t __stdcall RegCloseKey(intptr key)',
};

function loadRegistryFunctions(): RegistryFunctions {
  const library = koffi.load('advapi32.dll');
  return {
    getValue: library.func(registryPrototypes.getValue) as RegistryFunctions['getValue'],
    openKey: library.func(registryPrototypes.openKey) as RegistryFunctions['openKey'],
    enumerateKey: library.func(
      registryPrototypes.enumerateKey,
    ) as RegistryFunctions['enumerateKey'],
    closeKey: library.func(registryPrototypes.closeKey) as RegistryFunctions['closeKey'],
  };
}

export class NativeWindowsRegistry implements WindowsRegistry {
  private readonly functions = loadRegistryFunctions();

  readText(root: RegistryRoot, keyPath: string, valueName: string): string | undefined {
    const value = Buffer.alloc(VALUE_CAPACITY_IN_BYTES);
    const size: [number] = [VALUE_CAPACITY_IN_BYTES];
    const status = this.functions.getValue(
      ROOT_HANDLES[root],
      keyPath,
      valueName,
      RRF_RT_REG_SZ,
      null,
      value,
      size,
    );
    // The size Windows answers with counts the null character that ends the text.
    return status === ERROR_SUCCESS
      ? value.toString('utf16le', 0, size[0] - BYTES_PER_UTF16_CODE_UNIT)
      : undefined;
  }

  listSubKeyNames(root: RegistryRoot, keyPath: string): string[] | undefined {
    const openedKey: [number] = [0];
    const status = this.functions.openKey(ROOT_HANDLES[root], keyPath, 0, KEY_READ, openedKey);
    if (status === ERROR_FILE_NOT_FOUND) {
      return undefined;
    }
    if (status !== ERROR_SUCCESS) {
      throw new Error(`Windows did not open a registry key: error ${String(status)}`);
    }
    const [key] = openedKey;
    try {
      const names: string[] = [];
      for (;;) {
        const name = Buffer.alloc(KEY_NAME_CAPACITY * BYTES_PER_UTF16_CODE_UNIT);
        const nameLength: [number] = [KEY_NAME_CAPACITY];
        const enumerationStatus = this.functions.enumerateKey(
          key,
          names.length,
          name,
          nameLength,
          null,
          null,
          null,
          null,
        );
        if (enumerationStatus === ERROR_NO_MORE_ITEMS) {
          return names;
        }
        if (enumerationStatus !== ERROR_SUCCESS) {
          throw new Error(
            `Windows did not list a registry key: error ${String(enumerationStatus)}`,
          );
        }
        names.push(name.toString('utf16le', 0, nameLength[0] * BYTES_PER_UTF16_CODE_UNIT));
      }
    } finally {
      this.functions.closeKey(key);
    }
  }
}
