import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Search, 
  FileText, 
  Sparkles, 
  ShieldAlert, 
  CheckCircle2, 
  ExternalLink, 
  Clock, 
  Users, 
  ArrowRight, 
  Zap, 
  BookOpen,
  MapPin,
  RefreshCw,
  MessageSquare
} from 'lucide-react';
import api from '../../lib/api';

export default function CopilotModule() {
  const [activeTab, setActiveTab] = useState('chat'); // 'chat', 'semantic', 'briefs'
  
  // Chat States
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: 'Greetings Commander. I am your Karnataka Police AI Intelligence Copilot. How can I assist your investigation today?',
      confidence: 0.98,
      citations: [],
      visual_action: null
    }
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Semantic Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Case Briefs States
  const [casesList, setCasesList] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState('');
  const [caseBrief, setCaseBrief] = useState(null);
  const [briefLoading, setBriefLoading] = useState(false);

  // Load Cases List
  useEffect(() => {
    api.get('/api/copilot/cases')
      .then(res => {
        setCasesList(res.cases || []);
        if (res.cases && res.cases.length > 0) {
          setSelectedCaseId(res.cases[0].id);
        }
      })
      .catch(err => console.error("Cases list error:", err));
  }, []);

  // Fetch Case Brief when selectedCaseId changes
  useEffect(() => {
    if (!selectedCaseId) return;
    setBriefLoading(true);
    api.get(`/api/copilot/cases/${selectedCaseId}/ai-summary`)
      .then(res => setCaseBrief(res))
      .catch(err => console.error("Case brief error:", err))
      .finally(() => setBriefLoading(false));
  }, [selectedCaseId]);

  // Send Chat Question
  const handleSendChat = async (questionText) => {
    const q = questionText || inputQuery;
    if (!q.trim()) return;

    const userMsg = { sender: 'user', text: q };
    setMessages(prev => [...prev, userMsg]);
    if (!questionText) setInputQuery('');
    setChatLoading(true);

    try {
      const res = await api.post('/api/copilot/ask', { question: q });
      const aiMsg = {
        sender: 'ai',
        text: res.answer,
        confidence: res.confidence_score,
        citations: res.grounding?.evidence_citations || [],
        visual_action: res.recommended_visual_action
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error("Copilot chat error:", err);
      setMessages(prev => [...prev, {
        sender: 'ai',
        text: 'Error processing intelligence request. Please ensure backend RAG engine is running.',
        confidence: 0.0,
        citations: []
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Run Semantic Vector Search
  const handleSemanticSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    try {
      const res = await api.post('/api/copilot/search/semantic', { query: searchQuery, top_k: 5 });
      setSearchResults(res.results || []);
    } catch (err) {
      console.error("Semantic search error:", err);
    } finally {
      setSearchLoading(false);
    }
  };

  const samplePrompts = [
    "What are the top theft hotspots in Indiranagar?",
    "Find cases involving serial vehicle theft in Koramangala",
    "Summarize linked suspects for cyber fraud mule accounts",
    "Which beats show highest crime velocity this week?"
  ];

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] overflow-hidden font-sans text-slate-200 select-none">
      {/* Top Header & Navigation Tabs */}
      <div className="bg-[#121824] border-b border-slate-800 p-3 z-30 flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-950/60 border border-cyan-500/40 rounded-lg text-cyan-400">
            <Bot className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-sm font-bold tracking-wider text-slate-100 uppercase">
                AI Copilot & Investigation Suite
              </h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-500/30">
                Claude API RAG
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Natural Language Intelligence, Evidence Vector Search & Case Briefs
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 bg-[#0a0e14] p-1 rounded border border-slate-800 font-mono text-xs">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'chat' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Intelligence Chat
          </button>

          <button
            onClick={() => setActiveTab('semantic')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'semantic' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Semantic Vector Search
          </button>

          <button
            onClick={() => setActiveTab('briefs')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'briefs' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> AI Case Briefs
          </button>
        </div>
      </div>

      {/* Main Workspace View */}
      {activeTab === 'chat' ? (
        /* Natural Language Chat View */
        <div className="flex-1 flex flex-col justify-between p-4 overflow-hidden relative font-mono">
          {/* Sample Question Chips */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="text-[10px] text-slate-500 uppercase font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-cyan-400" /> Suggested Prompts:
            </span>
            {samplePrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSendChat(p)}
                className="px-2.5 py-1 rounded bg-[#121824] hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/40 text-slate-300 text-xs transition text-left"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-3">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 text-xs ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-7 h-7 rounded-lg bg-cyan-950 border border-cyan-500/40 text-cyan-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-2xl p-3.5 rounded-xl border space-y-2 ${
                  msg.sender === 'user'
                    ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-100 rounded-tr-none'
                    : 'bg-[#121824] border-slate-800 text-slate-200 rounded-tl-none shadow-xl'
                }`}>
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
                    <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                      {msg.sender === 'user' ? 'Commander Request' : 'Karnataka AI Intelligence Copilot'}
                    </span>
                    {msg.sender === 'ai' && msg.confidence > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30 font-bold">
                        {(msg.confidence * 100).toFixed(0)}% RAG Confidence
                      </span>
                    )}
                  </div>

                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                  {/* Evidence Citations */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/80 space-y-1">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Grounded Evidence Citations:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citations.map((cite, cIdx) => (
                          <span 
                            key={cIdx}
                            className="px-2 py-0.5 rounded bg-[#0a0e14] border border-cyan-500/30 text-cyan-300 text-[10px] flex items-center gap-1 font-bold"
                          >
                            <BookOpen className="w-3 h-3 text-cyan-400" /> {cite.id} — {cite.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommended Visual Action Hint */}
                  {msg.visual_action && (
                    <div className="pt-1 text-[10px] text-amber-400 font-bold flex items-center gap-1">
                      ⚡ Action Hint: Switch to <span className="underline">{msg.visual_action}</span> for spatial breakdown.
                    </div>
                  )}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono p-2">
                <RefreshCw className="w-4 h-4 animate-spin" /> Synthesizing grounded intelligence RAG response...
              </div>
            )}
          </div>

          {/* Input Field */}
          <div className="flex items-center gap-2 bg-[#121824] border border-slate-800 rounded-xl p-2 shadow-xl">
            <input
              type="text"
              placeholder="Ask Copilot any intelligence, case narrative, or hotspot question..."
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
              className="flex-1 bg-transparent border-none text-slate-100 text-xs px-3 focus:outline-none placeholder:text-slate-500 font-mono"
            />
            <button
              onClick={() => handleSendChat()}
              disabled={!inputQuery.trim()}
              className="px-4 py-2 rounded-lg bg-cyan-500 text-black font-bold hover:bg-cyan-400 transition disabled:opacity-40 flex items-center gap-1.5 text-xs"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </div>
        </div>
      ) : activeTab === 'semantic' ? (
        /* Semantic Vector Search View */
        <div className="flex-1 p-4 overflow-y-auto space-y-4 font-mono">
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
            <div className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Search className="w-4 h-4 text-cyan-400" /> FIR & Case Narrative Vector Similarity Search
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Enter natural language case query (e.g. 'cyber fraud mule account', 'night theft Indiranagar')..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSemanticSearch()}
                className="flex-1 bg-[#0a0e14] border border-slate-700 text-slate-100 rounded px-3 py-2 text-xs focus:border-cyan-400 outline-none"
              />
              <button
                onClick={handleSemanticSearch}
                className="px-4 py-2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-900 transition font-bold text-xs"
              >
                Search Vectors
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {searchResults.map((res, i) => (
              <div key={i} className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl text-xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-cyan-400 text-sm">{res.case_id}</span>
                    <span className="text-slate-400 font-semibold">({res.crime_type} at {res.station})</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 font-bold">
                    {(res.similarity_score * 100).toFixed(1)}% Cosine Match
                  </span>
                </div>

                <p className="text-slate-300 leading-relaxed">{res.narrative_text}</p>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Assigned Officer: <span className="text-slate-300">{res.assigned_officer}</span></span>
                  <span>District: <span className="text-slate-300">{res.district}</span></span>
                  <span>Status: <span className="text-amber-400 uppercase font-bold">{res.status}</span></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* AI Automated Case Briefs View */
        <div className="flex-1 p-4 overflow-y-auto space-y-4 font-mono">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Case Selection Sidebar */}
            <div className="lg:col-span-4 bg-[#121824] border border-slate-800 rounded-xl p-3 shadow-xl space-y-2 max-h-[80vh] overflow-y-auto">
              <div className="text-xs font-bold text-slate-200 uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" /> Active Investigation Cases
              </div>

              {casesList.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedCaseId(c.id)}
                  className={`p-2.5 rounded-lg border cursor-pointer transition text-xs space-y-1 ${
                    selectedCaseId === c.id 
                      ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-200 font-bold' 
                      : 'bg-[#0a0e14] border-slate-800 text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-100">{c.id}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 uppercase">
                      {c.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">{c.crime_type} — {c.station}</div>
                  <div className="text-[10px] text-slate-500">Officer: {c.assigned_officer}</div>
                </div>
              ))}
            </div>

            {/* AI Generated Brief Details */}
            <div className="lg:col-span-8 space-y-4">
              {caseBrief ? (
                <div className="bg-[#121824] border border-slate-800 rounded-xl p-5 shadow-xl space-y-4 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-cyan-400 uppercase tracking-wider">
                        AI Case Brief — {caseBrief.case_id}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {caseBrief.crime_type} Incident at {caseBrief.station} ({caseBrief.district})
                      </p>
                    </div>

                    <span className="px-3 py-1 rounded bg-amber-950 text-amber-400 border border-amber-500/40 font-bold uppercase">
                      {caseBrief.status}
                    </span>
                  </div>

                  {/* AI Summary Narrative */}
                  <div className="bg-[#0a0e14] p-3.5 rounded-lg border border-cyan-500/30 space-y-1">
                    <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> AI Summary & Risk Correlation:
                    </span>
                    <p className="text-slate-200 leading-relaxed text-xs">{caseBrief.ai_summary}</p>
                  </div>

                  {/* Timeline of Events */}
                  <div className="space-y-2">
                    <span className="text-[11px] text-slate-400 font-bold uppercase block border-b border-slate-800 pb-1">
                      📅 Investigation Event Timeline:
                    </span>
                    <div className="space-y-1.5">
                      {caseBrief.timeline.map((t, idx) => (
                        <div key={idx} className="flex items-start gap-3 bg-[#0a0e14] p-2 rounded border border-slate-800/80">
                          <span className="text-cyan-400 font-bold text-[10px] min-w-[110px]">{t.time}</span>
                          <span className="text-slate-300 text-xs">{t.event}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Module 3 Suspect Graph Links */}
                  <div className="space-y-2">
                    <span className="text-[11px] text-slate-400 font-bold uppercase block border-b border-slate-800 pb-1">
                      🔗 Linked Suspect Entities (Module 3 Graph):
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {caseBrief.linked_entities.map((e, idx) => (
                        <div key={idx} className="p-2 rounded bg-[#0a0e14] border border-slate-800 text-xs space-y-0.5">
                          <span className="font-bold text-slate-200 block">{e.name}</span>
                          <span className="text-[10px] text-amber-400 font-semibold">{e.role} ({e.type})</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recommended Next Steps */}
                  <div className="bg-[#0a0e14] p-3 rounded-lg border border-emerald-500/30 space-y-2">
                    <span className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1">
                      ⚡ AI Recommended Next Steps:
                    </span>
                    <ul className="space-y-1 list-disc list-inside text-slate-300 text-xs">
                      {caseBrief.recommended_next_steps.map((step, idx) => (
                        <li key={idx} className="text-slate-300">{step}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="bg-[#121824] border border-slate-800 rounded-xl p-12 text-center text-slate-500 text-xs">
                  Select a case from the sidebar to inspect AI investigation brief.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
