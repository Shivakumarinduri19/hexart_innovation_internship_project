// Right panel - context-sensitive tool panel (explore, buffer, stats)
import { useState } from 'react'
import { Search, BarChart3, Loader2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { getUrbanData, runSpatialAnalysis } from '../services/api'
import type { GeoJSONFeatureCollection } from '../services/api'

const CATEGORIES = [
  { id: 'hospitals', emoji: '🏥', label: 'Hospitals' },
  { id: 'schools', emoji: '🏫', label: 'Schools' },
  { id: 'universities', emoji: '🎓', label: 'Universities' },
  { id: 'parks', emoji: '🌳', label: 'Parks' },
  { id: 'lakes', emoji: '💧', label: 'Lakes' },
  { id: 'metro_stations', emoji: '🚇', label: 'Metro' },
  { id: 'pharmacies', emoji: '💊', label: 'Pharmacies' },
  { id: 'police', emoji: '👮', label: 'Police' },
  { id: 'restaurants', emoji: '🍽️', label: 'Restaurants' },
  { id: 'buildings', emoji: '🏢', label: 'Buildings' },
]

function ExploreTab() {
  const { dispatch, getNextColor } = useApp()
  const [loading, setLoading] = useState<string | null>(null)

  const loadCategory = async (cat: typeof CATEGORIES[0]) => {
    setLoading(cat.id)
    try {
      const { data } = await getUrbanData(cat.id)
      if (data.features?.length) {
        dispatch({
          type: 'ADD_MAP_LAYER',
          payload: {
            id: `${cat.id}_${Date.now()}`,
            name: `${cat.emoji} ${cat.label} (${data.count || data.features.length})`,
            category: cat.id,
            data,
            visible: true,
            color: getNextColor(),
            timestamp: new Date(),
          },
        })
        dispatch({
          type: 'ADD_CHAT_MESSAGE',
          payload: {
            id: Date.now().toString(),
            role: 'assistant',
            content: `✅ Loaded **${data.count || data.features.length} ${cat.label}** in Hyderabad from OpenStreetMap.`,
            timestamp: new Date(),
          },
        })
      }
    } catch {
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          id: Date.now().toString(),
          role: 'assistant',
          content: `❌ Failed to load ${cat.label}. Check backend connection.`,
          timestamp: new Date(),
        },
      })
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="p-4 space-y-3">
      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Urban Features</div>
      <div className="grid grid-cols-2 gap-2">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => loadCategory(cat)}
            disabled={loading === cat.id}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium
              text-slate-300 hover:text-white transition-all
              border border-blue-900/40 hover:border-blue-500/50 hover:bg-blue-900/20
              disabled:opacity-50"
          >
            {loading === cat.id ? <Loader2 size={14} className="spin text-blue-400" /> : <span>{cat.emoji}</span>}
            <span className="text-xs">{cat.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function BufferTab() {
  const { dispatch, getNextColor } = useApp()
  const [form, setForm] = useState({
    source: 'hospitals',
    target: 'metro_stations',
    distance: '1000',
  })
  const [loading, setLoading] = useState(false)

  const run = async () => {
    setLoading(true)
    try {
      const { data } = await runSpatialAnalysis({
        source_category: form.source,
        target_category: form.target,
        distance_m: parseFloat(form.distance),
        operation: 'buffer_intersection',
      })

      const color = getNextColor()
      if (data.results?.features?.length) {
        dispatch({
          type: 'ADD_MAP_LAYER',
          payload: {
            id: `spatial_${Date.now()}`,
            name: `${form.source} near ${form.target}`,
            category: form.source,
            data: data.results as GeoJSONFeatureCollection,
            visible: true,
            color,
            timestamp: new Date(),
          },
        })
      }
      if (data.buffer?.features?.length) {
        dispatch({
          type: 'ADD_MAP_LAYER',
          payload: {
            id: `buffer_${Date.now()}`,
            name: `${form.distance}m buffer`,
            category: 'buffer',
            data: data.buffer as GeoJSONFeatureCollection,
            visible: true,
            color: color + '55',
            timestamp: new Date(),
          },
        })
      }
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          id: Date.now().toString(),
          role: 'assistant',
          content: `🔍 Proximity analysis: Found **${data.count}** ${form.source} within **${parseFloat(form.distance)/1000} km** of ${form.target}.`,
          timestamp: new Date(),
          result: data,
        },
      })
    } catch {
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          id: Date.now().toString(),
          role: 'assistant',
          content: '❌ Spatial analysis failed. Ensure the backend is running.',
          timestamp: new Date(),
        },
      })
    } finally {
      setLoading(false)
    }
  }

  const selectClass = "w-full rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
  const selectStyle = { background: 'rgba(17,27,51,0.8)', border: '1px solid rgba(59,130,246,0.2)' }

  return (
    <div className="p-4 space-y-4">
      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Layer Proximity Analysis</div>
      
      <div className="space-y-3">
        <div>
          <label className="text-xs text-slate-400 mb-1 block">Source Layer (find)</label>
          <select
            value={form.source}
            onChange={e => setForm(f => ({ ...f, source: e.target.value }))}
            className={selectClass}
            style={selectStyle}
          >
            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-400 mb-1 block">Near Target Layer</label>
          <select
            value={form.target}
            onChange={e => setForm(f => ({ ...f, target: e.target.value }))}
            className={selectClass}
            style={selectStyle}
          >
            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-400 mb-1 block">Distance (meters)</label>
          <input
            type="number"
            value={form.distance}
            onChange={e => setForm(f => ({ ...f, distance: e.target.value }))}
            min={50} max={50000}
            className={selectClass}
            style={selectStyle}
            placeholder="e.g. 1000"
          />
        </div>
      </div>

      <button
        onClick={run}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
          bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium text-sm transition-all"
      >
        {loading ? <Loader2 size={16} className="spin" /> : <Search size={16} />}
        Run Analysis
      </button>
    </div>
  )
}

