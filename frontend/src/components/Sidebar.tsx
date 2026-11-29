// Left Sidebar - Navigation and Tools
import React from 'react'
import {
  Map,
  Search,
  Layers,
  BarChart3,
  BookmarkCheck,
  Settings,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useApp } from '../context/AppContext'

const NAV_ITEMS = [
  { id: 'explore', label: 'Explore', icon: Layers, description: 'Urban data explorer' },
  { id: 'buffer', label: 'Buffer', icon: Search, description: 'Buffer analysis' },
  { id: 'statistics', label: 'Statistics', icon: BarChart3, description: 'Spatial statistics' },
  { id: 'projects', label: 'Saved', icon: BookmarkCheck, description: 'Saved analyses' },
  { id: 'settings', label: 'Settings', icon: Settings, description: 'App settings' },
] as const

export default function Sidebar() {
  const { state, dispatch } = useApp()
  const [collapsed, setCollapsed] = React.useState(false)

  return (
    <div
      className={`relative flex flex-col h-full glass-panel rounded-none transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
      style={{ borderRight: '1px solid rgba(59,130,246,0.15)', borderRadius: 0 }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 p-4 border-b border-blue-900/30">
        <div
          className="flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center pulse-glow"
          style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}
        >
          <Map size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <div className="text-white font-bold text-sm leading-tight">UrbanCityHub</div>
            <div className="text-blue-400 text-xs font-medium">AI</div>
          </div>
        )}
      </div>

      {/* New Analysis button */}
      <div className="p-3">
        <button
          onClick={() => dispatch({ type: 'SET_SIDEBAR_TAB', payload: 'explore' })}
          className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
            bg-blue-600 hover:bg-blue-500 text-white`}
          title="New Analysis"
        >
          <Plus size={16} />
          {!collapsed && <span>New Analysis</span>}
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(item => {
          const Icon = item.icon
          const active = state.activeSidebarTab === item.id
          return (
            <button
              key={item.id}
              onClick={() => dispatch({ type: 'SET_SIDEBAR_TAB', payload: item.id })}
              title={collapsed ? item.label : ''}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
                ${active
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && (
                <div className="text-left overflow-hidden">
                  <div className="font-medium leading-none">{item.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{item.description}</div>
                </div>
              )}
            </button>
          )
        })}
      </nav>

      {/* City badge */}
      {!collapsed && (
        <div className="p-3 mx-3 mb-3 rounded-xl" style={{ background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.2)' }}>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <div>
              <div className="text-white text-xs font-semibold">Hyderabad</div>
              <div className="text-slate-400 text-xs">Telangana, India</div>
            </div>
          </div>
        </div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full flex items-center justify-center
          bg-blue-600 text-white hover:bg-blue-500 transition-all shadow-lg z-10"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </div>
  )
}
