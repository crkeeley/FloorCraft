import { useState, useRef } from 'react'
import { useFloorStore } from '../../store/useFloorStore'
import { Box, LayoutDashboard, Download, RotateCcw, AlertTriangle, AlertCircle, Sun, Upload, FileDown, Loader2 } from 'lucide-react'
import { exportProject, importProject } from '../../lib/projectIO'
import { exportToPDF } from '../../lib/pdfExport'

export default function TopBar({ onBudgetSummary, canvasRef }) {
  const {
    projectName, setProjectName,
    viewMode, setViewMode,
    conflicts,
    resetProject,
    stageScale,
    showSunOverlay, toggleSunOverlay,
  } = useFloorStore()

  const [editingName, setEditingName] = useState(false)
  const [exportingPDF, setExportingPDF] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [importError, setImportError] = useState(null)
  const importRef = useRef(null)

  const warnings = conflicts.filter(c => c.type === 'warn').length
  const errors   = conflicts.filter(c => c.type === 'error').length

  const handleExportJSON = () => {
    exportProject()
    setShowExportMenu(false)
  }

  const handleExportPDF = async () => {
    setExportingPDF(true)
    setShowExportMenu(false)
    try {
      // Capture canvas as PNG
      let canvasDataUrl = null
      if (canvasRef?.current) {
        canvasDataUrl = canvasRef.current.toDataURL({ pixelRatio: 1.5, mimeType: 'image/png' })
      }
      await exportToPDF(useFloorStore.getState(), canvasDataUrl)
    } catch (err) {
      console.error('PDF export failed:', err)
    } finally {
      setExportingPDF(false)
    }
  }

  const handleImport = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError(null)
    try {
      const name = await importProject(file)
    } catch (err) {
      setImportError(err.message)
    }
    e.target.value = ''
  }

  return (
    <div className="h-11 bg-[#111] border-b border-[#2a2a2a] flex items-center px-4 gap-3 flex-shrink-0 relative">
      {/* Logo */}
      <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm mr-1 flex-shrink-0">
        <Box size={18} />
        FloorCraft
      </div>

      {/* Project name */}
      {editingName ? (
        <input
          autoFocus
          className="bg-[#1f1f1f] border border-indigo-500 rounded px-2 py-0.5 text-sm text-white outline-none w-44"
          value={projectName}
          onChange={e => setProjectName(e.target.value)}
          onBlur={() => setEditingName(false)}
          onKeyDown={e => e.key === 'Enter' && setEditingName(false)}
        />
      ) : (
        <button
          className="text-sm text-gray-300 hover:text-white px-2 py-0.5 rounded hover:bg-[#1f1f1f] transition-colors"
          onClick={() => setEditingName(true)}
        >
          {projectName}
        </button>
      )}

      {viewMode === '2d' && (
        <span className="text-xs text-gray-600">{Math.round(stageScale * 100)}%</span>
      )}

      <div className="flex-1" />

      {/* Conflict badges */}
      {errors > 0 && (
        <div className="flex items-center gap-1 text-xs text-red-400 bg-red-950/40 px-2 py-1 rounded">
          <AlertCircle size={12} /> {errors} error{errors !== 1 ? 's' : ''}
        </div>
      )}
      {warnings > 0 && (
        <div className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-950/40 px-2 py-1 rounded">
          <AlertTriangle size={12} /> {warnings} warning{warnings !== 1 ? 's' : ''}
        </div>
      )}

      {/* Sun overlay toggle */}
      {viewMode === '2d' && (
        <button
          onClick={toggleSunOverlay}
          title="Toggle sun & light simulation"
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-xs transition-colors ${
            showSunOverlay
              ? 'bg-amber-700/60 text-amber-300 border border-amber-600/50'
              : 'text-gray-400 hover:text-white hover:bg-[#1f1f1f]'
          }`}
        >
          <Sun size={13} /> Sun
        </button>
      )}

      {/* View toggle */}
      <div className="flex items-center bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden">
        <button
          onClick={() => setViewMode('2d')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors ${
            viewMode === '2d' ? 'bg-indigo-700 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          <LayoutDashboard size={13} /> 2D
        </button>
        <button
          onClick={() => setViewMode('3d')}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors ${
            viewMode === '3d' ? 'bg-indigo-700 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Box size={13} /> 3D
        </button>
      </div>

      {/* Import */}
      <button
        onClick={() => importRef.current?.click()}
        title="Import .floorcraft.json project"
        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded hover:bg-[#1f1f1f] transition-colors"
      >
        <Upload size={14} /> Import
      </button>

      {/* Export dropdown */}
      <div className="relative">
        <button
          onClick={() => setShowExportMenu(v => !v)}
          disabled={exportingPDF}
          className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded hover:bg-[#1f1f1f] transition-colors disabled:opacity-50"
        >
          {exportingPDF ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
          Export
        </button>

        {showExportMenu && (
          <div
            className="absolute right-0 top-full mt-1 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden z-50 shadow-xl w-44"
            onMouseLeave={() => setShowExportMenu(false)}
          >
            <button
              onClick={handleExportJSON}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-gray-300 hover:bg-[#2a2a2a] hover:text-white transition-colors"
            >
              <FileDown size={13} />
              <div className="text-left">
                <div>Save as JSON</div>
                <div className="text-[10px] text-gray-500">Full project file</div>
              </div>
            </button>
            <div className="h-px bg-[#2a2a2a]" />
            <button
              onClick={handleExportPDF}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-gray-300 hover:bg-[#2a2a2a] hover:text-white transition-colors"
            >
              <FileDown size={13} />
              <div className="text-left">
                <div>Export as PDF</div>
                <div className="text-[10px] text-gray-500">Room cards + budget</div>
              </div>
            </button>
          </div>
        )}
      </div>

      <button
        onClick={() => confirm('Reset the entire project? This cannot be undone.') && resetProject()}
        className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-red-400 px-2 py-1.5 rounded hover:bg-[#1f1f1f] transition-colors"
      >
        <RotateCcw size={14} /> New
      </button>

      {/* Hidden file inputs */}
      <input ref={importRef} type="file" accept=".json,.floorcraft.json" className="hidden" onChange={handleImport} />

      {/* Import error toast */}
      {importError && (
        <div className="absolute top-full right-4 mt-1 bg-red-900/80 border border-red-700 rounded-lg px-3 py-2 text-xs text-red-200 z-50">
          {importError}
          <button onClick={() => setImportError(null)} className="ml-2 text-red-400 hover:text-white">✕</button>
        </div>
      )}
    </div>
  )
}
