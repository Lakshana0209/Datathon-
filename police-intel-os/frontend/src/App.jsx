import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Map, 
  TrendingUp, 
  Share2, 
  Bot, 
  Radio, 
  Navigation, 
  Bell, 
  Lock, 
  Activity, 
  RefreshCw, 
  Database,
  CheckCircle2,
  XCircle,
  AlertTriangle
} from 'lucide-react';
import api from './lib/api';
import wsClient from './lib/ws';
import CommandMapModule from './modules/command-map/CommandMapModule';
import PredictionsModule from './modules/predictions/PredictionsModule';
import NetworkModule from './modules/network/NetworkModule';
import CopilotModule from './modules/copilot/CopilotModule';
import FieldOpsModule from './modules/field-ops/FieldOpsModule';
import PatrolModule from './modules/patrol/PatrolModule';
import AlertsModule from './modules/alerts/AlertsModule';
import GovernanceModule from './modules/governance/GovernanceModule';

export default function App() {
  const [activeModule, setActiveModule] = useState('command-map');
  const [healthStatus, setHealthStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);

  const modules = [
    { id: 'command-map', name: '01. Live Command Map', icon: Map },
    { id: 'predictions', name: '02. Risk Predictions', icon: TrendingUp },
    { id: 'network', name: '03. Entity Network Graph', icon: Share2 },
    { id: 'copilot', name: '04. Intelligence Copilot', icon: Bot },
    { id: 'field-ops', name: '05. Field Operations', icon: Radio },
    { id: 'patrol', name: '06. Patrol Dispatch', icon: Navigation },
    { id: 'alerts', name: '07. Live Alerts Stream', icon: Bell },
    { id: 'governance', name: '08. Audit & Governance', icon: Lock },
  ];

  const checkBackendHealth = async () => {
    setLoading(true);
    try {
      const data = await api.checkHealth();
      setHealthStatus(data);
    } catch (err) {
      setHealthStatus({ status: 'offline', error: err.message });
    } fontFinally: {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkBackendHealth();
    
    // Connect WebSocket
    wsClient.connect();
    const unsubscribe = wsClient.subscribe((data) => {
      if (data.event === 'status_change') {
        setWsConnected(data.isConnected);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0a0e14] text-slate-100 font-sans select-none overflow-hidden">
      {/* Top Header - Mission Control Style */}
      <header className="h-14 bg-[#121824] border-b border-slate-800 flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-950/60 border border-red-500/40 rounded-lg text-red-400">
            <ShieldAlert className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-mono text-sm font-bold tracking-wider text-slate-100 uppercase">
                Karnataka Police Intel OS
              </h1>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-500/30">
                v1.0-LIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              State Security Intelligence & Command Platform
            </p>
          </div>
        </div>

        {/* System Health Indicators */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-[#0a0e14] px-3 py-1.5 rounded border border-slate-800 text-xs font-mono">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">API:</span>
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            ) : healthStatus?.status === 'online' ? (
              <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> ONLINE
              </span>
            ) : (
              <span className="flex items-center gap-1 text-red-400 font-semibold">
                <XCircle className="w-3.5 h-3.5" /> OFFLINE
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 bg-[#0a0e14] px-3 py-1.5 rounded border border-slate-800 text-xs font-mono">
            <Activity className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400">WS Feed:</span>
            {wsConnected ? (
              <span className="text-cyan-400 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping inline-block"></span> CONNECTED
              </span>
            ) : (
              <span className="text-slate-500">DISCONNECTED</span>
            )}
          </div>

          <button 
            onClick={checkBackendHealth}
            className="p-1.5 hover:bg-slate-800 rounded transition text-slate-400 hover:text-white"
            title="Refresh System Health"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Module Sidebar */}
        <aside className="w-64 bg-[#0d121c] border-r border-slate-800 flex flex-col justify-between py-3 z-30">
          <div className="space-y-1 px-2">
            <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-500 font-semibold">
              Operational Modules
            </div>
            {modules.map((mod) => {
              const Icon = mod.icon;
              const isActive = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  onClick={() => setActiveModule(mod.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-mono transition text-left ${
                    isActive 
                      ? 'bg-cyan-950/50 text-cyan-300 border border-cyan-500/40 shadow-lg shadow-cyan-950/40 font-semibold' 
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                  <span>{mod.name}</span>
                </button>
              );
            })}
          </div>

          {/* Database Summary Box */}
          <div className="px-3 py-2">
            <div className="p-3 bg-[#121824] rounded border border-slate-800 font-mono text-xs">
              <div className="text-[10px] text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Database Records</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              </div>
              {healthStatus?.database?.counts ? (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Crimes:</span>
                    <span className="text-cyan-300 font-bold">{healthStatus.database.counts.crimes}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Entities:</span>
                    <span className="text-cyan-300 font-bold">{healthStatus.database.counts.entities}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Alerts:</span>
                    <span className="text-amber-400 font-bold">{healthStatus.database.counts.alerts}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Cases:</span>
                    <span className="text-emerald-400 font-bold">{healthStatus.database.counts.cases}</span>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500 text-[11px]">Waiting for health data...</p>
              )}
            </div>
          </div>
        </aside>

        {/* Primary Viewport */}
        <main className="flex-1 bg-[#0a0e14] relative flex flex-col overflow-hidden">
          {activeModule === 'command-map' ? (
            <CommandMapModule />
          ) : activeModule === 'predictions' ? (
            <PredictionsModule />
          ) : activeModule === 'network' ? (
            <NetworkModule />
          ) : activeModule === 'copilot' ? (
            <CopilotModule />
          ) : activeModule === 'field-ops' ? (
            <FieldOpsModule />
          ) : activeModule === 'patrol' ? (
            <PatrolModule />
          ) : activeModule === 'alerts' ? (
            <AlertsModule />
          ) : activeModule === 'governance' ? (
            <GovernanceModule />
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-center">
              <span className="text-slate-500 font-mono">Module not found</span>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
