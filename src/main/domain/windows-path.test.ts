import {describe, expect, it} from 'vitest';
import {isInsideFolder} from './windows-path';

describe('isInsideFolder', () => {
  it('finds what is inside the folder without regard to case or separator', () => {
    expect(isInsideFolder('d:/steam/COMMON/Hades/x64/Hades.exe', 'D:\\Steam\\common\\Hades')).toBe(
      true,
    );
  });

  it('counts the folder itself, with or without a final separator', () => {
    expect(isInsideFolder('D:\\Juegos\\Hades\\', 'D:\\Juegos\\Hades')).toBe(true);
    expect(isInsideFolder('D:\\Juegos\\Hades', 'D:\\Juegos\\Hades\\')).toBe(true);
  });

  it('leaves out a folder whose name only starts the same', () => {
    expect(isInsideFolder('D:\\Juegos\\Hades II\\Hades2.exe', 'D:\\Juegos\\Hades')).toBe(false);
  });
});
