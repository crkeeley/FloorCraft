import { useEffect, useRef, useState, useCallback } from 'react'
import { X, Camera } from 'lucide-react'
import { useFloorStore } from '../../store/useFloorStore'
import { WalkthroughScene } from './WalkthroughScene'
import { FURNITURE_CATALOGUE } from '../viewer3d/Viewer3D'
import FurniturePalette from './FurniturePalette'
import PropertiesPanel from './PropertiesPanel'

export default function WalkthroughModal({ roomId, room, onClose }) {
  const canvasRef     = useRef(null)
  const containerRef  = useRef(null)
  const sceneRef      = useRef(null)

  const [isLocked,        setIsLocked]        = useState(false)
  const [placingType,     setPlacingType]     = useState(null)
  const [selectedPieceId, setSelectedPieceId] = useState(null)
  const [syncStatus,      setSyncStatus]      = useState('synced')

  const { furniture3d, addFurniture, updateFurniture, removeFurniture, moodBoards } = useFloorStore()
  const pieces    = furniture3d[roomId] || []
  const moodBoard = moodBoards[roomId]

  // Derive colors from mood board swatches
  const wallColor  = moodBoard?.swatches?.find(s => s.type === 'paint')?.value     || '#d4c9b8'
  const floorColor = moodBoard?.swatches?.find(s => s.type === 'flooring')?.value  || '#8b7355'

  // ── Mount / unmount scene ─────────────────────────────────────────────────

  useEffect(() => {
    if (!canvasRef.current) return

    const scene = new WalkthroughScene(canvasRef.current, {
      onLockChange: (locked) => setIsLocked(locked),
      onSelectFurniture: (id) => setSelectedPieceId(id),
    })
    sceneRef.current = scene

    scene.buildRoom(room.points, wallColor, floorColor)
    scene.syncFurniture(pieces, FURNITURE_CATALOGUE)

    // Resize observer so canvas always fills container
    const ro = new ResizeObserver(() => {
      const c = containerRef.current
      if (!c || !sceneRef.current) return
      sceneRef.current.resize(c.clientWidth, c.clientHeight)
    })
    if (containerRef.current) ro.observe(containerRef.current)

    return () => {
      ro.disconnect()
      scene.destroy()
      sceneRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])  // intentionally only mount once

  // ── Sync furniture when store changes ─────────────────────────────────────

  useEffect(() => {
    if (!sceneRef.current) return
    sceneRef.current.syncFurniture(pieces, FURNITURE_CATALOGUE)
    sceneRef.current.selectFurniturePiece(selectedPieceId)
  }, [pieces]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Sync colors when mood board changes ───────────────────────────────────

  useEffect(() => {
    if (!sceneRef.current) return
    sceneRef.current.updateWallColor(wallColor)
    sceneRef.current.updateFloorColor(floorColor)
  }, [wallColor, floorColor])

  // ── Canvas interactions ───────────────────────────────────────────────────

  const handleCanvasClick = useCallback((e) => {
    if (isLocked) return   // pointer-lock mode: camera only
    const scene = sceneRef.current
    if (!scene) return

    if (placingType) {
      const point = scene.getFloorPoint(e.clientX, e.clientY)
      if (point) {
        setSyncStatus('syncing')
        addFurniture(roomId, { type: placingType, x: point.x, z: point.z, rotY: 0 })
        setPlacingType(null)
        setTimeout(() => setSyncStatus('synced'), 700)
      }
    } else {
      const pieceId = scene.getFurnitureAtPoint(e.clientX, e.clientY)
      setSelectedPieceId(pieceId)
      scene.selectFurniturePiece(pieceId)
    }
  }, [isLocked, placingType, roomId, addFurniture])

  const handleDoubleClick = useCallback(() => {
    if (!isLocked) sceneRef.current?.requestLock()
  }, [isLocked])

  // ── Furniture actions ─────────────────────────────────────────────────────

  const handleRotate = useCallback(() => {
    if (!selectedPieceId) return
    const piece = pieces.find(p => p.id === selectedPieceId)
    if (!piece) return
    setSyncStatus('syncing')
    updateFurniture(roomId, selectedPieceId, { rotY: (piece.rotY || 0) + Math.PI / 2 })
    setTimeout(() => setSyncStatus('synced'), 700)
  }, [selectedPieceId, pieces, roomId, updateFurniture])

  const handleDelete = useCallback(() => {
    if (!selectedPieceId) return
    setSyncStatus('syncing')
    removeFurniture(roomId, selectedPieceId)
    setSelectedPieceId(null)
    sceneRef.current?.selectFurniturePiece(null)
    setTimeout(() => setSyncStatus('synced'), 700)
  }, [selectedPieceId, roomId, removeFurniture])

  const handleScreenshot = useCallback(() => {
    if (!sceneRef.current) return
    const dataUrl = sceneRef.current.captureScreenshot()
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `${room.label.replace(/\s+/g, '-')}-walkthrough.png`
    a.click()
  }, [room.label])

  const handlePaletteSelect = useCallback((type) => {
    setPlacingType(prev => prev === type ? null : type)
    setSelectedPieceId(null)
    sceneRef.current?.selectFurniturePiece(null)
  }, [])

  // ── Derived ───────────────────────────────────────────────────────────────

  const selectedPiece = selectedPieceId ? pieces.find(p => p.id === selectedPieceId) : null
  const selectedCat   = selectedPiece ? FURNITURE_CATALOGUE.find(c => c.type === selectedPiece.type) : null
  const placingLabel  = placingType ? FURNITURE_CATALOGUE.find(c => c.type === placingType)?.label : null

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col">

      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center gap-3 px-4 py-2.5 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white bg-black/60 border border-white/15 px-3 py-1.5 rounded-lg transition-colors"
          >
            <X size={13} /> Exit Walkthrough
          </button>
          <span className="text-sm font-semibold text-white">{room.label}</span>
          <span className="text-xs text-gray-500">{room.sqft} sq ft</span>
        </div>

        <div className="flex-1" />

        {/* Sync status */}
        <div className={`pointer-events-none text-[11px] px-2 py-0.5 rounded transition-colors ${
          syncStatus === 'synced'
            ? 'text-emerald-400'
            : 'text-yellow-400 animate-pulse'
        }`}>
          {syncStatus === 'synced' ? '● Synced to 2D' : '◌ Syncing…'}
        </div>
      </div>

      {/* ── Main area ────────────────────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left: furniture palette */}
        <FurniturePalette placingType={placingType} onSelect={handlePaletteSelect} />

        {/* Center: canvas */}
        <div ref={containerRef} className="flex-1 relative bg-[#1a1a1a] overflow-hidden">
          <canvas
            ref={canvasRef}
            style={{ width: '100%', height: '100%', display: 'block' }}
            onClick={handleCanvasClick}
            onDoubleClick={handleDoubleClick}
          />

          {/* Crosshair (locked mode) */}
          {isLocked && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-5 h-5">
                <div className="absolute top-1/2 left-0 right-0 h-px bg-white/60 -translate-y-px" />
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/60 -translate-x-px" />
              </div>
            </div>
          )}

          {/* Hint overlay */}
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 pointer-events-none z-10">
            {isLocked ? (
              <div className="text-[11px] text-white/50 bg-black/50 px-3 py-1.5 rounded-full">
                WASD to walk · Mouse to look · ESC to exit walk mode
              </div>
            ) : placingLabel ? (
              <div className="text-[11px] text-indigo-300 bg-indigo-950/70 border border-indigo-700/50 px-3 py-1.5 rounded-full">
                Click floor to place {placingLabel} · Click same item again to cancel
              </div>
            ) : (
              <div className="text-[11px] text-white/40 bg-black/40 px-3 py-1.5 rounded-full">
                Double-click to enter walk mode · Click furniture to select
              </div>
            )}
          </div>

          {/* Mode badge */}
          {isLocked && (
            <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-none z-10">
              <div className="text-[10px] text-indigo-300 bg-indigo-900/60 border border-indigo-700/40 px-2 py-1 rounded-full">
                Walk Mode Active
              </div>
            </div>
          )}
        </div>

        {/* Right: properties panel */}
        {selectedPiece && selectedCat && (
          <PropertiesPanel
            piece={selectedPiece}
            cat={selectedCat}
            onRotate={handleRotate}
            onDelete={handleDelete}
          />
        )}
      </div>

      {/* ── Bottom bar ───────────────────────────────────────────────────────── */}
      <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-2 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
        <span className="text-[11px] text-gray-600">{room.label} · {room.sqft} sq ft</span>
        <div className="pointer-events-auto flex gap-2">
          <button
            onClick={handleScreenshot}
            className="flex items-center gap-1.5 text-[11px] text-gray-400 hover:text-white bg-black/60 border border-white/15 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Camera size={12} /> Export View
          </button>
        </div>
      </div>
    </div>
  )
}
