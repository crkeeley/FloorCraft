import { useRef, useState, useCallback } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, Grid, Text, useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { useFloorStore } from '../../store/useFloorStore'

const WALL_HEIGHT = 2.4
const SCALE = 0.05 // 1px = 0.05m  →  1 ft (20px) = 1m

// ── Furniture catalogue ────────────────────────────────────────────────────────
export const FURNITURE_CATALOGUE = [
  { type: 'sofa',        label: 'Sofa',          color: '#5a4a3a', w: 2.2, h: 0.85, d: 0.9 },
  { type: 'armchair',    label: 'Armchair',       color: '#5a4a3a', w: 0.9, h: 0.85, d: 0.9 },
  { type: 'bed_double',  label: 'Double Bed',     color: '#3a3a5a', w: 1.6, h: 0.55, d: 2.1 },
  { type: 'bed_queen',   label: 'Queen Bed',      color: '#3a3a5a', w: 1.8, h: 0.55, d: 2.1 },
  { type: 'desk',        label: 'Desk',           color: '#4a3a2a', w: 1.4, h: 0.75, d: 0.7 },
  { type: 'dining_table',label: 'Dining Table',   color: '#4a3a2a', w: 1.8, h: 0.75, d: 0.9 },
  { type: 'coffee_table',label: 'Coffee Table',   color: '#4a3a2a', w: 1.2, h: 0.45, d: 0.6 },
  { type: 'wardrobe',    label: 'Wardrobe',       color: '#2a2a3a', w: 1.8, h: 2.0,  d: 0.6 },
  { type: 'bathtub',     label: 'Bathtub',        color: '#e0e0ff', w: 0.8, h: 0.5,  d: 1.7 },
  { type: 'toilet',      label: 'Toilet',         color: '#e0e0e0', w: 0.45,h: 0.8,  d: 0.7 },
]

