import { useFloorStore } from '../../store/useFloorStore'
import { X, DollarSign } from 'lucide-react'

// Mirror the cost tables from BudgetEstimator so we can compute totals
const FLOORING = {
  hardwood: { low: 8, high: 18 }, lvp: { low: 3, high: 8 }, tile: { low: 5, high: 15 },
  carpet: { low: 2, high: 7 }, concrete: { low: 6, high: 14 },
}
const LIGHTING = {
  basic: { low: 200, high: 600 }, midrange: { low: 600, high: 1800 }, highend: { low: 1800, high: 5000 },
}
const CABINETRY = {
  stock: { low: 60, high: 120 }, semi: { low: 120, high: 250 }, custom: { low: 250, high: 600 },
}
const COUNTERTOPS = {
  laminate: { low: 20, high: 50 }, quartz: { low: 50, high: 120 }, granite: { low: 40, high: 100 }, marble: { low: 60, high: 150 },
}
const LABOR_MULT = { diy: 0, low: 0.4, mid: 0.65, high: 1.0 }
const PAINT = { low: 0.75, high: 1.75 }
const WALL_H = 9

function calcRoomTotal(room, cfg) {
  const sqft = room.sqft || 0
  const lMult = LABOR_MULT[cfg.laborMode || 'mid'] ?? 0.65
  const fl = FLOORING[cfg.flooringType || 'lvp']
  let low = Math.round(fl.low * sqft * (1 + lMult))
  let high = Math.round(fl.high * sqft * (1 + lMult))
  // paint
  const perimFt = 4 * Math.sqrt(sqft) // approx
  low += Math.round(PAINT.low * perimFt * WALL_H)
  high += Math.round(PAINT.high * perimFt * WALL_H)
  // lighting
  const lt = LIGHTING[cfg.lightingTier || 'midrange']
  low += lt.low; high += lt.high
  // kitchen/bath extras
  if (['kitchen', 'bathroom'].includes(room.type?.toLowerCase())) {
    const linFt = cfg.cabinetLinFt || 10
    const cab = CABINETRY[cfg.cabinetTier || 'semi']
    low  += Math.round(cab.low  * linFt * (1 + lMult))
    high += Math.round(cab.high * linFt * (1 + lMult))
    const ct = COUNTERTOPS[cfg.ctopType || 'quartz']
    const ctArea = linFt * 2
    low  += Math.round(ct.low  * ctArea * (1 + lMult * 0.5))
    high += Math.round(ct.high * ctArea * (1 + lMult * 0.5))
  }
  return { low, high }
}

function fmt(n) {
  return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n)}`
}

export default function ProjectBudgetSummary({ onClose }) {
  const { rooms, budgets } = useFloorStore()

  const rows = rooms.map(room => {
    const cfg = budgets[room.id] || {}
    const { low, high } = calcRoomTotal(room, cfg)
    return { room, low, high }
  })

  const totalLow  = rows.reduce((s, r) => s + r.low, 0)
  const totalHigh = rows.reduce((s, r) => s + r.high, 0)

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6 w-[480px] max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <DollarSign size={18} className="text-green-400" />
            <h2 className="text-lg font-semibold text-white">Project Budget Summary</h2>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white"><X size={18} /></button>
        </div>

        {rooms.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No rooms yet. Load a template or draw rooms to see estimates.</p>
        ) : (
          <>
            <div className="flex flex-col gap-1 mb-4">
              <div className="grid grid-cols-3 text-[10px] text-gray-500 uppercase tracking-wide px-2 pb-1 border-b border-[#2a2a2a]">
                <span>Room</span><span className="text-right">Low</span><span className="text-right">High</span>
              </div>
              {rows.map(({ room, low, high }) => (
                <div key={room.id} className="grid grid-cols-3 text-xs px-2 py-1.5 hover:bg-[#111] rounded">
                  <span className="text-gray-300 truncate">{room.label}</span>
                  <span className="text-right text-gray-400">{fmt(low)}</span>
                  <span className="text-right text-gray-400">{fmt(high)}</span>
                </div>
              ))}
            </div>

            <div className="bg-[#111] rounded-lg p-4 border border-[#2a2a2a]">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-400 font-semibold">Total Project Cost</span>
                <span className="text-xl font-bold text-white">{fmt(totalLow)} – {fmt(totalHigh)}</span>
              </div>
              <p className="text-[10px] text-gray-600 mt-1">
                Estimates include materials + labor. Actual costs vary by region, contractor, and finish quality.
                Adjust individual room settings in each Room Card → Budget tab.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
