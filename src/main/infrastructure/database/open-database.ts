import BetterSqlite3 from 'better-sqlite3';
import {drizzle, type BetterSQLite3Database} from 'drizzle-orm/better-sqlite3';
import {migrate} from 'drizzle-orm/better-sqlite3/migrator';
import {copyFileSync, existsSync, rmSync} from 'node:fs';
import * as schema from './schema';

export type EstanteDatabase = BetterSQLite3Database<typeof schema> & {
  $client: BetterSqlite3.Database;
};

export type EstanteTransaction = Parameters<Parameters<EstanteDatabase['transaction']>[0]>[0];

export interface DatabaseLocation {
  readonly databasePath: string;
  readonly backupPath: string;
  readonly migrationsFolder: string;
}

function connect(databasePath: string): BetterSqlite3.Database {
  const connection = new BetterSqlite3(databasePath);
  connection.pragma('journal_mode = WAL');
  connection.pragma('foreign_keys = ON');
  return connection;
}

function restoreBackup({databasePath, backupPath}: DatabaseLocation): void {
  for (const journalSuffix of ['-wal', '-shm']) {
    rmSync(`${databasePath}${journalSuffix}`, {force: true});
  }
  copyFileSync(backupPath, databasePath);
}

export async function openDatabase(location: DatabaseLocation): Promise<EstanteDatabase> {
  const databaseExisted = existsSync(location.databasePath);
  const connection = connect(location.databasePath);
  if (databaseExisted) {
    await connection.backup(location.backupPath);
  }

  const database = drizzle({client: connection, schema});
  try {
    migrate(database, {migrationsFolder: location.migrationsFolder});
  } catch (error) {
    connection.close();
    if (databaseExisted) {
      restoreBackup(location);
    }
    throw error;
  }
  return database;
}
