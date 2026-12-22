import type {z} from 'zod';

export interface SettingRepository {
  read<Value>(key: string, schema: z.ZodType<Value>): Value | undefined;
  save(key: string, value: unknown): void;
}
