import { useFloorStore } from '../../store/useFloorStore'
import {
  MousePointer2, Minus, DoorOpen, Square, Type,
  Undo2, Redo2, ZoomIn, ZoomOut, Trash2, LayoutTemplate, RectangleHorizontal
} from 'lucide-react'

const tools = [
  { id: 'select',  icon: MousePointer2,      label: 'Select / Move (V)' },
  { id: 'room',    icon: RectangleHorizontal, label: 'Draw Room (R)' },
  { id: 'wall',    icon: Minus,              label: 'Draw Wall (W)' },
  { id: 'door',    icon: DoorOpen,           label: 'Place Door (D)' },
  { id: 'window',  icon: Square,             label: 'Place Window (N)' },
  { id: 'label',   icon: Type,               label: 'Add Label (L)' },
]

export default function Toolbar({ onTemplateClick }) {
  const {
    activeTool, setActiveTool,
    showGrid, gridSize,
    stageScale, setStageScale, setStagePos,
    undo, redo,
    deleteSelected, selectedId,
  } = useFloorStore()

  return (
    <div className="flex flex-col gap-1 p-2 bg-[#1a1a1a] border-r border-[#2a2a2a] w-12 items-center">
      {/* Drawing tools */}
      <div className="flex flex-col gap-1 mb-2">
        {tools.map(t => (
          <ToolBtn
            key={t.id}
            active={activeTool === t.id}
            onClick={() => setActiveTool(t.id)}
            title={t.label}
          >
            <t.icon size={16} />
          </ToolBtn>
        ))}
      </div>

      <div className="w-8 h-px bg-[#2a2a2a] my-1" />

      {/* Template picker */}
      <ToolBtn title="Templates" onClick={onTemplateClick}>
        <LayoutTemplate size={16} />
      </ToolBtn>

      <div className="w-8 h-px bg-[#2a2a2a] my-1" />

      {/* History */}
      <ToolBtn title="Undo (Ctrl+Z)" onClick={undo}>
        <Undo2 size={16} />
      </ToolBtn>
      <ToolBtn title="Redo (Ctrl+Y)" onClick={redo}>
        <Redo2 size={16} />
      </ToolBtn>

      <div className="w-8 h-px bg-[#2a2a2a] my-1" />

      {/* Zoom */}
      <ToolBtn title="Zoom In" onClick={() => setStageScale(Math.min(stageScale * 1.2, 5))}>
        <ZoomIn size={16} />
      </ToolBtn>
      <ToolBtn title="Zoom Out" onClick={() => setStageScale(Math.max(stageScale / 1.2, 0.2))}>
        <ZoomOut size={16} />
      </ToolBtn>
      <ToolBtn title="Reset View" onClick={() => { setStageScale(1); setStagePos({ x: 0, y: 0 }) }}>
        <span className="text-[10px] font-bold">1:1</span>
      </ToolBtn>

      <div className="w-8 h-px bg-[#2a2a2a] my-1" />

      {/* Delete */}
      {selectedId && (
        <ToolBtn title="Delete Selected (Del)" onClick={deleteSelected} danger>
          <Trash2 size={16} />
        </ToolBtn>
      )}
    </div>
  )
}

function ToolBtn({ children, active, danger, onClick, title }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`
        w-8 h-8 flex items-center justify-center rounded
        transition-colors text-sm
        ${active
          ? 'bg-indigo-600 text-white'
          : danger
            ? 'text-red-400 hover:bg-red-900/30'
            : 'text-gray-400 hover:bg-[#2a2a2a] hover:text-white'}
      `}
    >
      {children}
    </button>
  )
}
