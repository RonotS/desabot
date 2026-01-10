import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  try {
    // Create clients table
    await sql`
      CREATE TABLE IF NOT EXISTS clients (
        id SERIAL PRIMARY KEY,
        telegram_chat_id BIGINT UNIQUE NOT NULL,
        client_name TEXT NOT NULL,
        project_context TEXT,
        specific_instructions TEXT,
        is_automated BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        response_mode TEXT DEFAULT 'always',
        away_start TEXT DEFAULT '18:00',
        away_end TEXT DEFAULT '08:00',
        away_date_start TEXT,
        away_date_end TEXT
      )
    `;

    // Add columns to clients if they don't exist (for existing tables)
    await sql`ALTER TABLE clients ADD COLUMN IF NOT EXISTS response_mode TEXT DEFAULT 'always'`;
    await sql`ALTER TABLE clients ADD COLUMN IF NOT EXISTS away_start TEXT DEFAULT '18:00'`;
    await sql`ALTER TABLE clients ADD COLUMN IF NOT EXISTS away_end TEXT DEFAULT '08:00'`;
    await sql`ALTER TABLE clients ADD COLUMN IF NOT EXISTS away_date_start TEXT`;
    await sql`ALTER TABLE clients ADD COLUMN IF NOT EXISTS away_date_end TEXT`;

    // Create messages table for history
    await sql`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        sender_name TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Add sender_name to messages if it doesn't exist
    await sql`ALTER TABLE messages ADD COLUMN IF NOT EXISTS sender_name TEXT`;

    return NextResponse.json({ message: "Database tables created/updated successfully." });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
