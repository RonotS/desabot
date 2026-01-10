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
    
    // Telegram sends the message details here
    const message = body.message;
    if (!message || !message.text) {
      return NextResponse.json({ ok: true });
    }

    const chatId = message.chat.id;
    const userText = message.text;

    // 1. Look up the client in the database by their Telegram Chat ID
    // Note: We use the bigint for chat_id as Telegram IDs can be large
    const clients = await sql`
      SELECT * FROM clients 
      WHERE telegram_chat_id = ${chatId} AND is_automated = true
    `;

    if (clients && clients.length > 0) {
      const client = clients[0];
      
      // 2. Generate a curated response using OpenAI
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

      const aiResponse = completion.choices[0].message.content;

      // 3. Send the response back to Telegram
      const telegramRes = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_API}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: aiResponse,
        }),
      });

      if (!telegramRes.ok) {
        const errorText = await telegramRes.text();
        console.error('Telegram API error:', errorText);
      }
    } else {
      console.log(`No automated client found for chat_id: ${chatId}`);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    // Always return 200 to Telegram to avoid retries on failure
    return NextResponse.json({ ok: false, error: 'Internal Server Error' }, { status: 200 });
  }
}
