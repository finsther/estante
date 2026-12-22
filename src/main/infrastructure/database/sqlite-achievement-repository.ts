import {and, asc, eq, isNull, notInArray, or} from 'drizzle-orm';
import type {Achievement} from '../../../shared/model/achievement';
import type {ListedAchievement} from '../../ports/achievement-catalog';
import type {
  AchievementRepository,
  AchievementSearch,
  FoundAchievementSearch,
} from '../../ports/achievement-repository';
import type {SteamUnlock} from '../../ports/steam-achievement-files';
import type {EstanteDatabase, EstanteTransaction} from './open-database';
import {achievementLists, achievements} from './schema';

export class SqliteAchievementRepository implements AchievementRepository {
  constructor(private readonly database: EstanteDatabase) {}

  findSearch(gameId: number): AchievementSearch | undefined {
    return this.database
      .select({
        steamAppId: achievementLists.steamAppId,
        searchedName: achievementLists.searchedName,
        searchedAt: achievementLists.searchedAt,
      })
      .from(achievementLists)
      .where(eq(achievementLists.gameId, gameId))
      .get();
  }

  list(gameId: number): Achievement[] {
    return this.database
      .select()
      .from(achievements)
      .where(eq(achievements.gameId, gameId))
      .orderBy(asc(achievements.position))
      .all()
      .map(
        ({
          achievementId,
          name,
          description,
          isHidden,
          markedAt,
          isUnlockedInSteam,
          steamUnlockedAt,
        }) => ({
          id: achievementId,
          name,
          description,
          isHidden,
          markedAt,
          steamUnlock: isUnlockedInSteam ? {unlockedAt: steamUnlockedAt} : null,
        }),
      );
  }

  saveList(
    gameId: number,
    search: FoundAchievementSearch,
    listedAchievements: readonly ListedAchievement[],
  ): void {
    const isSameSteamGame = this.findSearch(gameId)?.steamAppId === search.steamAppId;
    this.database.transaction(transaction => {
      saveSearch(transaction, gameId, search);
      const keptIds = isSameSteamGame ? listedAchievements.map(({id}) => id) : [];
      transaction
        .delete(achievements)
        .where(
          and(eq(achievements.gameId, gameId), notInArray(achievements.achievementId, keptIds)),
        )
        .run();
      for (const [position, {id, name, description, isHidden}] of listedAchievements.entries()) {
        const values = {position, name, description, isHidden};
        transaction
          .insert(achievements)
          .values({gameId, achievementId: id, ...values})
          .onConflictDoUpdate({
            target: [achievements.gameId, achievements.achievementId],
            set: values,
          })
          .run();
      }
    });
  }

  saveNoList(gameId: number, searchedName: string, searchedAt: Date): void {
    this.database.transaction(transaction => {
      saveSearch(transaction, gameId, {steamAppId: null, searchedName, searchedAt});
      transaction.delete(achievements).where(eq(achievements.gameId, gameId)).run();
    });
  }

  saveSteamUnlocks(gameId: number, unlocks: readonly SteamUnlock[]): boolean {
    return this.database.transaction(transaction => {
      let savedUnlockCount = 0;
      for (const {achievementId, unlockedAt} of unlocks) {
        const isNotSaved = eq(achievements.isUnlockedInSteam, false);
        const {changes} = transaction
          .update(achievements)
          .set({isUnlockedInSteam: true, steamUnlockedAt: unlockedAt})
          .where(
            and(
              eq(achievements.gameId, gameId),
              eq(achievements.achievementId, achievementId),
              // Steam may only learn the date of an unlock later.
              unlockedAt === null
                ? isNotSaved
                : or(isNotSaved, isNull(achievements.steamUnlockedAt)),
            ),
          )
          .run();
        savedUnlockCount += changes;
      }
      return savedUnlockCount > 0;
    });
  }

  setMarkedAt(gameId: number, achievementId: string, markedAt: Date | null): boolean {
    const {changes} = this.database
      .update(achievements)
      .set({markedAt})
      .where(and(eq(achievements.gameId, gameId), eq(achievements.achievementId, achievementId)))
      .run();
    return changes > 0;
  }
}

function saveSearch(
  transaction: EstanteTransaction,
  gameId: number,
  {steamAppId, searchedName, searchedAt}: AchievementSearch,
): void {
  const values = {steamAppId, searchedName, searchedAt};
  transaction
    .insert(achievementLists)
    .values({gameId, ...values})
    .onConflictDoUpdate({target: achievementLists.gameId, set: values})
    .run();
}
