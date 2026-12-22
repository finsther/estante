import {eq} from 'drizzle-orm';
import type {z} from 'zod';
import type {SettingRepository} from '../../ports/setting-repository';
import type {EstanteDatabase} from './open-database';
import {settings} from './schema';

export class SqliteSettingRepository implements SettingRepository {
  constructor(private readonly database: EstanteDatabase) {}

  // A value that no longer fits its schema counts as never saved, so the default applies again.
  read<Value>(key: string, schema: z.ZodType<Value>): Value | undefined {
    const row = this.database.select().from(settings).where(eq(settings.key, key)).get();
    const parsed = schema.safeParse(row?.value);
    return parsed.success ? parsed.data : undefined;
  }

  save(key: string, value: unknown): void {
    this.database
      .insert(settings)
      .values({key, value})
      .onConflictDoUpdate({target: settings.key, set: {value}})
      .run();
  }
}
