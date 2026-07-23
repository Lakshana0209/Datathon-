import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  ShieldAlert, 
  Zap, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight, 
  AlertTriangle, 
  Radio, 
  Layers, 
  RefreshCw,
  Info,
  Flame
} from 'lucide-react';
import api from '../../lib/api';
import wsClient from '../../lib/ws';

export default function AlertsModule() {
  const [alerts, setAlerts] = useState([]);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [countdowns, setCountdowns] = useState({});
  const [loading, setLoading] = useState(false);
  const [triggerLoading, setTriggerLoading] = useState(false);

  // Fetch Active Alerts Stream
  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/alerts/active');
      const alertList = res.active_alerts || [];
      setAlerts(alertList);

      // Initialize 60s escalation countdown timers for active alerts
      const timerMap = {};
      alertList.forEach(a => {
        if (a.status === 'active') {
          timerMap[a.id] = a.command_routing?.escalation_sla_seconds || 60;
        }
      });
      setCountdowns(timerMap);
    } catch (err) {
      console.error("Alerts stream error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();

    // WebSocket real-time subscription for new live alerts
    const unsubscribe = wsClient.subscribe((data) => {
      if (data.event === 'alert_triggered' && data.alert) {
        setAlerts((prev) => [data.alert, ...prev]);
        setCountdowns((prev) => ({
          ...prev,
          [data.alert.id]: data.alert.command_routing?.escalation_sla_seconds || 60
        }));
      }
    });

    return () => unsubscribe();
  }, []);

  // Countdown Timer Interval Effect
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdowns((prevCountdowns) => {
        const updated = { ...prevCountdowns };
        let changed = false;

        Object.keys(updated).forEach((id) => {
          if (updated[id] > 0) {
            updated[id] -= 1;
            changed = true;
          }
        });

        return changed ? updated : prevCountdowns;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Trigger Live Test Alert Simulation
  const handleTriggerSimulation = async () => {
    setTriggerLoading(true);
    try {
      const res = await api.post('/api/alerts/trigger-simulation');
      if (res.alert) {
        setAlerts((prev) => [res.alert, ...prev]);
        setCountdowns((prev) => ({
          ...prev,
          [res.alert.id]: res.alert.command_routing?.escalation_sla_seconds || 60
        }));
      }
    } catch (err) {
      console.error("Trigger alert simulation error:", err);
    } finally {
      setTriggerLoading(false);
    }
  };

  // Acknowledge Alert
  const handleAcknowledgeAlert = async (alertId) => {
    try {
      await api.post(`/api/alerts/${alertId}/acknowledge`, { officer_id: 'OFF-101' });
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, status: 'acknowledged' } : a))
      );
      setCountdowns((prev) => {
        const updated = { ...prev };
        delete updated[alertId];
        return updated;
      });
    } catch (err) {
      console.error("Acknowledge alert error:", err);
    }
  };

  const filteredAlerts = alerts.filter(
    (a) => severityFilter === 'ALL' || a.severity === severityFilter.toLowerCase()
  );

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] overflow-y-auto p-4 space-y-4 font-sans text-slate-200 select-none">
      {/* Top Header & Simulation Trigger Bar */}
      <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xl font-mono text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-950/60 border border-red-500/40 rounded-lg text-red-400">
            <Bell className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-wider text-slate-100 uppercase">
                Command Alert & Escalation Engine
              </h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/80 text-red-400 border border-red-500/30">
                Closed-Loop Live SLA
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Priority Command Routing, 60s Escalation Timers & WebSocket Dispatch
            </p>
          </div>
        </div>

        {/* Closed-Loop Simulation Trigger */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">FILTER:</span>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-[#0a0e14] border border-slate-700 text-slate-200 rounded px-2.5 py-1 focus:border-red-400 outline-none"
            >
              <option value="ALL">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
            </select>
          </div>

          <button
            onClick={handleTriggerSimulation}
            disabled={triggerLoading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-red-950/80 border border-red-500/50 text-red-300 hover:bg-red-900 transition font-bold shadow-lg shadow-red-950/50"
          >
            {triggerLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5 text-red-400" />}
            Trigger Live Test High-Severity Alert
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono">
        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 relative overflow-hidden">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Active Alerts Stream</div>
          <div className="text-xl font-bold text-amber-400">
            {alerts.filter(a => a.status === 'active').length} Unacknowledged
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Pending Officer Response</div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Critical Escalation SLA</div>
          <div className="text-xl font-bold text-red-400">45 - 60 Seconds</div>
          <div className="text-[11px] text-red-400/80 mt-1">Auto-escalates to State HQ if unacknowledged</div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Average Response SLA</div>
          <div className="text-xl font-bold text-emerald-400">32.4 Seconds</div>
          <div className="text-[11px] text-slate-400 mt-1">Within target 60s window</div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">WebSocket Push Manager</div>
          <div className="text-xl font-bold text-cyan-400">Active Live Broadcast</div>
          <div className="text-[11px] text-cyan-400/80 mt-1">Real-time closed-loop stream</div>
        </div>
      </div>

      {/* Main Alert Stream Cards Container */}
      <div className="space-y-3 font-mono">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
            <Radio className="w-4 h-4 text-red-400" /> Live Closed-Loop Command Alert Feed
          </span>
          <span className="text-[10px] text-slate-500">{filteredAlerts.length} Alerts Rendered</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAlerts.map((alert) => {
            const isUnack = alert.status === 'active';
            const secondsLeft = countdowns[alert.id] !== undefined ? countdowns[alert.id] : 0;
            const isEscalated = isUnack && secondsLeft === 0;

            return (
              <div
                key={alert.id}
                className={`bg-[#121824] border rounded-xl p-4 shadow-xl space-y-3 transition ${
                  isEscalated 
                    ? 'border-red-500 bg-red-950/30 animate-pulse' 
                    : isUnack 
                    ? 'border-amber-500/50' 
                    : 'border-slate-800/80 opacity-75'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-cyan-400 text-xs">{alert.id}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      alert.severity === 'critical' ? 'bg-red-950 text-red-400 border border-red-500/40' :
                      alert.severity === 'high' ? 'bg-amber-950 text-amber-400 border border-amber-500/40' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {alert.severity}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400">AI Priority: <span className="text-amber-400 font-bold">{alert.priority_score}</span></span>
                    {alert.status === 'acknowledged' ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> ACKNOWLEDGED
                      </span>
                    ) : isEscalated ? (
                      <span className="px-2 py-0.5 rounded bg-red-950 text-red-400 border border-red-500/50 text-[10px] font-bold uppercase animate-ping">
                        ESCALATED TO STATE HQ
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1">
                        <Clock className="w-3 h-3" /> SLA Timer: {secondsLeft}s
                      </span>
                    )}
                  </div>
                </div>

                {/* Target Command Level Routing */}
                <div className="bg-[#0a0e14] p-2.5 rounded border border-slate-800/80 text-xs space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 font-bold uppercase">Target Command Level:</span>
                    <span className="font-bold text-amber-400">{alert.command_routing?.command_level}</span>
                  </div>
                  <div className="text-[10px] text-slate-400">Target Unit: {alert.command_routing?.target_unit}</div>
                </div>

                {/* Alert Message */}
                <div>
                  <div className="text-xs font-bold text-slate-100 mb-1">{alert.type} — {alert.station} ({alert.district})</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{alert.message}</p>
                </div>

                {/* Top AI Factors */}
                {alert.top_factors && alert.top_factors.length > 0 && (
                  <div className="bg-[#0a0e14] p-2 rounded border border-slate-800 text-[10px] space-y-1">
                    <span className="text-slate-500 font-bold uppercase block">AI Risk Drivers & Factors:</span>
                    <ul className="space-y-0.5 list-disc list-inside text-slate-400">
                      {alert.top_factors.map((f, fIdx) => (
                        <li key={fIdx}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Live Escalation Countdown Bar */}
                {isUnack && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] text-slate-500 uppercase">
                      <span>Escalation Countdown</span>
                      <span className={isEscalated ? 'text-red-400 font-bold' : 'text-amber-400'}>{secondsLeft}s Remaining</span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${isEscalated ? 'bg-red-500' : 'bg-amber-400'}`}
                        style={{ width: `${(secondsLeft / (alert.command_routing?.escalation_sla_seconds || 60)) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                {isUnack && (
                  <button
                    onClick={() => handleAcknowledgeAlert(alert.id)}
                    className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-lg"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Acknowledge Alert & Dispatch QRT
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
