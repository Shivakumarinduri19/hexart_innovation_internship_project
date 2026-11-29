// Layer Control Panel - shows/hides map layers
import React from 'react'
import { Eye, EyeOff, Trash2, Layers, X } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function LayerPanel() {
  const { state, dispatch } = useApp()

  if (!state.mapLayers.length) return null

  return (
    <div
      className="absolute top-4 right-80 glass-panel p-3 z-20 w-56"
      style={{ maxHeight: '300px', overflowY: 'auto' }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-white text-sm font-semibold">
          <Layers size={14} />
          Layers ({state.mapLayers.length})
        </div>
        <button
          onClick={() => dispatch({ type: 'CLEAR_LAYERS' })}
          className="text-red-400 hover:text-red-300 transition-colors"
          title="Clear all layers"
        >
          <X size={14} />
        </button>
      </div>

      <div className="space-y-1.5">
        {[...state.mapLayers].reverse().map(layer => (
          <div
            key={layer.id}
            className="flex items-center gap-2 p-2 rounded-lg"
            style={{ background: 'rgba(255,255,255,0.03)' }}
          >
            <div
              className="w-3 h-3 rounded-sm flex-shrink-0"
              style={{ background: layer.color }}
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs text-slate-300 truncate font-medium">{layer.name}</div>
            </div>
            <button
              onClick={() => dispatch({ type: 'TOGGLE_LAYER_VISIBILITY', payload: layer.id })}
              className={`flex-shrink-0 ${layer.visible ? 'text-blue-400' : 'text-slate-600'}`}
            >
              {layer.visible ? <Eye size={12} /> : <EyeOff size={12} />}
            </button>
            <button
              onClick={() => dispatch({ type: 'REMOVE_MAP_LAYER', payload: layer.id })}
              className="flex-shrink-0 text-slate-600 hover:text-red-400"
            >
              <Trash2 size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
