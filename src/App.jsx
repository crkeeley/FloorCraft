import { useState, useEffect, useRef } from 'react'
import TopBar from './components/ui/TopBar'
import Toolbar from './components/toolbar/Toolbar'
import Sidebar from './components/sidebar/Sidebar'
import FloorCanvas from './components/canvas/FloorCanvas'
import Viewer3D from './components/viewer3d/Viewer3D'
import RoomCard from './components/roomcard/RoomCard'
import TemplateModal from './components/ui/TemplateModal'
import ProjectBudgetSummary from './components/budget/ProjectBudgetSummary'
import { SunControls } from './components/sun/SunOverlay'
import { useFloorStore } from './store/useFloorStore'

export default function App() {
  const [showTemplates, setShowTemplates] = useState(false)
  const [showBudgetSummary, setShowBudgetSummary] = useState(false)
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 })
  const canvasContainerRef = useRef(null)
  const stageRef = useRef(null) // passed to FloorCanvas, forwarded to TopBar for PDF capture
  const { viewMode, roomCardOpen, showSunOverlay } = useFloorStore()

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      const { setActiveTool, undo, redo } = useFloorStore.getState()
      if (document.activeElement.tagName === 'INPUT' ||
          document.activeElement.tagName === 'TEXTAREA') return
      if (e.key === 'v' || e.key === 'V') setActiveTool('select')
      if (e.key === 'r' || e.key === 'R') setActiveTool('room')
      if (e.key === 'w' || e.key === 'W') setActiveTool('wall')
      if (e.key === 'd' || e.key === 'D') setActiveTool('door')
      if (e.key === 'n' || e.key === 'N') setActiveTool('window')
      if (e.key === 'l' || e.key === 'L') setActiveTool('label')
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo() }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Responsive canvas sizing
  useEffect(() => {
    const measure = () => {
      if (canvasContainerRef.current) {
        const { width, height } = canvasContainerRef.current.getBoundingClientRect()
        setCanvasSize({ width: Math.floor(width), height: Math.floor(height) })
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (canvasContainerRef.current) ro.observe(canvasContainerRef.current)
    return () => ro.disconnect()
  }, [])

  const walls = useFloorStore(s => s.walls)
  const rooms = useFloorStore(s => s.rooms)
  const isEmpty = walls.length === 0 && rooms.length === 0

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] overflow-hidden">
      <TopBar
        onBudgetSummary={() => setShowBudgetSummary(true)}
        canvasRef={stageRef}
      />

      <div className="flex flex-1 overflow-hidden">
        {viewMode === '2d' && <Toolbar onTemplateClick={() => setShowTemplates(true)} />}
        {viewMode === '2d' && <Sidebar onBudgetSummary={() => setShowBudgetSummary(true)} />}

        <div ref={canvasContainerRef} className="flex-1 relative overflow-hidden bg-[#0a0a0a]">
          {viewMode === '2d' ? (
            <>
              <FloorCanvas
                width={canvasSize.width}
                height={canvasSize.height}
                stageRef={stageRef}
              />
              {isEmpty && <EmptyStateHint onTemplateClick={() => setShowTemplates(true)} />}
              {showSunOverlay && <SunControls />}
            </>
          ) : (
            <Viewer3D />
          )}
        </div>

        {roomCardOpen && viewMode === '2d' && <RoomCard />}
      </div>

      {showTemplates     && <TemplateModal onClose={() => setShowTemplates(false)} />}
      {showBudgetSummary && <ProjectBudgetSummary onClose={() => setShowBudgetSummary(false)} />}
    </div>
  )
}

function EmptyStateHint({ onTemplateClick }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="text-center pointer-events-auto">
        <p className="text-2xl font-light text-gray-600 mb-2">Start designing</p>
        <p className="text-sm text-gray-700 mb-6">Draw walls or load a starter template</p>
        <div className="flex gap-3 justify-center items-center">
          <button
            onClick={onTemplateClick}
            className="px-4 py-2 bg-indigo-700 hover:bg-indigo-600 text-white text-sm rounded-lg transition-colors"
          >
            Load Template
          </button>
          <span className="text-gray-600 text-sm">
            or press{' '}
            <kbd className="bg-[#1a1a1a] border border-[#333] px-1.5 py-0.5 rounded text-gray-400 text-xs">W</kbd>
            {' '}to draw walls
          </span>
        </div>
      </div>
    </div>
  )
}
