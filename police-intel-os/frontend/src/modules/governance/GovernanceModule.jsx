import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  ShieldCheck, 
  ShieldAlert, 
  Activity, 
  Database, 
  FileText, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Plus, 
  Sliders, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle,
  Key,
  Globe,
  Radio
} from 'lucide-react';
import api from '../../lib/api';

export default function GovernanceModule() {
  const [activeTab, setActiveTab] = useState('rbac'); // 'rbac', 'audit', 'drift', 'connectors'

  // RBAC Simulator States
  const [selectedRole, setSelectedRole] = useState('STATION_OFFICER');
  const [selectedJurisdiction, setSelectedJurisdiction] = useState('Station: Indiranagar');
  const [requestedScope, setRequestedScope] = useState('State: Karnataka (All Districts)');
  const [rbacResult, setRbacResult] = useState(null);
  const [rbacLoading, setRbacLoading] = useState(false);

  // Audit Logs States
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Model Drift States
  const [driftMetrics, setDriftMetrics] = useState(null);
  const [driftLoading, setDriftLoading] = useState(false);

  // Connectors States
  const [connectors, setConnectors] = useState([]);
  const [showConnectorModal, setShowConnectorModal] = useState(false);
  const [newConnectorForm, setNewConnectorForm] = useState({
    name: '', agency: '', feed_type: '', legal_authorization: ''
  });

  // Load Audit Logs
  const loadAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const res = await api.get('/api/governance/audit-logs');
      setAuditLogs(res.audit_logs || []);
    } catch (err) {
      console.error("Audit logs error:", err);
    } finally {
      setAuditLoading(false);
    }
  };

  // Load Model Drift Metrics
  const loadModelDrift = async () => {
    setDriftLoading(true);
    try {
      const res = await api.get('/api/governance/models/drift');
      setDriftMetrics(res);
    } catch (err) {
      console.error("Model drift error:", err);
    } finally {
      setDriftLoading(false);
    }
  };

  // Load Connectors
  const loadConnectors = async () => {
    try {
      const res = await api.get('/api/governance/connectors');
      setConnectors(res.connectors || []);
    } catch (err) {
      console.error("Connectors error:", err);
    }
  };

  useEffect(() => {
    loadAuditLogs();
    loadModelDrift();
    loadConnectors();
  }, []);

  // Run RBAC Access Test
  const handleTestRbac = async () => {
    setRbacLoading(true);
    try {
      const res = await api.post('/api/governance/rbac/test-access', {
        user_role: selectedRole,
        user_jurisdiction: selectedJurisdiction,
        requested_scope: requestedScope
      });
      setRbacResult(res);
      loadAuditLogs(); // Refresh audit log trail
    } catch (err) {
      console.error("RBAC test error:", err);
    } finally {
      setRbacLoading(false);
    }
  };

  // Register New Connector
  const handleRegisterConnector = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/governance/connectors/register', newConnectorForm);
      setShowConnectorModal(false);
      loadConnectors();
    } catch (err) {
      console.error("Register connector error:", err);
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] overflow-hidden font-sans text-slate-200 select-none">
      {/* Top Header & Tab Navigation */}
      <div className="bg-[#121824] border-b border-slate-800 p-3 z-30 flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur font-mono">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-950/60 border border-purple-500/40 rounded-lg text-purple-400">
            <Lock className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-wider text-slate-100 uppercase">
                Platform Trust, Governance & Model Audit
              </h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/80 text-purple-400 border border-purple-500/30">
                Gov-Deployable
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Jurisdiction RBAC Access, Immutable Audit Trail, PII Masking & PSI Model Drift
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 bg-[#0a0e14] p-1 rounded border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('rbac')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'rbac' ? 'bg-purple-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Key className="w-3.5 h-3.5" /> RBAC Jurisdiction Simulator
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'audit' ? 'bg-purple-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Audit Log Trail ({auditLogs.length})
          </button>

          <button
            onClick={() => setActiveTab('drift')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'drift' ? 'bg-purple-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" /> Model PSI Drift Monitor
          </button>

          <button
            onClick={() => setActiveTab('connectors')}
            className={`px-3 py-1 rounded transition font-bold flex items-center gap-1.5 ${
              activeTab === 'connectors' ? 'bg-purple-500 text-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" /> Agency Connectors
          </button>
        </div>
      </div>

      {/* Main Workspace View */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 font-mono">
        {activeTab === 'rbac' ? (
          /* RBAC Jurisdiction Simulator View */
          <div className="space-y-4">
            <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-400" /> Jurisdiction-Scoped Access Control (RBAC) Test Suite
                </span>
                <span className="text-[10px] text-slate-400">Section 43A IT Act & Security Governance</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {/* Role Selector */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase block">User Role:</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => {
                      setSelectedRole(e.target.value);
                      if (e.target.value === 'STATION_OFFICER') {
                        setSelectedJurisdiction('Station: Indiranagar');
                      } else if (e.target.value === 'DISTRICT_SUPERINTENDENT') {
                        setSelectedJurisdiction('District: Bengaluru City');
                      } else {
                        setSelectedJurisdiction('State: Karnataka (State HQ)');
                      }
                    }}
                    className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-200 focus:border-purple-400 outline-none"
                  >
                    <option value="STATION_OFFICER">STATION_OFFICER (Station Level)</option>
                    <option value="DISTRICT_SUPERINTENDENT">DISTRICT_SUPERINTENDENT (District Level)</option>
                    <option value="STATE_DIRECTOR">STATE_DIRECTOR (State HQ Level)</option>
                  </select>
                </div>

                {/* Assigned Jurisdiction */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase block">Assigned Jurisdiction Boundary:</label>
                  <input
                    type="text"
                    disabled
                    value={selectedJurisdiction}
                    className="w-full bg-[#0a0e14] border border-slate-800 rounded p-2 text-purple-300 font-bold opacity-80"
                  />
                </div>

                {/* Target Scope Requested */}
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 font-bold uppercase block">Requested Data Scope:</label>
                  <select
                    value={requestedScope}
                    onChange={(e) => setRequestedScope(e.target.value)}
                    className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-200 focus:border-purple-400 outline-none"
                  >
                    <option value="Station: Indiranagar (Local Beat)">Station: Indiranagar (Local Beat)</option>
                    <option value="District: Bengaluru City">District: Bengaluru City</option>
                    <option value="State: Karnataka (All Districts)">State: Karnataka (All Districts - Statewide Graph)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleTestRbac}
                disabled={rbacLoading}
                className="w-full py-2.5 rounded bg-purple-500 hover:bg-purple-400 text-black font-bold text-xs transition flex items-center justify-center gap-1.5"
              >
                {rbacLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Key className="w-3.5 h-3.5" />}
                Evaluate Jurisdiction Access Permission
              </button>
            </div>

            {/* Access Decision Result */}
            {rbacResult && (
              <div className={`border rounded-xl p-4 shadow-xl space-y-2 text-xs ${
                rbacResult.access_granted 
                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200' 
                  : 'bg-red-950/40 border-red-500/50 text-red-200'
              }`}>
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <div className="flex items-center gap-2">
                    {rbacResult.access_granted ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-400" />
                    )}
                    <span className="font-bold text-sm uppercase tracking-wider">{rbacResult.decision_code}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 border border-slate-800">
                    Audit Entry: {rbacResult.audit_log_id}
                  </span>
                </div>

                <p className="text-xs leading-relaxed font-bold">{rbacResult.reason}</p>

                <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 text-slate-300">
                  <div>Role: <span className="text-purple-300 font-bold">{rbacResult.user_role}</span></div>
                  <div>Boundary: <span className="text-slate-100 font-bold">{rbacResult.user_jurisdiction}</span></div>
                  <div>Target Scope: <span className="text-amber-300 font-bold">{rbacResult.requested_scope}</span></div>
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'audit' ? (
          /* Audit Log Trail View */
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-400" /> Immutable Query & Access Audit Log
              </span>
              <span className="text-[10px] text-slate-400">Total Audit Entries: {auditLogs.length}</span>
            </div>

            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-lg bg-[#0a0e14] border border-slate-800 text-xs space-y-1.5">
                  <div className="flex items-center justify-between border-b border-slate-800/60 pb-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-purple-400">{log.id}</span>
                      <span className="text-slate-300 font-bold">{log.user_name} ({log.role})</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      log.decision === 'ACCESS_GRANTED' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' : 'bg-red-950 text-red-400 border border-red-500/30'
                    }`}>
                      {log.decision}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-400">
                    <div>Action: <span className="text-slate-200 font-bold">{log.action}</span></div>
                    <div>Requested Scope: <span className="text-amber-300 font-bold">{log.scope_requested}</span></div>
                    <div>IP: <span className="text-cyan-300">{log.ip_address}</span></div>
                    <div>PII Masked: <span className="text-emerald-400 font-bold">{log.pii_masked ? 'YES (Redacted)' : 'NO'}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : activeTab === 'drift' ? (
          /* Model PSI Drift Monitor View */
          <div className="space-y-4">
            <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-4 h-4 text-purple-400" /> Module 2 Predictive Model PSI Drift Monitor
                </span>
                <span className="text-[10px] text-slate-400">Statistical Population Stability Index</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {driftMetrics?.models?.map((mod) => (
                  <div key={mod.model_id} className="bg-[#0a0e14] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div>
                        <span className="font-bold text-purple-400 text-sm">{mod.model_id}</span>
                        <span className="text-xs text-slate-300 block">{mod.model_name}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        mod.drift_status === 'STABLE' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/40' : 'bg-amber-950 text-amber-400 border border-amber-500/40'
                      }`}>
                        {mod.drift_status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-[#121824] p-2 rounded border border-slate-800">
                        <span className="text-slate-500 text-[10px] block">PSI Score:</span>
                        <span className="text-cyan-300 font-bold">{mod.psi_score}</span>
                      </div>
                      <div className="bg-[#121824] p-2 rounded border border-slate-800">
                        <span className="text-slate-500 text-[10px] block">Rolling AUC-ROC:</span>
                        <span className="text-emerald-400 font-bold">{mod.rolling_auc_roc}</span>
                      </div>
                    </div>

                    {/* Feature Drift Table */}
                    <div className="space-y-1 text-[11px]">
                      <span className="text-slate-500 font-bold uppercase text-[10px] block">Feature Drift Breakdown:</span>
                      {mod.feature_drift.map((fd, i) => (
                        <div key={i} className="flex items-center justify-between bg-[#121824] p-1.5 rounded border border-slate-800">
                          <span className="text-slate-300">{fd.feature}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-bold">PSI {fd.psi}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                              fd.status === 'STABLE' ? 'text-emerald-400' : 'text-amber-400'
                            }`}>{fd.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed border-t border-slate-800 pt-2">
                      💡 {mod.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Pluggable Data Connectors View */
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4 text-purple-400" /> External Agency Data Connectors
                </h3>
                <p className="text-xs text-slate-400">Pluggable connectors for Transport, Telecom, and Hospital intake</p>
              </div>

              <button
                onClick={() => setShowConnectorModal(true)}
                className="px-3 py-1.5 rounded bg-purple-500 text-black font-bold text-xs hover:bg-purple-400 transition flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Register New Connector
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {connectors.map((c) => (
                <div key={c.id} className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-bold text-purple-400">{c.id}</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold">
                      {c.status}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-100 text-sm">{c.name}</h4>
                    <span className="text-[11px] text-slate-400 block">{c.agency}</span>
                  </div>

                  <div className="bg-[#0a0e14] p-2 rounded border border-slate-800 text-[11px] space-y-1">
                    <div>Feed Type: <span className="text-cyan-300 font-bold">{c.feed_type}</span></div>
                    <div>Records Ingested: <span className="text-emerald-400 font-bold">{c.records_ingested.toLocaleString()}</span></div>
                    <div>Legal Auth: <span className="text-amber-300 font-bold">{c.legal_authorization}</span></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Register Connector Modal */}
            {showConnectorModal && (
              <div className="fixed inset-0 bg-black/80 backdrop-blur z-50 flex items-center justify-center p-4">
                <div className="bg-[#121824] border border-slate-800 rounded-xl p-5 w-full max-w-md space-y-4">
                  <h3 className="font-bold text-slate-100 text-sm uppercase">Register External Agency Data Connector</h3>
                  <form onSubmit={handleRegisterConnector} className="space-y-3 text-xs">
                    <input
                      type="text"
                      placeholder="Connector Name (e.g. Traffic ANPR Feed)"
                      required
                      value={newConnectorForm.name}
                      onChange={(e) => setNewConnectorForm({...newConnectorForm, name: e.target.value})}
                      className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                    />
                    <input
                      type="text"
                      placeholder="Agency Name (e.g. Bangalore Traffic Police)"
                      required
                      value={newConnectorForm.agency}
                      onChange={(e) => setNewConnectorForm({...newConnectorForm, agency: e.target.value})}
                      className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                    />
                    <input
                      type="text"
                      placeholder="Feed Type (e.g. Camera Stream / CDR)"
                      required
                      value={newConnectorForm.feed_type}
                      onChange={(e) => setNewConnectorForm({...newConnectorForm, feed_type: e.target.value})}
                      className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                    />
                    <input
                      type="text"
                      placeholder="Legal Authorization (e.g. Section 91 CrPC)"
                      required
                      value={newConnectorForm.legal_authorization}
                      onChange={(e) => setNewConnectorForm({...newConnectorForm, legal_authorization: e.target.value})}
                      className="w-full bg-[#0a0e14] border border-slate-700 rounded p-2 text-slate-100"
                    />
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowConnectorModal(false)}
                        className="px-3 py-1.5 rounded bg-slate-800 text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded bg-purple-500 text-black font-bold"
                      >
                        Register Connector
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
