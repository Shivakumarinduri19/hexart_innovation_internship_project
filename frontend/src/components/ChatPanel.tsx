// AI Chat Panel - Right side conversational interface
import React, { useRef, useEffect, useState } from 'react'
import { Send, Loader2, Sparkles, Download, ChevronDown } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { useApp } from '../context/AppContext'
import type { ChatMessage, MapLayer } from '../context/AppContext'
import { submitAIQuery, exportGeoJSON, exportCSV } from '../services/api'
import type { GeoJSONFeatureCollection } from '../services/api'

const SUGGESTED_QUERIES = [
  'Show hospitals in Hyderabad',
  'Find schools within 2 km of JNTU Hyderabad',
  'Display metro stations',
  'Show parks within 500m of lakes',
  'Count buildings near metro stations',
  'Find pharmacies within 1km of JNTU',
]

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg p-2.5" style={{ background: 'rgba(37,99,235,0.1)', border: '1px solid rgba(37,99,235,0.15)' }}>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="text-white font-bold text-sm">{value}</div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'
  const result = message.result

  return (
    <div className={`flex gap-2 mb-4 ${isUser ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      <div
        className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
          ${isUser ? 'bg-blue-600 text-white' : 'bg-gradient-to-br from-blue-600 to-purple-600 text-white'}`}
      >
        {isUser ? 'U' : '🤖'}
      </div>

      <div className={`flex-1 max-w-xs ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        {/* Message text */}
        <div className={`px-3 py-2.5 text-sm text-slate-200 ${isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
          {message.isLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 size={14} className="spin text-blue-400" />
              <span className="text-slate-400">Analyzing your query...</span>
            </div>
          ) : (
            <div className="prose prose-sm prose-invert max-w-none">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Result cards */}
        {result && !message.isLoading && (
          <div className="mt-2 w-full space-y-2">
            {/* Stats */}
            {(result.count !== undefined || result.statistics) && (
              <div className="grid grid-cols-2 gap-1.5">
                {result.count !== undefined && (
                  <StatCard label="Features Found" value={result.count} />
                )}
                {result.statistics?.min_distance_m !== undefined && (
                  <StatCard label="Nearest (m)" value={Math.round(result.statistics.min_distance_m)} />
                )}
                {result.statistics?.max_distance_m !== undefined && (
                  <StatCard label="Farthest (m)" value={Math.round(result.statistics.max_distance_m)} />
                )}
                {result.statistics?.mean_distance_m !== undefined && (
                  <StatCard label="Avg Distance (m)" value={Math.round(result.statistics.mean_distance_m)} />
                )}
              </div>
            )}

            {/* Export buttons */}
            {result.count !== undefined && result.count > 0 && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    const data = result.results || (result as GeoJSONFeatureCollection)
                    if (data?.features) exportGeoJSON(data as GeoJSONFeatureCollection, `${result.source_category}_analysis`)
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium
                    bg-green-600/20 text-green-400 border border-green-600/30 hover:bg-green-600/30"
                >
                  <Download size={10} />
                  GeoJSON
                </button>
                <button
                  onClick={() => {
                    const data = result.results || (result as GeoJSONFeatureCollection)
                    if (data?.features) exportCSV(data as GeoJSONFeatureCollection, `${result.source_category}_analysis`)
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium
                    bg-blue-600/20 text-blue-400 border border-blue-600/30 hover:bg-blue-600/30"
                >
                  <Download size={10} />
                  CSV
                </button>
              </div>
            )}
          </div>
        )}

        <div className="text-xs text-slate-600 mt-1 px-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  )
}

export default function ChatPanel() {
  const { state, dispatch, getNextColor } = useApp()
  const [input, setInput] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [state.chatMessages])

  const handleSubmit = async (query: string = input.trim()) => {
    if (!query || state.isLoading) return
    setInput('')
    setShowSuggestions(false)

    const userMsgId = Date.now().toString()
    const aiMsgId = (Date.now() + 1).toString()

    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { id: userMsgId, role: 'user', content: query, timestamp: new Date() } })
    dispatch({ type: 'ADD_CHAT_MESSAGE', payload: { id: aiMsgId, role: 'assistant', content: '', timestamp: new Date(), isLoading: true } })
    dispatch({ type: 'SET_LOADING', payload: true })

    try {
      const { data } = await submitAIQuery(query)

      let responseText = data.summary || data.explanation || 'Analysis complete.'
      if (data.status === 'unsupported') {
        responseText = `❌ **Unsupported query**\n\n${data.explanation}\n\n${(data as unknown as Record<string,string>).suggestion || ''}`
      } else if (data.error) {
        responseText = `⚠️ **Error**: ${data.error}`
      }

      dispatch({
        type: 'UPDATE_CHAT_MESSAGE',
        payload: { id: aiMsgId, updates: { content: responseText, isLoading: false, result: data } },
      })

      // Add layers to map
      const color = getNextColor()
      const timestamp = new Date()

      // Main results layer
      const resultsData = data.results || (data.type === 'FeatureCollection' ? data : null)
      if (resultsData?.features?.length) {
        const layer: MapLayer = {
          id: `layer_${timestamp.getTime()}`,
          name: `${data.source_category || 'results'} (${data.count})`,
          category: data.source_category || 'features',
          data: resultsData as GeoJSONFeatureCollection,
          visible: true,
          color,
          timestamp,
        }
        dispatch({ type: 'ADD_MAP_LAYER', payload: layer })
      } else if ((data as GeoJSONFeatureCollection).features?.length) {
        const layer: MapLayer = {
          id: `layer_${timestamp.getTime()}`,
          name: `${data.source_category || 'features'} (${data.count || (data as GeoJSONFeatureCollection).features?.length})`,
          category: data.source_category || 'features',
          data: data as unknown as GeoJSONFeatureCollection,
          visible: true,
          color,
          timestamp,
        }
        dispatch({ type: 'ADD_MAP_LAYER', payload: layer })
      }

      // Buffer layer
      if (data.buffer?.features?.length) {
        dispatch({
          type: 'ADD_MAP_LAYER',
          payload: {
            id: `buffer_${timestamp.getTime()}`,
            name: `Buffer (${data.distance_m ? data.distance_m + 'm' : ''})`,
            category: 'buffer',
            data: data.buffer as GeoJSONFeatureCollection,
            visible: true,
            color: color + '88',
            timestamp,
          },
        })
      }

      // Fly map to reference point
      if (data.reference_point) {
        dispatch({
          type: 'SET_MAP_VIEW',
          payload: { center: [data.reference_point.lat, data.reference_point.lon], zoom: 14 },
        })
      }

      dispatch({ type: 'SET_ACTIVE_RESULT', payload: data })

    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Request failed'
      dispatch({
        type: 'UPDATE_CHAT_MESSAGE',
        payload: {
          id: aiMsgId,
          updates: {
            content: `❌ **Error**: ${errorMsg}\n\nMake sure the backend is running at http://localhost:8000`,
            isLoading: false,
          },
        },
      })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div className="flex flex-col h-full glass-panel" style={{ borderRadius: 0, borderLeft: '1px solid rgba(59,130,246,0.15)' }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-blue-900/30">
        <div className="w-8 h-8 rounded-full flex items-center justify-center pulse-glow"
          style={{ background: 'linear-gradient(135deg, #2563eb, #7c3aed)' }}>
          <Sparkles size={16} className="text-white" />
        </div>
        <div>
          <div className="text-white font-semibold text-sm">GeoAI Assistant</div>
          <div className="text-green-400 text-xs flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Hyderabad · OSM + Gemini
          </div>
        </div>
      </div>

      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-1">
        {state.chatMessages.map(msg => (
          <MessageBubble key={msg.id} message={msg} />
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Suggested queries */}
      <div className="px-4 pb-2">
        <button
          onClick={() => setShowSuggestions(!showSuggestions)}
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-blue-400 transition-colors"
        >
          <ChevronDown size={12} className={`transition-transform ${showSuggestions ? 'rotate-180' : ''}`} />
          Suggested queries
        </button>
        {showSuggestions && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGESTED_QUERIES.map(q => (
              <button
                key={q}
                onClick={() => handleSubmit(q)}
                disabled={state.isLoading}
                className="text-xs px-2.5 py-1.5 rounded-lg border transition-all
                  border-blue-800/50 text-slate-300 hover:border-blue-500/50 hover:text-blue-300
                  hover:bg-blue-900/20 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="p-3 border-t border-blue-900/30">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about Hyderabad's urban data..."
            rows={2}
            disabled={state.isLoading}
            className="flex-1 resize-none rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500
              focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
            style={{ background: 'rgba(17,27,51,0.8)', border: '1px solid rgba(59,130,246,0.2)' }}
          />
          <button
            onClick={() => handleSubmit()}
            disabled={!input.trim() || state.isLoading}
            className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all
              bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white"
          >
            {state.isLoading ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>
    </div>
  )
}
