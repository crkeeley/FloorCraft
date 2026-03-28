import { useState, useRef } from 'react'
import { useFloorStore, calcSunZones } from '../../store/useFloorStore'
import {
  X, Sun, Image, Palette, FileText, DollarSign, Sparkles, Footprints,
  Upload, Loader2, Trash2
} from 'lucide-react'
import { analyzeInspirationImage } from '../../lib/claudeApi'
import MoodBoard from '../moodboard/MoodBoard'
import BudgetEstimator from '../budget/BudgetEstimator'
import DesignBriefTab from '../renders/DesignBriefTab'
import RenderedConcepts from '../renders/RenderedConcepts'
import WalkthroughModal from '../walkthrough/WalkthroughModal'

const TABS = [
  { id: 'overview',    label: 'Overview',    icon: Sun },
  { id: 'inspiration', label: 'Inspiration', icon: Image },
  { id: 'moodboard',   label: 'Mood Board',  icon: Palette },
  { id: 'brief',       label: 'Design Brief',icon: FileText },
  { id: 'budget',      label: 'Budget',      icon: DollarSign },
  { id: 'renders',     label: 'Renders',     icon: Sparkles },
  { id: 'walkthrough', label: 'Walkthrough', icon: Footprints },
]

export default function RoomCard() {
  const {
    rooms, activeRoomId, closeRoomCard,
    inspirationImages, addInspirationImage, updateInspirationImage, removeInspirationImage,
    compassOrientation, geoLocation,
  } = useFloorStore()

  const [tab, setTab] = useState('overview')
  const [walkthroughOpen, setWalkthroughOpen] = useState(false)
  const fileInputRef = useRef(null)
  const [analyzing, setAnalyzing] = useState(false)

  const room = rooms.find(r => r.id === activeRoomId)
  if (!room) return null

  const images = inspirationImages[room.id] || []
  const sunZones = calcSunZones([room], compassOrientation, 20, geoLocation)
  const sunZone = sunZones[0]

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      const dataUrl = await readFileAsDataUrl(file)
      addInspirationImage(room.id, { dataUrl, name: file.name, tags: [], analysis: null })
    }
    e.target.value = ''
  }

  const handleAnalyze = async (img) => {
    if (!img.dataUrl || analyzing) return
    setAnalyzing(true)
    try {
      const analysis = await analyzeInspirationImage(img.dataUrl)
      updateInspirationImage(room.id, img.id, { analysis })
    } catch (err) {
      updateInspirationImage(room.id, img.id, { analysis: { error: err.message } })
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="w-80 bg-[#141414] border-l border-[#2a2a2a] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a2a]">
        <div>
          <h3 className="font-semibold text-white text-sm">{room.label}</h3>
          <p className="text-xs text-gray-500 capitalize">{room.type} · {room.sqft} sq ft</p>
        </div>
        <button onClick={closeRoomCard} className="text-gray-500 hover:text-white">
          <X size={16} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-[#2a2a2a] px-1 pt-1 gap-0.5 flex-shrink-0">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`
              flex items-center gap-1 px-2 py-1.5 rounded-t text-[10px] whitespace-nowrap
              transition-colors
              ${tab === t.id
                ? 'bg-[#1f1f1f] text-white border border-b-[#1f1f1f] border-[#2a2a2a]'
                : 'text-gray-500 hover:text-gray-300'}
            `}
          >
            <t.icon size={10} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'overview'    && <OverviewTab room={room} sunZone={sunZone} />}
        {tab === 'inspiration' && (
          <InspirationTab
            room={room}
            images={images}
            fileInputRef={fileInputRef}
            analyzing={analyzing}
            onUpload={handleFileUpload}
            onAnalyze={handleAnalyze}
            onRemove={(imgId) => removeInspirationImage(room.id, imgId)}
          />
        )}
        {tab === 'moodboard'   && <MoodBoard roomId={room.id} room={room} />}
        {tab === 'brief'       && <DesignBriefTab roomId={room.id} room={room} />}
        {tab === 'budget'      && <BudgetEstimator roomId={room.id} room={room} />}
        {tab === 'renders'     && <RenderedConcepts roomId={room.id} room={room} />}
        {tab === 'walkthrough' && (
          <WalkthroughTab room={room} onOpen={() => setWalkthroughOpen(true)} />
        )}
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileUpload} />

      {/* Full-screen walkthrough modal */}
      {walkthroughOpen && (
        <WalkthroughModal
          roomId={room.id}
          room={room}
          onClose={() => setWalkthroughOpen(false)}
        />
      )}
    </div>
  )
}

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab({ room, sunZone }) {
  const { conflicts } = useFloorStore()
  const roomConflicts = conflicts.filter(c => c.elementId === room.id)

  const sunPeriods = sunZone
    ? Object.entries(sunZone.exposure)
    : []

  const intensityBadge = (intensity) => {
    if (intensity === 'direct')   return 'text-amber-400 bg-amber-950/40'
    if (intensity === 'partial')  return 'text-amber-600 bg-amber-950/20'
    return 'text-gray-600 bg-[#1a1a1a]'
  }

  return (
    <div className="flex flex-col gap-4">
      <Stat label="Square Footage" value={`${room.sqft} sq ft`} />
      <Stat label="Room Type"      value={room.type} />

      {/* Sun exposure */}
      <div className="border-t border-[#2a2a2a] pt-3">
        <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-2">
          Sun Exposure
        </p>
        {sunZone ? (
          <>
            <p className="text-[10px] text-gray-400 mb-2 leading-tight">{sunZone.summary}</p>
            <div className="grid grid-cols-2 gap-1">
              {sunPeriods.map(([period, data]) => (
                <div key={period} className={`flex items-center justify-between rounded px-2 py-1 ${intensityBadge(data.intensity)}`}>
                  <span className="text-[10px] capitalize">{period}</span>
                  <span className="text-[9px] capitalize opacity-80">{data.intensity}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-xs text-gray-600 italic">Enable sun overlay in the top bar.</p>
        )}
      </div>

      {/* AI paint / placement suggestions from sun */}
      {sunZone && (
        <div className="bg-amber-950/20 border border-amber-900/30 rounded-lg p-2">
          <p className="text-[10px] text-amber-400 font-medium mb-1">Light-based suggestions</p>
          <SunSuggestions room={room} sunZone={sunZone} />
        </div>
      )}

      {/* Conflicts */}
      {roomConflicts.length > 0 && (
        <div className="border-t border-[#2a2a2a] pt-3">
          <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-2">Conflicts</p>
          {roomConflicts.map(c => (
            <div key={c.id} className={`text-xs p-2 rounded mb-1 ${c.type === 'error' ? 'bg-red-950/40 text-red-300' : 'bg-yellow-950/40 text-yellow-300'}`}>
              {c.message}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function SunSuggestions({ room, sunZone }) {
  const directPeriods = Object.entries(sunZone.exposure)
    .filter(([, v]) => v.intensity === 'direct')
    .map(([k]) => k)

  const suggestions = []

  if (directPeriods.includes('afternoon')) {
    suggestions.push('Afternoon west-facing glare risk — consider cool-toned paint (blue-gray undertones) or sheer curtains.')
  }
  if (directPeriods.includes('morning')) {
    suggestions.push('Great morning light — warm whites or soft yellows will glow naturally at breakfast.')
  }
  if (directPeriods.includes('midday')) {
    suggestions.push('Bright midday sun — use UV-protective window film if artwork or fabrics are present.')
  }
  if (directPeriods.length === 0) {
    suggestions.push('Low direct sunlight — choose warm lighting and lighter paint tones to brighten the space.')
  }

  return (
    <div className="flex flex-col gap-1">
      {suggestions.map((s, i) => <p key={i} className="text-[10px] text-amber-200/70 leading-tight">• {s}</p>)}
    </div>
  )
}

// ── Inspiration Tab ────────────────────────────────────────────────────────────
function InspirationTab({ room, images, fileInputRef, analyzing, onUpload, onAnalyze, onRemove }) {
  return (
    <div className="flex flex-col gap-3">
      <button
        onClick={() => fileInputRef.current?.click()}
        className="w-full py-3 border-2 border-dashed border-[#2a2a2a] rounded-lg text-xs text-gray-500 hover:border-indigo-500 hover:text-indigo-400 transition-colors flex flex-col items-center gap-1"
      >
        <Upload size={18} />
        Upload inspiration images
      </button>

      {images.length === 0 && (
        <p className="text-xs text-gray-600 italic text-center mt-2">
          Upload photos or screenshots of inspiration content.
        </p>
      )}

      {images.map(img => (
        <InspirationImageCard
          key={img.id}
          img={img}
          analyzing={analyzing}
          onAnalyze={() => onAnalyze(img)}
          onRemove={() => onRemove(img.id)}
        />
      ))}
    </div>
  )
}

function InspirationImageCard({ img, analyzing, onAnalyze, onRemove }) {
  return (
    <div className="border border-[#2a2a2a] rounded-lg overflow-hidden">
      <div className="relative">
        <img src={img.dataUrl} alt={img.name} className="w-full h-36 object-cover" />
        <button onClick={onRemove} className="absolute top-1 right-1 bg-black/60 hover:bg-red-900/80 text-white rounded p-1">
          <Trash2 size={12} />
        </button>
      </div>

      <div className="p-2">
        <p className="text-xs text-gray-400 truncate mb-2">{img.name}</p>

        {!img.analysis && (
          <button
            onClick={onAnalyze}
            disabled={analyzing}
            className="w-full py-1.5 bg-indigo-900/40 hover:bg-indigo-800/60 text-indigo-300 text-xs rounded flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {analyzing ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
            {analyzing ? 'Analyzing…' : 'Analyze with Claude AI'}
          </button>
        )}

        {img.analysis && !img.analysis.error && (
          <div className="flex flex-col gap-2 mt-1">
            {img.analysis.palette && (
              <div>
                <p className="text-[10px] text-gray-500 mb-1">Color Palette</p>
                <div className="flex gap-1 flex-wrap">
                  {img.analysis.palette.map((hex, i) => (
                    <div key={i} title={hex} className="w-5 h-5 rounded-sm border border-[#333]" style={{ background: hex }} />
                  ))}
                </div>
              </div>
            )}
            {img.analysis.style_tags && (
              <div>
                <p className="text-[10px] text-gray-500 mb-1">Style</p>
                <div className="flex gap-1 flex-wrap">
                  {img.analysis.style_tags.map(tag => (
                    <span key={tag} className="text-[10px] bg-indigo-900/40 text-indigo-300 px-1.5 py-0.5 rounded">{tag}</span>
                  ))}
                </div>
              </div>
            )}
            {img.analysis.materials && (
              <div>
                <p className="text-[10px] text-gray-500 mb-1">Materials</p>
                <div className="flex gap-1 flex-wrap">
                  {img.analysis.materials.map(m => (
                    <span key={m} className="text-[10px] bg-[#1f1f1f] text-gray-400 px-1.5 py-0.5 rounded border border-[#2a2a2a]">{m}</span>
                  ))}
                </div>
              </div>
            )}
            {img.analysis.furniture_suggestions && (
              <div>
                <p className="text-[10px] text-gray-500 mb-1">Suggestions</p>
                <ul className="text-[10px] text-gray-400 list-disc list-inside space-y-0.5">
                  {img.analysis.furniture_suggestions.slice(0, 4).map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}

        {img.analysis?.error && (
          <p className="text-xs text-red-400 mt-1">Analysis failed: {img.analysis.error}</p>
        )}
      </div>
    </div>
  )
}

// ── Walkthrough Tab ───────────────────────────────────────────────────────────
function WalkthroughTab({ room, onOpen }) {
  const { furniture3d, moodBoards } = useFloorStore()
  const pieces     = furniture3d[room.id] || []
  const moodBoard  = moodBoards[room.id]
  const wallColor  = moodBoard?.swatches?.find(s => s.type === 'paint')?.value    || null
  const floorColor = moodBoard?.swatches?.find(s => s.type === 'flooring')?.value || null

  return (
    <div className="flex flex-col gap-4">
      {/* Preview swatches */}
      {(wallColor || floorColor) && (
        <div className="flex gap-2">
          {wallColor && (
            <div className="flex-1 rounded-lg h-8 border border-white/10" style={{ background: wallColor }}>
              <span className="text-[9px] text-white/50 p-1 block">Wall</span>
            </div>
          )}
          {floorColor && (
            <div className="flex-1 rounded-lg h-8 border border-white/10" style={{ background: floorColor }}>
              <span className="text-[9px] text-white/50 p-1 block">Floor</span>
            </div>
          )}
        </div>
      )}

      <div className="text-xs text-gray-500 leading-relaxed">
        Walk through <span className="text-white">{room.label}</span> in first-person 3D.
        Place and arrange furniture, see your mood board colors applied to the walls and floor,
        and export a screenshot.
      </div>

      {pieces.length > 0 && (
        <p className="text-xs text-gray-600">
          {pieces.length} furniture piece{pieces.length !== 1 ? 's' : ''} placed
        </p>
      )}

      <button
        onClick={onOpen}
        className="w-full py-3 bg-indigo-700 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
      >
        <Footprints size={15} />
        Enter Walkthrough
      </button>

      <div className="text-[10px] text-gray-600 leading-relaxed">
        <p className="mb-1 font-medium text-gray-500">Controls:</p>
        <ul className="list-disc list-inside space-y-0.5 text-gray-700">
          <li>Double-click canvas to enter walk mode</li>
          <li>WASD or arrow keys to move</li>
          <li>Mouse to look around</li>
          <li>ESC to exit walk mode</li>
          <li>Click furniture to select · click palette to place</li>
        </ul>
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="flex justify-between items-baseline">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs text-gray-200 capitalize">{value}</span>
    </div>
  )
}

async function readFileAsDataUrl(file) {
  return new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = e => resolve(e.target.result)
    reader.readAsDataURL(file)
  })
}
