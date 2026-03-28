import { useState, useRef } from 'react'
import { useFloorStore } from '../../store/useFloorStore'
import { Plus, Trash2, Loader2, Sparkles, Upload, X } from 'lucide-react'
import { analyzeMoodBoard } from '../../lib/claudeApi'

const SWATCH_TYPES = [
  { id: 'paint',      label: 'Paint',      placeholder: '#FFFFFF or paint code' },
  { id: 'flooring',   label: 'Flooring',   placeholder: 'e.g. White Oak LVP' },
  { id: 'tile',       label: 'Tile',       placeholder: 'e.g. Carrara Marble' },
  { id: 'countertop', label: 'Countertop', placeholder: 'e.g. Quartz - Calacatta' },
  { id: 'fabric',     label: 'Fabric',     placeholder: 'e.g. Linen, Navy' },
]

export default function MoodBoard({ roomId, room }) {
  const { moodBoards, addSwatch, removeSwatch, setMoodBoardAnalyzing, setMoodBoardResult } = useFloorStore()
  const board = moodBoards[roomId] || { swatches: [], cohesionScore: null, cohesionSuggestions: [], analyzing: false }
  const [addingType, setAddingType] = useState(null)
  const [inputVal, setInputVal] = useState('')
  const [inputLabel, setInputLabel] = useState('')
  const fileRef = useRef(null)
  const [uploadType, setUploadType] = useState(null)

  const handleAddSwatch = () => {
    if (!addingType || !inputVal.trim()) return
    const isColor = /^#[0-9a-fA-F]{3,6}$/.test(inputVal.trim())
    addSwatch(roomId, {
      type: addingType,
      value: inputVal.trim(),
      label: inputLabel.trim() || inputVal.trim(),
      isColor,
    })
    setInputVal('')
    setInputLabel('')
    setAddingType(null)
  }

  const handleImageSwatch = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !uploadType) return
    const reader = new FileReader()
    reader.onload = ev => {
      addSwatch(roomId, {
        type: uploadType,
        value: ev.target.result,
        label: file.name,
        isImage: true,
      })
    }
    reader.readAsDataURL(file)
    e.target.value = ''
    setUploadType(null)
  }

  const handleAnalyze = async () => {
    if (!board.swatches.length) return
    setMoodBoardAnalyzing(roomId, true)
    try {
      const result = await analyzeMoodBoard(room, board.swatches)
      setMoodBoardResult(roomId, result.score, result.suggestions)
    } catch (err) {
      setMoodBoardResult(roomId, null, [`Error: ${err.message}`])
    }
  }

  const scoreColor = (score) => {
    if (score === null) return 'text-gray-500'
    if (score >= 80) return 'text-green-400'
    if (score >= 60) return 'text-yellow-400'
    return 'text-red-400'
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Swatch grid */}
      {board.swatches.length === 0 ? (
        <p className="text-xs text-gray-600 italic text-center py-4">
          Add paint colors, flooring, tiles, and fabrics to build your mood board.
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {board.swatches.map(sw => (
            <SwatchTile key={sw.id} swatch={sw} onRemove={() => removeSwatch(roomId, sw.id)} />
          ))}
        </div>
      )}

      {/* Add swatch form */}
      {addingType ? (
        <div className="border border-[#2a2a2a] rounded-lg p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-300 capitalize">{addingType}</span>
            <button onClick={() => { setAddingType(null); setInputVal('') }} className="text-gray-600 hover:text-gray-400">
              <X size={12} />
            </button>
          </div>
          <input
            autoFocus
            className="bg-[#0f0f0f] border border-[#2a2a2a] rounded px-2 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
            placeholder={SWATCH_TYPES.find(t => t.id === addingType)?.placeholder}
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddSwatch()}
          />
          <input
            className="bg-[#0f0f0f] border border-[#2a2a2a] rounded px-2 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
            placeholder="Label (optional)"
            value={inputLabel}
            onChange={e => setInputLabel(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddSwatch()}
          />
          <button
            onClick={handleAddSwatch}
            disabled={!inputVal.trim()}
            className="py-1.5 bg-indigo-700 hover:bg-indigo-600 disabled:opacity-40 text-white text-xs rounded transition-colors"
          >
            Add
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <p className="text-[10px] text-gray-600 uppercase tracking-wide mb-1">Add to board</p>
          <div className="grid grid-cols-2 gap-1.5">
            {SWATCH_TYPES.map(t => (
              <button
                key={t.id}
                onClick={() => setAddingType(t.id)}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded text-xs text-gray-400 hover:text-white hover:bg-[#1f1f1f] border border-[#2a2a2a] transition-colors"
              >
                <Plus size={10} />
                {t.label}
              </button>
            ))}
            {/* Image upload buttons */}
            {['flooring', 'tile', 'countertop', 'fabric'].map(t => (
              <button
                key={`img-${t}`}
                onClick={() => { setUploadType(t); fileRef.current?.click() }}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded text-xs text-gray-400 hover:text-white hover:bg-[#1f1f1f] border border-dashed border-[#2a2a2a] transition-colors"
              >
                <Upload size={10} />
                {t} photo
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Cohesion score */}
      {board.swatches.length >= 2 && (
        <div className="border-t border-[#2a2a2a] pt-3">
          {board.cohesionScore !== null && (
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-400">Cohesion Score</span>
                <span className={`text-lg font-bold ${scoreColor(board.cohesionScore)}`}>
                  {board.cohesionScore}/100
                </span>
              </div>
              <div className="w-full bg-[#1a1a1a] rounded-full h-1.5">
                <div
                  className={`h-1.5 rounded-full transition-all ${
                    board.cohesionScore >= 80 ? 'bg-green-500' :
                    board.cohesionScore >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${board.cohesionScore}%` }}
                />
              </div>
              {board.cohesionSuggestions?.length > 0 && (
                <div className="mt-2 flex flex-col gap-1">
                  {board.cohesionSuggestions.map((s, i) => (
                    <p key={i} className="text-[10px] text-gray-400 leading-tight">• {s}</p>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleAnalyze}
            disabled={board.analyzing}
            className="w-full py-1.5 bg-indigo-900/40 hover:bg-indigo-800/60 text-indigo-300 text-xs rounded flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {board.analyzing ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
            {board.analyzing ? 'Analyzing cohesion…' : board.cohesionScore !== null ? 'Re-analyze' : 'Analyze Cohesion'}
          </button>
        </div>
      )}

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageSwatch} />
    </div>
  )
}

function SwatchTile({ swatch, onRemove }) {
  return (
    <div className="relative group rounded-lg overflow-hidden border border-[#2a2a2a] bg-[#111]">
      {/* Swatch visual */}
      {swatch.isImage ? (
        <img src={swatch.value} alt={swatch.label} className="w-full h-14 object-cover" />
      ) : swatch.isColor ? (
        <div className="w-full h-14" style={{ background: swatch.value }} />
      ) : (
        <div className="w-full h-14 flex items-center justify-center bg-[#1a1a1a]">
          <span className="text-[9px] text-gray-500 text-center px-1 leading-tight">{swatch.value}</span>
        </div>
      )}

      {/* Label */}
      <div className="px-1.5 py-1">
        <p className="text-[9px] text-gray-400 truncate">{swatch.label}</p>
        <p className="text-[8px] text-gray-600 capitalize">{swatch.type}</p>
      </div>

      {/* Remove button */}
      <button
        onClick={onRemove}
        className="absolute top-1 right-1 bg-black/60 opacity-0 group-hover:opacity-100 rounded p-0.5 transition-opacity"
      >
        <Trash2 size={10} className="text-red-400" />
      </button>
    </div>
  )
}
