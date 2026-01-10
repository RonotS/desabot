import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function GET() {
  try {
    const clients = await sql`SELECT * FROM clients ORDER BY created_at DESC`;
    return NextResponse.json(clients);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { id, telegram_chat_id, client_name, project_context, specific_instructions, is_automated } = await req.json();

    if (id) {
      // Update
      const updated = await sql`
        UPDATE clients 
        SET 
          telegram_chat_id = ${telegram_chat_id},
          client_name = ${client_name},
          project_context = ${project_context},
          specific_instructions = ${specific_instructions},
          is_automated = ${is_automated}
        WHERE id = ${id}
        RETURNING *
      `;
      return NextResponse.json(updated[0]);
    } else {
      // Create
      const created = await sql`
        INSERT INTO clients (telegram_chat_id, client_name, project_context, specific_instructions, is_automated)
        VALUES (${telegram_chat_id}, ${client_name}, ${project_context}, ${specific_instructions}, ${is_automated})
        RETURNING *
      `;
      return NextResponse.json(created[0]);
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await sql`DELETE FROM clients WHERE id = ${id}`;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
