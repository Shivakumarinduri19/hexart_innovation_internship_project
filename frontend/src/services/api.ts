// API service for UrbanCityHub-AI backend
import axios from 'axios'

const API_BASE = '/api'

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000, // 60s for heavy spatial ops
})

// Types
export interface GeoJSONFeatureCollection {
  type: 'FeatureCollection'
  features: GeoJSONFeature[]
  count?: number
  error?: string
}

export interface GeoJSONFeature {
  type: 'Feature'
  geometry: { type: string; coordinates: unknown[] }
  properties: Record<string, string | number | null>
}

export interface AnalysisResult {
  status?: string
  intent?: string
  source_category?: string
  count?: number
  features?: GeoJSONFeature[]
  type?: string
  buffer?: GeoJSONFeatureCollection
  results?: GeoJSONFeatureCollection
  reference_point?: { lat: number; lon: number; name: string }
  statistics?: Record<string, number>
  summary?: string
  parsed_query?: Record<string, unknown>
  explanation?: string
  error?: string
  suggestion?: string
  distance_m?: number
  [key: string]: unknown
}

export interface SearchResult {
  name: string
  lat: number
  lon: number
  type: string
  importance: number
}

// Health
export const checkHealth = () => api.get('/health')

// Location search
export const searchLocation = (q: string) =>
  api.get<{ results: SearchResult[] }>('/search-location', { params: { q } })

// Urban data
export const getUrbanData = (category: string, location = 'Hyderabad, Telangana, India', limit = 200) =>
  api.get<GeoJSONFeatureCollection>('/urban-data', {
    params: { category, location, limit },
  })

export const getCategories = () => api.get<{ categories: string[] }>('/categories')

// Buffer
export const createBuffer = (data: {
  lat: number
  lon: number
  distance_m: number
  category?: string
  location?: string
}) => api.post<AnalysisResult>('/buffer', data)

export const proximitySearch = (data: {
  source_category: string
  reference_place: string
  distance_m: number
  location?: string
}) => api.post<AnalysisResult>('/proximity', data)

// Spatial analysis
export const runSpatialAnalysis = (data: {
  source_category: string
  target_category: string
  distance_m: number
  location?: string
  operation?: string
}) => api.post<AnalysisResult>('/spatial-analysis', data)

// AI query
export const submitAIQuery = (query: string, location = 'Hyderabad, Telangana, India') =>
  api.post<AnalysisResult>('/ai/query', { query, location })

// Statistics
export const computeStatistics = (geojson: GeoJSONFeatureCollection) =>
  api.post('/statistics', { geojson })

// Export
export const exportGeoJSON = async (geojson: GeoJSONFeatureCollection, filename = 'urbancityhub_export') => {
  const response = await api.post('/export/geojson', { geojson, filename }, { responseType: 'blob' })
  const url = URL.createObjectURL(response.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}.geojson`
  a.click()
  URL.revokeObjectURL(url)
}

export const exportCSV = async (geojson: GeoJSONFeatureCollection, filename = 'urbancityhub_export') => {
  const response = await api.post('/export/csv', { geojson, filename }, { responseType: 'blob' })
  const url = URL.createObjectURL(response.data)
  const a = document.createElement('a')
  a.href = url
  a.download = `${filename}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
