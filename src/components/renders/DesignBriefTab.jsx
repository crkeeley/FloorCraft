import { useFloorStore } from '../../store/useFloorStore'
import { generateDesignBrief } from '../../lib/claudeApi'
import { Loader2, Sparkles, RefreshCw } from 'lucide-react'

export default function DesignBriefTab({ roomId, room }) {
  const { designBriefs, setDesignBrief, setDesignBriefGenerating, inspirationImages } = useFloorStore()
  const brief = designBriefs[roomId] || { text: null, generating: false }
  const images = inspirationImages[roomId] || []
  const analyses = images.map(img => img.analysis).filter(Boolean)

  const handleGenerate = async () => {
    setDesignBriefGenerating(roomId, true)
    try {
      const text = await generateDesignBrief(room, analyses)
      setDesignBrief(roomId, text)
    } catch (err) {
      setDesignBrief(roomId, `Error generating brief: ${err.message}`)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {!brief.text && !brief.generating && (
        <p className="text-xs text-gray-600 italic">
          {analyses.length === 0
            ? 'Add inspiration images and analyze them first — Claude will use the extracted style tags and materials to write a personalized design brief.'
            : `${analyses.length} image${analyses.length > 1 ? 's' : ''} analyzed. Ready to generate your design brief.`}
        </p>
      )}

      <button
        onClick={handleGenerate}
        disabled={brief.generating}
        className="w-full py-2 bg-indigo-900/40 hover:bg-indigo-800/60 text-indigo-300 text-xs rounded flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
      >
        {brief.generating
          ? <><Loader2 size={12} className="animate-spin" /> Generating brief…</>
          : brief.text
            ? <><RefreshCw size={12} /> Regenerate Brief</>
            : <><Sparkles size={12} /> Generate Design Brief</>}
      </button>

      {brief.text && (
        <div className="bg-[#111] border border-[#2a2a2a] rounded-lg p-3">
          <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">{brief.text}</p>
        </div>
      )}
    </div>
  )
}
