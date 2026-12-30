import BetterSqlite3 from 'better-sqlite3';
import {drizzle} from 'drizzle-orm/better-sqlite3';
import {migrate} from 'drizzle-orm/better-sqlite3/migrator';
import {getTableConfig} from 'drizzle-orm/sqlite-core';
import {existsSync} from 'node:fs';
import {copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {LibraryBackup} from '../../../shared/model/library-backup';
import {failure, success, type Result} from '../../../shared/result';
import type {LibraryBackups, UnusableBackup} from '../../ports/library-backups';
import {isSavedImageFileName} from '../images/saved-image-file-name';
import type {EstanteDatabase} from './open-database';
import * as schema from './schema';

export interface LibraryBackupLocations {
  readonly imagesFolderPath: string;
  readonly migrationsFolder: string;
  readonly temporaryFolderPath: string;
  // The library a restore replaces is kept here, in case the wrong backup was chosen.
  readonly replacedLibraryPath: string;
}

const tables = Object.values(schema).map(table => {
  const {name, columns} = getTableConfig(table);
  return {name, columnNames: columns.map(column => column.name)};
});
const libraryIdColumnNames = new Set(['id', 'game_id', 'library_folder_id', 'collection_id']);

function lastMigrationTime(connection: BetterSqlite3.Database): number {
  return connection
    .prepare('SELECT max(created_at) FROM __drizzle_migrations')
    .pluck()
    .get() as number;
}

function listImageFileNames(connection: BetterSqlite3.Database): string[] {
  const fileNames = connection.prepare('SELECT file_name FROM game_images').pluck().all();
  return (fileNames as string[]).filter(fileName => isSavedImageFileName(fileName));
}

// The new file takes the place of the previous one only once it is whole, so a full disk never costs both.
async function replaceFile(newFilePath: string, filePath: string): Promise<void> {
  const partialPath = `${filePath}.partial`;
  try {
    await copyFile(newFilePath, partialPath);
    await rename(partialPath, filePath);
  } finally {
    await rm(partialPath, {force: true});
  }
}

// A backup is the library's database in a single file, with the images inside it.
export class SqliteLibraryBackups implements LibraryBackups {
  constructor(
    private readonly database: EstanteDatabase,
    private readonly locations: LibraryBackupLocations,
  ) {}

  async save(filePath: string, savedAt: Date): Promise<void> {
    await this.withTemporaryFile(async temporaryPath => {
      await this.database.$client.backup(temporaryPath);
      const backup = new BetterSqlite3(temporaryPath);
      try {
        // Without this, opening the backup would leave SQLite's own files next to it.
        backup.pragma('journal_mode = DELETE');
        await this.addImages(backup);
        backup.exec('CREATE TABLE backup_information (saved_at integer NOT NULL)');
        backup.prepare('INSERT INTO backup_information VALUES (?)').run(savedAt.getTime());
      } finally {
        backup.close();
      }
      await replaceFile(temporaryPath, filePath);
    });
  }

  read(filePath: string): Result<LibraryBackup, UnusableBackup> {
    let backup: BetterSqlite3.Database | undefined;
    try {
      backup = new BetterSqlite3(filePath, {readonly: true, fileMustExist: true});
      // Estante's database has neither, and in a tampered file they would run while it is restored.
      const programs = backup
        .prepare(`SELECT name FROM sqlite_master WHERE type IN ('trigger', 'view')`)
        .all();
      const savedAt = backup.prepare('SELECT saved_at FROM backup_information').pluck().get();
      if (
        programs.length > 0 ||
        typeof savedAt !== 'number' ||
        backup.pragma('quick_check', {simple: true}) !== 'ok'
      ) {
        return failure('invalidBackup');
      }
      if (lastMigrationTime(backup) > lastMigrationTime(this.database.$client)) {
        return failure('newerBackup');
      }
      const gameCount = backup
        .prepare('SELECT count(*) FROM games WHERE is_installed = 1 AND is_hidden = 0')
        .pluck()
        .get() as number;
      return success({savedAt: new Date(savedAt), gameCount});
    } catch (error) {
      if (error instanceof BetterSqlite3.SqliteError) {
        return failure('invalidBackup');
      }
      throw error;
    } finally {
      backup?.close();
    }
  }

  restore(filePath: string, restoredAt: Date): Promise<Result<undefined, UnusableBackup>> {
    return this.withTemporaryFile(async temporaryPath => {
      await copyFile(filePath, temporaryPath);
      const readResult = this.read(temporaryPath);
      if (!readResult.ok) {
        return readResult;
      }
      await this.save(this.locations.replacedLibraryPath, restoredAt);

      const imageFileNames = listImageFileNames(this.database.$client);
      try {
        this.updateToCurrentVersion(temporaryPath);
        imageFileNames.push(...(await this.extractImages(temporaryPath)));
        this.replaceLibrary(temporaryPath);
      } finally {
        await this.removeUnusedImages(imageFileNames);
      }
      return success(undefined);
    });
  }

  private async withTemporaryFile<Value>(
    use: (temporaryPath: string) => Promise<Value>,
  ): Promise<Value> {
    const folderPath = await mkdtemp(join(this.locations.temporaryFolderPath, 'backup-'));
    try {
      return await use(join(folderPath, 'library.db'));
    } finally {
      await rm(folderPath, {recursive: true, force: true});
    }
  }

  private async addImages(backup: BetterSqlite3.Database): Promise<void> {
    backup.exec('CREATE TABLE backup_images (file_name text PRIMARY KEY, bytes blob NOT NULL)');
    const addImage = backup.prepare('INSERT INTO backup_images VALUES (?, ?)');
    for (const fileName of listImageFileNames(backup)) {
      const imagePath = join(this.locations.imagesFolderPath, fileName);
      if (existsSync(imagePath)) {
        addImage.run(fileName, await readFile(imagePath));
      }
    }
  }

  private updateToCurrentVersion(backupPath: string): void {
    const backup = new BetterSqlite3(backupPath);
    try {
      migrate(drizzle({client: backup}), {migrationsFolder: this.locations.migrationsFolder});
    } finally {
      backup.close();
    }
  }

  private async extractImages(backupPath: string): Promise<string[]> {
    await mkdir(this.locations.imagesFolderPath, {recursive: true});
    const backup = new BetterSqlite3(backupPath, {readonly: true});
    try {
      const findImage = backup
        .prepare('SELECT bytes FROM backup_images WHERE file_name = ?')
        .pluck();
      const fileNames = listImageFileNames(backup);
      for (const fileName of fileNames) {
        const bytes = findImage.get(fileName);
        if (bytes instanceof Uint8Array) {
          await writeFile(join(this.locations.imagesFolderPath, fileName), bytes);
        }
      }
      return fileNames;
    } finally {
      backup.close();
    }
  }

  private replaceLibrary(backupPath: string): void {
    const connection = this.database.$client;
    connection.prepare('ATTACH DATABASE ? AS backup').run(backupPath);
    try {
      connection.transaction(() => {
        connection.pragma('defer_foreign_keys = ON');
        // Work that began before the restore still holds the old ids, so no restored game may take one of them.
        const lastUsedId = connection
          .prepare('SELECT coalesce(max(seq), 0) FROM sqlite_sequence')
          .pluck()
          .get() as number;
        for (const {name} of tables) {
          connection.exec(`DELETE FROM main."${name}"`);
        }
        for (const {name, columnNames} of tables) {
          const values = columnNames.map(columnName =>
            libraryIdColumnNames.has(columnName)
              ? `"${columnName}" + ${String(lastUsedId)}`
              : `"${columnName}"`,
          );
          connection.exec(
            `INSERT INTO main."${name}" ("${columnNames.join('", "')}") SELECT ${values.join(', ')} FROM backup."${name}"`,
          );
        }
      })();
    } finally {
      connection.exec('DETACH DATABASE backup');
    }
  }

  private async removeUnusedImages(fileNames: readonly string[]): Promise<void> {
    const usedFileNames = new Set(listImageFileNames(this.database.$client));
    for (const fileName of fileNames) {
      if (!usedFileNames.has(fileName)) {
        await rm(join(this.locations.imagesFolderPath, fileName), {force: true});
      }
    }
  }
}
