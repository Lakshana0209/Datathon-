import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Tooltip, useMap } from 'react-leaflet';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Filter, 
  Shield, 
  Radio, 
  AlertTriangle, 
  Layers, 
  Navigation,
  Eye,
  Activity,
  Flame,
  SkipBack,
  SkipForward,
  Info,
  ChevronDown,
  ChevronUp,
  MapPin
} from 'lucide-react';
import api from '../../lib/api';
import wsClient from '../../lib/ws';
import { KARNATAKA_DISTRICTS, KARNATAKA_DISTRICT_COORDS } from '../../constants/districts';

// Map Recenter Helper
function MapRecenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { duration: 1.2 });
    }
  }, [center, zoom, map]);
  return null;
}

export default function CommandMapModule() {
  // 4-Level Hierarchy Drill-Down (State -> District -> Station -> Beat)
  const [district, setDistrict] = useState('ALL');
  const [station, setStation] = useState('ALL');
  const [beat, setBeat] = useState('ALL');
  const [severity, setSeverity] = useState('ALL');
  const [hierarchy, setHierarchy] = useState({});
  
  // Data States
  const [crimes, setCrimes] = useState([]);
  const [hotspots, setHotspots] = useState({ kde_grid: [], clusters: [] });
  const [patrols, setPatrols] = useState([]);
  const [loading, setLoading] = useState(false);

  // Map View State
  const [mapCenter, setMapCenter] = useState([14.5204, 75.7224]); // Central Karnataka view
  const [mapZoom, setMapZoom] = useState(7);

  // Layer Toggles
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showClusters, setShowClusters] = useState(true);
  const [showPatrols, setShowPatrols] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);
  const [legendOpen, setLegendOpen] = useState(true);

  // Timeline Scrubber States
  const [timelineVal, setTimelineVal] = useState(180); // Days back: 180 to 0
  const [isPlaying, setIsPlaying] = useState(false);
  const [animSpeed, setAnimSpeed] = useState(1000); // 1x = 1000ms

  // Fetch Hierarchy
  useEffect(() => {
    api.get('/api/command-map/districts')
      .then(res => setHierarchy(res.hierarchy || {}))
      .catch(err => console.error("Hierarchy error:", err));
  }, []);

  // Fetch Crimes & Spatial Hotspots
  const fetchData = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (district !== 'ALL') queryParams.append('district', district);
      if (station !== 'ALL') queryParams.append('station', station);
      if (beat !== 'ALL') queryParams.append('beat', beat);
      if (severity !== 'ALL') queryParams.append('severity', severity);
      queryParams.append('days_back', timelineVal);

      const crimeRes = await api.get(`/api/command-map/crimes?${queryParams.toString()}`);
      setCrimes(crimeRes.crimes || []);

      const hotspotRes = await api.get(`/api/command-map/hotspots?${queryParams.toString()}`);
      setHotspots(hotspotRes || { kde_grid: [], clusters: [] });

      const patrolRes = await api.get(`/api/command-map/patrols${district !== 'ALL' ? `?district=${district}` : ''}`);
      setPatrols(patrolRes.patrols || []);
    } catch (err) {
      console.error("Command map fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [district, station, beat, severity, timelineVal]);

  // Recenter map when district changes
  useEffect(() => {
    if (district in KARNATAKA_DISTRICT_COORDS) {
      setMapCenter(KARNATAKA_DISTRICT_COORDS[district]);
      setMapZoom(12);
    } else {
      setMapCenter([14.5204, 75.7224]);
      setMapZoom(7);
    }
  }, [district]);

  // WebSocket Live Telemetry Stream Subscription
  useEffect(() => {
    const unsubscribe = wsClient.subscribe((data) => {
      if (data.event === 'patrol_telemetry_update' && data.patrols) {
        setPatrols(data.patrols);
      }
    });
    return () => unsubscribe();
  }, []);

  // Animation Scrubber Interval
  useEffect(() => {
    let interval = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setTimelineVal((prev) => {
          if (prev <= 10) {
            setIsPlaying(false);
            return 180;
          }
          return prev - 10;
        });
      }, animSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, animSpeed]);

  // Color helper for KDE density
  const getKDEColor = (density) => {
    if (density > 0.7) return '#ff2a5f';
    if (density > 0.4) return '#ffb703';
    return '#00f0ff';
  };

  // Color helper for DBSCAN cluster risk
  const getClusterColor = (risk) => {
    if (risk === 'CRITICAL') return '#ff2a5f';
    if (risk === 'HIGH') return '#ff8c00';
    return '#ffb703';
  };

  // Compute calculated target date string from timelineVal
  const targetDateStr = () => {
    const d = new Date();
    d.setDate(d.getDate() - timelineVal);
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="h-full w-full flex flex-col bg-[#0a0e14] relative overflow-hidden font-sans select-none">
      {/* 4-Level Drill-Down Control Bar (State -> District -> Station -> Beat) */}
      <div className="bg-[#121824]/95 border-b border-slate-800 p-3 z-30 flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur font-mono text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Level 1: State */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-400 font-bold">
            <Shield className="w-3.5 h-3.5" /> KARNATAKA STATE
          </div>

          {/* Level 2: District (All 31 Districts) */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-mono">DISTRICT:</span>
            <select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setStation('ALL');
                setBeat('ALL');
              }}
              className="bg-[#0a0e14] border border-slate-700 text-slate-200 font-mono rounded px-2.5 py-1 focus:border-cyan-400 outline-none max-w-[180px]"
            >
              <option value="ALL">All 31 Districts (State View)</option>
              {KARNATAKA_DISTRICTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Level 3: Station */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-mono">STATION:</span>
            <select
              value={station}
              onChange={(e) => {
                setStation(e.target.value);
                setBeat('ALL');
              }}
              className="bg-[#0a0e14] border border-slate-700 text-slate-200 font-mono rounded px-2.5 py-1 focus:border-cyan-400 outline-none max-w-[160px]"
            >
              <option value="ALL">All Stations</option>
              {district !== 'ALL' && hierarchy[district] && Object.keys(hierarchy[district]).map(st => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          {/* Level 4: Beat */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-mono">BEAT:</span>
            <select
              value={beat}
              onChange={(e) => setBeat(e.target.value)}
              className="bg-[#0a0e14] border border-slate-700 text-slate-200 font-mono rounded px-2.5 py-1 focus:border-cyan-400 outline-none"
            >
              <option value="ALL">All Beats</option>
              {district !== 'ALL' && station !== 'ALL' && hierarchy[district]?.[station]?.map(bt => (
                <option key={bt} value={bt}>{bt}</option>
              ))}
            </select>
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-mono">SEVERITY:</span>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="bg-[#0a0e14] border border-slate-700 text-slate-200 font-mono rounded px-2 py-1 focus:border-cyan-400 outline-none"
            >
              <option value="ALL">All Severities</option>
              <option value="high">High Severity</option>
              <option value="medium">Medium Severity</option>
              <option value="low">Low Severity</option>
            </select>
          </div>
        </div>

        {/* Live Metrics Summary Badge */}
        <div className="flex items-center gap-4 font-mono">
          <div className="text-slate-400">
            Crimes: <span className="text-cyan-400 font-bold">{crimes.length}</span>
          </div>
          <div className="text-slate-400">
            Clusters: <span className="text-amber-400 font-bold">{hotspots.clusters?.length || 0}</span>
          </div>
          <div className="text-slate-400 flex items-center gap-1">
            Patrols: <span className="text-emerald-400 font-bold">{patrols.length}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block"></span>
          </div>
        </div>
      </div>

      {/* Map Viewport Area */}
      <div className="flex-1 w-full h-full relative z-10">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          zoomControl={false}
          className="h-full w-full bg-[#0a0e14]"
        >
          <MapRecenter center={mapCenter} zoom={mapZoom} />

          {/* CartoDB Dark Matter Base Tiles */}
          <TileLayer
            url="https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_all/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap'
            maxZoom={18}
          />

          {/* Layer 1: Kernel Density Estimation (KDE) Grid */}
          {showHeatmap && hotspots.kde_grid?.map((pt, idx) => (
            <CircleMarker
              key={`kde-${idx}`}
              center={[pt.lat, pt.lng]}
              radius={18}
              pathOptions={{
                color: 'transparent',
                fillColor: getKDEColor(pt.density),
                fillOpacity: pt.density * 0.4
              }}
            />
          ))}

          {/* Layer 2: DBSCAN Cluster Hotspots */}
          {showClusters && hotspots.clusters?.map((cl) => (
            <React.Fragment key={`cluster-${cl.cluster_id}`}>
              <Circle
                center={[cl.centroid.lat, cl.centroid.lng]}
                radius={800}
                pathOptions={{
                  color: getClusterColor(cl.risk_level),
                  fillColor: getClusterColor(cl.risk_level),
                  fillOpacity: 0.15,
                  dashArray: '4, 4'
                }}
              />
              <CircleMarker
                center={[cl.centroid.lat, cl.centroid.lng]}
                radius={8}
                pathOptions={{
                  color: getClusterColor(cl.risk_level),
                  fillColor: getClusterColor(cl.risk_level),
                  fillOpacity: 0.9
                }}
              >
                <Popup className="custom-popup">
                  <div className="p-2 font-mono text-xs text-slate-100 bg-[#121824] rounded border border-slate-800">
                    <div className="font-bold text-amber-400 uppercase">
                      Hotspot Cluster #{cl.cluster_id} ({cl.risk_level})
                    </div>
                    <div className="text-[11px] text-slate-300 mt-1">
                      Station: {cl.station} ({cl.district})
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Density Incidents: {cl.crime_count}
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            </React.Fragment>
          ))}

          {/* Layer 3: Incident Markers */}
          {showIncidents && crimes.map((c) => (
            <CircleMarker
              key={c.id}
              center={[c.lat, c.lng]}
              radius={5}
              pathOptions={{
                color: c.severity === 'high' ? '#ff2a5f' : c.severity === 'medium' ? '#ffb703' : '#00e676',
                fillColor: c.severity === 'high' ? '#ff2a5f' : c.severity === 'medium' ? '#ffb703' : '#00e676',
                fillOpacity: 0.8
              }}
            >
              <Popup>
                <div className="p-2 font-mono text-xs text-slate-100 bg-[#121824] rounded border border-slate-800 space-y-1">
                  <div className="font-bold text-cyan-400">{c.id} — {c.type}</div>
                  <div className="text-[11px] text-slate-300">Station: {c.station} ({c.beat})</div>
                  <div className="text-[11px] text-slate-400">Severity: <span className="uppercase text-amber-400">{c.severity}</span></div>
                  <div className="text-[10px] text-slate-500">{new Date(c.timestamp).toLocaleString()}</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* Layer 4: Real-time Moving Patrol GPS Units */}
          {showPatrols && patrols.map((p) => (
            <CircleMarker
              key={p.unit_id}
              center={[p.lat, p.lng]}
              radius={7}
              pathOptions={{
                color: '#00f0ff',
                fillColor: '#00f0ff',
                fillOpacity: 1
              }}
            >
              <Tooltip permanent direction="top" offset={[0, -10]} className="custom-tooltip">
                <span className="font-mono text-[10px] font-bold text-black bg-cyan-400 px-1 py-0.5 rounded">
                  {p.callsign} ({p.speed_kmh} km/h)
                </span>
              </Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>

        {/* Top-Left Collapsible Map Legend Overlay */}
        <div className="absolute top-4 left-4 z-20 font-mono text-xs max-w-sm">
          <div className="bg-[#121824]/95 border border-slate-800 rounded-xl shadow-2xl backdrop-blur overflow-hidden">
            {/* Legend Header */}
            <div 
              onClick={() => setLegendOpen(!legendOpen)}
              className="p-2.5 bg-[#0d121c] border-b border-slate-800/80 flex items-center justify-between cursor-pointer hover:bg-slate-800/60 transition"
            >
              <div className="flex items-center gap-2 font-bold text-slate-200 text-[11px] uppercase tracking-wider">
                <Info className="w-4 h-4 text-cyan-400" /> Map Legend & Layer Guide
              </div>
              <button className="text-slate-400 hover:text-slate-100">
                {legendOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            {/* Legend Content */}
            {legendOpen && (
              <div className="p-3 space-y-3 text-[11px] text-slate-300">
                {/* 1. Dot Markers & Callsign Colors */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-400 border-b border-slate-800/80 pb-0.5">
                    Dot Markers & Telemetry
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00f0ff] ring-2 ring-cyan-400/40 inline-block"></span>
                      <span>Live Patrol Vehicle</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ff2a5f] inline-block"></span>
                      <span>High Severity Crime</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ffb703] inline-block"></span>
                      <span>Medium Severity Crime</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00e676] inline-block"></span>
                      <span>Low Severity Crime</span>
                    </div>
                  </div>
                </div>

                {/* 2. KDE Heatmap Concentration Layer */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-400 border-b border-slate-800/80 pb-0.5">
                    Heatmap Layer (KDE)
                  </div>
                  <p className="text-[10px] text-slate-400 leading-tight">
                    Translucent circular overlay generated by Kernel Density Estimation showing spatial crime intensity.
                  </p>
                  <div className="flex items-center justify-between text-[10px] bg-[#0a0e14] p-1.5 rounded border border-slate-800 mt-1">
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00f0ff] opacity-60"></span> Low Density
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ffb703] opacity-75"></span> Moderate
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ff2a5f] opacity-90"></span> High Density
                    </div>
                  </div>
                </div>

                {/* 3. DBSCAN Cluster Hotspot Rings */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-400 border-b border-slate-800/80 pb-0.5">
                    Cluster Rings (DBSCAN)
                  </div>
                  <div className="space-y-1 pt-0.5">
                    <div className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-dashed border-[#ff2a5f] bg-[#ff2a5f]/20 flex items-center justify-center text-[8px] font-bold text-red-400">●</span>
                      <div>
                        <span className="font-bold text-red-400">Pink/Red Dashed Ring</span>
                        <span className="text-[10px] text-slate-400 block">Highest-Priority CRITICAL Risk Cluster</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 rounded-full border-2 border-dashed border-[#ff8c00] bg-[#ff8c00]/20 flex items-center justify-center text-[8px] font-bold text-orange-400">●</span>
                      <div>
                        <span className="font-bold text-orange-400">Orange Dashed Ring</span>
                        <span className="text-[10px] text-slate-400 block">DBSCAN Detected HIGH Risk Cluster</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Floating Layers Toggle Panel */}
        <div className="absolute top-4 right-4 z-20 bg-[#121824]/90 border border-slate-800 rounded-xl p-3 shadow-2xl backdrop-blur font-mono text-xs space-y-2">
          <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-cyan-400" /> Digital Twin Layers
          </div>

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showHeatmap}
              onChange={(e) => setShowHeatmap(e.target.checked)}
              className="accent-cyan-400"
            />
            <span>KDE Smooth Heatmap</span>
          </label>

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showClusters}
              onChange={(e) => setShowClusters(e.target.checked)}
              className="accent-amber-400"
            />
            <span>DBSCAN Spatial Clusters</span>
          </label>

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showIncidents}
              onChange={(e) => setShowIncidents(e.target.checked)}
              className="accent-red-400"
            />
            <span>Crime Incident Pins</span>
          </label>

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showPatrols}
              onChange={(e) => setShowPatrols(e.target.checked)}
              className="accent-emerald-400"
            />
            <span>Live GPS Patrol Units</span>
          </label>
        </div>

        {/* Timeline Scrubber Animating Hotspot Evolution */}
        <div className="absolute bottom-4 left-4 right-4 z-20 bg-[#121824]/95 border border-slate-800 rounded-xl p-3 shadow-2xl backdrop-blur font-mono flex items-center gap-4">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-2 rounded-lg bg-cyan-950/80 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-900 transition flex items-center justify-center"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <div className="flex-1 flex flex-col justify-center space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400 font-bold">Timeline Scrubber (Hotspot Evolution)</span>
              <span className="text-cyan-300 font-bold">Window: {timelineVal} Days Ago ({targetDateStr()})</span>
            </div>

            <input
              type="range"
              min="0"
              max="180"
              step="5"
              value={timelineVal}
              onChange={(e) => {
                setIsPlaying(false);
                setTimelineVal(Number(e.target.value));
              }}
              className="w-full accent-cyan-400 bg-slate-800 rounded h-2 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#0a0e14] p-1 rounded border border-slate-800 text-[10px]">
            <button
              onClick={() => setAnimSpeed(1500)}
              className={`px-2 py-0.5 rounded transition ${animSpeed === 1500 ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}
            >
              1x
            </button>
            <button
              onClick={() => setAnimSpeed(700)}
              className={`px-2 py-0.5 rounded transition ${animSpeed === 700 ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}
            >
              2x
            </button>
            <button
              onClick={() => setAnimSpeed(300)}
              className={`px-2 py-0.5 rounded transition ${animSpeed === 300 ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'}`}
            >
              5x
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
