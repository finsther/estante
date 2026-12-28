import {join} from 'node:path';
import {vi} from 'vitest';
import {openDatabase} from '../infrastructure/database/open-database';
import {SqliteAchievementRepository} from '../infrastructure/database/sqlite-achievement-repository';
import {SqliteGameCollectionRepository} from '../infrastructure/database/sqlite-game-collection-repository';
import {SqliteGameCoverRepository} from '../infrastructure/database/sqlite-game-cover-repository';
import {SqliteGameEditRepository} from '../infrastructure/database/sqlite-game-edit-repository';
import {SqliteGameImageRepository} from '../infrastructure/database/sqlite-game-image-repository';
import {SqliteGameMetadataRepository} from '../infrastructure/database/sqlite-game-metadata-repository';
import {SqliteGameRepository} from '../infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from '../infrastructure/database/sqlite-library-folder-repository';
import {SqlitePlaySessionRepository} from '../infrastructure/database/sqlite-play-session-repository';
import {SqliteSettingRepository} from '../infrastructure/database/sqlite-setting-repository';
import type {LibraryEvents} from '../ports/library-events';

export async function createInMemoryLibrary() {
  const database = await openDatabase({
    databasePath: ':memory:',
    backupPath: ':memory:',
    migrationsFolder: join(import.meta.dirname, '../infrastructure/database/migrations'),
  });
  const libraryChanged = vi.fn<LibraryEvents['libraryChanged']>();
  return {
    games: new SqliteGameRepository(database),
    collections: new SqliteGameCollectionRepository(database),
    metadata: new SqliteGameMetadataRepository(database),
    edits: new SqliteGameEditRepository(database),
    achievements: new SqliteAchievementRepository(database),
    covers: new SqliteGameCoverRepository(database),
    images: new SqliteGameImageRepository(database),
    libraryFolders: new SqliteLibraryFolderRepository(database),
    sessions: new SqlitePlaySessionRepository(database),
    settings: new SqliteSettingRepository(database),
    events: {scanProgressed: vi.fn(), libraryChanged} satisfies LibraryEvents,
    libraryChanged,
  };
}
