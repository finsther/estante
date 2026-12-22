import {cp, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {openDatabase, type DatabaseLocation} from './open-database';
import {SqliteGameRepository} from './sqlite-game-repository';
import {SqliteLibraryFolderRepository} from './sqlite-library-folder-repository';

const migrationsFolder = join(import.meta.dirname, 'migrations');
const addedAt = new Date('2026-12-15T10:00:00Z');

let temporaryFolder: string;
let location: DatabaseLocation;

async function addBrokenMigration(): Promise<string> {
  const brokenMigrationsFolder = join(temporaryFolder, 'broken-migrations');
  await cp(migrationsFolder, brokenMigrationsFolder, {recursive: true});
  const journalPath = join(brokenMigrationsFolder, 'meta', '_journal.json');
  const journal = JSON.parse(await readFile(journalPath, 'utf8')) as {entries: object[]};
  journal.entries.push({
    idx: 1,
    version: '6',
    when: Date.now(),
    tag: '0001_broken',
    breakpoints: true,
  });
  await writeFile(journalPath, JSON.stringify(journal));
  await writeFile(
    join(brokenMigrationsFolder, '0001_broken.sql'),
    'DELETE FROM `library_folders`;\n--> statement-breakpoint\nALTER TABLE `missing_table` ADD `column` integer;',
  );
  return brokenMigrationsFolder;
}

describe('openDatabase', () => {
  beforeEach(async () => {
    temporaryFolder = await mkdtemp(join(tmpdir(), 'estante-database-'));
    location = {
      databasePath: join(temporaryFolder, 'estante.db'),
      backupPath: join(temporaryFolder, 'estante.backup.db'),
      migrationsFolder,
    };
  });

  afterEach(async () => {
    await rm(temporaryFolder, {recursive: true, force: true});
  });

  it('creates the library from scratch and stores games with their launch data', async () => {
    const database = await openDatabase(location);
    const libraryFolders = new SqliteLibraryFolderRepository(database);
    const games = new SqliteGameRepository(database);

    const folder = libraryFolders.add('/games', addedAt);
    games.addLocalGames([
      {
        libraryFolderId: folder.id,
        gameFolderPath: '/games/Celeste',
        executablePath: '/games/Celeste/Celeste.exe',
        addedAt,
      },
    ]);

    expect(libraryFolders.findByPath('/games')).toEqual({
      id: folder.id,
      path: '/games',
      addedAt,
      lastScannedAt: null,
      isFound: true,
      gameCount: 1,
    });
    expect(games.list()).toEqual([
      expect.objectContaining({name: 'Celeste', executablePath: '/games/Celeste/Celeste.exe'}),
    ]);
    expect(games.listLocalGames()).toMatchObject([{gameFolderPath: '/games/Celeste'}]);
  });

  it('keeps the library as it was when a migration fails', async () => {
    const database = await openDatabase(location);
    new SqliteLibraryFolderRepository(database).add('/games', addedAt);
    database.$client.close();

    await expect(
      openDatabase({...location, migrationsFolder: await addBrokenMigration()}),
    ).rejects.toThrow();

    const reopened = await openDatabase(location);
    expect(new SqliteLibraryFolderRepository(reopened).list()).toHaveLength(1);
  });
});