function StatsTab() {
  const { state } = useApp()
  const result = state.activeResult

  if (!result) {
    return (
      <div className="p-4 text-center">
        <BarChart3 size={40} className="text-slate-700 mx-auto mb-3" />
        <div className="text-slate-500 text-sm">Run an analysis to see statistics here.</div>
      </div>
    )
  }

  const stats = result.statistics || {}

  return (
    <div className="p-4 space-y-3">
      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Analysis Results</div>
      <div className="grid grid-cols-2 gap-2">
        {result.count !== undefined && (
          <StatBlock label="Total Found" value={result.count} unit="" color="blue" />
        )}
        {result.distance_m !== undefined && (
          <StatBlock label="Buffer Radius" value={result.distance_m >= 1000 ? (result.distance_m/1000).toFixed(1) : result.distance_m} unit={result.distance_m >= 1000 ? 'km' : 'm'} color="purple" />
        )}
        {stats.min_distance_m !== undefined && (
          <StatBlock label="Nearest" value={Math.round(stats.min_distance_m)} unit="m" color="green" />
        )}
        {stats.max_distance_m !== undefined && (
          <StatBlock label="Farthest" value={Math.round(stats.max_distance_m)} unit="m" color="orange" />
        )}
        {stats.mean_distance_m !== undefined && (
          <StatBlock label="Avg Distance" value={Math.round(stats.mean_distance_m)} unit="m" color="cyan" />
        )}
      </div>
      {result.source_category && (
        <div className="text-xs text-slate-400 mt-3">
          Category: <span className="text-blue-400 font-medium">{result.source_category}</span>
        </div>
      )}
    </div>
  )
}

function StatBlock({ label, value, unit, color }: { label: string; value: number | string; unit: string; color: string }) {
  const colors: Record<string, string> = {
    blue: 'rgba(37,99,235,0.15)', purple: 'rgba(124,58,237,0.15)',
    green: 'rgba(16,185,129,0.15)', orange: 'rgba(245,158,11,0.15)', cyan: 'rgba(6,182,212,0.15)',
  }
  return (
    <div className="rounded-xl p-3" style={{ background: colors[color] || colors.blue, border: `1px solid ${colors[color]}` }}>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-white font-bold text-lg mt-0.5">{value}<span className="text-xs text-slate-400 ml-1">{unit}</span></div>
    </div>
  )
}

function SettingsTab() {
  return (
    <div className="p-4 space-y-3">
      <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Configuration</div>
      <div className="space-y-2">
        <div className="rounded-xl p-3" style={{ background: 'rgba(17,27,51,0.6)', border: '1px solid rgba(59,130,246,0.1)' }}>
          <div className="text-xs text-slate-400 mb-1">Backend API</div>
          <div className="text-sm text-green-400 font-mono">http://localhost:8000</div>
        </div>
        <div className="rounded-xl p-3" style={{ background: 'rgba(17,27,51,0.6)', border: '1px solid rgba(59,130,246,0.1)' }}>
          <div className="text-xs text-slate-400 mb-1">Default City</div>
          <div className="text-sm text-white">Hyderabad, Telangana, India</div>
        </div>
        <div className="rounded-xl p-3" style={{ background: 'rgba(17,27,51,0.6)', border: '1px solid rgba(59,130,246,0.1)' }}>
          <div className="text-xs text-slate-400 mb-1">Data Source</div>
          <div className="text-sm text-white">OpenStreetMap via OSMnx</div>
        </div>
        <div className="rounded-xl p-3" style={{ background: 'rgba(17,27,51,0.6)', border: '1px solid rgba(59,130,246,0.1)' }}>
          <div className="text-xs text-slate-400 mb-1">AI Engine</div>
          <div className="text-sm text-white">Gemini 1.5 Flash</div>
        </div>
      </div>
    </div>
  )
}

export default function ToolPanel() {
  const { state } = useApp()

  const renderContent = () => {
    switch (state.activeSidebarTab) {
      case 'explore': return <ExploreTab />
      case 'buffer': return <BufferTab />
      case 'statistics': return <StatsTab />
      case 'settings': return <SettingsTab />
      default: return <ExploreTab />
    }
  }

  const labels: Record<string, string> = {
    explore: 'Urban Data Explorer',
    buffer: 'Buffer Analysis',
    statistics: 'Spatial Statistics',
    projects: 'Saved Projects',
    settings: 'Settings',
  }

  return (
    <div className="flex flex-col h-full glass-panel" style={{ borderRadius: 0, borderRight: '1px solid rgba(59,130,246,0.15)', width: '240px', minWidth: '240px' }}>
      <div className="px-4 py-3 border-b border-blue-900/30">
        <div className="text-white font-semibold text-sm">{labels[state.activeSidebarTab]}</div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {renderContent()}
      </div>
    </div>
  )
}
