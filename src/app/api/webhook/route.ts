import { NextRequest, NextResponse } from 'next/server';
import { OpenAI } from 'openai';
import { sql } from '@/lib/db';

const openai = new OpenAI({
  apiKey: process.env.OPENAI,
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log('Received Telegram Webhook:', JSON.stringify(body, null, 2));
    
    const message = body.message;
    if (!message || !message.text) {
      return NextResponse.json({ ok: true });
    }

    const chatId = message.chat.id;
    const userText = message.text;
    const firstName = message.from?.first_name || 'Unknown';
    const lastName = message.from?.last_name || '';
    const fullName = `${firstName} ${lastName}`.trim();

    // 1. Look up the client
    let clients = await sql`
      SELECT * FROM clients 
      WHERE telegram_chat_id = ${chatId}
    `;

    let client;

    if (!clients || clients.length === 0) {
      // AUTO-DISCOVERY: Create a new client entry if they don't exist
      const newClients = await sql`
        INSERT INTO clients (telegram_chat_id, client_name, project_context, specific_instructions, is_automated)
        VALUES (${chatId}, ${fullName}, 'Discovered via Telegram', 'No instructions yet. Automation is OFF by default.', false)
        RETURNING *
      `;
      client = newClients[0];
      console.log(`Auto-discovered new user: ${fullName} (${chatId})`);
    } else {
      client = clients[0];
    }

    // 2. Log User Message
    await sql`
      INSERT INTO messages (client_id, role, content)
      VALUES (${client.id}, 'user', ${userText})
    `;
    
    // 3. If automated, generate and log response
    if (client.is_automated) {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { 
            role: "system", 
            content: `You are an AI assistant representing a developer.
            Project Context: ${client.project_context || 'No specific project context provided.'}
            Instructions: ${client.specific_instructions || 'Be professional and helpful.'}` 
          },
          { role: "user", content: userText },
        ],
      });

      const aiResponse = completion.choices[0].message.content || '';

      // Send back to Telegram
      await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_API}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: aiResponse,
        }),
      });

      // Log AI Response
      await sql`
        INSERT INTO messages (client_id, role, content)
        VALUES (${client.id}, 'assistant', ${aiResponse})
      `;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ ok: false, error: 'Internal Server Error' }, { status: 200 });
  }
}
