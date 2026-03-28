import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { FURNITURE_CATALOGUE } from '../viewer3d/Viewer3D'

// Group the catalogue into categories
const CATEGORIES = [
  { label: 'Seating',   types: ['sofa', 'armchair'] },
  { label: 'Bedroom',   types: ['bed_double', 'bed_queen'] },
  { label: 'Tables',    types: ['desk', 'dining_table', 'coffee_table'] },
  { label: 'Storage',   types: ['wardrobe'] },
  { label: 'Bath',      types: ['bathtub', 'toilet'] },
]

export default function FurniturePalette({ placingType, onSelect }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div
      className={`flex flex-col bg-black/60 border-r border-white/10 transition-all duration-200 ${
        collapsed ? 'w-8' : 'w-44'
      }`}
    >
      {/* Toggle button */}
      <button
        onClick={() => setCollapsed(v => !v)}
        className="flex items-center justify-center h-8 text-gray-500 hover:text-white transition-colors flex-shrink-0 border-b border-white/10"
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-3">
          <p className="text-[9px] text-gray-600 uppercase tracking-widest px-1">Add Furniture</p>

          {CATEGORIES.map(cat => {
            const items = FURNITURE_CATALOGUE.filter(f => cat.types.includes(f.type))
            if (!items.length) return null
            return (
              <div key={cat.label}>
                <p className="text-[9px] text-gray-600 font-semibold uppercase tracking-wide px-1 mb-1">
                  {cat.label}
                </p>
                <div className="flex flex-col gap-0.5">
                  {items.map(item => (
                    <button
                      key={item.type}
                      onClick={() => onSelect(item.type)}
                      className={`w-full text-left px-2 py-1.5 rounded text-[11px] transition-colors ${
                        placingType === item.type
                          ? 'bg-indigo-600 text-white'
                          : 'text-gray-400 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-sm mr-1.5 opacity-80"
                        style={{ background: item.color }}
                      />
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
