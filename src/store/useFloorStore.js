import { create } from 'zustand'
import { nanoid } from 'nanoid'

// ── helpers ──────────────────────────────────────────────────────────────────
const GRID = 20 // pixels per foot at 1x zoom
const snap = (v, g) => Math.round(v / g) * g

// ── initial state ─────────────────────────────────────────────────────────────
const defaultState = {
  // project meta
  projectName: 'Untitled Project',

  // canvas tool  ('select' | 'wall' | 'door' | 'window' | 'label' | 'room')
  activeTool: 'select',

  // grid
  gridSize: GRID,
  showGrid: true,

  // canvas scale / offset
  stageScale: 1,
  stagePos: { x: 0, y: 0 },

  // elements
  walls: [],     // { id, x1,y1,x2,y2, thickness }
  doors: [],     // { id, wallId, x,y, width, angle, swing }
  windows: [],   // { id, wallId, x,y, width }
  rooms: [],     // { id, label, type, points[], color, sqft }
  labels: [],    // { id, x,y, text }

  // selected element
  selectedId: null,
  selectedType: null, // 'wall'|'door'|'window'|'room'|'label'

  // undo / redo stacks
  history: [],
  future: [],

  // drawing in-progress
  drawingWall: null, // { x1,y1,x2,y2 }
  drawingRoom: null, // { x1,y1,x2,y2 }

  // view mode
  viewMode: '2d', // '2d' | '3d'
  activeRoomId: null,

  // room card modal
  roomCardOpen: false,

  // conflicts
  conflicts: [], // { id, type:'warn'|'error', message, elementId }

  // inspiration images keyed by roomId
  inspirationImages: {}, // { [roomId]: [{id,dataUrl,tags,analysis}] }

  // ── Phase 2 state ──────────────────────────────────────────────────────────

  // sun simulation
  compassOrientation: 'north', // which direction the front faces: 'north'|'south'|'east'|'west'
  showSunOverlay: false,
  sunTimeOfDay: 'morning', // 'morning'|'midday'|'afternoon'|'evening'
  // geolocation (Phase 3)
  geoLocation: null,        // { lat, lon, label } or null → falls back to hemisphere math
  geoLocating: false,

  // mood board: keyed by roomId
  moodBoards: {}, // { [roomId]: { swatches:[{id,type,value,label}], cohesionScore, cohesionSuggestions, analyzing } }

  // budget: keyed by roomId
  budgets: {}, // { [roomId]: { flooringType, laborMode, estimates } }

  // design briefs: keyed by roomId
  designBriefs: {}, // { [roomId]: { text, generating } }

  // rendered concepts: keyed by roomId
  renderedConcepts: {}, // { [roomId]: [{id,imageUrl,prompt,pinned}] }

  // 3D furniture: keyed by roomId
  furniture3d: {}, // { [roomId]: [{id, type, x, y, z, rotY}] }
}

// ── nanoid shim ───────────────────────────────────────────────────────────────
let _uid = 0
const uid = typeof nanoid === 'function' ? nanoid : () => `id_${++_uid}`

