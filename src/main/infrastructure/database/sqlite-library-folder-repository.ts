import {asc, eq} from 'drizzle-orm';
import type {LibraryFolder} from '../../../shared/model/library-folder';
import type {LibraryFolderRepository} from '../../ports/library-folder-repository';
import type {EstanteDatabase} from './open-database';
import {libraryFolders} from './schema';

export class SqliteLibraryFolderRepository implements LibraryFolderRepository {
  constructor(private readonly database: EstanteDatabase) {}

  list(): LibraryFolder[] {
    return this.database.select().from(libraryFolders).orderBy(asc(libraryFolders.addedAt)).all();
  }

  findById(id: number): LibraryFolder | undefined {
    return this.database.select().from(libraryFolders).where(eq(libraryFolders.id, id)).get();
  }

  findByPath(path: string): LibraryFolder | undefined {
    return this.database.select().from(libraryFolders).where(eq(libraryFolders.path, path)).get();
  }

  add(path: string, addedAt: Date): LibraryFolder {
    return this.database.insert(libraryFolders).values({path, addedAt}).returning().get();
  }

  recordScan(id: number, scannedAt: Date, isFound: boolean): void {
    this.database
      .update(libraryFolders)
      .set({lastScannedAt: scannedAt, isFound})
      .where(eq(libraryFolders.id, id))
      .run();
  }
}
