/**
 * Renders furniture as recognizable floor-plan symbols in the 2D Konva canvas.
 * Furniture is stored in 3D metres; we convert back to canvas pixels (1m = 20px).
 */
import { Group, Rect, Circle, Ellipse, Line, Arc } from 'react-konva'
import { FURNITURE_CATALOGUE } from '../viewer3d/Viewer3D'
import { useFloorStore } from '../../store/useFloorStore'

const PX = 20          // 1 metre → 20 canvas pixels
const DEG = 180 / Math.PI

export default function FurnitureLayer2D({ activeTool, selectedId, onSelect }) {
  const furniture3d = useFloorStore(s => s.furniture3d)

  return (
    <>
      {Object.entries(furniture3d).flatMap(([, pieces]) =>
        pieces.map(piece => {
          const cat = FURNITURE_CATALOGUE.find(c => c.type === piece.type)
          if (!cat) return null
          return (
            <FurnitureSymbol
              key={piece.id}
              piece={piece}
              cat={cat}
              selected={selectedId === piece.id}
              draggable={activeTool === 'select'}
              onClick={() => onSelect?.(piece.id, 'furniture')}
            />
          )
        })
      )}
    </>
  )
}

function FurnitureSymbol({ piece, cat, selected, draggable, onClick }) {
  const w = cat.w * PX
  const d = cat.d * PX
  const x = piece.x * PX
  const y = piece.z * PX  // 3D z → 2D y
  const rot = -(piece.rotY || 0) * DEG

  const groupProps = {
    x, y,
    offsetX: w / 2,
    offsetY: d / 2,
    rotation: rot,
    onClick,
    draggable,
  }

  const sel = selected ? '#6366f1' : null

  switch (piece.type) {
    case 'sofa':        return <SofaSymbol      {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'armchair':    return <ArmchairSymbol  {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'bed_double':
    case 'bed_queen':   return <BedSymbol       {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'desk':        return <DeskSymbol      {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'dining_table':return <DiningSymbol    {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'coffee_table':return <CoffeeSymbol    {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'wardrobe':    return <WardrobeSymbol  {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'bathtub':     return <BathtubSymbol   {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    case 'toilet':      return <ToiletSymbol    {...groupProps} w={w} d={d} color={cat.color} sel={sel} />
    default:            return <GenericSymbol   {...groupProps} w={w} d={d} color={cat.color} sel={sel} label={cat.label} />
  }
}

// ── Sofa ──────────────────────────────────────────────────────────────────────
function SofaSymbol({ w, d, color, sel, ...g }) {
  const backH = d * 0.28
  const seatH = d - backH
  const armW  = w * 0.1
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  return (
    <Group {...g}>
      {/* Back */}
      <Rect x={0} y={0} width={w} height={backH} fill={lighten(color, 0.25)} stroke={stroke} strokeWidth={sw} cornerRadius={3} />
      {/* Left armrest */}
      <Rect x={0} y={backH} width={armW} height={seatH} fill={lighten(color, 0.15)} stroke={stroke} strokeWidth={sw} />
      {/* Right armrest */}
      <Rect x={w - armW} y={backH} width={armW} height={seatH} fill={lighten(color, 0.15)} stroke={stroke} strokeWidth={sw} />
      {/* Seat cushions */}
      <Rect x={armW} y={backH} width={(w - armW * 2) / 2} height={seatH} fill={color} stroke={stroke} strokeWidth={sw} cornerRadius={2} />
      <Rect x={armW + (w - armW * 2) / 2} y={backH} width={(w - armW * 2) / 2} height={seatH} fill={color} stroke={stroke} strokeWidth={sw} cornerRadius={2} />
    </Group>
  )
}

// ── Armchair ──────────────────────────────────────────────────────────────────
function ArmchairSymbol({ w, d, color, sel, ...g }) {
  const backH = d * 0.3
  const seatH = d - backH
  const armW  = w * 0.15
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  return (
    <Group {...g}>
      <Rect x={0} y={0} width={w} height={backH} fill={lighten(color, 0.3)} stroke={stroke} strokeWidth={sw} cornerRadius={3} />
      <Rect x={0} y={backH} width={armW} height={seatH} fill={lighten(color, 0.15)} stroke={stroke} strokeWidth={sw} />
      <Rect x={w - armW} y={backH} width={armW} height={seatH} fill={lighten(color, 0.15)} stroke={stroke} strokeWidth={sw} />
      <Rect x={armW} y={backH} width={w - armW * 2} height={seatH} fill={color} stroke={stroke} strokeWidth={sw} cornerRadius={2} />
    </Group>
  )
}

// ── Bed ───────────────────────────────────────────────────────────────────────
function BedSymbol({ w, d, color, sel, ...g }) {
  const headH  = d * 0.12
  const bodyH  = d - headH
  const pilW   = w * 0.35
  const pilH   = bodyH * 0.3
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  return (
    <Group {...g}>
      {/* Headboard */}
      <Rect x={0} y={0} width={w} height={headH} fill={lighten(color, 0.35)} stroke={stroke} strokeWidth={sw} cornerRadius={2} />
      {/* Mattress */}
      <Rect x={0} y={headH} width={w} height={bodyH} fill={lighten(color, 0.08)} stroke={stroke} strokeWidth={sw} />
      {/* Center fold line */}
      <Line points={[0, headH + bodyH * 0.35, w, headH + bodyH * 0.35]} stroke="rgba(255,255,255,0.12)" strokeWidth={0.8} />
      {/* Pillows */}
      <Rect x={w * 0.06} y={headH + 2} width={pilW} height={pilH} fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.3)" strokeWidth={0.6} cornerRadius={2} />
      <Rect x={w - w * 0.06 - pilW} y={headH + 2} width={pilW} height={pilH} fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.3)" strokeWidth={0.6} cornerRadius={2} />
    </Group>
  )
}

// ── Desk ──────────────────────────────────────────────────────────────────────
function DeskSymbol({ w, d, color, sel, ...g }) {
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  const monW = w * 0.45, monH = d * 0.2
  return (
    <Group {...g}>
      {/* Desktop */}
      <Rect x={0} y={0} width={w} height={d} fill={color} stroke={stroke} strokeWidth={sw} cornerRadius={2} />
      {/* Monitor rectangle at back */}
      <Rect x={(w - monW) / 2} y={d * 0.05} width={monW} height={monH} fill={lighten(color, 0.45)} stroke="rgba(255,255,255,0.3)" strokeWidth={0.8} cornerRadius={1} />
      {/* Monitor stand */}
      <Line points={[w / 2, d * 0.05 + monH, w / 2, d * 0.35]} stroke="rgba(255,255,255,0.2)" strokeWidth={1} />
      {/* Keyboard hint */}
      <Rect x={w * 0.2} y={d * 0.55} width={w * 0.6} height={d * 0.22} fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.15)" strokeWidth={0.5} cornerRadius={1} />
    </Group>
  )
}

// ── Dining Table ──────────────────────────────────────────────────────────────
function DiningSymbol({ w, d, color, sel, ...g }) {
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  const pad = 3
  const chairW = w * 0.2, chairH = d * 0.15
  return (
    <Group {...g}>
      {/* Table surface */}
      <Rect x={pad} y={pad} width={w - pad * 2} height={d - pad * 2} fill={color} stroke={stroke} strokeWidth={sw} cornerRadius={3} />
      {/* Chairs — top & bottom */}
      {[0.2, 0.5, 0.8].map(t => (
        <Rect key={`t${t}`} x={pad + (w - pad * 2) * t - chairW / 2} y={0} width={chairW} height={chairH} fill={lighten(color, 0.2)} stroke="rgba(255,255,255,0.2)" strokeWidth={0.6} cornerRadius={1} />
      ))}
      {[0.2, 0.5, 0.8].map(t => (
        <Rect key={`b${t}`} x={pad + (w - pad * 2) * t - chairW / 2} y={d - chairH} width={chairW} height={chairH} fill={lighten(color, 0.2)} stroke="rgba(255,255,255,0.2)" strokeWidth={0.6} cornerRadius={1} />
      ))}
      {/* Chairs — left & right */}
      <Rect x={0} y={d / 2 - chairH / 2} width={chairH} height={chairW} fill={lighten(color, 0.2)} stroke="rgba(255,255,255,0.2)" strokeWidth={0.6} cornerRadius={1} />
      <Rect x={w - chairH} y={d / 2 - chairH / 2} width={chairH} height={chairW} fill={lighten(color, 0.2)} stroke="rgba(255,255,255,0.2)" strokeWidth={0.6} cornerRadius={1} />
    </Group>
  )
}

// ── Coffee Table ──────────────────────────────────────────────────────────────
function CoffeeSymbol({ w, d, color, sel, ...g }) {
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  const pad = 3
  return (
    <Group {...g}>
      <Rect x={0} y={0} width={w} height={d} fill={lighten(color, 0.1)} stroke={stroke} strokeWidth={sw} cornerRadius={3} />
      <Rect x={pad} y={pad} width={w - pad * 2} height={d - pad * 2} fill={color} stroke="rgba(255,255,255,0.15)" strokeWidth={0.6} cornerRadius={2} />
    </Group>
  )
}

// ── Wardrobe ──────────────────────────────────────────────────────────────────
function WardrobeSymbol({ w, d, color, sel, ...g }) {
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  return (
    <Group {...g}>
      <Rect x={0} y={0} width={w} height={d} fill={color} stroke={stroke} strokeWidth={sw} />
      {/* Center divider */}
      <Line points={[w / 2, 0, w / 2, d]} stroke="rgba(255,255,255,0.2)" strokeWidth={0.8} />
      {/* Door swing arcs */}
      <Arc x={0} y={0} innerRadius={0} outerRadius={w / 2} angle={90} rotation={0} stroke="rgba(255,255,255,0.18)" strokeWidth={0.7} fill="transparent" />
      <Arc x={w} y={0} innerRadius={0} outerRadius={w / 2} angle={90} rotation={90} stroke="rgba(255,255,255,0.18)" strokeWidth={0.7} fill="transparent" />
      {/* Handles */}
      <Circle x={w / 2 - 4} y={d / 2} radius={1.5} fill="rgba(255,255,255,0.4)" />
      <Circle x={w / 2 + 4} y={d / 2} radius={1.5} fill="rgba(255,255,255,0.4)" />
    </Group>
  )
}

// ── Bathtub ───────────────────────────────────────────────────────────────────
function BathtubSymbol({ w, d, color, sel, ...g }) {
  const stroke = sel || 'rgba(255,255,255,0.3)'
  const sw = sel ? 2 : 0.8
  const pad = 3
  return (
    <Group {...g}>
      {/* Outer shell */}
      <Rect x={0} y={0} width={w} height={d} fill={lighten(color, 0.15)} stroke={stroke} strokeWidth={sw} cornerRadius={4} />
      {/* Inner basin */}
      <Ellipse
        x={w / 2} y={d * 0.55}
        radiusX={w / 2 - pad * 2} radiusY={d * 0.38}
        fill={color} stroke="rgba(255,255,255,0.25)" strokeWidth={0.8}
      />
      {/* Faucet dot */}
      <Circle x={w / 2} y={pad + 3} radius={2} fill="rgba(255,255,255,0.45)" />
      {/* Drain */}
      <Circle x={w / 2} y={d - pad - 4} radius={1.5} fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.2)" strokeWidth={0.5} />
    </Group>
  )
}

// ── Toilet ────────────────────────────────────────────────────────────────────
function ToiletSymbol({ w, d, color, sel, ...g }) {
  const stroke = sel || 'rgba(255,255,255,0.3)'
  const sw = sel ? 2 : 0.8
  const tankH = d * 0.32
  const bowlY = tankH + 1
  return (
    <Group {...g}>
      {/* Tank */}
      <Rect x={0} y={0} width={w} height={tankH} fill={lighten(color, 0.2)} stroke={stroke} strokeWidth={sw} cornerRadius={2} />
      {/* Bowl */}
      <Ellipse
        x={w / 2} y={bowlY + (d - bowlY) / 2}
        radiusX={w / 2 - 1} radiusY={(d - bowlY) / 2}
        fill={color} stroke={stroke} strokeWidth={sw}
      />
      {/* Seat ring */}
      <Ellipse
        x={w / 2} y={bowlY + (d - bowlY) / 2}
        radiusX={w / 2 - 3} radiusY={(d - bowlY) / 2 - 2}
        fill="transparent" stroke="rgba(255,255,255,0.2)" strokeWidth={0.7}
      />
      {/* Flush button */}
      <Circle x={w / 2} y={tankH / 2} radius={2} fill="rgba(255,255,255,0.3)" />
    </Group>
  )
}

// ── Generic fallback ──────────────────────────────────────────────────────────
function GenericSymbol({ w, d, color, sel, label, ...g }) {
  const stroke = sel || 'rgba(255,255,255,0.25)'
  const sw = sel ? 2 : 0.8
  return (
    <Group {...g}>
      <Rect x={0} y={0} width={w} height={d} fill={color} stroke={stroke} strokeWidth={sw} cornerRadius={2} />
    </Group>
  )
}

// ── Color helpers ─────────────────────────────────────────────────────────────
function lighten(hex, amount) {
  // Parse hex, add amount*255 to each channel
  const c = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, ((c >> 16) & 0xff) + Math.round(amount * 200))
  const g = Math.min(255, ((c >> 8)  & 0xff) + Math.round(amount * 200))
  const b = Math.min(255, ( c        & 0xff) + Math.round(amount * 200))
  return `rgb(${r},${g},${b})`
}
