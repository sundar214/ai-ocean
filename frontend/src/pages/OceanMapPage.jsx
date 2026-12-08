import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet'
import { MapPin, Droplets, Loader2 } from 'lucide-react'
import { oceanApi } from '../services/api'

export default function OceanMapPage() {
  const [locations, setLocations] = useState([])
  const [selected, setSelected] = useState(null)
  const [measurements, setMeasurements] = useState([])
  const [predicted, setPredicted] = useState(null)
  const [predicting, setPredicting] = useState(false)

  useEffect(() => {
    oceanApi.getOceanLocations(250).then((d) => setLocations(d.locations || [])).catch(() => {})
  }, [])

  const handleSelectStation = (loc) => {
    setSelected(loc)
    setPredicted(null)
    oceanApi
      .getOceanMeasurements({ latitude: loc.latitude, longitude: loc.longitude, radius_deg: 0.25, limit: 15 })
      .then((d) => setMeasurements(d.measurements || []))
      .catch(() => {})
  }

  const handlePredictAtStation = async () => {
    if (!selected || selected.avg_temperature == null || selected.avg_salinity == null) return
    setPredicting(true)
    try {
      const res = await oceanApi.predictWaterQuality({
        temperature: selected.avg_temperature,
        salinity: selected.avg_salinity,
        depth: Math.min(selected.max_depth || 50, 100),
        latitude: selected.latitude,
        longitude: selected.longitude,
      })
      setPredicted(res)
    } finally {
      setPredicting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Indian Ocean Sampling Map</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Interactive GLODAPv2.2023 measurement stations. Select a station to inspect observed chemistry and run Random Forest predictions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden h-[520px]">
          <MapContainer center={[-10, 75]} zoom={3} className="h-full w-full">
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {locations.map((loc) => (
              <CircleMarker
                key={loc.station_id}
                center={[loc.latitude, loc.longitude]}
                radius={selected?.station_id === loc.station_id ? 8 : 5}
                pathOptions={{
                  color: selected?.station_id === loc.station_id ? '#0d9488' : '#0284c7',
                  fillColor: selected?.station_id === loc.station_id ? '#14b8a6' : '#0ea5e9',
                  fillOpacity: 0.75,
                }}
                eventHandlers={{
                  click: () => handleSelectStation(loc),
                }}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">{loc.station_id}</p>
                    <p>Lat: {loc.latitude}, Lon: {loc.longitude}</p>
                    <p>Samples: {loc.sample_count}</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-4 overflow-y-auto max-h-[520px]">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-sky-600" />
            <h2 className="text-sm font-bold text-navy-900">Station Details</h2>
          </div>

          {selected ? (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="font-bold text-navy-900">{selected.station_id}</p>
                <p>Coordinates: {selected.latitude}°, {selected.longitude}°</p>
                <p>Observations: {selected.sample_count} | Max Depth: {selected.max_depth} m</p>
                <p>Avg Temp: {selected.avg_temperature ?? '—'} °C | Avg Salinity: {selected.avg_salinity ?? '—'}</p>
                <p>Observed O₂: {selected.avg_oxygen ?? '—'} µmol/kg | pH: {selected.avg_ph ?? '—'}</p>
              </div>

              <button
                onClick={handlePredictAtStation}
                disabled={predicting || selected.avg_temperature == null}
                className="w-full py-2 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-xs font-semibold flex items-center justify-center gap-2"
              >
                {predicting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Droplets className="w-3.5 h-3.5" />}
                Run Water Quality Prediction Here
              </button>

              {predicted && (
                <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs space-y-1">
                  <p className="font-bold text-teal-900">Model Estimate at Station</p>
                  {Object.values(predicted.predictions).map((p) => (
                    <div key={p.target} className="flex justify-between">
                      <span>{p.name}:</span>
                      <span className="font-semibold">{p.predicted_value} {p.unit}</span>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">Depth Profile Samples ({measurements.length})</p>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {measurements.map((m, idx) => (
                    <div key={idx} className="p-2 rounded bg-slate-50 border border-slate-100 text-[11px] flex justify-between">
                      <span>Depth {m.depth ?? '—'}m | T={m.temperature ?? '—'}°C</span>
                      <span className="text-sky-700 font-medium">O₂={m.oxygen ?? '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-12 text-center">
              Click any blue sampling marker on the Indian Ocean map to view measurements.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
