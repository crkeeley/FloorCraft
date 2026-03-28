import { RotateCw, Trash2 } from 'lucide-react'

export default function PropertiesPanel({ piece, cat, onRotate, onDelete }) {
  if (!piece || !cat) return null

  const rotDeg = Math.round(((piece.rotY || 0) * 180) / Math.PI) % 360

  return (
    <div className="w-40 flex flex-col bg-black/60 border-l border-white/10 p-3 gap-3">
      <p className="text-[9px] text-gray-600 uppercase tracking-widest">Selected</p>

      {/* Furniture name & swatch */}
      <div className="flex items-center gap-2">
        <span
          className="w-3 h-3 rounded-sm flex-shrink-0"
          style={{ background: cat.color }}
        />
        <span className="text-xs text-white font-medium truncate">{cat.label}</span>
      </div>

      {/* Dimensions */}
      <div className="text-[10px] text-gray-500 leading-relaxed">
        <div>{cat.w}m × {cat.d}m × {cat.h}m tall</div>
        <div className="mt-0.5">Rotation: {rotDeg}°</div>
      </div>

      {/* Position */}
      <div className="text-[10px] text-gray-600">
        <div>X: {piece.x.toFixed(2)}m</div>
        <div>Z: {piece.z.toFixed(2)}m</div>
      </div>

      <div className="flex-1" />

      {/* Actions */}
      <div className="flex flex-col gap-1.5">
        <button
          onClick={onRotate}
          className="flex items-center gap-1.5 w-full px-2 py-1.5 text-[11px] text-gray-300 hover:text-white hover:bg-white/10 rounded transition-colors"
        >
          <RotateCw size={12} /> Rotate 90°
        </button>
        <button
          onClick={onDelete}
          className="flex items-center gap-1.5 w-full px-2 py-1.5 text-[11px] text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded transition-colors"
        >
          <Trash2 size={12} /> Delete
        </button>
      </div>
    </div>
  )
}