// ── Furniture mesh ─────────────────────────────────────────────────────────────
function FurnitureMesh({ piece, catalogEntry, selected, onClick }) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered)
  const { type, w, h, d, color } = catalogEntry
  const tint = selected ? '#6366f1' : hovered ? '#aaa' : color
  const commonProps = { castShadow: true, receiveShadow: true, onClick: (e) => { e.stopPropagation(); onClick() }, onPointerOver: () => setHovered(true), onPointerOut: () => setHovered(false) }
  const mat = <meshStandardMaterial color={tint} roughness={0.7} metalness={0.08} />
  const accentMat = <meshStandardMaterial color={lightenHex(tint, 0.3)} roughness={0.8} metalness={0.0} />
  const darkMat = <meshStandardMaterial color={darkenHex(tint, 0.3)} roughness={0.85} metalness={0.0} />
  const px = piece.x, pz = piece.z, ry = piece.rotY || 0

  // Sofa & armchair
  if (type === 'sofa' || type === 'armchair') {
    const backH = h * 0.55, seatH = h * 0.5, armW = w * 0.1
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        {/* Seat */}
        <mesh castShadow receiveShadow position={[0, seatH / 2, 0]}>
          <boxGeometry args={[w, seatH, d]} />{mat}
        </mesh>
        {/* Back rest */}
        <mesh castShadow receiveShadow position={[0, seatH + backH / 2, -d / 2 + 0.06]}>
          <boxGeometry args={[w, backH, 0.12]} />{accentMat}
        </mesh>
        {/* Left armrest */}
        <mesh castShadow receiveShadow position={[-w / 2 + armW / 2, seatH + 0.05, 0]}>
          <boxGeometry args={[armW, 0.1, d * 0.8]} />{darkMat}
        </mesh>
        {/* Right armrest */}
        <mesh castShadow receiveShadow position={[w / 2 - armW / 2, seatH + 0.05, 0]}>
          <boxGeometry args={[armW, 0.1, d * 0.8]} />{darkMat}
        </mesh>
      </group>
    )
  }

  // Beds
  if (type === 'bed_double' || type === 'bed_queen') {
    const frameH = 0.08, mattH = h - frameH
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        {/* Frame */}
        <mesh castShadow receiveShadow position={[0, frameH / 2, 0]}>
          <boxGeometry args={[w + 0.06, frameH, d + 0.06]} />{darkMat}
        </mesh>
        {/* Mattress */}
        <mesh castShadow receiveShadow position={[0, frameH + mattH / 2, 0]}>
          <boxGeometry args={[w - 0.04, mattH, d - 0.04]} />{accentMat}
        </mesh>
        {/* Headboard */}
        <mesh castShadow receiveShadow position={[0, frameH + 0.35, -d / 2 - 0.04]}>
          <boxGeometry args={[w + 0.06, 0.7, 0.1]} />{mat}
        </mesh>
        {/* Pillow left */}
        <mesh castShadow receiveShadow position={[-w * 0.22, frameH + mattH + 0.05, -d * 0.27]}>
          <boxGeometry args={[w * 0.38, 0.1, 0.28]} />
          <meshStandardMaterial color="#ddd8cc" roughness={0.95} />
        </mesh>
        {/* Pillow right */}
        <mesh castShadow receiveShadow position={[w * 0.22, frameH + mattH + 0.05, -d * 0.27]}>
          <boxGeometry args={[w * 0.38, 0.1, 0.28]} />
          <meshStandardMaterial color="#ddd8cc" roughness={0.95} />
        </mesh>
      </group>
    )
  }

  // Desk
  if (type === 'desk') {
    const legH = h - 0.04, legW = 0.04
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        {/* Table top */}
        <mesh castShadow receiveShadow position={[0, h - 0.02, 0]}>
          <boxGeometry args={[w, 0.04, d]} />{mat}
        </mesh>
        {/* Legs */}
        {[[-w/2+0.04, -d/2+0.04],[w/2-0.04,-d/2+0.04],[-w/2+0.04,d/2-0.04],[w/2-0.04,d/2-0.04]].map(([lx,lz],i) => (
          <mesh key={i} castShadow receiveShadow position={[lx, legH / 2, lz]}>
            <boxGeometry args={[legW, legH, legW]} />{darkMat}
          </mesh>
        ))}
        {/* Monitor */}
        <mesh castShadow receiveShadow position={[0, h + 0.2, -d/2 + 0.05]}>
          <boxGeometry args={[0.5, 0.32, 0.04]} />
          <meshStandardMaterial color="#111" roughness={0.5} metalness={0.4} />
        </mesh>
      </group>
    )
  }

  // Dining table
  if (type === 'dining_table') {
    const legH = h - 0.04, legW = 0.05
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        <mesh castShadow receiveShadow position={[0, h - 0.02, 0]}>
          <boxGeometry args={[w, 0.05, d]} />{mat}
        </mesh>
        {[[-w/2+0.06,-d/2+0.06],[w/2-0.06,-d/2+0.06],[-w/2+0.06,d/2-0.06],[w/2-0.06,d/2-0.06]].map(([lx,lz],i) => (
          <mesh key={i} castShadow receiveShadow position={[lx, legH / 2, lz]}>
            <boxGeometry args={[legW, legH, legW]} />{darkMat}
          </mesh>
        ))}
      </group>
    )
  }

  // Coffee table
  if (type === 'coffee_table') {
    const legH = h - 0.04
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        <mesh castShadow receiveShadow position={[0, h - 0.02, 0]}>
          <boxGeometry args={[w, 0.04, d]} />{mat}
        </mesh>
        {[[-w/2+0.04,-d/2+0.04],[w/2-0.04,-d/2+0.04],[-w/2+0.04,d/2-0.04],[w/2-0.04,d/2-0.04]].map(([lx,lz],i) => (
          <mesh key={i} castShadow receiveShadow position={[lx, legH / 2, lz]}>
            <boxGeometry args={[0.03, legH, 0.03]} />{darkMat}
          </mesh>
        ))}
      </group>
    )
  }

  // Wardrobe — large box with door panel line detail
  if (type === 'wardrobe') {
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />{mat}
        </mesh>
        {/* Door panel divider */}
        <mesh castShadow receiveShadow position={[0, h / 2, d / 2 + 0.001]}>
          <boxGeometry args={[0.012, h * 0.9, 0.01]} />{darkMat}
        </mesh>
        {/* Handles */}
        <mesh castShadow receiveShadow position={[-0.08, h * 0.5, d / 2 + 0.02]}>
          <boxGeometry args={[0.015, 0.08, 0.015]} />
          <meshStandardMaterial color="#aaa" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh castShadow receiveShadow position={[0.08, h * 0.5, d / 2 + 0.02]}>
          <boxGeometry args={[0.015, 0.08, 0.015]} />
          <meshStandardMaterial color="#aaa" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    )
  }

  // Bathtub
  if (type === 'bathtub') {
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        {/* Outer shell */}
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />{mat}
        </mesh>
        {/* Inner basin */}
        <mesh castShadow receiveShadow position={[0, h - 0.06, 0]}>
          <boxGeometry args={[w - 0.12, 0.12, d - 0.15]} />
          <meshStandardMaterial color="#b8d8f0" roughness={0.1} metalness={0.0} />
        </mesh>
        {/* Faucet */}
        <mesh castShadow receiveShadow position={[0, h + 0.14, -d / 2 + 0.06]}>
          <boxGeometry args={[0.06, 0.06, 0.1]} />
          <meshStandardMaterial color="#c0c0c0" metalness={0.85} roughness={0.15} />
        </mesh>
      </group>
    )
  }

  // Toilet
  if (type === 'toilet') {
    return (
      <group position={[px, 0, pz]} rotation={[0, ry, 0]} {...commonProps}>
        {/* Tank */}
        <mesh castShadow receiveShadow position={[0, 0.4, -d / 2 + 0.1]}>
          <boxGeometry args={[w, 0.38, 0.19]} />{mat}
        </mesh>
        {/* Bowl base */}
        <mesh castShadow receiveShadow position={[0, 0.22, 0.06]}>
          <boxGeometry args={[w, 0.44, d * 0.72]} />{accentMat}
        </mesh>
        {/* Seat */}
        <mesh castShadow receiveShadow position={[0, 0.45, 0.06]}>
          <boxGeometry args={[w - 0.04, 0.04, d * 0.68]} />
          <meshStandardMaterial color="#f0f0f0" roughness={0.5} />
        </mesh>
      </group>
    )
  }

  // Generic fallback
  return (
    <mesh
      position={[px, h / 2, pz]}
      rotation={[0, ry, 0]}
      castShadow receiveShadow
      {...commonProps}
    >
      <boxGeometry args={[w, h, d]} />{mat}
    </mesh>
  )
}

