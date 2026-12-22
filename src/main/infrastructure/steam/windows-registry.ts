import koffi from 'koffi';

// HKEY_CURRENT_USER is 0x80000001 sign-extended to the width of a handle.
const HKEY_CURRENT_USER = 0x80_00_00_01 - 2 ** 32;
const RRF_RT_REG_SZ = 0x2;
const ERROR_SUCCESS = 0;
const VALUE_CAPACITY_IN_BYTES = 65_536;
const BYTES_PER_UTF16_CODE_UNIT = 2;

type RegGetValue = (
  key: number,
  subKeyPath: string,
  valueName: string,
  flags: number,
  type: null,
  value: Buffer,
  size: [number],
) => number;

export function readCurrentUserRegistryText(
  subKeyPath: string,
  valueName: string,
): string | undefined {
  const regGetValue = koffi
    .load('advapi32.dll')
    .func(
      'int32_t __stdcall RegGetValueW(intptr key, const char16_t *subKeyPath, const char16_t *valueName, uint32_t flags, uint32_t *type, _Out_ void *value, _Inout_ uint32_t *size)',
    ) as RegGetValue;
  const value = Buffer.alloc(VALUE_CAPACITY_IN_BYTES);
  const size: [number] = [VALUE_CAPACITY_IN_BYTES];
  const status = regGetValue(
    HKEY_CURRENT_USER,
    subKeyPath,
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
