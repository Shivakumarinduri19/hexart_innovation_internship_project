// Map search bar overlay
import React, { useState, useRef, useEffect } from 'react'
import { Search, Loader2, X, MapPin } from 'lucide-react'
import { searchLocation } from '../services/api'
import type { SearchResult } from '../services/api'
import { useApp } from '../context/AppContext'

export default function MapSearch() {
  const { dispatch } = useApp()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!query.trim() || query.length < 3) {
      setResults([])
      setOpen(false)
      return
    }
    if (debounce.current) clearTimeout(debounce.current)
    debounce.current = setTimeout(async () => {
      setLoading(true)
      try {
        const { data } = await searchLocation(query)
        setResults(data.results.slice(0, 5))
        setOpen(true)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 400)
  }, [query])

  const handleSelect = (r: SearchResult) => {
    dispatch({ type: 'SET_MAP_VIEW', payload: { center: [r.lat, r.lon], zoom: 15 } })
    setQuery(r.name.split(',')[0])
    setOpen(false)
  }

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 w-80">
      <div className="relative">
        <div className="flex items-center gap-2 glass-panel px-3 py-2.5">
          {loading ? (
            <Loader2 size={16} className="spin text-blue-400 flex-shrink-0" />
          ) : (
            <Search size={16} className="text-slate-400 flex-shrink-0" />
          )}
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search location in Hyderabad..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          {query && (
            <button onClick={() => { setQuery(''); setOpen(false) }}>
              <X size={14} className="text-slate-500 hover:text-white" />
            </button>
          )}
        </div>

        {open && results.length > 0 && (
          <div className="absolute top-full mt-1 w-full glass-panel overflow-hidden">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => handleSelect(r)}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-left hover:bg-blue-900/30 transition-colors border-b border-blue-900/20 last:border-0"
              >
                <MapPin size={12} className="text-blue-400 flex-shrink-0" />
                <div>
                  <div className="text-xs text-white font-medium leading-tight truncate">
                    {r.name.split(',').slice(0, 2).join(',')}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{r.type}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