// ── Colour helpers ────────────────────────────────────────────────────────────
function lightenHex(hex, t) {
  const c = parseInt(hex.replace(/^#/, '').padEnd(6, '0'), 16)
  const r = Math.min(255, ((c >> 16) & 0xff) + Math.round(t * 180))
  const g = Math.min(255, ((c >> 8)  & 0xff) + Math.round(t * 180))
  const b = Math.min(255, ( c        & 0xff) + Math.round(t * 180))
  return `#${((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}`
}
function darkenHex(hex, t) {
  const c = parseInt(hex.replace(/^#/, '').padEnd(6, '0'), 16)
  const r = Math.max(0, ((c >> 16) & 0xff) - Math.round(t * 160))
  const g = Math.max(0, ((c >> 8)  & 0xff) - Math.round(t * 160))
  const b = Math.max(0, ( c        & 0xff) - Math.round(t * 160))
  return `#${((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}`
}

// ── Wall ──────────────────────────────────────────────────────────────────────
function Wall3D({ wall }) {
  const dx = wall.x2 - wall.x1
  const dy = wall.y2 - wall.y1
  const length = Math.hypot(dx, dy) * SCALE
  const angle = Math.atan2(dy, dx)
  const mx = ((wall.x1 + wall.x2) / 2) * SCALE
  const my = ((wall.y1 + wall.y2) / 2) * SCALE

  return (
    <mesh position={[mx, WALL_HEIGHT / 2, my]} rotation={[0, -angle, 0]} castShadow receiveShadow>
      <boxGeometry args={[length, WALL_HEIGHT, (wall.thickness || 8) * SCALE]} />
      <meshStandardMaterial color="#d4d4d4" roughness={0.9} />
    </mesh>
  )
}

// ── Room floor ─────────────────────────────────────────────────────────────────
function Floor3D({ room }) {
  const points = room.points
  if (!points || points.length < 6) return null

  const shape = new THREE.Shape()
  shape.moveTo(points[0] * SCALE, points[1] * SCALE)
  for (let i = 2; i < points.length; i += 2) shape.lineTo(points[i] * SCALE, points[i + 1] * SCALE)
  shape.closePath()

  const geometry = new THREE.ShapeGeometry(shape)
  const xs = points.filter((_, i) => i % 2 === 0)
  const ys = points.filter((_, i) => i % 2 !== 0)
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2 * SCALE
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2 * SCALE

  const colorMap = {
    bedroom:      '#1a3868',
    kitchen:      '#4a2c10',
    bathroom:     '#0d3838',
    'living room':'#183828',
    dining:       '#3a1845',
    office:       '#2a2a10',
    hallway:      '#2a2218',
    garage:       '#1a1a1a',
  }
  const color = colorMap[room.type?.toLowerCase()] || '#1e2840'

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <primitive object={geometry} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
      <Text position={[cx, 0.05, cy]} rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.3} color="white" anchorX="center" anchorY="middle">
        {room.label}
      </Text>
    </group>
  )
}

// ── Ground click handler (for placing furniture) ──────────────────────────────
function GroundPlane({ onGroundClick }) {
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.001, 0]}
      onClick={(e) => { e.stopPropagation(); onGroundClick(e.point) }}
    >
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#111" transparent opacity={0} />
    </mesh>
  )
}

