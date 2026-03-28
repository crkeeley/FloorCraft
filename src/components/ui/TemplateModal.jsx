import { TEMPLATES } from '../../data/templates'
import { useFloorStore } from '../../store/useFloorStore'
import { X } from 'lucide-react'

export default function TemplateModal({ onClose }) {
  const { loadTemplate } = useFloorStore()

  const handleLoad = (template) => {
    loadTemplate(template)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-6 w-[560px] max-h-[80vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Room Templates</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <p className="text-sm text-gray-400 mb-4">
          Pick a starter layout. You can modify anything after loading.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {TEMPLATES.map(t => (
            <button
              key={t.id}
              onClick={() => handleLoad(t)}
              className="
                flex flex-col items-start gap-2 p-4 rounded-lg
                bg-[#111] border border-[#2a2a2a]
                hover:border-indigo-500 hover:bg-indigo-900/10
                transition-all text-left
              "
            >
              <span className="text-3xl">{t.thumbnail}</span>
              <div>
                <div className="font-medium text-sm text-white">{t.name}</div>
                <div className="text-xs text-gray-500 mt-0.5">{t.description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
