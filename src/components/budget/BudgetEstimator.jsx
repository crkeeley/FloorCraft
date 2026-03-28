import { useState } from 'react'
import { useFloorStore } from '../../store/useFloorStore'
import { DollarSign, ChevronDown, ChevronUp } from 'lucide-react'

// ── cost tables ($/sqft or flat range) ────────────────────────────────────────
const FLOORING = {
  hardwood:  { label: 'Hardwood',           low: 8,  high: 18  },
  lvp:       { label: 'LVP / Vinyl Plank',  low: 3,  high: 8   },
  tile:      { label: 'Tile',               low: 5,  high: 15  },
  carpet:    { label: 'Carpet',             low: 2,  high: 7   },
  concrete:  { label: 'Polished Concrete',  low: 6,  high: 14  },
}

const PAINT = { low: 0.75, high: 1.75 } // $/sqft wall area (walls = perimeter * 9ft height)
const WALL_HEIGHT_FT = 9

const LIGHTING = {
  basic:    { label: 'Basic',      low: 200,  high: 600   },
  midrange: { label: 'Mid-Range',  low: 600,  high: 1800  },
  highend:  { label: 'High-End',   low: 1800, high: 5000  },
}

const CABINETRY = {
  stock:    { label: 'Stock',         low: 60,  high: 120  }, // $/linear ft
  semi:     { label: 'Semi-custom',   low: 120, high: 250  },
  custom:   { label: 'Full Custom',   low: 250, high: 600  },
}

const COUNTERTOPS = {
  laminate: { label: 'Laminate',  low: 20, high: 50  }, // $/sqft
  quartz:   { label: 'Quartz',    low: 50, high: 120 },
  granite:  { label: 'Granite',   low: 40, high: 100 },
  marble:   { label: 'Marble',    low: 60, high: 150 },
}

const LABOR_MULT = { diy: 0, low: 0.4, mid: 0.65, high: 1.0 }