// ── Scene ─────────────────────────────────────────────────────────────────────
function Scene({ walls, rooms, furniture, selectedPieceId, onSelectPiece, onGroundClick, orbitRef }) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 15, 10]} intensity={1} castShadow
        shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
      <pointLight position={[-10, 10, -10]} intensity={0.3} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#111" />
      </mesh>

      <GroundPlane onGroundClick={onGroundClick} />

      {rooms.map(room => <Floor3D key={room.id} room={room} />)}
      {walls.map(wall => <Wall3D key={wall.id} wall={wall} />)}

      {/* Furniture across all rooms */}
      {Object.entries(furniture).flatMap(([roomId, pieces]) =>
        pieces.map(piece => {
          const cat = FURNITURE_CATALOGUE.find(c => c.type === piece.type)
          if (!cat) return null
          return (
            <FurnitureMesh
              key={piece.id}
              piece={piece}
              catalogEntry={cat}
              selected={selectedPieceId === piece.id}
              onClick={() => onSelectPiece(roomId, piece.id)}
            />
          )
        })
      )}

      <Grid position={[0, 0.002, 0]} args={[100, 100]}
        cellSize={1} cellThickness={0.3} cellColor="#222"
        sectionSize={5} sectionThickness={0.5} sectionColor="#333"
        fadeDistance={50} infiniteGrid />

      <OrbitControls ref={orbitRef} makeDefault maxPolarAngle={Math.PI / 2} target={[10, 0, 10]} />
    </>
  )
}

