// Interactive Leaflet Map Component
import React, { useEffect } from 'react'
import {
  MapContainer,
  TileLayer,
  GeoJSON,
  useMap,
  Marker,
  Popup,
  ZoomControl,
  ScaleControl,
} from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useApp } from '../context/AppContext'

// Fix Leaflet default icon
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const CATEGORY_ICONS: Record<string, string> = {
  hospitals: '🏥',
  schools: '🏫',
  universities: '🎓',
  parks: '🌳',
  lakes: '💧',
  metro_stations: '🚇',
  roads: '🛣️',
  buildings: '🏢',
  pharmacies: '💊',
  police: '👮',
  fire_stations: '🚒',
  bus_stops: '🚌',
  restaurants: '🍽️',
  atms: '🏧',
  supermarkets: '🛒',
}

function createCategoryIcon(category: string, color: string) {
  const emoji = CATEGORY_ICONS[category] || '📍'
  return L.divIcon({
    html: `<div style="
      background: ${color};
      border: 2px solid white;
      border-radius: 50%;
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.5);
      cursor: pointer;
    ">${emoji}</div>`,
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  })
}

function MapController() {
  const { state } = useApp()
  const map = useMap()

  useEffect(() => {
    map.setView(state.mapCenter, state.mapZoom, { animate: true })
  }, [state.mapCenter, state.mapZoom, map])

  return null
}

function FeatureLayer({
  layer,
}: {
  layer: { id: string; name: string; category: string; data: GeoJSON.FeatureCollection; visible: boolean; color: string }
}) {
  const { dispatch } = useApp()

  if (!layer.visible || !layer.data?.features?.length) return null

  const style = (_feature?: GeoJSON.Feature) => {
    const geomType = _feature?.geometry?.type || ''
    if (geomType === 'Point') {
      return {}
    }
    return {
      color: layer.color,
      weight: geomType.includes('Line') ? 3 : 2,
      opacity: 0.9,
      fillColor: layer.color,
      fillOpacity: geomType.includes('Polygon') ? 0.25 : 0,
    }
  }

  const onEachFeature = (feature: GeoJSON.Feature, leafletLayer: L.Layer) => {
    const props = feature.properties || {}
    const name = props.name || props.amenity || props.leisure || props.highway || layer.category
    const popupContent = `
      <div style="min-width: 160px; font-size: 13px;">
        <div style="font-weight: 700; margin-bottom: 6px; color: ${layer.color}; font-size: 14px;">${name}</div>
        ${props.distance_km ? `<div style="margin-bottom: 4px;">📏 ${props.distance_km} km away</div>` : ''}
        ${props.opening_hours ? `<div style="margin-bottom: 2px;">🕐 ${props.opening_hours}</div>` : ''}
        ${props.phone ? `<div style="margin-bottom: 2px;">📞 ${props.phone}</div>` : ''}
        ${props.website ? `<div><a href="${props.website}" target="_blank" style="color: #60a5fa;">🔗 Website</a></div>` : ''}
      </div>
    `
    leafletLayer.bindPopup(popupContent, { maxWidth: 280 })
    
    if (leafletLayer instanceof L.Path) {
      leafletLayer.on('click', () => {
        dispatch({ type: 'SET_SELECTED_FEATURE', payload: props as Record<string, string | number | null> })
      })
    }
  }

  // Render points as markers for better visuals
  const pointToLayer = (feature: GeoJSON.Feature, latlng: L.LatLng) => {
    return L.marker(latlng, {
      icon: createCategoryIcon(layer.category, layer.color),
    })
  }

  return (
    <GeoJSON
      key={`${layer.id}-${layer.visible}`}
      data={layer.data as GeoJSON.FeatureCollection}
      style={style}
      onEachFeature={onEachFeature}
      pointToLayer={pointToLayer}
    />
  )
}

function ReferencePointMarker() {
  const { state } = useApp()
  const result = state.activeResult
  
  if (!result?.reference_point) return null
  const { lat, lon, name } = result.reference_point
  
  const icon = L.divIcon({
    html: `<div style="
      background: #f59e0b;
      border: 3px solid white;
      border-radius: 50%;
      width: 20px;
      height: 20px;
      box-shadow: 0 0 0 4px rgba(245,158,11,0.3);
    "></div>`,
    className: '',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })

  return (
    <Marker position={[lat, lon]} icon={icon}>
      <Popup>
        <div style={{ fontWeight: 700, color: '#f59e0b' }}>📍 Reference: {name}</div>
      </Popup>
    </Marker>
  )
}

export default function UrbanMap() {
  const { state } = useApp()

  return (
    <MapContainer
      center={state.mapCenter}
      zoom={state.mapZoom}
      zoomControl={false}
      style={{ width: '100%', height: '100%' }}
      className="z-0"
    >
      {/* Dark OpenStreetMap basemap */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />

      {/* Controls */}
      <ZoomControl position="bottomright" />
      <ScaleControl position="bottomleft" imperial={false} />

      {/* Map view sync */}
      <MapController />

      {/* Reference point marker */}
      <ReferencePointMarker />

      {/* All data layers */}
      {state.mapLayers.map(layer => (
        <FeatureLayer key={layer.id} layer={layer as unknown as Parameters<typeof FeatureLayer>[0]['layer']} />
      ))}
    </MapContainer>
  )
}
