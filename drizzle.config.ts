import {defineConfig} from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/main/infrastructure/database/schema.ts',
  out: './src/main/infrastructure/database/migrations',
});