// ── store ─────────────────────────────────────────────────────────────────────
export const useFloorStore = create((set, get) => ({
  ...defaultState,

  // ── project ────────────────────────────────────────────────────────────────
  setProjectName: (name) => set({ projectName: name }),

  // ── tool ───────────────────────────────────────────────────────────────────
  setActiveTool: (tool) => set({ activeTool: tool, selectedId: null, selectedType: null }),

  // ── grid / scale ───────────────────────────────────────────────────────────
  setGridSize: (g) => set({ gridSize: g }),
  setStageScale: (s) => set({ stageScale: s }),
  setStagePos: (p) => set({ stagePos: p }),

  // ── history helpers ────────────────────────────────────────────────────────
  _snapshot: () => {
    const { walls, doors, windows, rooms, labels } = get()
    return { walls: [...walls], doors: [...doors], windows: [...windows], rooms: [...rooms], labels: [...labels] }
  },
  _pushHistory: () => {
    const snap = get()._snapshot()
    set(s => ({ history: [...s.history.slice(-49), snap], future: [] }))
  },

  undo: () => {
    const { history, future } = get()
    if (!history.length) return
    const prev = history[history.length - 1]
    const current = get()._snapshot()
    set({ ...prev, history: history.slice(0, -1), future: [current, ...future] })
    get().runConflictCheck()
  },

  redo: () => {
    const { history, future } = get()
    if (!future.length) return
    const next = future[0]
    const current = get()._snapshot()
    set({ ...next, history: [...history, current], future: future.slice(1) })
    get().runConflictCheck()
  },

  // ── selection ──────────────────────────────────────────────────────────────
  select: (id, type) => set({ selectedId: id, selectedType: type }),
  deselect: () => set({ selectedId: null, selectedType: null }),

  // ── walls ──────────────────────────────────────────────────────────────────
  startWall: (x, y) => {
    const g = get().gridSize
    set({ drawingWall: { x1: snap(x, g), y1: snap(y, g), x2: snap(x, g), y2: snap(y, g) } })
  },
  updateWall: (x, y) => {
    const g = get().gridSize
    set(s => s.drawingWall ? { drawingWall: { ...s.drawingWall, x2: snap(x, g), y2: snap(y, g) } } : {})
  },
  finishWall: () => {
    const { drawingWall } = get()
    if (!drawingWall) return
    const { x1, y1, x2, y2 } = drawingWall
    if (Math.abs(x2 - x1) < 5 && Math.abs(y2 - y1) < 5) { set({ drawingWall: null }); return }
    get()._pushHistory()
    set(s => ({ walls: [...s.walls, { id: uid(), x1, y1, x2, y2, thickness: 8 }], drawingWall: null }))
    get().runConflictCheck()
  },
  cancelWall: () => set({ drawingWall: null }),

  // ── room rect drawing ──────────────────────────────────────────────────────
  startRoom: (x, y) => {
    const g = get().gridSize
    set({ drawingRoom: { x1: snap(x, g), y1: snap(y, g), x2: snap(x, g), y2: snap(y, g) } })
  },
  updateRoom_draw: (x, y) => {
    const g = get().gridSize
    set(s => s.drawingRoom ? { drawingRoom: { ...s.drawingRoom, x2: snap(x, g), y2: snap(y, g) } } : {})
  },
  finishRoom: (labelOverride) => {
    const { drawingRoom, gridSize } = get()
    if (!drawingRoom) return
    const { x1, y1, x2, y2 } = drawingRoom
    if (Math.abs(x2 - x1) < 20 && Math.abs(y2 - y1) < 20) { set({ drawingRoom: null }); return }
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2)
    const minY = Math.min(y1, y2), maxY = Math.max(y1, y2)
    const points = [minX, minY, maxX, minY, maxX, maxY, minX, maxY]
    get()._pushHistory()
    const sqft = calcPolygonSqft(points, gridSize)
    const newRoom = { id: uid(), label: labelOverride || 'Room', type: 'room', points, color: roomColor('room'), sqft }
    set(s => ({ rooms: [...s.rooms, newRoom], drawingRoom: null }))
    get().runConflictCheck()
    return newRoom.id
  },
  cancelRoom: () => set({ drawingRoom: null }),

  moveWall: (id, dx, dy) => {
    get()._pushHistory()
    set(s => ({
      walls: s.walls.map(w => w.id === id
        ? { ...w, x1: w.x1 + dx, y1: w.y1 + dy, x2: w.x2 + dx, y2: w.y2 + dy }
        : w)
    }))
    get().runConflictCheck()
  },

  deleteSelected: () => {
    const { selectedId, selectedType } = get()
    if (!selectedId) return
    get()._pushHistory()
    set(s => ({
      walls: selectedType === 'wall' ? s.walls.filter(w => w.id !== selectedId) : s.walls,
      doors: selectedType === 'door' ? s.doors.filter(d => d.id !== selectedId) : s.doors,
      windows: selectedType === 'window' ? s.windows.filter(w => w.id !== selectedId) : s.windows,
      rooms: selectedType === 'room' ? s.rooms.filter(r => r.id !== selectedId) : s.rooms,
      labels: selectedType === 'label' ? s.labels.filter(l => l.id !== selectedId) : s.labels,
      selectedId: null,
      selectedType: null,
    }))
    get().runConflictCheck()
  },

  // ── doors ──────────────────────────────────────────────────────────────────
  addDoor: (x, y) => {
    const g = get().gridSize
    get()._pushHistory()
    set(s => ({ doors: [...s.doors, { id: uid(), x: snap(x, g), y: snap(y, g), width: g * 2, angle: 0, swing: 90 }] }))
  },

  // ── windows ────────────────────────────────────────────────────────────────
  addWindow: (x, y) => {
    const g = get().gridSize
    get()._pushHistory()
    set(s => ({ windows: [...s.windows, { id: uid(), x: snap(x, g), y: snap(y, g), width: g * 2 }] }))
  },

  // ── rooms ──────────────────────────────────────────────────────────────────
  addRoom: (points, label = 'Room', type = 'room') => {
    get()._pushHistory()
    const sqft = calcPolygonSqft(points, get().gridSize)
    const newRoom = { id: uid(), label, type, points, color: roomColor(type), sqft }
    set(s => ({ rooms: [...s.rooms, newRoom] }))
    get().runConflictCheck()
    return newRoom.id
  },
  updateRoom: (id, patch) => {
    set(s => ({ rooms: s.rooms.map(r => r.id === id ? { ...r, ...patch } : r) }))
  },
  deleteRoom: (id) => {
    get()._pushHistory()
    set(s => ({ rooms: s.rooms.filter(r => r.id !== id) }))
  },

  // ── labels ─────────────────────────────────────────────────────────────────
  addLabel: (x, y, text = 'Label') => {
    const g = get().gridSize
    get()._pushHistory()
    set(s => ({ labels: [...s.labels, { id: uid(), x: snap(x, g), y: snap(y, g), text }] }))
  },
  updateLabel: (id, patch) => set(s => ({ labels: s.labels.map(l => l.id === id ? { ...l, ...patch } : l) })),

  // ── view mode ──────────────────────────────────────────────────────────────
  setViewMode: (mode) => set({ viewMode: mode }),
  setActiveRoom: (id) => set({ activeRoomId: id, roomCardOpen: !!id }),
  closeRoomCard: () => set({ roomCardOpen: false, activeRoomId: null }),

  // ── load template ──────────────────────────────────────────────────────────
  loadTemplate: (template) => {
    get()._pushHistory()
    set({
      walls: template.walls.map(w => ({ ...w, id: uid() })),
      doors: template.doors.map(d => ({ ...d, id: uid() })),
      windows: template.windows.map(w => ({ ...w, id: uid() })),
      rooms: template.rooms.map(r => ({ ...r, id: uid() })),
      labels: [],
    })
    get().runConflictCheck()
  },

  // ── conflict detection ─────────────────────────────────────────────────────
  runConflictCheck: () => {
    const { walls, rooms } = get()
    const conflicts = []
    rooms.forEach(room => {
      const bbox = polygonBBox(room.points)
      const minDim = Math.min(bbox.w, bbox.h)
      if (minDim < 60) {
        conflicts.push({ id: uid(), type: 'warn', message: `Room "${room.label}" may be too narrow (< 3 ft minimum).`, elementId: room.id, x: bbox.cx, y: bbox.cy })
      }
    })
    walls.forEach(w => {
      const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1)
      if (len < 10 && len > 0) {
        conflicts.push({ id: uid(), type: 'warn', message: 'Wall segment is very short — check alignment.', elementId: w.id, x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 })
      }
    })
    set({ conflicts })
  },

  // ── inspiration images ─────────────────────────────────────────────────────
  addInspirationImage: (roomId, imageData) => {
    set(s => ({
      inspirationImages: { ...s.inspirationImages, [roomId]: [...(s.inspirationImages[roomId] || []), { id: uid(), ...imageData }] }
    }))
  },
  updateInspirationImage: (roomId, imageId, patch) => {
    set(s => ({
      inspirationImages: { ...s.inspirationImages, [roomId]: (s.inspirationImages[roomId] || []).map(img => img.id === imageId ? { ...img, ...patch } : img) }
    }))
  },
  removeInspirationImage: (roomId, imageId) => {
    set(s => ({
      inspirationImages: { ...s.inspirationImages, [roomId]: (s.inspirationImages[roomId] || []).filter(img => img.id !== imageId) }
    }))
  },

  // ── Phase 2: sun simulation ────────────────────────────────────────────────
  setCompassOrientation: (dir) => set({ compassOrientation: dir }),
  toggleSunOverlay: () => set(s => ({ showSunOverlay: !s.showSunOverlay })),
  setSunTimeOfDay: (t) => set({ sunTimeOfDay: t }),
  setGeoLocation: (loc) => set({ geoLocation: loc, geoLocating: false }),
  setGeoLocating: (v) => set({ geoLocating: v }),

  // ── Phase 2: mood board ────────────────────────────────────────────────────
  addSwatch: (roomId, swatch) => {
    set(s => {
      const board = s.moodBoards[roomId] || { swatches: [], cohesionScore: null, cohesionSuggestions: [], analyzing: false }
      return { moodBoards: { ...s.moodBoards, [roomId]: { ...board, swatches: [...board.swatches, { id: uid(), ...swatch }] } } }
    })
  },
  removeSwatch: (roomId, swatchId) => {
    set(s => {
      const board = s.moodBoards[roomId] || { swatches: [] }
      return { moodBoards: { ...s.moodBoards, [roomId]: { ...board, swatches: board.swatches.filter(sw => sw.id !== swatchId) } } }
    })
  },
  setMoodBoardAnalyzing: (roomId, analyzing) => {
    set(s => {
      const board = s.moodBoards[roomId] || { swatches: [] }
      return { moodBoards: { ...s.moodBoards, [roomId]: { ...board, analyzing } } }
    })
  },
  setMoodBoardResult: (roomId, score, suggestions) => {
    set(s => {
      const board = s.moodBoards[roomId] || { swatches: [] }
      return { moodBoards: { ...s.moodBoards, [roomId]: { ...board, cohesionScore: score, cohesionSuggestions: suggestions, analyzing: false } } }
    })
  },

  // ── Phase 2: budget ────────────────────────────────────────────────────────
  setBudgetConfig: (roomId, config) => {
    set(s => ({ budgets: { ...s.budgets, [roomId]: { ...(s.budgets[roomId] || {}), ...config } } }))
  },

  // ── Phase 2: design brief ──────────────────────────────────────────────────
  setDesignBrief: (roomId, text) => {
    set(s => ({ designBriefs: { ...s.designBriefs, [roomId]: { text, generating: false } } }))
  },
  setDesignBriefGenerating: (roomId, generating) => {
    set(s => ({ designBriefs: { ...s.designBriefs, [roomId]: { ...(s.designBriefs[roomId] || {}), generating } } }))
  },

  // ── Phase 2: rendered concepts ─────────────────────────────────────────────
  addRenderedConcept: (roomId, concept) => {
    set(s => ({
      renderedConcepts: { ...s.renderedConcepts, [roomId]: [...(s.renderedConcepts[roomId] || []), { id: uid(), pinned: false, ...concept }] }
    }))
  },
  togglePinConcept: (roomId, conceptId) => {
    set(s => ({
      renderedConcepts: { ...s.renderedConcepts, [roomId]: (s.renderedConcepts[roomId] || []).map(c => c.id === conceptId ? { ...c, pinned: !c.pinned } : c) }
    }))
  },
  removeRenderedConcept: (roomId, conceptId) => {
    set(s => ({
      renderedConcepts: { ...s.renderedConcepts, [roomId]: (s.renderedConcepts[roomId] || []).filter(c => c.id !== conceptId) }
    }))
  },

  // ── Phase 2: 3D furniture ──────────────────────────────────────────────────
  addFurniture: (roomId, piece) => {
    set(s => ({
      furniture3d: { ...s.furniture3d, [roomId]: [...(s.furniture3d[roomId] || []), { id: uid(), ...piece }] }
    }))
  },
  updateFurniture: (roomId, pieceId, patch) => {
    set(s => ({
      furniture3d: { ...s.furniture3d, [roomId]: (s.furniture3d[roomId] || []).map(p => p.id === pieceId ? { ...p, ...patch } : p) }
    }))
  },
  removeFurniture: (roomId, pieceId) => {
    set(s => ({
      furniture3d: { ...s.furniture3d, [roomId]: (s.furniture3d[roomId] || []).filter(p => p.id !== pieceId) }
    }))
  },

  // ── reset ──────────────────────────────────────────────────────────────────
  resetProject: () => set({ ...defaultState }),

  // ── Phase 3: import full project ───────────────────────────────────────────
  loadImportedProject: (data) => {
    set({
      ...defaultState,
      projectName:        data.projectName        || 'Imported Project',
      walls:              data.walls              || [],
      doors:              data.doors              || [],
      windows:            data.windows            || [],
      rooms:              data.rooms              || [],
      labels:             data.labels             || [],
      compassOrientation: data.compassOrientation || 'north',
      moodBoards:         data.moodBoards         || {},
      budgets:            data.budgets            || {},
      designBriefs:       data.designBriefs       || {},
      inspirationImages:  data.inspirationImages  || {},
      renderedConcepts:   data.renderedConcepts   || {},
      furniture3d:        data.furniture3d        || {},
      geoLocation:        data.geoLocation        || null,
    })
    get().runConflictCheck()
  },
}))

