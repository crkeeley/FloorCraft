import { useRef, useEffect, useCallback } from 'react'
import {
  Stage, Layer, Line, Rect, Circle, Text, Group
} from 'react-konva'
import { useFloorStore } from '../../store/useFloorStore'
import SunOverlay from '../sun/SunOverlay'
import FurnitureLayer2D from './FurnitureLayer2D'

const WALL_COLOR = '#e0e0e0'
const DOOR_COLOR = '#f59e0b'
const WINDOW_COLOR = '#38bdf8'
const GRID_COLOR = 'rgba(255,255,255,0.06)'
const SELECTION_COLOR = '#6366f1'

export default function FloorCanvas({ width, height, stageRef: externalStageRef }) {
  const internalRef = useRef(null)
  const stageRef = externalStageRef || internalRef
  const {
    activeTool, gridSize, showGrid,
    stageScale, stagePos, setStageScale, setStagePos,
    walls, doors, windows, rooms, labels,
    drawingWall, drawingRoom,
    selectedId, selectedType,
    conflicts,
    startWall, updateWall, finishWall, cancelWall,
    startRoom, updateRoom_draw, finishRoom, cancelRoom,
    addDoor, addWindow, addLabel,
    select, deselect,
    moveWall, deleteSelected,
    setViewMode, setActiveRoom,
  } = useFloorStore()

  // ── keyboard shortcuts ────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') { cancelWall(); cancelRoom(); deselect() }
      if ((e.key === 'Delete' || e.key === 'Backspace') &&
          document.activeElement.tagName !== 'INPUT' &&
          document.activeElement.tagName !== 'TEXTAREA') {
        deleteSelected()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [cancelWall, cancelRoom, deselect, deleteSelected])

  // ── wheel zoom ────────────────────────────────────────────────────────────
  const onWheel = useCallback((e) => {
    e.evt.preventDefault()
    const stage = stageRef.current
    const oldScale = stageScale
    const pointer = stage.getPointerPosition()
    const scaleBy = 1.08
    const newScale = e.evt.deltaY < 0
      ? Math.min(oldScale * scaleBy, 5)
      : Math.max(oldScale / scaleBy, 0.2)

    const mousePointTo = {
      x: (pointer.x - stagePos.x) / oldScale,
      y: (pointer.y - stagePos.y) / oldScale,
    }
    setStageScale(newScale)
    setStagePos({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    })
  }, [stageScale, stagePos, setStageScale, setStagePos])

  // ── get stage coords ──────────────────────────────────────────────────────
  const getPos = (e) => {
    const stage = stageRef.current
    const pos = stage.getPointerPosition()
    return {
      x: (pos.x - stagePos.x) / stageScale,
      y: (pos.y - stagePos.y) / stageScale,
    }
  }

  // ── mouse events ──────────────────────────────────────────────────────────
  const onMouseDown = (e) => {
    if (e.target !== e.target.getStage()) return // clicked element, not bg
    const { x, y } = getPos(e)
    if (activeTool === 'wall') startWall(x, y)
    if (activeTool === 'room') startRoom(x, y)
    if (activeTool === 'door') addDoor(x, y)
    if (activeTool === 'window') addWindow(x, y)
    if (activeTool === 'label') addLabel(x, y, 'Label')
    if (activeTool === 'select') deselect()
  }

  const onMouseMove = (e) => {
    const { x, y } = getPos(e)
    if (drawingWall) updateWall(x, y)
    if (drawingRoom) updateRoom_draw(x, y)
  }

  const onMouseUp = () => {
    if (activeTool === 'wall' && drawingWall) finishWall()
    if (activeTool === 'room' && drawingRoom) finishRoom()
  }

  // ── drag stage (pan) ──────────────────────────────────────────────────────
  const onDragEnd = (e) => {
    if (e.target === stageRef.current) {
      setStagePos({ x: e.target.x(), y: e.target.y() })
    }
  }

  // ── grid lines ────────────────────────────────────────────────────────────
  const renderGrid = () => {
    if (!showGrid) return null
    const lines = []
    const offsetX = (-stagePos.x / stageScale) % gridSize
    const offsetY = (-stagePos.y / stageScale) % gridSize
    const stepsX = Math.ceil(width / stageScale / gridSize) + 2
    const stepsY = Math.ceil(height / stageScale / gridSize) + 2
    const startX = Math.floor((-stagePos.x / stageScale) / gridSize) * gridSize
    const startY = Math.floor((-stagePos.y / stageScale) / gridSize) * gridSize

    for (let i = 0; i <= stepsX; i++) {
      const x = startX + i * gridSize
      lines.push(
        <Line key={`gx${i}`} points={[x, startY, x, startY + stepsY * gridSize]}
          stroke={GRID_COLOR} strokeWidth={1 / stageScale} listening={false} />
      )
    }
    for (let j = 0; j <= stepsY; j++) {
      const y = startY + j * gridSize
      lines.push(
        <Line key={`gy${j}`} points={[startX, y, startX + stepsX * gridSize, y]}
          stroke={GRID_COLOR} strokeWidth={1 / stageScale} listening={false} />
      )
    }
    return lines
  }

  // ── door arc ──────────────────────────────────────────────────────────────
  const renderDoorArc = (door) => {
    // Simple door representation: rectangle + arc hint
    return (
      <Group key={door.id}
        x={door.x} y={door.y}
        onClick={() => select(door.id, 'door')}
        draggable={activeTool === 'select'}
      >
        <Rect
          width={door.width} height={6}
          fill={DOOR_COLOR} opacity={0.9}
          stroke={selectedId === door.id ? SELECTION_COLOR : 'transparent'}
          strokeWidth={2}
        />
        {/* swing arc approximation */}
        <Line
          points={[0, 0, door.width, door.width]}
          stroke={DOOR_COLOR} strokeWidth={1}
          opacity={0.4}
          dash={[4, 4]}
        />
      </Group>
    )
  }

  // ── window rep ────────────────────────────────────────────────────────────
  const renderWindow = (win) => (
    <Group key={win.id}
      x={win.x} y={win.y}
      onClick={() => select(win.id, 'window')}
      draggable={activeTool === 'select'}
    >
      <Rect
        width={win.width} height={6}
        fill={WINDOW_COLOR} opacity={0.9}
        stroke={selectedId === win.id ? SELECTION_COLOR : 'transparent'}
        strokeWidth={2}
      />
    </Group>
  )

  // ── dimension annotation ──────────────────────────────────────────────────
  const wallLengthFt = (w) => {
    const px = Math.hypot(w.x2 - w.x1, w.y2 - w.y1)
    return (px / gridSize).toFixed(1)
  }

  const renderWallDimension = (w) => {
    const mx = (w.x1 + w.x2) / 2
    const my = (w.y1 + w.y2) / 2
    const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1)
    if (len < 30) return null
    return (
      <Text
        key={`dim_${w.id}`}
        x={mx - 20} y={my - 14}
        text={`${wallLengthFt(w)} ft`}
        fontSize={10 / stageScale}
        fill="#aaa"
        listening={false}
      />
    )
  }

  // ── conflict markers ──────────────────────────────────────────────────────
  const renderConflicts = () => conflicts.map(c => (
    <Group key={c.id} x={c.x || 0} y={c.y || 0} listening={false}>
      <Circle
        radius={10}
        fill={c.type === 'error' ? 'rgba(239,68,68,0.3)' : 'rgba(234,179,8,0.3)'}
        stroke={c.type === 'error' ? '#ef4444' : '#eab308'}
        strokeWidth={2}
      />
      <Text
        x={-5} y={-7}
        text={c.type === 'error' ? '!' : '⚠'}
        fontSize={12}
        fill={c.type === 'error' ? '#ef4444' : '#eab308'}
      />
    </Group>
  ))

  return (
    <Stage
      ref={stageRef}
      width={width}
      height={height}
      scaleX={stageScale}
      scaleY={stageScale}
      x={stagePos.x}
      y={stagePos.y}
      draggable={activeTool === 'select'}
      onWheel={onWheel}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onDragEnd={onDragEnd}
      style={{ cursor: activeTool === 'wall' ? 'crosshair' : activeTool === 'select' ? 'default' : 'copy' }}
    >
      {/* Grid */}
      <Layer listening={false}>
        {renderGrid()}
      </Layer>

      {/* Rooms (filled polygons) */}
      <Layer>
        {rooms.map(room => (
          <Group key={room.id}
            onClick={() => {
              select(room.id, 'room')
              setActiveRoom(room.id)
            }}
          >
            <Line
              points={room.points}
              closed
              fill={room.color}
              stroke={selectedId === room.id ? SELECTION_COLOR : 'rgba(255,255,255,0.15)'}
              strokeWidth={selectedId === room.id ? 2 : 1}
              opacity={0.85}
            />
            {/* Room label */}
            {(() => {
              const xs = room.points.filter((_, i) => i % 2 === 0)
              const ys = room.points.filter((_, i) => i % 2 !== 0)
              const cx = (Math.min(...xs) + Math.max(...xs)) / 2
              const cy = (Math.min(...ys) + Math.max(...ys)) / 2
              return (
                <Group>
                  <Text
                    x={cx - 40} y={cy - 12}
                    text={room.label}
                    fontSize={12}
                    fill="#fff"
                    fontStyle="bold"
                    align="center"
                    width={80}
                    listening={false}
                  />
                  <Text
                    x={cx - 30} y={cy + 4}
                    text={`${room.sqft} sq ft`}
                    fontSize={9}
                    fill="rgba(255,255,255,0.5)"
                    align="center"
                    width={60}
                    listening={false}
                  />
                </Group>
              )
            })()}
          </Group>
        ))}
      </Layer>

      {/* Walls */}
      <Layer>
        {walls.map(w => (
          <Group key={w.id}>
            <Line
              points={[w.x1, w.y1, w.x2, w.y2]}
              stroke={selectedId === w.id ? SELECTION_COLOR : WALL_COLOR}
              strokeWidth={w.thickness}
              lineCap="square"
              onClick={() => select(w.id, 'wall')}
              draggable={activeTool === 'select'}
              onDragEnd={(e) => {
                const dx = e.target.x()
                const dy = e.target.y()
                e.target.position({ x: 0, y: 0 })
                moveWall(w.id, dx, dy)
              }}
            />
            {renderWallDimension(w)}
          </Group>
        ))}

        {/* Drawing wall preview */}
        {drawingWall && (
          <Line
            points={[drawingWall.x1, drawingWall.y1, drawingWall.x2, drawingWall.y2]}
            stroke={SELECTION_COLOR}
            strokeWidth={8}
            lineCap="square"
            opacity={0.7}
            dash={[10, 5]}
            listening={false}
          />
        )}

        {/* Drawing room preview */}
        {drawingRoom && (() => {
          const { x1, y1, x2, y2 } = drawingRoom
          const minX = Math.min(x1, x2), maxX = Math.max(x1, x2)
          const minY = Math.min(y1, y2), maxY = Math.max(y1, y2)
          return (
            <Rect
              x={minX} y={minY}
              width={maxX - minX} height={maxY - minY}
              fill="rgba(99,102,241,0.15)"
              stroke={SELECTION_COLOR}
              strokeWidth={2}
              dash={[8, 4]}
              listening={false}
            />
          )
        })()}
      </Layer>

      {/* Doors & Windows */}
      <Layer>
        {doors.map(renderDoorArc)}
        {windows.map(renderWindow)}
      </Layer>

      {/* Furniture floor-plan symbols */}
      <Layer>
        <FurnitureLayer2D
          activeTool={activeTool}
          selectedId={selectedId}
          onSelect={select}
        />
      </Layer>

      {/* Labels */}
      <Layer>
        {labels.map(l => (
          <Text
            key={l.id}
            x={l.x} y={l.y}
            text={l.text}
            fontSize={14}
            fill="#fff"
            draggable={activeTool === 'select'}
            onClick={() => select(l.id, 'label')}
            stroke={selectedId === l.id ? SELECTION_COLOR : 'transparent'}
          />
        ))}
      </Layer>

      {/* Sun overlay */}
      {useFloorStore.getState().showSunOverlay && <SunOverlay />}

      {/* Conflict markers */}
      <Layer listening={false}>
        {renderConflicts()}
      </Layer>
    </Stage>
  )
}
