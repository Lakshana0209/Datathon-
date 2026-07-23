import React, { useState, useEffect } from 'react';
import { 
  Navigation, 
  Users, 
  MapPin, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Compass, 
  RefreshCw,
  Sliders,
  Car,
  Activity,
  Layers
} from 'lucide-react';
import api from '../../lib/api';
import { KARNATAKA_DISTRICTS } from '../../constants/districts';

export default function PatrolModule() {
  const [district, setDistrict] = useState('Bengaluru Urban');
  const [numOfficers, setNumOfficers] = useState(4);
  
  // Data States
  const [optimizationResult, setOptimizationResult] = useState(null);
  const [dutyRoster, setDutyRoster] = useState([]);
  const [staffingGaps, setStaffingGaps] = useState([]);
  const [loading, setLoading] = useState(false);

  // Run VRP Optimizer
  const runRouteOptimizer = async () => {
    setLoading(true);
    try {
      const optRes = await api.post('/api/patrol/optimize', { num_officers: numOfficers, district: district });
      setOptimizationResult(optRes);

      const rosterRes = await api.get('/api/patrol/roster/today');
      setDutyRoster(rosterRes.roster || []);

      const gapRes = await api.get('/api/patrol/staffing/gaps');
      setStaffingGaps(gapRes.staffing_gaps || []);
    } catch (err) {
      console.error("Patrol optimizer error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runRouteOptimizer();
  }, [district, numOfficers]);

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] overflow-y-auto p-4 space-y-4 font-sans text-slate-200 select-none">
      {/* Top Controls Header */}
      <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xl font-mono text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-950/60 border border-cyan-500/40 rounded-lg text-cyan-400">
            <Navigation className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold tracking-wider text-slate-100 uppercase">
                Patrol & Resource Dispatch Suite
              </h2>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-500/30">
                OR-Tools VRP
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Hotspot Coverage Route Optimization & Predictive Staffing Gaps
            </p>
          </div>
        </div>

        {/* Optimizer Controls */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">DISTRICT:</span>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="bg-[#0a0e14] border border-slate-700 text-slate-200 rounded px-2.5 py-1 focus:border-cyan-400 outline-none max-w-[180px]"
            >
              <option value="ALL">All 31 Districts</option>
              {KARNATAKA_DISTRICTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-500">AVAILABLE UNITS:</span>
            <input
              type="range"
              min="1"
              max="8"
              value={numOfficers}
              onChange={(e) => setNumOfficers(Number(e.target.value))}
              className="accent-cyan-400 bg-slate-800 rounded h-1.5 w-24 cursor-pointer"
            />
            <span className="font-bold text-cyan-300 w-4">{numOfficers}</span>
          </div>

          <button
            onClick={runRouteOptimizer}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-900 transition font-bold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Re-Optimize VRP Routes
          </button>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono">
        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3 relative overflow-hidden">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Hotspot Coverage Score</div>
          <div className="text-xl font-bold text-cyan-300">
            {optimizationResult?.coverage_percentage || 92.5}%
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div 
              className="h-full bg-cyan-400 rounded-full" 
              style={{ width: `${optimizationResult?.coverage_percentage || 92.5}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Total Patrol Distance</div>
          <div className="text-xl font-bold text-slate-100">
            {optimizationResult?.total_patrol_distance_km || 42.8} km
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Across {optimizationResult?.officers_assigned || numOfficers} Active Patrol Units</div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Hotspots Assigned</div>
          <div className="text-xl font-bold text-emerald-400">
            {optimizationResult?.total_hotspots_count || 6} Clusters
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-1">VRP Waypoints Generated</div>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-3">
          <div className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Uncovered Risk Flags</div>
          <div className="text-xl font-bold text-red-400">
            {optimizationResult?.uncovered_risk_flags?.length || 0} Uncovered
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Capacity Deficit Warning</div>
        </div>
      </div>

      {/* Main Grid: VRP Routes & Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 font-mono">
        {/* Left Column: VRP Route Waypoints & Uncovered Flags */}
        <div className="lg:col-span-7 space-y-4">
          {/* VRP Routes View */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <Compass className="w-4 h-4 text-cyan-400" /> Optimized VRP Patrol Unit Routes
              </span>
              <span className="text-[10px] text-slate-500">{district} Sector</span>
            </div>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {optimizationResult?.routes?.map((route, idx) => (
                <div key={idx} className="bg-[#0a0e14] border border-slate-800 rounded-lg p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-cyan-400">{route.unit_id}</span>
                      <span className="text-slate-200 font-bold">({route.officer_name})</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">{route.vehicle_type}</span>
                      <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                        {route.estimated_distance_km} km • {route.estimated_duration_mins} mins
                      </span>
                    </div>
                  </div>

                  {/* Waypoint Sequence */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] text-slate-500 uppercase block font-bold">Waypoint Sequence:</span>
                    <div className="space-y-1">
                      {route.waypoints.map((wp, wIdx) => (
                        <div key={wIdx} className="flex items-center justify-between text-[11px] bg-[#121824] p-1.5 rounded border border-slate-800/60">
                          <div className="flex items-center gap-2">
                            <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center text-[9px] font-bold">
                              {wp.step}
                            </span>
                            <span className="text-slate-200 font-bold">{wp.location_name}</span>
                          </div>
                          <span className="text-cyan-400 text-[10px]">{wp.action}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Uncovered Area Flags */}
          {optimizationResult?.uncovered_risk_flags?.length > 0 && (
            <div className="bg-[#121824] border border-red-500/40 rounded-xl p-4 shadow-xl space-y-2">
              <span className="font-bold text-red-400 text-xs uppercase flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400" /> Uncovered Risk Hotspot Flags
              </span>
              <div className="space-y-1">
                {optimizationResult.uncovered_risk_flags.map((flag, fIdx) => (
                  <div key={fIdx} className="p-2 rounded bg-[#0a0e14] border border-red-500/30 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-200">Cluster #{flag.cluster_id} ({flag.station})</span>
                      <span className="text-[10px] text-slate-400 block">{flag.reason}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-red-950 text-red-400 text-[10px] font-bold">
                      {flag.risk_level}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Duty Roster & Staffing Gap Alerts */}
        <div className="lg:col-span-5 space-y-4">
          {/* Live Duty Roster */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" /> Today's Live Duty Roster
              </span>
              <span className="text-[10px] text-slate-400">{dutyRoster.length} Officers On Shift</span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {dutyRoster.map((off) => (
                <div key={off.officer_id} className="p-2.5 rounded-lg bg-[#0a0e14] border border-slate-800/80 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-100">{off.name}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      off.status === 'PATROLLING' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30' :
                      off.status === 'RESPONDING' ? 'bg-amber-950 text-amber-400 border border-amber-500/30' :
                      'bg-slate-800 text-slate-400'
                    }`}>
                      {off.status}
                    </span>
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Unit: <span className="text-cyan-300 font-bold">{off.unit_id}</span> ({off.station}) • {off.vehicle_type}
                  </div>
                  <div className="text-[10px] text-slate-500">Equip: {off.equipment}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Predictive Staffing Gap Warning Stream */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-slate-200 text-xs uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" /> Auto-Flagged Staffing Deficits
              </span>
              <span className="text-[10px] text-amber-400 font-bold">{staffingGaps.length} Shifts Flagged</span>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {staffingGaps.map((gap, gIdx) => (
                <div key={gIdx} className="p-3 rounded-lg bg-[#0a0e14] border border-amber-500/30 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-400">{gap.station} — {gap.shift}</span>
                    <span className="px-2 py-0.5 rounded bg-red-950 text-red-400 border border-red-500/40 text-[10px] font-bold">
                      Deficit: -{gap.deficit_units} Units
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Demand: <span className="text-cyan-300 font-bold">{gap.predicted_demand_units}</span> vs Allocated: <span className="text-slate-400 font-bold">{gap.allocated_capacity_units}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">{gap.primary_driver}</p>
                  <div className="text-[10px] text-emerald-400 font-bold pt-1">
                    ⚡ Recommendation: {gap.recommended_action}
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
