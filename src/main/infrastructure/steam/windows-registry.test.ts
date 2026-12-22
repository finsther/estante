import {describe, expect, it} from 'vitest';
import {readCurrentUserRegistryText} from './windows-registry';

describe.runIf(process.platform === 'win32')('readCurrentUserRegistryText', () => {
  it('reads a text value of the current user', () => {
    expect(readCurrentUserRegistryText('Environment', 'TEMP')).toMatch(/temp/iu);
  });

  it('finds nothing under a key that does not exist', () => {
    expect(
      readCurrentUserRegistryText(String.raw`Software\EstanteMissing`, 'Path'),
    ).toBeUndefined();
  });
});
