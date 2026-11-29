# UrbanCityHub-AI 🌆

> **Explore Cities. Ask Questions. Discover Spatial Intelligence.**

An intelligent conversational GeoAI and Smart City Mapping Platform for exploring urban environments, performing geospatial analysis, and generating spatial insights using natural-language commands — powered by Gemini AI, OSMnx, GeoPandas, and React-Leaflet.

---

## 🗺️ Features

- 🤖 **Conversational GeoAI** — Ask spatial questions in plain English
- 🗺️ **Interactive Map** — Full-screen Leaflet map of Hyderabad with dark theme
- 🔍 **Urban Data Explorer** — Hospitals, schools, parks, metro stations & more via OpenStreetMap
- 📐 **Buffer Analysis** — Real GeoPandas buffer + intersection operations (EPSG:32644)
- 📊 **Spatial Statistics** — Feature counts, distances, area & coverage metrics
- 💾 **Export** — GeoJSON & CSV download of analysis results
- 🔄 **Layer Control** — Toggle/clear map layers on-the-fly

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4 |
| Map | Leaflet 1.9, React-Leaflet 5 |
| Backend | Python 3.11+, FastAPI, Uvicorn |
| Spatial | GeoPandas, Shapely, PyProj, OSMnx |
| AI | Google Gemini 1.5 Flash |
| Data | OpenStreetMap, Overpass API, Nominatim |

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+** and **pnpm**
- **Python 3.11+** (Conda/venv recommended)
- **Gemini API key** from [Google AI Studio](https://aistudio.google.com)

### 1. Clone & Setup Backend

```bash
cd backend

# Create .env
copy .env.example .env
# Edit .env and add your GEMINI_API_KEY

# Install Python deps
pip install -r requirements.txt

# Start backend (port 8000)
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Setup Frontend

```bash
cd frontend

# Install deps (already done during build)
pnpm install

# Start dev server (port 5173)
pnpm dev
```

### 3. Open App

Navigate to **http://localhost:5173**

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/search-location?q=JNTU` | Geocode a location |
| GET | `/api/urban-data?category=hospitals` | Fetch OSM features |
| POST | `/api/buffer` | Point buffer analysis |
| POST | `/api/proximity` | Named-place proximity search |
| POST | `/api/spatial-analysis` | Layer-to-layer proximity |
| POST | `/api/ai/query` | Natural language query |
| POST | `/api/statistics` | Compute spatial stats |
| POST | `/api/export/geojson` | Download GeoJSON |
| POST | `/api/export/csv` | Download CSV |

API docs: **http://localhost:8000/docs**

---

## 💬 Example Queries

```
Show hospitals in Hyderabad
Find schools within 2 km of JNTU Hyderabad
Display metro stations
Show parks within 500 metres of lakes
Count buildings near metro stations
Find pharmacies within 1km of JNTU
```

---

## 🏗️ Project Structure

```
urbanhubai/
├── frontend/              # React + Vite + TypeScript
│   ├── src/
│   │   ├── components/    # Map, Chat, Sidebar, Tools
│   │   ├── context/       # AppContext (global state)
│   │   └── services/      # API client (axios)
│   └── vite.config.ts
│
└── backend/               # FastAPI + GeoPandas
    ├── main.py            # App entry point
    ├── app/
    │   ├── config.py      # Settings (pydantic-settings)
    │   ├── routers/       # API route handlers
    │   └── services/      # OSM, Spatial, AI, Stats services
    └── requirements.txt
```

---

## 🔑 Environment Variables

Create `backend/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key_here
BACKEND_HOST=0.0.0.0
BACKEND_PORT=8000
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
CACHE_TTL=3600
LOG_LEVEL=INFO
```

> The app works **without** a Gemini key — it falls back to keyword-based query parsing.

---

## 📝 Notes

- First OSM data fetch may take 10–30 seconds (cached for 1 hour afterwards)
- Buffer analysis uses **EPSG:32644** (UTM Zone 44N) for accurate metric distances
- Default pilot city: **Hyderabad, Telangana, India**
- All spatial operations use real OSM data — no mock/dummy results

---

## 📄 License

MIT © 2024 UrbanCityHub-AI
