import { useEffect, useState } from 'react'
import { AppProvider } from './context/AppContext'
import Sidebar from './components/Sidebar'
import UrbanMap from './components/UrbanMap'
import ChatPanel from './components/ChatPanel'
import LayerPanel from './components/LayerPanel'
import MapSearch from './components/MapSearch'
import ToolPanel from './components/ToolPanel'
import { checkHealth } from './services/api'

function BackendStatus() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking')

  useEffect(() => {
    const check = async () => {
      try {
        await checkHealth()
        setStatus('online')
      } catch {
        setStatus('offline')
      }
    }
    check()
    const interval = setInterval(check, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="absolute bottom-8 left-72 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs"
      style={{ background: 'rgba(13,21,38,0.9)', border: '1px solid rgba(59,130,246,0.2)' }}>
      <div className={`w-1.5 h-1.5 rounded-full ${
        status === 'online' ? 'bg-green-400 animate-pulse' :
        status === 'offline' ? 'bg-red-400' : 'bg-yellow-400 animate-pulse'
      }`} />
      <span className="text-slate-400">
        {status === 'online' ? 'Backend connected' :
         status === 'offline' ? 'Backend offline' : 'Connecting...'}
      </span>
    </div>
  )
}

function App() {
  return (
    <AppProvider>
      <div className="flex h-screen w-screen overflow-hidden" style={{ background: '#0a0f1e' }}>
        {/* Left sidebar */}
        <Sidebar />

        {/* Tool panel (context-sensitive) */}
        <ToolPanel />

        {/* Center: Map */}
        <div className="flex-1 relative overflow-hidden">
          <UrbanMap />
          <MapSearch />
          <LayerPanel />
          <BackendStatus />

          {/* Map attribution bar */}
          <div className="absolute top-4 right-4 z-20">
            <div className="glass-panel px-3 py-1.5 text-xs text-slate-400">
              🛰️ UrbanCityHub-AI · Hyderabad
            </div>
          </div>
        </div>

        {/* Right: AI Chat Panel */}
        <div className="w-80 flex-shrink-0 h-full">
          <ChatPanel />
        </div>
      </div>
    </AppProvider>
  )
}

export default App
