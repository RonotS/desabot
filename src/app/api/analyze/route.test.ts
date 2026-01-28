import { POST } from './route';
import { NextRequest, NextResponse } from 'next/server';

// Mock DB
const mockSql = jest.fn();
jest.mock('@/lib/db', () => ({
  sql: (...args: any[]) => mockSql(...args),
}));

// Mock OpenAI
const mockCreate = jest.fn();
jest.mock('openai', () => {
  return {
    OpenAI: jest.fn().mockImplementation(() => ({
      chat: {
        completions: {
          create: (...args: any[]) => mockCreate(...args)
        }
      }
    }))
  };
});

describe('Analyze API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return error if missing params', async () => {
    const req = {
      json: async () => ({})
    } as any;

    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toBeDefined();
  });

  it('should return summary correctly', async () => {
    // Mock messages
    mockSql.mockResolvedValue([
      { sender_name: 'Alice', content: 'Hi', created_at: new Date().toISOString(), role: 'user' },
      { sender_name: 'Bob', content: 'Hello', created_at: new Date().toISOString(), role: 'user' }
    ]);

    // Mock OpenAI response
    mockCreate.mockResolvedValue({
      choices: [{ message: { content: 'Summary: they said hi.' } }]
    });

    const req = {
      json: async () => ({ clientId: 1, action: 'summary' })
    } as any;

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200); // NextResponse defaults to 200 if not specified usually, but strict check might need verify.
    // In next/server, NextResponse.json creates a response.

    expect(data.result).toBe('Summary: they said hi.');
    expect(mockSql).toHaveBeenCalled();
    // Check if prompt was for summary
    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({
       messages: expect.arrayContaining([
           expect.objectContaining({ role: 'system', content: expect.stringContaining('summarize') })
       ])
    }));
  });

  it('should return tasks correctly', async () => {
    mockSql.mockResolvedValue([
      { sender_name: 'Alice', content: 'I will do it.', created_at: new Date().toISOString(), role: 'user' }
    ]);

    mockCreate.mockResolvedValue({
      choices: [{ message: { content: 'Task: Alice to do it.' } }]
    });

    const req = {
      json: async () => ({ clientId: 1, action: 'tasks' })
    } as any;

    const res = await POST(req);
    const data = await res.json();

    expect(data.result).toBe('Task: Alice to do it.');
    expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({
       messages: expect.arrayContaining([
           expect.objectContaining({ role: 'system', content: expect.stringContaining('extract tasks') })
       ])
    }));
  });

  it('should handle no messages', async () => {
     mockSql.mockResolvedValue([]);

     const req = {
      json: async () => ({ clientId: 1, action: 'summary' })
    } as any;

    const res = await POST(req);
    const data = await res.json();

    expect(data.result).toContain('No messages found');
  });
});