function fmt(low, high) {
  const f = n => n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n)}`
  return `${f(low)} – ${f(high)}`
}

function calcPerimeter(room) {
  const pts = room.points
  if (!pts || pts.length < 4) return 0
  let perim = 0
  const n = pts.length / 2
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    perim += Math.hypot(pts[j * 2] - pts[i * 2], pts[j * 2 + 1] - pts[i * 2 + 1])
  }
  return perim / 20 // px to ft (gridSize=20)
}

export default function BudgetEstimator({ roomId, room }) {
  const { budgets, setBudgetConfig } = useFloorStore()
  const cfg = budgets[roomId] || {}

  const flooringType = cfg.flooringType || 'lvp'
  const lightingTier = cfg.lightingTier || 'midrange'
  const cabinetTier  = cfg.cabinetTier  || 'semi'
  const ctopType     = cfg.ctopType     || 'quartz'
  const laborMode    = cfg.laborMode    || 'mid'
  const cabinetLinFt = cfg.cabinetLinFt || 10

  const sqft = room.sqft || 0
  const perimFt = calcPerimeter(room)
  const wallAreaSqft = perimFt * WALL_HEIGHT_FT
  const isKitchenBath = ['kitchen', 'bathroom'].includes(room.type?.toLowerCase())

  // ── line items ────────────────────────────────────────────────────────────
  const items = []
  const lMult = LABOR_MULT[laborMode] ?? 0.65

  // Flooring
  const fl = FLOORING[flooringType]
  items.push({
    label: `Flooring (${fl.label})`,
    low: Math.round(fl.low * sqft * (1 + lMult)),
    high: Math.round(fl.high * sqft * (1 + lMult)),
  })

  // Paint
  items.push({
    label: 'Paint (walls + ceiling)',
    low: Math.round(PAINT.low * wallAreaSqft),
    high: Math.round(PAINT.high * wallAreaSqft),
  })

  // Lighting
  const lt = LIGHTING[lightingTier]
  items.push({
    label: `Lighting (${lt.label})`,
    low: lt.low,
    high: lt.high,
  })

  // Cabinetry & countertops (kitchen/bath only)
  if (isKitchenBath) {
    const cab = CABINETRY[cabinetTier]
    items.push({
      label: `Cabinetry (${cab.label}, ${cabinetLinFt} lin ft)`,
      low: Math.round(cab.low * cabinetLinFt * (1 + lMult)),
      high: Math.round(cab.high * cabinetLinFt * (1 + lMult)),
    })

    const ct = COUNTERTOPS[ctopType]
    const ctArea = cabinetLinFt * 2 // rough sqft
    items.push({
      label: `Countertops (${ct.label})`,
      low: Math.round(ct.low * ctArea * (1 + lMult * 0.5)),
      high: Math.round(ct.high * ctArea * (1 + lMult * 0.5)),
    })
  }

  const totalLow = items.reduce((s, i) => s + i.low, 0)
  const totalHigh = items.reduce((s, i) => s + i.high, 0)

  return (
    <div className="flex flex-col gap-4">
      {/* Config controls */}
      <div className="flex flex-col gap-2">
        <ConfigRow label="Flooring">
          <Select value={flooringType} onChange={v => setBudgetConfig(roomId, { flooringType: v })}>
            {Object.entries(FLOORING).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
        </ConfigRow>

        <ConfigRow label="Lighting">
          <Select value={lightingTier} onChange={v => setBudgetConfig(roomId, { lightingTier: v })}>
            {Object.entries(LIGHTING).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
        </ConfigRow>

        {isKitchenBath && (
          <>
            <ConfigRow label="Cabinetry">
              <Select value={cabinetTier} onChange={v => setBudgetConfig(roomId, { cabinetTier: v })}>
                {Object.entries(CABINETRY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </Select>
            </ConfigRow>

            <ConfigRow label="Countertops">
              <Select value={ctopType} onChange={v => setBudgetConfig(roomId, { ctopType: v })}>
                {Object.entries(COUNTERTOPS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </Select>
            </ConfigRow>

            <ConfigRow label="Cabinet lin ft">
              <input
                type="number"
                min={1} max={100}
                value={cabinetLinFt}
                onChange={e => setBudgetConfig(roomId, { cabinetLinFt: Number(e.target.value) })}
                className="w-20 bg-[#0f0f0f] border border-[#2a2a2a] rounded px-2 py-1 text-xs text-white outline-none focus:border-indigo-500"
              />
            </ConfigRow>
          </>
        )}

        <ConfigRow label="Labor">
          <Select value={laborMode} onChange={v => setBudgetConfig(roomId, { laborMode: v })}>
            <option value="diy">DIY (no labor)</option>
            <option value="low">Low region</option>
            <option value="mid">Mid region</option>
            <option value="high">High region / NYC</option>
          </Select>
        </ConfigRow>
      </div>

      {/* Line items */}
      <div className="border-t border-[#2a2a2a] pt-3 flex flex-col gap-1.5">
        {items.map((item, i) => (
          <div key={i} className="flex justify-between items-baseline">
            <span className="text-[10px] text-gray-500 flex-1 pr-2 leading-tight">{item.label}</span>
            <span className="text-xs text-gray-300 whitespace-nowrap">{fmt(item.low, item.high)}</span>
          </div>
        ))}
      </div>

      {/* Total */}
      <div className="bg-[#1a1a1a] rounded-lg p-3 border border-[#2a2a2a]">
        <div className="flex justify-between items-baseline">
          <span className="text-xs text-gray-400 font-semibold">Room Total</span>
          <span className="text-base font-bold text-white">{fmt(totalLow, totalHigh)}</span>
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-gray-600">{sqft} sq ft · {laborMode === 'diy' ? 'DIY' : `${laborMode} labor`}</span>
          <span className="text-[10px] text-gray-600">{fmt(Math.round(totalLow / sqft), Math.round(totalHigh / sqft))} / sq ft</span>
        </div>
      </div>
    </div>
  )
}

// ── mini components ────────────────────────────────────────────────────────────
function ConfigRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-gray-500 w-24 flex-shrink-0">{label}</span>
      {children}
    </div>
  )
}

function Select({ value, onChange, children }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="flex-1 bg-[#0f0f0f] border border-[#2a2a2a] rounded px-2 py-1 text-xs text-white outline-none focus:border-indigo-500 cursor-pointer"
    >
      {children}
    </select>
  )
}
