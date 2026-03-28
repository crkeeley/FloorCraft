import { useState } from 'react'
import { useFloorStore } from '../../store/useFloorStore'
import { generateRoomConcepts } from '../../lib/replicateApi'
import { Loader2, Sparkles, Pin, PinOff, Trash2, ExternalLink } from 'lucide-react'

export default function RenderedConcepts({ roomId, room }) {
  const { renderedConcepts, addRenderedConcept, togglePinConcept, removeRenderedConcept,
          inspirationImages, designBriefs } = useFloorStore()
  const concepts = renderedConcepts[roomId] || []
  const images = inspirationImages[roomId] || []
  const brief = designBriefs[roomId]
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)

  const handleGenerate = async () => {
    setGenerating(true)
    setError(null)
    try {
      const results = await generateRoomConcepts(room, images, brief?.text)
      results.forEach(r => addRenderedConcept(roomId, r))
    } catch (err) {
      setError(err.message)
    } finally {
      setGenerating(false)
    }
  }

  const pinned = concepts.filter(c => c.pinned)
  const unpinned = concepts.filter(c => !c.pinned)

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[10px] text-gray-600 leading-tight">
        Generates 3–5 concept images via Replicate (Stable Diffusion) based on your inspiration images and design brief.
        Requires <code className="bg-[#1a1a1a] px-1 rounded">VITE_REPLICATE_API_KEY</code> in .env.
      </p>

      <button
        onClick={handleGenerate}
        disabled={generating}
        className="w-full py-2 bg-violet-900/40 hover:bg-violet-800/60 text-violet-300 text-xs rounded flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
      >
        {generating
          ? <><Loader2 size={12} className="animate-spin" /> Generating concepts (30–60s)…</>
          : <><Sparkles size={12} /> {concepts.length ? 'Generate More Concepts' : 'Generate Room Concepts'}</>}
      </button>

      {error && (
        <p className="text-xs text-red-400 bg-red-950/30 border border-red-900/50 rounded p-2">{error}</p>
      )}

      {pinned.length > 0 && (
        <div>
          <p className="text-[10px] text-gray-500 uppercase tracking-wide mb-1.5">Pinned</p>
          <div className="flex flex-col gap-2">
            {pinned.map(c => <ConceptCard key={c.id} concept={c} roomId={roomId} />)}
          </div>
        </div>
      )}

      {unpinned.length > 0 && (
        <div>
          {pinned.length > 0 && <p className="text-[10px] text-gray-500 uppercase tracking-wide mb-1.5 mt-2">All Concepts</p>}
          <div className="flex flex-col gap-2">
            {unpinned.map(c => <ConceptCard key={c.id} concept={c} roomId={roomId} />)}
          </div>
        </div>
      )}

      {concepts.length === 0 && !generating && (
        <p className="text-xs text-gray-700 italic text-center py-4">
          No concepts generated yet.
        </p>
      )}
    </div>
  )
}

function ConceptCard({ concept, roomId }) {
  const { togglePinConcept, removeRenderedConcept } = useFloorStore()

  return (
    <div className="border border-[#2a2a2a] rounded-lg overflow-hidden group">
      <div className="relative">
        <img
          src={concept.imageUrl}
          alt={concept.prompt}
          className="w-full h-40 object-cover"
        />
        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => togglePinConcept(roomId, concept.id)}
            className={`p-1 rounded ${concept.pinned ? 'bg-violet-700' : 'bg-black/60 hover:bg-violet-900/80'}`}
            title={concept.pinned ? 'Unpin' : 'Pin this concept'}
          >
            {concept.pinned ? <PinOff size={12} className="text-white" /> : <Pin size={12} className="text-white" />}
          </button>
          <a href={concept.imageUrl} target="_blank" rel="noopener noreferrer"
            className="p-1 bg-black/60 hover:bg-[#333] rounded">
            <ExternalLink size={12} className="text-white" />
          </a>
          <button
            onClick={() => removeRenderedConcept(roomId, concept.id)}
            className="p-1 bg-black/60 hover:bg-red-900/80 rounded"
          >
            <Trash2 size={12} className="text-red-400" />
          </button>
        </div>
        {concept.pinned && (
          <div className="absolute top-1 left-1 bg-violet-700 rounded px-1.5 py-0.5">
            <span className="text-[9px] text-white font-medium">Pinned</span>
          </div>
        )}
      </div>
      {concept.prompt && (
        <div className="px-2 py-1.5">
          <p className="text-[9px] text-gray-600 leading-tight line-clamp-2">{concept.prompt}</p>
        </div>
      )}
    </div>
  )
}
