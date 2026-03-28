import { useState } from 'react'
import { Layer, Line } from 'react-konva'
import { useFloorStore, calcSunZones } from '../../store/useFloorStore'
import { sunAzimuthsByPeriod, getGeolocation, CITY_PRESETS } from '../../lib/solarPosition'
import { MapPin, Loader2, ChevronDown } from 'lucide-react'

const PERIOD_COLORS = {
  morning:   'rgba(255,200,80,0.22)',
  midday:    'rgba(255,240,130,0.24)',
  afternoon: 'rgba(255,150,50,0.22)',
  evening:   'rgba(255,90,30,0.18)',
}

const PERIOD_LABELS = {
  morning: 'Morning ☀',
  midday: 'Midday ☀',
  afternoon: 'Afternoon ☀',
  evening: 'Evening 🌇',
}

// Pre-compute solar periods and attach to geoLocation object
function buildGeoWithSolar(lat, lon, label) {
  const raw = sunAzimuthsByPeriod(lat, lon)
  const COLOR_MAP = {
    morning: 'rgba(255,200,80,0.18)',
    midday: 'rgba(255,240,120,0.20)',
    afternoon: 'rgba(255,160,60,0.18)',
    evening: 'rgba(255,100,40,0.15)',
  }
  const LABEL_MAP = {
    morning: 'Morning (geo)',
    midday: 'Midday (geo)',
    afternoon: 'Afternoon (geo)',
    evening: 'Evening (geo)',
  }
  const periods = {}
  Object.entries(raw).forEach(([period, pos]) => {
    periods[period] = { ...pos, color: COLOR_MAP[period], label: LABEL_MAP[period] }
  })
  return { lat, lon, label, _solar: { periods } }
}

// ── Canvas overlay layer ──────────────────────────────────────────────────────
export default function SunOverlay() {
  const { rooms, compassOrientation, sunTimeOfDay, gridSize, geoLocation } = useFloorStore()
  if (!rooms.length) return null

  const zones = calcSunZones(rooms, compassOrientation, gridSize, geoLocation)

  return (
    <Layer listening={false}>
      {zones.map(zone => {
        const room = rooms.find(r => r.id === zone.roomId)
        if (!room) return null
        const exp = zone.exposure[sunTimeOfDay]
        if (!exp || exp.intensity === 'none') return null

        const alpha = exp.intensity === 'direct' ? 1 : exp.intensity === 'partial' ? 0.5 : 0.15
        const baseColor = PERIOD_COLORS[sunTimeOfDay] || 'rgba(255,220,80,0.2)'
        const fillColor = baseColor.replace(/[\d.]+\)$/, `${0.2 * alpha})`)

        return (
          <Line key={`sun-${zone.roomId}`} points={room.points} closed
            fill={fillColor} stroke="transparent" listening={false} />
        )
      })}
    </Layer>
  )
}

