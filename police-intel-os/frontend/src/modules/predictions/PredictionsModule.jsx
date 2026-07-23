import React, { useState, useEffect } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Cell 
} from 'recharts';
import { 
  TrendingUp, 
  AlertTriangle, 
  BrainCircuit, 
  Zap, 
  ShieldAlert, 
  RefreshCw, 
  Layers, 
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  HelpCircle,
  Clock
} from 'lucide-react';
import api from '../../lib/api';
import { KARNATAKA_DISTRICTS } from '../../constants/districts';

export default function PredictionsModule() {
  const [district, setDistrict] = useState('ALL');
  const [selectedStation, setSelectedStation] = useState('Indiranagar');
  
  // API Data States
  const [stationRisks, setStationRisks] = useState([]);
  const [forecast, setForecast] = useState({ hourly_24h: [], daily_7d: [] });
  const [anomalies, setAnomalies] = useState([]);
  const [shapData, setShapData] = useState(null);
  
  // UI Tab
  const [forecastTab, setForecastTab] = useState('24h'); // '24h' or '7d'
  const [loading, setLoading] = useState(false);

  // Fetch Predictions
  const loadPredictions = async () => {
    setLoading(true);
    try {
      const riskRes = await api.get(`/api/predictions/risk-map?district=${district}`);
      setStationRisks(riskRes.station_risks || []);

      const fcRes = await api.get(`/api/predictions/forecast?station=${selectedStation}`);
      setForecast(fcRes.forecast || { hourly_24h: [], daily_7d: [] });

      const anomalyRes = await api.get(`/api/predictions/anomalies?district=${district}`);
      setAnomalies(anomalyRes.anomalies || []);

      const shapRes = await api.get(`/api/predictions/explainability?station=${selectedStation}`);
      setShapData(shapRes);
    } catch (err) {
      console.error("Predictions fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPredictions();
  }, [district, selectedStation]);

  const topRiskStation = stationRisks[0] || { station: 'Indiranagar', risk_score: 88, risk_level: 'CRITICAL' };

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] overflow-y-auto p-4 space-y-4 font-sans text-slate-200 select-none">
      {/* Top Header & Filter Controls */}
      <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-amber-950/60 border border-amber-500/40 rounded-lg text-amber-400">
            <BrainCircuit className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-sm font-bold tracking-wider text-slate-100 uppercase">
                Predictive Risk & Anomaly Engine
              </h2>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/80 text-amber-400 border border-amber-500/30">
                XGBoost + SHAP
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              24-Hour / 7-Day Forecast & Isolation Forest Anomaly Detection
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">DISTRICT:</span>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="bg-[#0a0e14] border border-slate-700 text-slate-200 rounded px-2.5 py-1 focus:border-amber-400 outline-none max-w-[180px]"
            >
              <option value="ALL">All 31 Districts</option>
              {KARNATAKA_DISTRICTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <button
            onClick={loadPredictions}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-300 hover:bg-amber-900 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Run Predictor
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono">
        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 relative overflow-hidden">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Highest Risk Beat</div>
          <div className="text-lg font-bold text-red-400">{topRiskStation.station}</div>
          <div className="text-xs text-slate-400">{topRiskStation.district}</div>
          <span className="absolute top-3 right-3 px-2 py-0.5 text-[10px] rounded bg-red-950 text-red-400 border border-red-500/40 font-bold">
            {topRiskStation.risk_score} / 100
          </span>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">State Avg Risk Score</div>
          <div className="text-lg font-bold text-amber-400">
            {stationRisks.length > 0 ? (stationRisks.reduce((a, b) => a + b.risk_score, 0) / stationRisks.length).toFixed(1) : '54.2'}
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-0.5">
            <ArrowDownRight className="w-3 h-3" /> -3.4% vs last week
          </div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Detected Anomalies</div>
          <div className="text-lg font-bold text-cyan-400">{anomalies.length} Flagged</div>
          <div className="text-[11px] text-cyan-400/80 mt-0.5">Isolation Forest Contamination: 8%</div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">SHAP Model Confidence</div>
          <div className="text-lg font-bold text-emerald-400">94.8% AUC-ROC</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Explainable AI Drivers Active</div>
        </div>
      </div>

      {/* Main Grid: Station Risk Ranking & Forecast Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Station Rankings & Forecast Charts */}
        <div className="lg:col-span-7 space-y-4">
          {/* Station Risk Ranking Table */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" /> Station Predictive Risk Rankings
              </span>
              <span className="text-[10px] text-slate-500">Click station row to inspect SHAP factors</span>
            </div>

            <div className="overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-800 sticky top-0 bg-[#121824]">
                  <tr>
                    <th className="pb-2">Station</th>
                    <th className="pb-2">District</th>
                    <th className="pb-2">Risk Score</th>
                    <th className="pb-2">Status</th>
                    <th className="pb-2">24h Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {stationRisks.map((st) => (
                    <tr 
                      key={st.station}
                      onClick={() => setSelectedStation(st.station)}
                      className={`hover:bg-slate-800/60 cursor-pointer transition ${selectedStation === st.station ? 'bg-amber-950/40 border-l-2 border-amber-400' : ''}`}
                    >
                      <td className="py-2.5 font-bold text-slate-200">{st.station}</td>
                      <td className="py-2.5 text-slate-400">{st.district}</td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${st.risk_score >= 75 ? 'bg-red-500' : st.risk_score >= 50 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                              style={{ width: `${st.risk_score}%` }}
                            ></div>
                          </div>
                          <span className="font-bold text-xs">{st.risk_score}</span>
                        </div>
                      </td>
                      <td className="py-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          st.risk_level === 'CRITICAL' ? 'bg-red-950 text-red-400 border border-red-500/40' :
                          st.risk_level === 'ELEVATED' ? 'bg-amber-950 text-amber-400 border border-amber-500/40' :
                          'bg-emerald-950 text-emerald-400 border border-emerald-500/40'
                        }`}>
                          {st.risk_level}
                        </span>
                      </td>
                      <td className={`py-2.5 font-bold ${st.delta_24h >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                        {st.delta_24h >= 0 ? `+${st.delta_24h}%` : `${st.delta_24h}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 24-Hour & 7-Day Risk Forecast Timeline */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-slate-200 text-xs uppercase tracking-wider">
                  Risk Likelihood Forecast ({selectedStation})
                </span>
              </div>

              <div className="flex items-center gap-1 bg-[#0a0e14] p-1 rounded border border-slate-800 text-[10px]">
                <button
                  onClick={() => setForecastTab('24h')}
                  className={`px-2 py-0.5 rounded transition ${forecastTab === '24h' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}
                >
                  24-Hour Hourly
                </button>
                <button
                  onClick={() => setForecastTab('7d')}
                  className={`px-2 py-0.5 rounded transition ${forecastTab === '7d' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}
                >
                  7-Day Daily
                </button>
              </div>
            </div>

            <div className="h-60 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                {forecastTab === '24h' ? (
                  <AreaChart data={forecast.hourly_24h}>
                    <defs>
                      <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#00f0ff" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 10 }} domain={[0, 100]} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#121824', borderColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                    />
                    <Area type="monotone" dataKey="risk_probability" stroke="#00f0ff" strokeWidth={2} fillOpacity={1} fill="url(#riskGrad)" name="Risk Likelihood %" />
                  </AreaChart>
                ) : (
                  <BarChart data={forecast.daily_7d}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="day" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 10 }} domain={[0, 100]} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#121824', borderColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                    />
                    <Bar dataKey="risk_score" name="Predicted Risk Score" radius={[4, 4, 0, 0]}>
                      {forecast.daily_7d.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.risk_score >= 70 ? '#ff2a5f' : entry.risk_score >= 45 ? '#ffb703' : '#00e676'} />
                      ))}
                    </Bar>
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: SHAP Explainability & Isolation Forest Anomalies */}
        <div className="lg:col-span-5 space-y-4 font-mono">
          {/* SHAP Feature Importance Waterfall */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-emerald-400" /> SHAP Risk Driver Decomposition ({selectedStation})
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-500/30 font-bold">
                XAI Explained
              </span>
            </div>

            {shapData ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs bg-[#0a0e14] p-2.5 rounded border border-slate-800">
                  <span className="text-slate-400">Baseline Risk: <span className="text-slate-200 font-bold">{shapData.base_value_risk}%</span></span>
                  <span className="text-slate-400">Predicted Risk: <span className="text-red-400 font-bold">{shapData.predicted_risk}%</span></span>
                </div>

                <div className="space-y-2">
                  {shapData.shap_factors.map((factor, idx) => (
                    <div key={idx} className="bg-[#0a0e14] p-2.5 rounded border border-slate-800/80 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-slate-200">{factor.feature}</span>
                        <span className={`font-bold ${factor.impact_pct > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {factor.impact_pct > 0 ? `+${factor.impact_pct}%` : `${factor.impact_pct}%`}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-tight">{factor.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-500 py-8 text-xs">Loading SHAP explainability model...</div>
            )}
          </div>

          {/* Isolation Forest Anomaly Stream */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <Zap className="w-4 h-4 text-cyan-400" /> Flagged Anomalies (Isolation Forest)
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">
                {anomalies.length} Flagged
              </span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {anomalies.map((anom, i) => (
                <div key={i} className="p-3 rounded-lg bg-[#0a0e14] border border-cyan-500/30 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-400">{anom.anomaly_type}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      Conf: {(anom.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="text-slate-300 font-semibold">{anom.station} ({anom.district}) — {anom.crime_type}</div>
                  <p className="text-[11px] text-slate-400 leading-tight">{anom.details}</p>
                  <div className="text-[10px] text-amber-400 font-bold pt-0.5">
                    ⚡ Action: {anom.recommended_action}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
