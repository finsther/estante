import {describe, expect, it} from 'vitest';
import type {LibraryFolder} from '../../shared/model/library-folder';
import {createIsSharedFolder} from './shared-folders';

function libraryFolder(path: string, gameCount: number): LibraryFolder {
  return {
    id: 1,
    path,
    addedAt: new Date('2026-12-30T10:00:00Z'),
    lastScannedAt: null,
    isFound: true,
    gameCount,
  };
}

const isSharedFolder = createIsSharedFolder({
  libraryFolders: {
    list: () => [libraryFolder('D:\\Juegos', 12), libraryFolder('E:\\Longshot', 1)],
  },
  systemFolderPaths: ['C:\\Users\\Ana\\Downloads'],
});

describe('isSharedFolder', () => {
  it.each([
    {folderKind: 'a drive', folderPath: 'F:\\', isShared: true},
    {folderKind: 'a network drive', folderPath: '\\\\servidor\\juegos', isShared: true},
    {folderKind: 'a system folder', folderPath: 'c:\\users\\ana\\downloads', isShared: true},
    {
      folderKind: 'a folder that holds a system folder',
      folderPath: 'C:\\Users\\Ana',
      isShared: true,
    },
    {
      folderKind: 'a folder inside a system folder',
      folderPath: 'C:\\Users\\Ana\\Downloads\\Celeste',
      isShared: false,
    },
    {folderKind: 'a library folder with several games', folderPath: 'D:\\Juegos', isShared: true},
    {
      folderKind: 'a library folder with a single game',
      folderPath: 'E:\\Longshot',
      isShared: false,
    },
    {folderKind: 'the folder of a game', folderPath: 'D:\\Juegos\\Celeste', isShared: false},
  ])('checks $folderKind', ({folderPath, isShared}) => {
    expect(isSharedFolder(folderPath)).toBe(isShared);
  });
});
