import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL_UNPOOLED) {
  throw new Error('DATABASE_URL_UNPOOLED is not defined');
}

export const sql = neon(process.env.DATABASE_URL_UNPOOLED);
