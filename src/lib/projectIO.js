/**
 * Full project export / import as .floorcraft.json
 * Includes all Phase 1, 2, and 3 data.
 */

import { useFloorStore } from '../store/useFloorStore'

const CURRENT_VERSION = 3

export function exportProject() {
  const s = useFloorStore.getState()
  const payload = {
    _version: CURRENT_VERSION,
    _exportedAt: new Date().toISOString(),
    projectName: s.projectName,
    // floor plan
    walls: s.walls,
    doors: s.doors,
    windows: s.windows,
    rooms: s.rooms,
    labels: s.labels,
    // sun
    compassOrientation: s.compassOrientation,
    geoLocation: s.geoLocation
      ? { lat: s.geoLocation.lat, lon: s.geoLocation.lon, label: s.geoLocation.label }
      : null,
    // phase 2 room data
    moodBoards: s.moodBoards,
    budgets: s.budgets,
    designBriefs: s.designBriefs,
    // note: inspirationImages are base64 dataURLs — included but can be large
    inspirationImages: s.inspirationImages,
    // rendered concepts: only include URL-based ones (not base64 blobs)
    renderedConcepts: s.renderedConcepts,
    // 3D furniture positions
    furniture3d: s.furniture3d,
  }

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${s.projectName.replace(/\s+/g, '-').toLowerCase()}.floorcraft.json`
  a.click()
  URL.revokeObjectURL(url)
}

export function importProject(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result)
        if (!data.walls && !data.rooms) {
          reject(new Error('Invalid project file — missing floor plan data.'))
          return
        }
        const { loadImportedProject } = useFloorStore.getState()
        loadImportedProject(data)
        resolve(data.projectName || 'Imported Project')
      } catch (err) {
        reject(new Error(`Could not parse file: ${err.message}`))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsText(file)
  })
}
