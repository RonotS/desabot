'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, MessageSquare, Power, Info, Settings, History, X, UserPlus, Sparkles } from 'lucide-react';

interface Client {
  id?: number;
  telegram_chat_id: string;
  client_name: string;
  project_context: string;
  specific_instructions: string;
  is_automated: boolean;
}

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export default function Dashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [historyClient, setHistoryClient] = useState<Client | null>(null);
  const [history, setHistory] = useState<Message[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const res = await fetch('/api/clients');
      const data = await res.json();
      if (Array.isArray(data)) {
        setClients(data);
      }
    } catch (err) {
      console.error('Failed to fetch clients', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async (client: Client) => {
    setHistoryClient(client);
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/history?clientId=${client.id}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setHistory(data);
      }
    } catch (err) {
      console.error('Failed to fetch history', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const runSetup = async () => {
    try {
      const res = await fetch('/api/setup');
      const data = await res.json();
      alert(data.message || data.error);
      fetchClients();
    } catch (err) {
      alert('Setup failed');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;

    try {
      const res = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingClient),
      });
      if (res.ok) {
        setEditingClient(null);
        fetchClients();
      }
    } catch (err) {
      alert('Save failed');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure?')) return;
    try {
      await fetch(`/api/clients?id=${id}`, { method: 'DELETE' });
      fetchClients();
    } catch (err) {
      alert('Delete failed');
    }
  };

  const toggleAutomation = async (client: Client) => {
    try {
      await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...client, is_automated: !client.is_automated }),
      });
      fetchClients();
    } catch (err) {
      alert('Toggle failed');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare className="text-blue-600" />
              DesaBot Dashboard
            </h1>
            <p className="text-gray-600 mt-1">Automate your project replies for clients.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={runSetup}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg flex items-center gap-2 transition-colors"
            >
              <Settings size={18} />
              Run DB Setup
            </button>
            <button 
              onClick={() => setEditingClient({ 
                telegram_chat_id: '', 
                client_name: '', 
                project_context: '', 
                specific_instructions: '', 
                is_automated: false 
              })}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors"
            >
              <Plus size={18} />
              Add Client
            </button>
          </div>
        </header>

        {loading ? (
          <div className="text-center py-20 text-gray-500">Loading clients...</div>
        ) : clients.length === 0 && !editingClient ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-20 text-center">
            <Info className="mx-auto text-gray-400 mb-4" size={48} />
            <h3 className="text-xl font-medium text-gray-900 mb-2">No clients configured</h3>
            <p className="text-gray-500 mb-6">Start by adding a client or wait for someone to message the bot.</p>
            <button 
              onClick={() => setEditingClient({ 
                telegram_chat_id: '', 
                client_name: '', 
                project_context: '', 
                specific_instructions: '', 
                is_automated: false 
              })}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg inline-flex items-center gap-2"
            >
              <Plus size={18} />
              Add Your First Client
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((client) => {
              const isNew = client.project_context === 'Discovered via Telegram';
              return (
                <div key={client.id} className={`bg-white rounded-xl shadow-sm border overflow-hidden flex flex-col transition-all ${isNew ? 'border-amber-200 ring-2 ring-amber-50' : 'border-gray-200'}`}>
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                          {client.client_name}
                          {isNew && (
                            <span className="bg-amber-100 text-amber-700 text-[10px] uppercase font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Sparkles size={10} />
                              New
                            </span>
                          )}
                        </h3>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => fetchHistory(client)}
                          className="p-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors"
                          title="View History"
                        >
                          <History size={18} />
                        </button>
                        <button 
                          onClick={() => toggleAutomation(client)}
                          className={`p-2 rounded-full transition-colors ${client.is_automated ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
                          title={client.is_automated ? 'Deactivate' : 'Activate'}
                        >
                          <Power size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <p className="flex items-center gap-2">
                        <span className="font-semibold w-24">Telegram ID:</span>
                        <code className="bg-gray-100 px-1 rounded">{client.telegram_chat_id}</code>
                      </p>
                      <p className="line-clamp-2">
                        <span className="font-semibold block">Context:</span>
                        {client.project_context}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 flex justify-end gap-2 mt-auto">
                    <button 
                      onClick={() => setEditingClient(client)}
                      className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors flex items-center gap-1 text-xs font-medium"
                    >
                      <Settings size={16} />
                      {isNew ? 'Configure' : 'Edit'}
                    </button>
                    <button 
                      onClick={() => client.id && handleDelete(client.id)}
                      className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* History Modal */}
        {historyClient && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl h-[80vh] flex flex-col overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Conversation History</h2>
                  <p className="text-gray-500 text-sm">With {historyClient.client_name}</p>
                </div>
                <button 
                  onClick={() => setHistoryClient(null)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
                {loadingHistory ? (
                  <div className="text-center py-10 text-gray-500">Loading history...</div>
                ) : history.length === 0 ? (
                  <div className="text-center py-10 text-gray-500">No messages yet.</div>
                ) : (
                  history.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}
                    >
                      <div className={`max-w-[80%] p-4 rounded-2xl shadow-sm ${
                        msg.role === 'user' 
                          ? 'bg-white text-gray-800 rounded-tl-none' 
                          : 'bg-blue-600 text-white rounded-tr-none'
                      }`}>
                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                        <p className={`text-[10px] mt-2 opacity-70 ${msg.role === 'user' ? 'text-gray-500' : 'text-blue-100'}`}>
                          {new Date(msg.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-4 bg-white border-t border-gray-100 flex justify-center">
                <button 
                  onClick={() => setHistoryClient(null)}
                  className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Close History
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {editingClient && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
              <form onSubmit={handleSave}>
                <div className="p-6 border-b border-gray-100">
                  <h2 className="text-2xl font-bold text-gray-900">
                    {editingClient.id ? 'Edit Client' : 'Add New Client'}
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Client Name</label>
                      <input 
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black"
                        value={editingClient.client_name}
                        onChange={(e) => setEditingClient({...editingClient, client_name: e.target.value})}
                        placeholder="e.g. John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Telegram Chat ID</label>
                      <input 
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black"
                        value={editingClient.telegram_chat_id}
                        onChange={(e) => setEditingClient({...editingClient, telegram_chat_id: e.target.value})}
                        placeholder="e.g. 123456789"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Project Context</label>
                    <textarea 
                      required
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black"
                      value={editingClient.project_context}
                      onChange={(e) => setEditingClient({...editingClient, project_context: e.target.value})}
                      placeholder="Background about the project, tech stack, current status..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Specific Instructions</label>
                    <textarea 
                      required
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-black"
                      value={editingClient.specific_instructions}
                      onChange={(e) => setEditingClient({...editingClient, specific_instructions: e.target.value})}
                      placeholder="How to reply? Friendly, formal? Any specific things to mention or avoid?"
                    />
                  </div>
                  <div className="flex items-center gap-2 py-2">
                    <input 
                      type="checkbox" 
                      id="is_automated"
                      className="w-4 h-4 text-blue-600 rounded"
                      checked={editingClient.is_automated}
                      onChange={(e) => setEditingClient({...editingClient, is_automated: e.target.checked})}
                    />
                    <label htmlFor="is_automated" className="text-sm font-medium text-gray-700">
                      Enable automation for this client
                    </label>
                  </div>
                </div>
                <div className="p-6 bg-gray-50 flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setEditingClient(null)}
                    className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
                  >
                    <Save size={18} />
                    Save Client
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
/** test comment */