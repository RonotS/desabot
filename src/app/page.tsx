'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, MessageSquare, Power, Info, Settings } from 'lucide-react';

interface Client {
  id?: number;
  telegram_chat_id: string;
  client_name: string;
  project_context: string;
  specific_instructions: string;
  is_automated: boolean;
}

export default function Dashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [isSetupDone, setIsSetupDone] = useState(false);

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

  const runSetup = async () => {
    try {
      const res = await fetch('/api/setup');
      const data = await res.json();
      alert(data.message || data.error);
      setIsSetupDone(true);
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
            <p className="text-gray-500 mb-6">Start by adding a client and their project context.</p>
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
            {clients.map((client) => (
              <div key={client.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                <div className="p-6 border-b border-gray-100">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-bold text-gray-900">{client.client_name}</h3>
                    <button 
                      onClick={() => toggleAutomation(client)}
                      className={`p-2 rounded-full transition-colors ${client.is_automated ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'}`}
                      title={client.is_automated ? 'Deactivate' : 'Activate'}
                    >
                      <Power size={18} />
                    </button>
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
                    className="p-2 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                  >
                    <Settings size={18} />
                  </button>
                  <button 
                    onClick={() => client.id && handleDelete(client.id)}
                    className="p-2 text-red-600 hover:bg-red-100 rounded transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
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
