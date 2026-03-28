import { useFloorStore } from '../../store/useFloorStore'
import { AlertTriangle, AlertCircle, Layers, ChevronRight, DollarSign } from 'lucide-react'

export default function Sidebar({ onBudgetSummary }) {
  const { rooms, conflicts, select, setActiveRoom, activeRoomId } = useFloorStore()

  const warnings = conflicts.filter(c => c.type === 'warn')
  const errors = conflicts.filter(c => c.type === 'error')

  return (
    <div className="w-56 bg-[#141414] border-r border-[#2a2a2a] flex flex-col overflow-hidden">
      {/* Rooms */}
      <div className="p-3 border-b border-[#2a2a2a]">
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
          <Layers size={12} />
          Rooms ({rooms.length})
        </div>
        <div className="flex flex-col gap-0.5 max-h-48 overflow-y-auto">
          {rooms.length === 0 && (
            <p className="text-xs text-gray-600 italic">No rooms yet. Draw walls or load a template.</p>
          )}
          {rooms.map(room => (
            <button
              key={room.id}
              onClick={() => { select(room.id, 'room'); setActiveRoom(room.id) }}
              className={`
                flex items-center justify-between px-2 py-1.5 rounded text-xs
                transition-colors text-left
                ${activeRoomId === room.id
                  ? 'bg-indigo-900/50 text-indigo-300'
                  : 'hover:bg-[#1f1f1f] text-gray-300'}
              `}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                  style={{ background: room.color || '#1e2535', border: '1px solid rgba(255,255,255,0.2)' }}
                />
                <span className="truncate max-w-[90px]">{room.label}</span>
              </div>
              <div className="flex items-center gap-1 text-gray-500">
                <span>{room.sqft} ft²</span>
                <ChevronRight size={10} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Conflicts */}
      <div className="p-3 flex-1 overflow-y-auto">
        <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
          <AlertCircle size={12} />
          Conflicts ({conflicts.length})
        </div>

        {conflicts.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-green-500">
            <span>✓</span> No issues detected
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {errors.map(c => (
              <ConflictItem key={c.id} item={c} />
            ))}
            {warnings.map(c => (
              <ConflictItem key={c.id} item={c} />
            ))}
          </div>
        )}
      </div>

      {/* Stats footer */}
      <div className="p-3 border-t border-[#2a2a2a] text-xs text-gray-500">
        <div className="flex justify-between">
          <span>Total area</span>
          <span className="text-gray-300">{rooms.reduce((s, r) => s + (r.sqft || 0), 0)} ft²</span>
        </div>
        <div className="flex justify-between mt-0.5">
          <span>Rooms</span>
          <span className="text-gray-300">{rooms.length}</span>
        </div>
        {rooms.length > 0 && (
          <button
            onClick={onBudgetSummary}
            className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 rounded text-xs text-green-400 hover:text-green-300 hover:bg-green-950/30 border border-green-900/30 transition-colors"
          >
            <DollarSign size={11} />
            Project Budget
          </button>
        )}
      </div>
    </div>
  )
}

function ConflictItem({ item }) {
  const isError = item.type === 'error'
  return (
    <div className={`
      flex items-start gap-2 p-2 rounded text-xs
      ${isError ? 'bg-red-950/40 text-red-300' : 'bg-yellow-950/40 text-yellow-300'}
    `}>
      {isError
        ? <AlertCircle size={12} className="flex-shrink-0 mt-0.5" />
        : <AlertTriangle size={12} className="flex-shrink-0 mt-0.5" />
      }
      <span className="leading-tight">{item.message}</span>
    </div>
  )
}
