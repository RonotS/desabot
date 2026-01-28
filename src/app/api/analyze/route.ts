import { NextRequest, NextResponse } from 'next/server';
import { OpenAI } from 'openai';
import { sql } from '@/lib/db';

const openai = new OpenAI({
  apiKey: process.env.OPENAI,
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { clientId, action, timeframeHours = 24 } = body;

    if (!clientId || !action) {
      return NextResponse.json({ error: 'Missing clientId or action' }, { status: 400 });
    }

    // Fetch messages
    // Note: We need to calculate the timestamp in JS or use SQL interval
    // Using SQL interval is cleaner.
    // We cast timeframeHours to integer to avoid injection risks if it were raw string,
    // though sql template tag handles params safely.

    const hours = parseInt(timeframeHours.toString());
    const intervalString = `${hours} hours`;

    const messages = await sql`
      SELECT sender_name, content, created_at, role
      FROM messages
      WHERE client_id = ${clientId}
      AND created_at > NOW() - ${intervalString}::interval
      ORDER BY created_at ASC
    `;

    if (messages.length === 0) {
      return NextResponse.json({ result: "No messages found in the specified timeframe." });
    }

    // Format messages for AI
    const conversationLog = messages.map((m: any) => {
      const sender = m.sender_name || (m.role === 'user' ? 'User' : 'Assistant');
      const time = new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `[${time}] ${sender}: ${m.content}`;
    }).join('\n');

    let systemPrompt = "";
    let userPrompt = "";

    if (action === 'summary') {
      systemPrompt = "You are a helpful project assistant. You summarize chat logs efficiently.";
      userPrompt = `Please analyze the following chat log from the last ${hours} hours.
      Provide a concise summary of:
      1. Key updates and decisions made.
      2. Any blockers or issues raised.
      3. General sentiment (Briefly).

      Format with clear bullet points.

      Chat Log:
      ${conversationLog}`;
    } else if (action === 'tasks') {
      systemPrompt = "You are a project manager. You extract tasks and action items from chat logs.";
      userPrompt = `Please analyze the following chat log from the last ${hours} hours.
      Identify any tasks, requests, or action items.

      For each task, provide:
      - The task description
      - The assignee (if mentioned, otherwise "Unassigned")
      - Priority (Low/Medium/High based on context)

      If no explicit tasks are found, state "No new tasks detected."

      Chat Log:
      ${conversationLog}`;
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
    });

    const result = completion.choices[0].message.content;

    return NextResponse.json({ result });

  } catch (error: any) {
    console.error('Analysis error:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
