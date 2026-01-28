'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Save, MessageSquare, Power, Info, Settings, History, X, Sparkles, Clock, Calendar, Users, FileText, CheckSquare, Loader2 } from 'lucide-react';

interface Client {
  id?: number;
  telegram_chat_id: string;
  client_name: string;
  project_context: string;
  specific_instructions: string;
  is_automated: boolean;
  response_mode: 'always' | 'command' | 'away';
  away_start: string;
  away_end: string;
  away_date_start: string;
  away_date_end: string;
}

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  sender_name: string;
  created_at: string;
}

export default function Dashboard() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [historyClient, setHistoryClient] = useState<Client | null>(null);
  const [history, setHistory] = useState<Message[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisType, setAnalysisType] = useState<'summary' | 'tasks' | null>(null);
  const [analysisClient, setAnalysisClient] = useState<Client | null>(null);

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

  const runAnalysis = async (client: Client, type: 'summary' | 'tasks') => {
    setAnalysisClient(client);
    setAnalysisType(type);
    setAnalysisLoading(true);
    setAnalysisResult(null);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId: client.id, action: type }),
      });
      const data = await res.json();
      if (data.result) {
        setAnalysisResult(data.result);
      } else {
        setAnalysisResult(data.error || "No result generated.");
      }
    } catch (err) {
      setAnalysisResult("Analysis failed. Please try again.");
    } finally {
      setAnalysisLoading(false);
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
            <p className="text-gray-600 mt-1 text-sm font-medium uppercase tracking-wider">Project Assistance & Automation</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={runSetup}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg flex items-center gap-2 transition-colors text-sm font-bold"
            >
              <Settings size={18} />
              Setup DB
            </button>
            <button 
              onClick={() => setEditingClient({ 
                telegram_chat_id: '', 
                client_name: '', 
                project_context: '', 
                specific_instructions: '', 
                is_automated: false,
                response_mode: 'always',
                away_start: '18:00',
                away_end: '08:00',
                away_date_start: '',
                away_date_end: ''
              })}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 transition-colors text-sm font-bold shadow-lg shadow-blue-200"
            >
              <Plus size={18} />
              New Project Group
            </button>
          </div>
        </header>

        {loading ? (
          <div className="text-center py-20 text-gray-500 font-medium">Loading projects...</div>
        ) : clients.length === 0 && !editingClient ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-20 text-center">
            <Users className="mx-auto text-gray-300 mb-4" size={64} />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Active Projects</h3>
            <p className="text-gray-500 mb-8 max-w-sm mx-auto">Add a project group manually or wait for the bot to be added to a Telegram group.</p>
            <button 
              onClick={() => setEditingClient({ 
                telegram_chat_id: '', 
                client_name: '', 
                project_context: '', 
                specific_instructions: '', 
                is_automated: false,
                response_mode: 'always',
                away_start: '18:00',
                away_end: '08:00',
                away_date_start: '',
                away_date_end: ''
              })}
              className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold inline-flex items-center gap-2 hover:bg-blue-700 transition-all shadow-xl shadow-blue-100"
            >
              <Plus size={20} />
              Add First Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((client) => {
              const isNew = client.project_context === 'Discovered Project Group';
              return (
                <div key={client.id} className={`bg-white rounded-2xl shadow-sm border overflow-hidden flex flex-col transition-all hover:shadow-md ${isNew ? 'border-amber-200 ring-4 ring-amber-50/50' : 'border-gray-200'}`}>
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 leading-tight">
                          {client.client_name}
                          {isNew && (
                            <span className="bg-amber-100 text-amber-700 text-[9px] uppercase font-black px-2 py-0.5 rounded-md flex items-center gap-1 shrink-0">
                              <Sparkles size={10} />
                              Discovered
                            </span>
                          )}
                        </h3>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button 
                          onClick={() => fetchHistory(client)}
                          className="p-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors"
                          title="View History"
                        >
                          <History size={18} />
                        </button>
                        <button
                          onClick={() => runAnalysis(client, 'summary')}
                          className="p-2 bg-purple-50 text-purple-600 rounded-xl hover:bg-purple-100 transition-colors"
                          title="Daily Summary"
                        >
                          <FileText size={18} />
                        </button>
                        <button
                          onClick={() => runAnalysis(client, 'tasks')}
                          className="p-2 bg-teal-50 text-teal-600 rounded-xl hover:bg-teal-100 transition-colors"
                          title="Extract Tasks"
                        >
                          <CheckSquare size={18} />
                        </button>
                        <button 
                          onClick={() => toggleAutomation(client)}
                          className={`p-2 rounded-xl transition-colors ${client.is_automated ? 'bg-green-100 text-green-600 shadow-inner' : 'bg-gray-100 text-gray-400'}`}
                          title={client.is_automated ? 'Deactivate' : 'Activate'}
                        >
                          <Power size={18} />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-400 uppercase text-[10px] w-20">Chat ID:</span>
                        <code className="bg-gray-50 px-2 py-0.5 rounded text-gray-600 text-xs border border-gray-100">{client.telegram_chat_id}</code>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-400 uppercase text-[10px] w-20">Strategy:</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest ${
                          client.response_mode === 'always' ? 'bg-green-50 text-green-700' :
                          client.response_mode === 'command' ? 'bg-blue-50 text-blue-700' :
                          'bg-amber-50 text-amber-700'
                        }`}>
                          {client.response_mode || 'always'}
                        </span>
                      </div>
                      {client.response_mode === 'away' && (
                        <div className="pl-20 -mt-1 space-y-1">
                          <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-600 uppercase">
                            <Clock size={12} />
                            {client.away_start} - {client.away_end}
                          </p>
                          {client.away_date_start && (
                            <p className="flex items-center gap-1.5 text-[10px] font-bold text-amber-600 uppercase">
                              <Calendar size={12} />
                              {client.away_date_start} to {client.away_date_end}
                            </p>
                          )}
                        </div>
                      )}
                      <div className="mt-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <span className="font-bold text-gray-400 uppercase text-[10px] block mb-1">Context Summary:</span>
                        <p className="text-gray-700 text-xs line-clamp-3 leading-relaxed italic">
                          "{client.project_context}"
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50/50 flex justify-end gap-2 mt-auto">
                    <button 
                      onClick={() => setEditingClient(client)}
                      className="px-3 py-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
                    >
                      <Settings size={14} />
                      {isNew ? 'Configure' : 'Manage'}
                    </button>
                    <button 
                      onClick={() => client.id && handleDelete(client.id)}
                      className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Analysis Modal */}
        {analysisClient && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl h-[85vh] flex flex-col overflow-hidden border border-white/20">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${analysisType === 'summary' ? 'bg-purple-100 text-purple-600' : 'bg-teal-100 text-teal-600'}`}>
                    {analysisType === 'summary' ? <FileText size={24} /> : <CheckSquare size={24} />}
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-gray-900 leading-tight">{analysisClient.client_name}</h2>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-0.5">
                      {analysisType === 'summary' ? '24h Intelligence Brief' : 'Action Item Extraction'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setAnalysisClient(null)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50 scrollbar-hide">
                {analysisLoading ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-4">
                    <Loader2 size={48} className="animate-spin text-blue-600" />
                    <p className="font-bold text-xs uppercase tracking-widest animate-pulse">Analyzing Project Data...</p>
                  </div>
                ) : (
                  <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 prose prose-blue max-w-none">
                     {analysisResult ? (
                       <div className="whitespace-pre-wrap leading-relaxed font-medium text-gray-700">
                         {analysisResult}
                       </div>
                     ) : (
                       <div className="text-center text-gray-400">
                         <p>No data returned.</p>
                       </div>
                     )}
                  </div>
                )}
              </div>
              <div className="p-6 bg-white border-t border-gray-100 flex justify-center">
                <button
                  onClick={() => setAnalysisClient(null)}
                  className="px-10 py-3 bg-gray-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-800 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-gray-200"
                >
                  Close Report
                </button>
              </div>
            </div>
          </div>
        )}

        {/* History Modal */}
        {historyClient && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl h-[85vh] flex flex-col overflow-hidden border border-white/20">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
                <div className="flex items-center gap-4">
                  <div className="bg-blue-100 p-3 rounded-2xl text-blue-600">
                    <Users size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-gray-900 leading-tight">{historyClient.client_name}</h2>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-0.5">Live Feed History</p>
                  </div>
                </div>
                <button 
                  onClick={() => setHistoryClient(null)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50 scrollbar-hide">
                {loadingHistory ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-4">
                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <p className="font-bold text-xs uppercase tracking-widest">Accessing Logs...</p>
                  </div>
                ) : history.length === 0 ? (
                  <div className="text-center py-20 text-gray-400">
                    <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
                    <p className="font-bold text-xs uppercase tracking-widest">No signals recorded yet.</p>
                  </div>
                ) : (
                  history.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-center gap-2 mb-1.5 px-2">
                        <span className={`text-[10px] font-black uppercase tracking-widest ${msg.role === 'user' ? 'text-gray-400' : 'text-blue-600'}`}>
                          {msg.sender_name || (msg.role === 'user' ? 'Unknown User' : 'DesaBot')}
                        </span>
                        <span className="text-[10px] text-gray-300 font-medium">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm border ${
                        msg.role === 'user' 
                          ? 'bg-white text-gray-800 rounded-tl-none border-gray-100' 
                          : 'bg-blue-600 text-white rounded-tr-none border-blue-500 shadow-lg shadow-blue-100'
                      }`}>
                        <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-6 bg-white border-t border-gray-100 flex justify-center">
                <button 
                  onClick={() => setHistoryClient(null)}
                  className="px-10 py-3 bg-gray-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-800 transition-all hover:scale-105 active:scale-95 shadow-xl shadow-gray-200"
                >
                  Terminate View
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {editingClient && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] overflow-y-auto border border-white/20">
              <form onSubmit={handleSave}>
                <div className="p-8 border-b border-gray-100 bg-white sticky top-0 z-10">
                  <h2 className="text-2xl font-black text-gray-900">
                    {editingClient.id ? 'Configure Project' : 'Initialize New Group'}
                  </h2>
                  <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mt-1">Project Metadata & Logic</p>
                </div>
                <div className="p-8 space-y-8">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Internal Title</label>
                      <input 
                        required
                        className="w-full px-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none text-gray-900 font-bold transition-all"
                        value={editingClient.client_name}
                        onChange={(e) => setEditingClient({...editingClient, client_name: e.target.value})}
                        placeholder="Project X Group"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Telegram Chat ID</label>
                      <input 
                        required
                        className="w-full px-5 py-3 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none text-gray-900 font-bold transition-all"
                        value={editingClient.telegram_chat_id}
                        onChange={(e) => setEditingClient({...editingClient, telegram_chat_id: e.target.value})}
                        placeholder="-100123456789"
                      />
                    </div>
                  </div>

                  <div className="bg-blue-600 p-8 rounded-[2rem] shadow-2xl shadow-blue-200 space-y-6">
                    <h3 className="text-xs font-black text-blue-100 uppercase tracking-[0.2em] flex items-center gap-2">
                      <Sparkles size={16} />
                      Automation Matrix
                    </h3>
                    
                    <div>
                      <label className="block text-[10px] font-black text-white/70 mb-3 uppercase tracking-widest">Active Response Logic</label>
                      <div className="grid grid-cols-3 gap-3">
                        {(['always', 'command', 'away'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setEditingClient({...editingClient, response_mode: mode})}
                            className={`px-4 py-3 rounded-2xl text-[10px] font-black tracking-widest transition-all border-2 ${
                              editingClient.response_mode === mode 
                                ? 'bg-white text-blue-600 border-white shadow-xl' 
                                : 'bg-blue-700/50 text-blue-100 border-blue-500 hover:border-blue-300'
                            }`}
                          >
                            {mode.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    {editingClient.response_mode === 'away' && (
                      <div className="space-y-6 animate-in zoom-in-95 duration-200">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-black text-white/70 mb-2 uppercase tracking-widest flex items-center gap-2">
                              <Calendar size={14} /> Start Date
                            </label>
                            <input 
                              type="date"
                              className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-2xl outline-none focus:bg-white focus:text-blue-600 focus:border-white text-white font-bold transition-all"
                              value={editingClient.away_date_start || ''}
                              onChange={(e) => setEditingClient({...editingClient, away_date_start: e.target.value})}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-black text-white/70 mb-2 uppercase tracking-widest flex items-center gap-2">
                              <Calendar size={14} /> End Date
                            </label>
                            <input 
                              type="date"
                              className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-2xl outline-none focus:bg-white focus:text-blue-600 focus:border-white text-white font-bold transition-all"
                              value={editingClient.away_date_end || ''}
                              onChange={(e) => setEditingClient({...editingClient, away_date_end: e.target.value})}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-black text-white/70 mb-2 uppercase tracking-widest flex items-center gap-2">
                              <Clock size={14} /> Active From
                            </label>
                            <input 
                              type="time"
                              className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-2xl outline-none focus:bg-white focus:text-blue-600 focus:border-white text-white font-bold transition-all"
                              value={editingClient.away_start}
                              onChange={(e) => setEditingClient({...editingClient, away_start: e.target.value})}
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-black text-white/70 mb-2 uppercase tracking-widest flex items-center gap-2">
                              <Clock size={14} /> Active Until
                            </label>
                            <input 
                              type="time"
                              className="w-full px-4 py-3 bg-white/10 border-2 border-white/20 rounded-2xl outline-none focus:bg-white focus:text-blue-600 focus:border-white text-white font-bold transition-all"
                              value={editingClient.away_end}
                              onChange={(e) => setEditingClient({...editingClient, away_end: e.target.value})}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {editingClient.response_mode === 'command' && (
                      <div className="bg-white/10 p-4 rounded-2xl border border-white/10">
                        <p className="text-[10px] text-white font-bold italic tracking-wider flex items-center gap-2">
                          <Info size={14} /> 
                          Bot only triggers on messages starting with "/"
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Project Wiki (AI Context)</label>
                    <textarea 
                      required
                      rows={4}
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-[1.5rem] focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none text-gray-900 font-medium transition-all leading-relaxed"
                      value={editingClient.project_context}
                      onChange={(e) => setEditingClient({...editingClient, project_context: e.target.value})}
                      placeholder="Define the project scope, tech stack, and key stakeholders..."
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Behavioral Directives</label>
                    <textarea 
                      required
                      rows={3}
                      className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-[1.5rem] focus:ring-4 focus:ring-blue-100 focus:border-blue-500 outline-none text-gray-900 font-medium transition-all leading-relaxed"
                      value={editingClient.specific_instructions}
                      onChange={(e) => setEditingClient({...editingClient, specific_instructions: e.target.value})}
                      placeholder="Tone of voice, specific constraints, or people to watch for..."
                    />
                  </div>
                  
                  <div className="bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
                    <label htmlFor="is_automated_toggle" className="flex items-center justify-between w-full cursor-pointer">
                      <div>
                        <h4 className="text-sm font-black text-gray-900 uppercase tracking-wider">Master Control</h4>
                        <p className="text-[10px] text-gray-400 font-bold uppercase mt-1">Global AI Engagement Toggle</p>
                      </div>
                      <div className="relative inline-flex items-center">
                        <input 
                          type="checkbox" 
                          id="is_automated_toggle"
                          className="sr-only peer"
                          checked={editingClient.is_automated}
                          onChange={(e) => setEditingClient({...editingClient, is_automated: e.target.checked})}
                        />
                        <div className="w-14 h-8 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-6 peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-green-500"></div>
                      </div>
                    </label>
                  </div>
                </div>
                <div className="p-8 bg-gray-50 border-t border-gray-100 flex justify-end gap-4 sticky bottom-0 z-10">
                  <button 
                    type="button"
                    onClick={() => setEditingClient(null)}
                    className="px-8 py-3 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:text-gray-900 transition-colors"
                  >
                    Abort
                  </button>
                  <button 
                    type="submit"
                    className="px-12 py-4 bg-gray-900 text-white font-black text-[10px] uppercase tracking-widest rounded-2xl hover:bg-black transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-gray-200"
                  >
                    Sync Parameters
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
