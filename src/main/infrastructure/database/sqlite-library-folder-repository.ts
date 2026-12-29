import {and, asc, count, eq, getTableColumns, type SQL} from 'drizzle-orm';
import type {LibraryFolder} from '../../../shared/model/library-folder';
import type {LibraryFolderRepository} from '../../ports/library-folder-repository';
import type {EstanteDatabase} from './open-database';
import {games, libraryFolders} from './schema';

export class SqliteLibraryFolderRepository implements LibraryFolderRepository {
  constructor(private readonly database: EstanteDatabase) {}

  list(): LibraryFolder[] {
    return this.selectWithGameCount().orderBy(asc(libraryFolders.addedAt)).all();
  }

  findById(id: number): LibraryFolder | undefined {
    return this.selectWithGameCount(eq(libraryFolders.id, id)).get();
  }

  findByPath(path: string): LibraryFolder | undefined {
    return this.selectWithGameCount(eq(libraryFolders.path, path)).get();
  }

  add(path: string, addedAt: Date): LibraryFolder {
    const libraryFolder = this.database
      .insert(libraryFolders)
      .values({path, addedAt})
      .returning()
      .get();
    return {...libraryFolder, gameCount: 0};
  }

  recordScan(id: number, scannedAt: Date, isFound: boolean): void {
    this.database
      .update(libraryFolders)
      .set({lastScannedAt: scannedAt, isFound})
      .where(eq(libraryFolders.id, id))
      .run();
  }

  removeWithItsGames(id: number): boolean {
    return this.database.transaction(transaction => {
      transaction
        .update(games)
        .set({isInstalled: false})
        .where(eq(games.libraryFolderId, id))
        .run();
      const {changes} = transaction.delete(libraryFolders).where(eq(libraryFolders.id, id)).run();
      return changes > 0;
    });
  }

  private selectWithGameCount(condition?: SQL) {
    return this.database
      .select({...getTableColumns(libraryFolders), gameCount: count(games.id)})
      .from(libraryFolders)
      .leftJoin(games, and(eq(games.libraryFolderId, libraryFolders.id), eq(games.isHidden, false)))
      .where(condition)
      .groupBy(libraryFolders.id)
      .$dynamic();
  }
}