// ── Sun Controls floating bar ─────────────────────────────────────────────────
export function SunControls() {
  const {
    compassOrientation, setCompassOrientation,
    sunTimeOfDay, setSunTimeOfDay,
    showSunOverlay, rooms,
    geoLocation, setGeoLocation, geoLocating, setGeoLocating,
  } = useFloorStore()

  const [showCityPicker, setShowCityPicker] = useState(false)
  const [geoError, setGeoError] = useState(null)

  if (!showSunOverlay) return null

  const directions = ['north', 'east', 'south', 'west']
  const periods = ['morning', 'midday', 'afternoon', 'evening']
  const zones = calcSunZones(rooms, compassOrientation, 20, geoLocation)

  const handleAutoDetect = async () => {
    setGeoError(null)
    setGeoLocating(true)
    try {
      const { lat, lon } = await getGeolocation()
      setGeoLocation(buildGeoWithSolar(lat, lon, `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`))
    } catch (err) {
      setGeoError(err.message)
      setGeoLocating(false)
    }
  }

  const handleCitySelect = (city) => {
    setGeoLocation(buildGeoWithSolar(city.lat, city.lon, city.label))
    setShowCityPicker(false)
  }

  const handleClearGeo = () => setGeoLocation(null)

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-[#111]/95 border border-[#2a2a2a] rounded-xl p-3 flex gap-4 items-start backdrop-blur-sm max-w-[96vw]">

      {/* Compass direction */}
      <div className="flex flex-col gap-1 flex-shrink-0">
        <span className="text-[10px] text-gray-500 uppercase tracking-wide">Front faces</span>
        <div className="flex gap-1">
          {directions.map(d => (
            <button key={d} onClick={() => setCompassOrientation(d)}
              className={`px-2 py-1 rounded text-xs capitalize transition-colors
                ${compassOrientation === d ? 'bg-amber-600 text-white' : 'text-gray-400 hover:text-white hover:bg-[#222]'}`}>
              {d.charAt(0).toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="w-px h-10 bg-[#2a2a2a] self-center" />

      {/* Time of day */}
      <div className="flex flex-col gap-1 flex-shrink-0">
        <span className="text-[10px] text-gray-500 uppercase tracking-wide">Time of day</span>
        <div className="flex gap-1">
          {periods.map(p => (
            <button key={p} onClick={() => setSunTimeOfDay(p)}
              className={`px-2 py-1 rounded text-xs transition-colors
                ${sunTimeOfDay === p ? 'bg-amber-600 text-white' : 'text-gray-400 hover:text-white hover:bg-[#222]'}`}>
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      <div className="w-px h-10 bg-[#2a2a2a] self-center" />

      {/* Geolocation */}
      <div className="flex flex-col gap-1 flex-shrink-0 relative">
        <span className="text-[10px] text-gray-500 uppercase tracking-wide">Location</span>
        <div className="flex gap-1 items-center flex-wrap">
          {geoLocation ? (
            <>
              <span className="text-[10px] text-amber-400 bg-amber-900/30 px-2 py-1 rounded flex items-center gap-1">
                <MapPin size={9} /> {geoLocation.label}
              </span>
              <button onClick={handleClearGeo}
                className="text-[10px] text-gray-500 hover:text-gray-300 px-1.5 py-1 rounded hover:bg-[#222] transition-colors">
                ✕
              </button>
            </>
          ) : (
            <>
              <button onClick={handleAutoDetect} disabled={geoLocating}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-gray-400 hover:text-white hover:bg-[#222] transition-colors disabled:opacity-50">
                {geoLocating ? <Loader2 size={10} className="animate-spin" /> : <MapPin size={10} />}
                Auto-detect
              </button>
              <div className="relative">
                <button onClick={() => setShowCityPicker(v => !v)}
                  className="flex items-center gap-0.5 px-2 py-1 rounded text-[10px] text-gray-400 hover:text-white hover:bg-[#222] transition-colors">
                  City <ChevronDown size={9} />
                </button>
                {showCityPicker && (
                  <div className="absolute bottom-full mb-1 left-0 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden w-48 max-h-56 overflow-y-auto z-30 shadow-xl">
                    {CITY_PRESETS.map(city => (
                      <button key={city.label} onClick={() => handleCitySelect(city)}
                        className="w-full text-left px-3 py-1.5 text-[11px] text-gray-300 hover:bg-[#2a2a2a] transition-colors">
                        {city.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
        {geoError && <p className="text-[9px] text-red-400 max-w-[140px]">{geoError}</p>}
        {geoLocation && (
          <p className="text-[9px] text-gray-600">
            Real solar angles · {geoLocation.lat?.toFixed(1)}°N
          </p>
        )}
      </div>

      {/* Room exposure summary */}
      {zones.length > 0 && (
        <>
          <div className="w-px h-10 bg-[#2a2a2a] self-center" />
          <div className="flex flex-col gap-1 max-w-[160px]">
            <span className="text-[10px] text-gray-500 uppercase tracking-wide">Exposure</span>
            <div className="flex flex-col gap-0.5 max-h-16 overflow-y-auto">
              {zones.map(z => {
                const room = rooms.find(r => r.id === z.roomId)
                const exp = z.exposure[sunTimeOfDay]
                return (
                  <div key={z.roomId} className="flex items-center gap-1.5 text-[10px]">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      exp?.intensity === 'direct'   ? 'bg-amber-400' :
                      exp?.intensity === 'partial'  ? 'bg-amber-700' :
                      exp?.intensity === 'none'     ? 'bg-gray-800'  : 'bg-gray-600'
                    }`} />
                    <span className="text-gray-400 truncate">{room?.label}</span>
                    <span className="text-gray-600 capitalize ml-auto">{exp?.intensity}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