// ── Main Viewer3D ─────────────────────────────────────────────────────────────
export default function Viewer3D() {
  const { walls, rooms, furniture3d, addFurniture, updateFurniture, removeFurniture, setViewMode } = useFloorStore()
  const [selectedRoomId, setSelectedRoomId] = useState(null)
  const [selectedPieceId, setSelectedPieceId] = useState(null)
  const [placingType, setPlacingType] = useState(null)
  const orbitRef = useRef()

  const handleSelectPiece = (roomId, pieceId) => {
    setSelectedRoomId(roomId)
    setSelectedPieceId(pieceId)
  }

  const handleGroundClick = useCallback((point) => {
    if (!placingType) { setSelectedPieceId(null); return }
    // Place furniture at clicked world position
    // Nearest room is the target (or first room if only one)
    const targetRoomId = rooms[0]?.id
    if (!targetRoomId) return
    addFurniture(targetRoomId, { type: placingType, x: point.x, z: point.z, rotY: 0 })
    setPlacingType(null)
  }, [placingType, rooms, addFurniture])

  const handleRotate = () => {
    if (!selectedRoomId || !selectedPieceId) return
    const pieces = furniture3d[selectedRoomId] || []
    const piece = pieces.find(p => p.id === selectedPieceId)
    if (piece) updateFurniture(selectedRoomId, selectedPieceId, { rotY: (piece.rotY || 0) + Math.PI / 2 })
  }

  const handleDelete = () => {
    if (!selectedRoomId || !selectedPieceId) return
    removeFurniture(selectedRoomId, selectedPieceId)
    setSelectedPieceId(null)
  }

  return (
    <div className="absolute inset-0 bg-[#0a0a0a]">
      {/* Top controls */}
      <div className="absolute top-4 left-4 z-10 flex gap-2 flex-wrap">
        <button
          onClick={() => setViewMode('2d')}
          className="px-3 py-1.5 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-xs text-gray-300 hover:text-white hover:border-indigo-500 transition-colors"
        >
          ← Back to 2D
        </button>

        {/* Furniture picker */}
        <div className="bg-[#1a1a1a]/90 border border-[#2a2a2a] rounded-lg overflow-hidden flex">
          <span className="px-2 py-1.5 text-[10px] text-gray-500 border-r border-[#2a2a2a] flex items-center">
            Furniture
          </span>
          <div className="flex flex-wrap gap-0.5 p-1 max-w-xs">
            {FURNITURE_CATALOGUE.map(item => (
              <button
                key={item.type}
                onClick={() => setPlacingType(placingType === item.type ? null : item.type)}
                className={`px-2 py-1 rounded text-[10px] transition-colors ${
                  placingType === item.type
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-400 hover:bg-[#2a2a2a] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Selected furniture controls */}
      {selectedPieceId && (
        <div className="absolute top-4 right-4 z-10 bg-[#1a1a1a]/90 border border-[#2a2a2a] rounded-lg p-2 flex gap-2">
          <button onClick={handleRotate}
            className="px-2 py-1.5 text-xs text-gray-300 hover:text-white hover:bg-[#2a2a2a] rounded transition-colors">
            ↺ Rotate 90°
          </button>
          <button onClick={handleDelete}
            className="px-2 py-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded transition-colors">
            Delete
          </button>
        </div>
      )}

      {/* Placing hint */}
      {placingType && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10">
          <div className="bg-indigo-900/80 border border-indigo-500 rounded-lg px-4 py-2 text-sm text-indigo-200 text-center">
            Click on the floor to place {FURNITURE_CATALOGUE.find(c => c.type === placingType)?.label}
            <br />
            <span className="text-xs text-indigo-400">Press Escape to cancel</span>
          </div>
        </div>
      )}

      {/* Controls hint */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 text-xs text-gray-600 bg-[#111]/80 px-3 py-1.5 rounded-full">
        Left drag: orbit • Right drag: pan • Scroll: zoom
      </div>

      <Canvas
        shadows
        camera={{ position: [15, 12, 15], fov: 50 }}
        gl={{ antialias: true }}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        onPointerMissed={() => setSelectedPieceId(null)}
      >
        <Scene
          walls={walls}
          rooms={rooms}
          furniture={furniture3d}
          selectedPieceId={selectedPieceId}
          onSelectPiece={handleSelectPiece}
          onGroundClick={handleGroundClick}
          orbitRef={orbitRef}
        />
      </Canvas>
    </div>
  )
}
