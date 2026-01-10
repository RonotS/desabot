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
    if (!message) return NextResponse.json({ ok: true });

    const chatId = message.chat.id;
    const userText = message.text || message.caption || '';
    const hasPhoto = message.photo && message.photo.length > 0;

    if (!userText && !hasPhoto) {
      return NextResponse.json({ ok: true });
    }

    // Sender Information
    const senderFirstName = message.from?.first_name || 'Unknown';
    const senderLastName = message.from?.last_name || '';
    const senderFullName = `${senderFirstName} ${senderLastName}`.trim();

    // Group Information
    const isGroup = message.chat.type === 'group' || message.chat.type === 'supergroup';
    const chatTitle = isGroup ? message.chat.title : senderFullName;

    // 1. Look up the client/group
    let clients = await sql`
      SELECT * FROM clients 
      WHERE telegram_chat_id = ${chatId}
    `;

    let client;

    if (!clients || clients.length === 0) {
      const newClients = await sql`
        INSERT INTO clients (telegram_chat_id, client_name, project_context, specific_instructions, is_automated, response_mode, away_start, away_end)
        VALUES (${chatId}, ${chatTitle}, 'Discovered Project Group', 'No instructions yet.', false, 'always', '18:00', '08:00')
        RETURNING *
      `;
      client = newClients[0];
    } else {
      client = clients[0];
    }

    // 2. Log User Message with Sender Name (and note if it's a photo)
    const logContent = hasPhoto ? `[Photo] ${userText}` : userText;
    await sql`
      INSERT INTO messages (client_id, role, content, sender_name)
      VALUES (${client.id}, 'user', ${logContent}, ${senderFullName})
    `;
    
    // 3. Determine if we should respond (Using Manila Timezone)
    let shouldRespond = false;
    if (client.is_automated) {
      const mode = client.response_mode || 'always';

      if (mode === 'always') {
        shouldRespond = true;
      } else if (mode === 'command') {
        shouldRespond = userText.startsWith('/');
      } else if (mode === 'away') {
        // Manila Timezone Fix
        const nowInManila = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
        
        // Date Check
        let dateInRange = true;
        if (client.away_date_start && client.away_date_end) {
          const currentDateStr = nowInManila.toISOString().split('T')[0];
          dateInRange = currentDateStr >= client.away_date_start && currentDateStr <= client.away_date_end;
        }

        if (dateInRange) {
          // Time Check
          const hours = nowInManila.getHours().toString().padStart(2, '0');
          const minutes = nowInManila.getMinutes().toString().padStart(2, '0');
          const currentTime = `${hours}:${minutes}`;

          const start = client.away_start || '18:00';
          const end = client.away_end || '08:00';

          if (start < end) {
            shouldRespond = currentTime >= start && currentTime <= end;
          } else {
            shouldRespond = currentTime >= start || currentTime <= end;
          }
        }
      }
    }

    // 4. Generate and log response if needed
    if (shouldRespond) {
      let imageUrl = '';
      if (hasPhoto) {
        // Get the largest photo size
        const photo = message.photo[message.photo.length - 1];
        const fileRes = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_API}/getFile?file_id=${photo.file_id}`);
        const fileData = await fileRes.json();
        if (fileData.ok) {
          imageUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_API}/${fileData.result.file_path}`;
        }
      }

      const messages: any[] = [
        { 
          role: "system", 
          content: `You are an AI assistant representing a developer.
          Project Context: ${client.project_context || 'No specific project context provided.'}
          Instructions: ${client.specific_instructions || 'Be professional and helpful.'}
          Important: You are in a chat with multiple people. Address them by name if appropriate.
          Vision: If an image is provided, analyze it and help the user based on the project context.` 
        }
      ];

      if (imageUrl) {
        messages.push({
          role: "user",
          content: [
            { type: "text", text: `${senderFullName} says: ${userText || 'Sent a photo.'}` },
            { type: "image_url", image_url: { url: imageUrl } }
          ]
        });
      } else {
        messages.push({ role: "user", content: `${senderFullName} says: ${userText}` });
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: messages,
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
        INSERT INTO messages (client_id, role, content, sender_name)
        VALUES (${client.id}, 'assistant', ${aiResponse}, 'DesaBot')
      `;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ ok: false, error: 'Internal Server Error' }, { status: 200 });
  }
}
