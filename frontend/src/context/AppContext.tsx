// Global app state management with React Context
import React, { createContext, useContext, useReducer } from 'react'
import type { ReactNode } from 'react'
import type { GeoJSONFeatureCollection, AnalysisResult } from '../services/api'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  result?: AnalysisResult
  isLoading?: boolean
}

export interface MapLayer {
  id: string
  name: string
  category: string
  data: GeoJSONFeatureCollection
  visible: boolean
  color: string
  timestamp: Date
}

export interface AppState {
  chatMessages: ChatMessage[]
  mapLayers: MapLayer[]
  activeResult: AnalysisResult | null
  isLoading: boolean
  error: string | null
  selectedFeature: Record<string, string | number | null> | null
  mapCenter: [number, number]
  mapZoom: number
  sidebarOpen: boolean
  activeSidebarTab: 'explore' | 'buffer' | 'statistics' | 'projects' | 'settings'
}

type Action =
  | { type: 'ADD_CHAT_MESSAGE'; payload: ChatMessage }
  | { type: 'UPDATE_CHAT_MESSAGE'; payload: { id: string; updates: Partial<ChatMessage> } }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'ADD_MAP_LAYER'; payload: MapLayer }
  | { type: 'REMOVE_MAP_LAYER'; payload: string }
  | { type: 'TOGGLE_LAYER_VISIBILITY'; payload: string }
  | { type: 'CLEAR_LAYERS' }
  | { type: 'SET_ACTIVE_RESULT'; payload: AnalysisResult | null }
  | { type: 'SET_SELECTED_FEATURE'; payload: Record<string, string | number | null> | null }
  | { type: 'SET_MAP_VIEW'; payload: { center?: [number, number]; zoom?: number } }
  | { type: 'SET_SIDEBAR_TAB'; payload: AppState['activeSidebarTab'] }

const LAYER_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
  '#06b6d4', '#f97316', '#ec4899', '#14b8a6', '#a3e635',
]

let colorIndex = 0

function getNextColor(): string {
  const color = LAYER_COLORS[colorIndex % LAYER_COLORS.length]
  colorIndex++
  return color
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_CHAT_MESSAGE':
      return { ...state, chatMessages: [...state.chatMessages, action.payload] }
    case 'UPDATE_CHAT_MESSAGE':
      return {
        ...state,
        chatMessages: state.chatMessages.map(m =>
          m.id === action.payload.id ? { ...m, ...action.payload.updates } : m
        ),
      }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_ERROR':
      return { ...state, error: action.payload }
    case 'ADD_MAP_LAYER':
      return { ...state, mapLayers: [...state.mapLayers, action.payload] }
    case 'REMOVE_MAP_LAYER':
      return { ...state, mapLayers: state.mapLayers.filter(l => l.id !== action.payload) }
    case 'TOGGLE_LAYER_VISIBILITY':
      return {
        ...state,
        mapLayers: state.mapLayers.map(l =>
          l.id === action.payload ? { ...l, visible: !l.visible } : l
        ),
      }
    case 'CLEAR_LAYERS':
      return { ...state, mapLayers: [] }
    case 'SET_ACTIVE_RESULT':
      return { ...state, activeResult: action.payload }
    case 'SET_SELECTED_FEATURE':
      return { ...state, selectedFeature: action.payload }
    case 'SET_MAP_VIEW':
      return {
        ...state,
        mapCenter: action.payload.center ?? state.mapCenter,
        mapZoom: action.payload.zoom ?? state.mapZoom,
      }
    case 'SET_SIDEBAR_TAB':
      return { ...state, activeSidebarTab: action.payload }
    default:
      return state
  }
}

const initialState: AppState = {
  chatMessages: [
    {
      id: 'welcome',
      role: 'assistant',
      content: `Welcome to **UrbanCityHub-AI** 🌆\n\nI'm your intelligent geospatial assistant for Hyderabad. Ask me anything about the city's urban infrastructure:\n\n• *"Show hospitals in Hyderabad"*\n• *"Find schools within 2 km of JNTU"*\n• *"Display metro stations"*\n• *"Count buildings near lakes"*\n\nWhat would you like to explore?`,
      timestamp: new Date(),
    },
  ],
  mapLayers: [],
  activeResult: null,
  isLoading: false,
  error: null,
  selectedFeature: null,
  mapCenter: [17.385, 78.4867],
  mapZoom: 12,
  sidebarOpen: true,
  activeSidebarTab: 'explore',
}

const AppContext = createContext<{
  state: AppState
  dispatch: React.Dispatch<Action>
  getNextColor: () => string
} | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  return (
    <AppContext.Provider value={{ state, dispatch, getNextColor }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