// ── pure helpers ──────────────────────────────────────────────────────────────
function calcPolygonSqft(points, gridSize) {
  if (!points || points.length < 6) return 0
  let area = 0
  const n = points.length / 2
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    area += points[i * 2] * points[j * 2 + 1]
    area -= points[j * 2] * points[i * 2 + 1]
  }
  area = Math.abs(area) / 2
  return Math.round(area / (gridSize * gridSize))
}

function polygonBBox(points) {
  if (!points || points.length < 2) return { x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0 }
  const xs = [], ys = []
  for (let i = 0; i < points.length; i += 2) { xs.push(points[i]); ys.push(points[i + 1]) }
  const minX = Math.min(...xs), maxX = Math.max(...xs)
  const minY = Math.min(...ys), maxY = Math.max(...ys)
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 }
}

export function roomColor(type) {
  const map = {
    bedroom:      '#1a3868',   // deep sky blue
    kitchen:      '#4a2c10',   // warm mahogany
    bathroom:     '#0d3838',   // dark teal
    'living room':'#183828',   // forest green
    dining:       '#3a1845',   // plum
    office:       '#2a2a10',   // warm olive
    hallway:      '#2a2218',   // warm charcoal
    garage:       '#1a1a1a',   // near-black
    room:         '#1e2840',   // slate blue
  }
  return map[type?.toLowerCase()] || '#1e2840'
}

