import BetterSqlite3 from 'better-sqlite3';
import {existsSync} from 'node:fs';
import {copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {openDatabase, type EstanteDatabase} from './open-database';
import {SqliteGameCollectionRepository} from './sqlite-game-collection-repository';
import {SqliteGameEditRepository} from './sqlite-game-edit-repository';
import {SqliteGameImageRepository} from './sqlite-game-image-repository';
import {SqliteGameRepository} from './sqlite-game-repository';
import {SqliteLibraryBackups} from './sqlite-library-backups';
import {SqliteLibraryFolderRepository} from './sqlite-library-folder-repository';
import {SqlitePlaySessionRepository} from './sqlite-play-session-repository';

const migrationsFolder = join(import.meta.dirname, 'migrations');
const savedAt = new Date('2026-12-28T11:06:00Z');
const startedAt = new Date('2026-12-27T20:00:00Z');
const endedAt = new Date('2026-12-27T21:30:00Z');

interface Computer {
  readonly folderPath: string;
  readonly imagesFolderPath: string;
  readonly database: EstanteDatabase;
  readonly games: SqliteGameRepository;
  readonly backups: SqliteLibraryBackups;
}

let temporaryFolder: string;
let backupPath: string;
let computers: Computer[];

async function createComputer(name: string): Promise<Computer> {
  const folderPath = join(temporaryFolder, name);
  const imagesFolderPath = join(folderPath, 'images');
  await mkdir(folderPath);
  const database = await openDatabase({
    databasePath: join(folderPath, 'estante.db'),
    backupPath: join(folderPath, 'estante.backup.db'),
    migrationsFolder,
  });
  const computer = {
    folderPath,
    imagesFolderPath,
    database,
    games: new SqliteGameRepository(database),
    backups: new SqliteLibraryBackups(database, {
      imagesFolderPath,
      migrationsFolder,
      temporaryFolderPath: folderPath,
      replacedLibraryPath: join(folderPath, 'replaced-library.estante'),
    }),
  };
  computers.push(computer);
  return computer;
}

async function addPlayedGame(
  {database, games, imagesFolderPath}: Computer,
  name: string,
): Promise<{gameId: number; imageFileName: string}> {
  const folder = new SqliteLibraryFolderRepository(database).add(`/games of ${name}`, startedAt);
  const gameId = games.addLocalGame({
    libraryFolderId: folder.id,
    gameFolderPath: `/games/${name}`,
    executablePath: `/games/${name}/${name}.exe`,
    addedAt: startedAt,
  });
  new SqlitePlaySessionRepository(database).start(gameId, startedAt, endedAt);
  const imageFileName = `cover-${String(gameId)}-${String(name.length)}.png`;
  await mkdir(imagesFolderPath, {recursive: true});
  await writeFile(join(imagesFolderPath, imageFileName), `cover of ${name}`);
  new SqliteGameImageRepository(database).saveChosenImage(gameId, 'cover', {
    sourceUrl: 'file:///cover.png',
    fileName: imageFileName,
    savedAt: startedAt,
  });
  return {gameId, imageFileName};
}

function changeBackup(sql: string): void {
  const backup = new BetterSqlite3(backupPath);
  backup.exec(sql);
  backup.close();
}

describe('SqliteLibraryBackups', () => {
  beforeEach(async () => {
    temporaryFolder = await mkdtemp(join(tmpdir(), 'estante-backups-'));
    backupPath = join(temporaryFolder, 'Estante 2026-12-28.estante');
    computers = [];
  });

  afterEach(async () => {
    for (const {database} of computers) {
      database.$client.close();
    }
    await rm(temporaryFolder, {recursive: true, force: true});
  });

  it('brings a library to another computer in a single file', async () => {
    const oldComputer = await createComputer('old');
    const {gameId, imageFileName} = await addPlayedGame(oldComputer, 'Celeste');
    const launchArguments = String.raw`-profile "D:\Mis juegos\Celeste\perfil"`;
    oldComputer.games.changeLaunchArguments(gameId, launchArguments);
    const [savedGame] = oldComputer.games.list();
    new SqliteGameCollectionRepository(oldComputer.database).add('Pendientes', gameId, savedAt);
    await oldComputer.backups.save(backupPath, savedAt);
    expect(await readdir(temporaryFolder)).toEqual(['Estante 2026-12-28.estante', 'old']);

    const newComputer = await createComputer('new');
    const replacedGame = await addPlayedGame(newComputer, 'Hades');
    expect(newComputer.backups.read(backupPath)).toEqual({
      ok: true,
      value: {savedAt, gameCount: 1},
    });
    await expect(newComputer.backups.restore(backupPath, savedAt)).resolves.toMatchObject({
      ok: true,
    });

    const [restoredGame, ...otherGames] = newComputer.games.list();
    expect(otherGames).toEqual([]);
    expect(restoredGame).toEqual({...savedGame, id: restoredGame?.id});
    expect(restoredGame?.launchArguments).toBe(launchArguments);
    expect(restoredGame?.playtime.totalMilliseconds).toBe(90 * 60_000);
    expect(new SqliteLibraryFolderRepository(newComputer.database).list()).toMatchObject([
      {path: '/games of Celeste', gameCount: 1},
    ]);
    expect(new SqliteGameCollectionRepository(newComputer.database).list()).toMatchObject([
      {name: 'Pendientes', gameIds: [restoredGame?.id]},
    ]);
    // Work that began before the restore must not reach a restored game.
    expect(restoredGame?.id).not.toBe(gameId);
    expect(restoredGame?.id).not.toBe(replacedGame.gameId);
    expect(await readdir(newComputer.imagesFolderPath)).toEqual([imageFileName]);
    expect(await readFile(join(newComputer.imagesFolderPath, imageFileName), 'utf8')).toBe(
      'cover of Celeste',
    );
    expect(newComputer.database.$client.pragma('foreign_key_check')).toEqual([]);
  });

  it('leaves the previous backup whole when the new one cannot be written', async () => {
    const computer = await createComputer('home');
    await computer.backups.save(backupPath, savedAt);
    // A folder where the new file would be written stands for a disk with no room left.
    await mkdir(`${backupPath}.partial`);

    await expect(computer.backups.save(backupPath, endedAt)).rejects.toThrow();

    expect(computer.backups.read(backupPath)).toMatchObject({ok: true, value: {savedAt}});
  });

  it('replaces the previous backup and leaves no other file next to it', async () => {
    const computer = await createComputer('home');
    await computer.backups.save(backupPath, savedAt);
    await computer.backups.save(backupPath, endedAt);

    expect(computer.backups.read(backupPath)).toMatchObject({ok: true, value: {savedAt: endedAt}});
    expect(existsSync(`${backupPath}.partial`)).toBe(false);
  });

  it('keeps the replaced library, which can be restored too', async () => {
    const computer = await createComputer('only');
    await computer.backups.save(backupPath, savedAt);
    const {imageFileName} = await addPlayedGame(computer, 'Hades');
    await computer.backups.restore(backupPath, savedAt);
    expect(computer.games.list()).toEqual([]);
    expect(await readdir(computer.imagesFolderPath)).toEqual([]);

    await computer.backups.restore(join(computer.folderPath, 'replaced-library.estante'), savedAt);
    expect(computer.games.list()).toMatchObject([{name: 'Hades'}]);
    expect(await readdir(computer.imagesFolderPath)).toEqual([imageFileName]);
    expect(await readdir(computer.folderPath)).not.toContainEqual(
      expect.stringMatching(/^backup-/),
    );
  });

  it('gives new games an id of their own after a restore', async () => {
    const computer = await createComputer('only');
    const {gameId} = await addPlayedGame(computer, 'Celeste');
    new SqliteGameEditRepository(computer.database).save(gameId, {name: 'Celeste 64'});
    await computer.backups.save(backupPath, savedAt);
    await computer.backups.restore(backupPath, savedAt);
    await addPlayedGame(computer, 'Hades');
    expect(
      computer.games
        .list()
        .map(({name}) => name)
        .toSorted(),
    ).toEqual(['Celeste 64', 'Hades']);
  });

  it.each([
    ['holds a trigger', 'CREATE TRIGGER extra AFTER INSERT ON games BEGIN SELECT 1; END'],
    ['holds a view', 'CREATE VIEW extra AS SELECT 1'],
    ['is any other database', 'DROP TABLE backup_information'],
  ])('rejects a file that %s', async (description, sql) => {
    const computer = await createComputer('only');
    await computer.backups.save(backupPath, savedAt);
    await addPlayedGame(computer, 'Hades');
    changeBackup(sql);
    const rejection = {ok: false, error: {code: 'invalidBackup'}};
    expect(computer.backups.read(backupPath)).toEqual(rejection);
    await expect(computer.backups.restore(backupPath, savedAt)).resolves.toEqual(rejection);
    expect(computer.games.list()).toMatchObject([{name: 'Hades'}]);
  });

  it('rejects a file that is not a database, or is not there', async () => {
    const {backups} = await createComputer('only');
    const rejection = {ok: false, error: {code: 'invalidBackup'}};
    expect(backups.read(backupPath)).toEqual(rejection);
    await copyFile(import.meta.filename, backupPath);
    expect(backups.read(backupPath)).toEqual(rejection);
  });

  it('updates a backup made before there were favorites and collections', async () => {
    const computer = await createComputer('only');
    const {gameId} = await addPlayedGame(computer, 'Celeste');
    await computer.backups.save(backupPath, savedAt);
    changeBackup(`
      DROP TABLE collection_games;
      DROP TABLE collections;
      ALTER TABLE games DROP COLUMN is_favorite;
      DELETE FROM __drizzle_migrations WHERE created_at IN (SELECT created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 2);
    `);
    computer.games.setFavorite(gameId, true);
    await expect(computer.backups.restore(backupPath, savedAt)).resolves.toMatchObject({ok: true});
    expect(computer.games.list()).toMatchObject([{name: 'Celeste', isFavorite: false}]);
  });

  it('rejects a backup of a newer Estante', async () => {
    const {backups} = await createComputer('only');
    await backups.save(backupPath, savedAt);
    changeBackup(
      `INSERT INTO __drizzle_migrations (hash, created_at) VALUES ('future', ${String(Date.parse('2100-01-01'))})`,
    );
    expect(backups.read(backupPath)).toEqual({ok: false, error: {code: 'newerBackup'}});
  });

  it('never writes an image outside its folder', async () => {
    const computer = await createComputer('only');
    await addPlayedGame(computer, 'Celeste');
    await computer.backups.save(backupPath, savedAt);
    changeBackup(`
      UPDATE game_images SET file_name = '../outside.png';
      UPDATE backup_images SET file_name = '../outside.png';
    `);
    await computer.backups.restore(backupPath, savedAt);
    expect(await readdir(computer.folderPath)).not.toContain('outside.png');
  });

  it('leaves the library and its images as they were when the backup cannot be read whole', async () => {
    const computer = await createComputer('only');
    await computer.backups.save(backupPath, savedAt);
    const {imageFileName} = await addPlayedGame(computer, 'Hades');
    const gamesBefore = computer.games.list();
    changeBackup('DROP TABLE play_sessions');
    await expect(computer.backups.restore(backupPath, savedAt)).rejects.toThrow('play_sessions');
    expect(computer.games.list()).toEqual(gamesBefore);
    expect(await readdir(computer.imagesFolderPath)).toEqual([imageFileName]);
  });
});
