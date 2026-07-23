import React, { useState, useEffect, useRef } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { 
  Share2, 
  Search, 
  Layers, 
  User, 
  Car, 
  Phone, 
  CreditCard, 
  Route, 
  Award, 
  Info, 
  RefreshCw,
  Zap,
  CheckCircle2,
  Globe,
  ShieldAlert,
  Users,
  DollarSign,
  Maximize2
} from 'lucide-react';
import api from '../../lib/api';

export default function NetworkModule() {
  // Graph & View Mode States
  const [activeTab, setActiveTab] = useState('explorer'); // 'explorer', 'communities', 'anomalies'
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [filteredGraph, setFilteredGraph] = useState({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEntityDetails, setSelectedEntityDetails] = useState(null);
  
  // Search & Type Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Shortest Path States
  const [sourceId, setSourceId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [shortestPathResult, setShortestPathResult] = useState(null);
  const [pathHighlightNodeIds, setPathHighlightNodeIds] = useState(new Set());

  // Communities & Anomalies Data
  const [communitiesData, setCommunitiesData] = useState([]);
  const [anomaliesData, setAnomaliesData] = useState([]);
  const [centralityRankings, setCentralityRankings] = useState([]);
  const [loading, setLoading] = useState(false);

  const fgRef = useRef();

  // Load Graph & AI Data
  const loadNetworkData = async () => {
    setLoading(true);
    try {
      const gRes = await api.get('/api/network/graph');
      setGraphData(gRes || { nodes: [], links: [] });
      setFilteredGraph(gRes || { nodes: [], links: [] });

      const cRes = await api.get('/api/network/communities');
      setCommunitiesData(cRes.communities || []);

      const aRes = await api.get('/api/network/transaction-anomalies');
      setAnomaliesData(aRes.anomalies || []);

      const centRes = await api.get('/api/network/centrality');
      setCentralityRankings(centRes.rankings || []);
    } catch (err) {
      console.error("Network data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNetworkData();
  }, []);

  // Filter Graph based on Search & Type Filter
  useEffect(() => {
    if (!graphData.nodes) return;

    let nodes = graphData.nodes;
    if (typeFilter !== 'ALL') {
      nodes = nodes.filter(n => n.type === typeFilter);
    }
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      nodes = nodes.filter(n => n.name.toLowerCase().includes(term) || n.id.toLowerCase().includes(term));
    }

    const nodeIds = new Set(nodes.map(n => n.id));
    const links = (graphData.links || []).filter(l => 
      nodeIds.has(typeof l.source === 'object' ? l.source.id : l.source) &&
      nodeIds.has(typeof l.target === 'object' ? l.target.id : l.target)
    );

    setFilteredGraph({ nodes, links });
  }, [searchTerm, typeFilter, graphData]);

  // Handle Node Click
  const handleNodeClick = async (node) => {
    setSelectedNode(node);
    if (fgRef.current) {
      fgRef.current.centerAt(node.x, node.y, 1000);
      fgRef.current.zoom(3, 1000);
    }

    try {
      const details = await api.get(`/api/network/entity/${node.id}`);
      setSelectedEntityDetails(details);
    } catch (err) {
      console.error("Entity details error:", err);
    }
  };

  // Expand Node Neighborhood (Expand-on-Click)
  const handleExpandNeighborhood = async (nodeId) => {
    try {
      const expRes = await api.get(`/api/network/entity/${nodeId}/expand?max_hops=2`);
      if (expRes.nodes && expRes.nodes.length > 0) {
        setGraphData(prev => {
          const existingNodeIds = new Set(prev.nodes.map(n => n.id));
          const newNodes = expRes.nodes.filter(n => !existingNodeIds.has(n.id));

          const existingLinkKeys = new Set(prev.links.map(l => `${typeof l.source === 'object' ? l.source.id : l.source}-${typeof l.target === 'object' ? l.target.id : l.target}`));
          const newLinks = expRes.links.filter(l => !existingLinkKeys.has(`${l.source}-${l.target}`));

          return {
            nodes: [...prev.nodes, ...newNodes],
            links: [...prev.links, ...newLinks]
          };
        });
      }
    } catch (err) {
      console.error("Expand neighborhood error:", err);
    }
  };

  // Run Shortest Path Analysis
  const handleRunShortestPath = async () => {
    if (!sourceId || !targetId) return;
    try {
      const res = await api.get(`/api/network/path?source_id=${sourceId}&target_id=${targetId}`);
      setShortestPathResult(res);
      if (res.found && res.nodes) {
        const idSet = new Set(res.nodes.map(n => n.id));
        setPathHighlightNodeIds(idSet);
      } else {
        setPathHighlightNodeIds(new Set());
      }
    } catch (err) {
      console.error("Shortest path error:", err);
    }
  };

  // Color Mapping Helper
  const getNodeColor = (type) => {
    switch (type) {
      case 'person': return '#ff2a5f';      // Crimson Red
      case 'vehicle': return '#ffb703';     // Amber / Orange
      case 'phone': return '#00f0ff';       // Cyan / Electric Blue
      case 'account': return '#00e676';     // Emerald Green
      case 'device_ip': return '#a855f7';   // Purple (Cyber/IP)
      default: return '#94a3b8';
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] overflow-hidden font-sans text-slate-200 select-none">
      {/* Top Header & Navigation Tabs */}
      <div className="bg-[#121824] border-b border-slate-800 p-3 z-30 flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-950/60 border border-cyan-500/40 rounded-lg text-cyan-400">
            <Share2 className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-sm font-bold tracking-wider text-slate-100 uppercase">
                Criminal & Financial Network Intelligence
              </h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-500/30">
                Multi-Domain Graph
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              Physical Gang Syndicates & Cyber/UPI Fraud Ring Discovery
            </p>
          </div>
        </div>

        {/* Tab Selection Bar */}
        <div className="flex items-center gap-1 bg-[#0a0e14] p-1 rounded border border-slate-800 font-mono text-xs">
          <button
            onClick={() => setActiveTab('explorer')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'explorer' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" /> Graph Explorer
          </button>

          <button
            onClick={() => setActiveTab('communities')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'communities' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> Gangs & Fraud Rings ({communitiesData.length})
          </button>

          <button
            onClick={() => setActiveTab('anomalies')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'anomalies' ? 'bg-cyan-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <DollarSign className="w-3.5 h-3.5" /> Mule Velocity Anomalies ({anomaliesData.length})
          </button>
        </div>
      </div>

      {/* Main View Port */}
      {activeTab === 'explorer' ? (
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {/* Shortest Path Query Bar */}
          <div className="bg-[#0d121c] border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-3 font-mono text-xs z-20">
            <div className="flex items-center gap-3">
              <span className="text-cyan-400 font-bold flex items-center gap-1">
                <Route className="w-4 h-4" /> Link Chain Discovery:
              </span>

              <select
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                className="bg-[#0a0e14] border border-slate-700 text-slate-200 rounded px-2.5 py-1 text-xs focus:border-cyan-400 outline-none max-w-xs"
              >
                <option value="">Select Source Suspect...</option>
                {graphData.nodes?.map(n => (
                  <option key={n.id} value={n.id}>{n.name} ({n.type})</option>
                ))}
              </select>

              <span className="text-slate-500">➜</span>

              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="bg-[#0a0e14] border border-slate-700 text-slate-200 rounded px-2.5 py-1 text-xs focus:border-cyan-400 outline-none max-w-xs"
              >
                <option value="">Select Target Suspect...</option>
                {graphData.nodes?.map(n => (
                  <option key={n.id} value={n.id}>{n.name} ({n.type})</option>
                ))}
              </select>

              <button
                onClick={handleRunShortestPath}
                disabled={!sourceId || !targetId}
                className="px-3 py-1 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-900 transition disabled:opacity-40 font-bold"
              >
                Find Shortest Path
              </button>
            </div>

            {shortestPathResult && (
              <div className="flex items-center gap-2">
                {shortestPathResult.found ? (
                  <span className="text-emerald-400 font-bold flex items-center gap-1 bg-emerald-950/60 px-2.5 py-0.5 rounded border border-emerald-500/40">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Link Chain Found ({shortestPathResult.path_length} Hops)
                  </span>
                ) : (
                  <span className="text-red-400 font-bold bg-red-950/60 px-2.5 py-0.5 rounded border border-red-500/40">
                    No Direct Link Path
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 flex relative overflow-hidden">
            {/* Force Graph Canvas */}
            <div className="flex-1 relative bg-[#0a0e14]">
              <ForceGraph2D
                ref={fgRef}
                graphData={filteredGraph}
                nodeLabel={(node) => `${node.name} (${node.type.toUpperCase()}) - Degree: ${node.degree}`}
                nodeColor={(node) => pathHighlightNodeIds.has(node.id) ? '#ffff00' : getNodeColor(node.type)}
                nodeVal={(node) => pathHighlightNodeIds.has(node.id) ? 12 : Math.max(4, node.degree * 2)}
                linkColor={() => '#1e293b'}
                linkWidth={(link) => (link.weight || 1.0) * 1.5}
                onNodeClick={handleNodeClick}
                backgroundColor="#0a0e14"
                nodeCanvasObject={(node, ctx, globalScale) => {
                  const label = node.name;
                  const fontSize = 11 / globalScale;
                  const radius = pathHighlightNodeIds.has(node.id) ? 8 : Math.max(5, node.degree * 1.5);

                  ctx.beginPath();
                  ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI, false);
                  ctx.fillStyle = pathHighlightNodeIds.has(node.id) ? '#ffff00' : getNodeColor(node.type);
                  ctx.fill();

                  if (selectedNode && selectedNode.id === node.id) {
                    ctx.strokeStyle = '#ffffff';
                    ctx.lineWidth = 2 / globalScale;
                    ctx.stroke();
                  }

                  ctx.font = `${fontSize}px JetBrains Mono, sans-serif`;
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.fillStyle = '#e2e8f0';
                  ctx.fillText(label, node.x, node.y + radius + 8);
                }}
              />

              {/* Legend Overlay */}
              <div className="absolute top-4 left-4 z-10 bg-[#121824]/90 border border-slate-800 rounded-lg p-3 shadow-2xl backdrop-blur font-mono text-xs space-y-1.5">
                <div className="text-[10px] text-slate-400 font-bold uppercase border-b border-slate-800 pb-1">
                  Entity Legend
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ff2a5f]"></span>
                  <span className="text-slate-300">Person / Suspect</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#ffb703]"></span>
                  <span className="text-slate-300">Vehicle Registration</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00f0ff]"></span>
                  <span className="text-slate-300">Phone Number (CDR)</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00e676]"></span>
                  <span className="text-slate-300">Mule Bank / UPI Account</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#a855f7]"></span>
                  <span className="text-slate-300">Cyber Device / IP Address</span>
                </div>
              </div>
            </div>

            {/* Right Inspector Drawer */}
            <aside className="w-80 bg-[#0d121c] border-l border-slate-800 flex flex-col justify-between p-3 font-mono text-xs space-y-3 z-20 overflow-y-auto">
              <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                  <span className="font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-cyan-400" /> Entity Inspector
                  </span>
                  {selectedEntityDetails && (
                    <button
                      onClick={() => handleExpandNeighborhood(selectedEntityDetails.id)}
                      className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-900 transition flex items-center gap-1 font-bold"
                    >
                      <Maximize2 className="w-3 h-3" /> Expand 2-Hops
                    </button>
                  )}
                </div>

                {selectedEntityDetails ? (
                  <div className="space-y-2">
                    <div>
                      <span className="text-slate-500 text-[10px] block">Entity Name:</span>
                      <span className="text-slate-100 font-bold text-sm">{selectedEntityDetails.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-[10px] block">Entity ID:</span>
                      <span className="text-cyan-300 font-bold">{selectedEntityDetails.id}</span>
                    </div>

                    {selectedEntityDetails.metadata && (
                      <div className="bg-[#0a0e14] p-2 rounded border border-slate-800 text-[11px]">
                        <span className="text-slate-500 text-[10px] block mb-1">Metadata Attributes:</span>
                        <pre className="text-slate-300 overflow-x-auto whitespace-pre-wrap">
                          {selectedEntityDetails.metadata}
                        </pre>
                      </div>
                    )}

                    <div>
                      <span className="text-slate-500 text-[10px] block mb-1">
                        Direct Connections ({selectedEntityDetails.connections_count}):
                      </span>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {selectedEntityDetails.connections.map((c, i) => (
                          <div key={i} className="p-1.5 rounded bg-[#0a0e14] border border-slate-800/80 text-[11px] flex items-center justify-between">
                            <div>
                              <span className="text-slate-200 font-bold">{c.connected_entity.name}</span>
                              <span className="text-slate-500 text-[10px] block">Rel: {c.relationship_type}</span>
                            </div>
                            <span className="text-cyan-400 text-[10px]">w: {c.weight}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500 text-[11px] py-6 text-center">
                    Click any node on the graph to inspect entity attributes & direct links.
                  </p>
                )}
              </div>

              {/* Centrality Leaderboard */}
              <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 shadow-xl flex-1">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                  <span className="font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-400" /> Centrality Leaderboard
                  </span>
                </div>

                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {centralityRankings.slice(0, 6).map((rank, idx) => (
                    <div 
                      key={rank.id}
                      onClick={() => handleNodeClick(rank)}
                      className="p-2 rounded bg-[#0a0e14] hover:bg-slate-800 border border-slate-800/80 cursor-pointer transition text-[11px] flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-amber-400 font-bold">#{idx + 1}</span>
                          <span className="text-slate-200 font-bold">{rank.name}</span>
                        </div>
                        <span className="text-slate-500 text-[10px]">{rank.type}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-cyan-400 font-bold text-[10px] block">PR: {rank.pagerank_score}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : activeTab === 'communities' ? (
        /* Gangs & Cyber Fraud Rings Discovered Tab */
        <div className="flex-1 p-4 overflow-y-auto space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" /> Community Detection: Discovered Gangs & Fraud Rings
              </h3>
              <p className="text-xs text-slate-400">
                Louvain & Greedy Modularity clustering on multi-relational graphs
              </p>
            </div>
            <span className="px-2.5 py-1 rounded bg-amber-950 text-amber-400 border border-amber-500/40 text-xs font-bold">
              {communitiesData.length} Rings Identified
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {communitiesData.map((ring) => (
              <div key={ring.community_id} className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-cyan-400 text-sm">{ring.community_id}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      ring.community_type.includes('Cyber') ? 'bg-purple-950 text-purple-300 border border-purple-500/40' : 'bg-red-950 text-red-300 border border-red-500/40'
                    }`}>
                      {ring.community_type}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{ring.member_count} Entities</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-[#0a0e14] p-2.5 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase block font-bold">👑 Gang Leader / Influencer</span>
                    <span className="text-amber-400 font-bold text-xs">{ring.leader.name}</span>
                    <span className="text-[10px] text-slate-400 block">PageRank: {ring.leader.pagerank_score}</span>
                  </div>

                  <div className="bg-[#0a0e14] p-2.5 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-500 uppercase block font-bold">🔄 Middleman / Broker</span>
                    <span className="text-cyan-400 font-bold text-xs">{ring.middleman_broker.name}</span>
                    <span className="text-[10px] text-slate-400 block">Betweenness: {ring.middleman_broker.betweenness_score}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 block mb-1 uppercase font-bold">Ring Members & Accounts:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ring.members.map((m) => (
                      <span 
                        key={m.id}
                        className={`px-2 py-0.5 rounded text-[11px] border ${
                          m.is_leader ? 'bg-amber-950 text-amber-300 border-amber-500/50 font-bold' :
                          m.is_middleman ? 'bg-cyan-950 text-cyan-300 border-cyan-500/50 font-bold' :
                          'bg-[#0a0e14] text-slate-300 border-slate-800'
                        }`}
                      >
                        {m.name} ({m.type})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Mule Velocity Transaction Anomalies Tab */
        <div className="flex-1 p-4 overflow-y-auto space-y-4 font-mono">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" /> Mule Account & Financial Velocity Anomalies
              </h3>
              <p className="text-xs text-slate-400">
                High-frequency transaction links across UPI IDs and accounts
              </p>
            </div>
            <span className="px-2.5 py-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-xs font-bold">
              {anomaliesData.length} Velocity Spikes
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {anomaliesData.map((anom, idx) => (
              <div key={idx} className="bg-[#121824] border border-emerald-500/30 rounded-xl p-4 shadow-xl space-y-2">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-emerald-400 text-xs">{anom.anomaly_flag}</span>
                  <span className="px-2 py-0.5 rounded bg-red-950 text-red-400 border border-red-500/40 text-[10px] font-bold">
                    Risk Score: {anom.risk_score} / 100
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs py-1">
                  <div>
                    <span className="text-slate-500 text-[10px] block">Sender Account:</span>
                    <span className="text-slate-200 font-bold">{anom.source.name}</span>
                  </div>
                  <span className="text-emerald-400 font-bold">━━━[{anom.transaction_velocity_weight}x velocity]━━━►</span>
                  <div className="text-right">
                    <span className="text-slate-500 text-[10px] block">Receiver Mule UPI:</span>
                    <span className="text-slate-200 font-bold">{anom.target.name}</span>
                  </div>
                </div>

                <div className="text-[11px] text-amber-300 font-bold bg-[#0a0e14] p-2 rounded border border-slate-800">
                  ⚡ Recommended Action: {anom.recommendation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