// ── sun simulation math ────────────────────────────────────────────────────────
// Returns {morning, midday, afternoon, evening} zone data per compass direction.
// orientation = which direction the front of the house faces.
// Northern hemisphere: sun rises in east, arcs south, sets in west.
/**
 * Calculate sun exposure zones for all rooms.
 * When geoLocation is provided, uses real NOAA solar position math.
 * Otherwise falls back to simple northern-hemisphere compass approximation.
 */
export function calcSunZones(rooms, compassOrientation, gridSize, geoLocation = null) {
  const dirToAngleDeg = { north: 0, east: 90, south: 180, west: 270 }
  const frontAngle = dirToAngleDeg[compassOrientation] ?? 0

  // Build sun positions: either from real solar math or hemisphere fallback
  let sunPositions
  if (geoLocation) {
    const { sunAzimuthsByPeriod, exposureIntensity: _ei } = geoLocation._solar || {}
    // _solar is pre-computed and attached to geoLocation by SunControls
    sunPositions = geoLocation._solar?.periods || _fallbackSunPositions()
  } else {
    sunPositions = _fallbackSunPositions()
  }

  return rooms.map(room => {
    const xs = room.points.filter((_, i) => i % 2 === 0)
    const ys = room.points.filter((_, i) => i % 2 !== 0)
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2

    const exposure = {}
    Object.entries(sunPositions).forEach(([period, sun]) => {
      let intensity
      if (sun.altitude !== undefined) {
        // Real solar math path
        if (sun.altitude <= 0) {
          intensity = 'none'
        } else {
          const diff = Math.abs(((sun.azimuth - frontAngle + 540) % 360) - 180)
          intensity = diff <= 60 ? 'direct' : diff <= 110 ? 'partial' : 'indirect'
        }
      } else {
        // Fallback path
        const relAngle = (sun.azimuth - frontAngle + 360) % 360
        intensity = relAngle < 90 || relAngle > 270 ? 'direct' : relAngle < 180 ? 'partial' : 'indirect'
      }
      exposure[period] = { intensity, color: sun.color, label: sun.label, altitude: sun.altitude }
    })

    const directPeriods = Object.entries(exposure)
      .filter(([, v]) => v.intensity === 'direct')
      .map(([k]) => k)
    const summary = directPeriods.length
      ? `Direct light: ${directPeriods.join(', ')}`
      : 'Mostly indirect / diffuse light'

    return { roomId: room.id, exposure, summary, cx, cy }
  })
}

function _fallbackSunPositions() {
  return {
    morning:   { azimuth: 90,  altitude: 30, label: 'Morning (East)',  color: 'rgba(255,200,80,0.18)' },
    midday:    { azimuth: 180, altitude: 65, label: 'Midday (South)',  color: 'rgba(255,240,120,0.20)' },
    afternoon: { azimuth: 240, altitude: 40, label: 'Afternoon (SW)',  color: 'rgba(255,160,60,0.18)' },
    evening:   { azimuth: 270, altitude: 10, label: 'Evening (West)',  color: 'rgba(255,100,40,0.15)' },
  }
}
