// All coordinates are in pixels. 1 grid unit = 20px = 1 ft.
// Templates are centered around origin ~(100, 100) so they load nicely on canvas.

const G = 20 // 1 foot in pixels

const rect = (x, y, w, h, thickness = 8) => [
  { x1: x,     y1: y,     x2: x + w, y2: y,     thickness },
  { x1: x + w, y1: y,     x2: x + w, y2: y + h, thickness },
  { x1: x + w, y1: y + h, x2: x,     y2: y + h, thickness },
  { x1: x,     y1: y + h, x2: x,     y2: y,     thickness },
]

const roomPoly = (x, y, w, h, label, type) => ({
  label,
  type,
  points: [x, y, x + w, y, x + w, y + h, x, y + h],
})

export const TEMPLATES = [
  // ── Studio / Open Concept ─────────────────────────────────────────────────
  {
    id: 'studio',
    name: 'Studio / Open Concept',
    thumbnail: '🏠',
    description: '500 sq ft open-plan studio with bathroom',
    walls: [
      // Outer shell 25×20 ft
      ...rect(60, 60, 25 * G, 20 * G),
      // Bathroom divider (5×8 ft in bottom-right corner)
      { x1: 60 + 20 * G, y1: 60 + 12 * G, x2: 60 + 25 * G, y2: 60 + 12 * G, thickness: 8 },
      { x1: 60 + 20 * G, y1: 60 + 12 * G, x2: 60 + 20 * G, y2: 60 + 20 * G, thickness: 8 },
    ],
    doors: [
      // Front door
      { x: 60 + 12 * G, y: 60, width: 3 * G, angle: 0, swing: 90 },
      // Bathroom door
      { x: 60 + 20 * G, y: 60 + 14 * G, width: 2 * G, angle: 0, swing: 90 },
    ],
    windows: [
      { x: 60 + 3 * G, y: 60, width: 3 * G },
      { x: 60 + 18 * G, y: 60, width: 3 * G },
      { x: 60, y: 60 + 5 * G, width: 3 * G },
    ],
    rooms: [
      roomPoly(60, 60, 20 * G, 20 * G, 'Living / Bedroom', 'living room'),
      roomPoly(60 + 20 * G, 60 + 12 * G, 5 * G, 8 * G, 'Bathroom', 'bathroom'),
    ],
  },

  // ── 1 Bed / 1 Bath ────────────────────────────────────────────────────────
  {
    id: '1br1ba',
    name: '1 Bed / 1 Bath',
    thumbnail: '🛏️',
    description: '650 sq ft one-bedroom apartment',
    walls: [
      // Outer 30×22 ft
      ...rect(60, 60, 30 * G, 22 * G),
      // Bedroom divider (right half, top 12 ft)
      { x1: 60 + 18 * G, y1: 60, x2: 60 + 18 * G, y2: 60 + 14 * G, thickness: 8 },
      // Bathroom divider (bottom-right 8×8)
      { x1: 60 + 22 * G, y1: 60 + 14 * G, x2: 60 + 30 * G, y2: 60 + 14 * G, thickness: 8 },
      { x1: 60 + 22 * G, y1: 60 + 14 * G, x2: 60 + 22 * G, y2: 60 + 22 * G, thickness: 8 },
    ],
    doors: [
      { x: 60 + 12 * G, y: 60 + 22 * G, width: 3 * G, angle: 180, swing: 90 },
      { x: 60 + 18 * G, y: 60 + 5 * G, width: 2.5 * G, angle: 0, swing: 90 },
      { x: 60 + 22 * G, y: 60 + 16 * G, width: 2 * G, angle: 0, swing: 90 },
    ],
    windows: [
      { x: 60 + 3 * G, y: 60, width: 4 * G },
      { x: 60 + 20 * G, y: 60, width: 3 * G },
      { x: 60, y: 60 + 8 * G, width: 3 * G },
    ],
    rooms: [
      roomPoly(60, 60, 18 * G, 22 * G, 'Living / Kitchen', 'living room'),
      roomPoly(60 + 18 * G, 60, 12 * G, 14 * G, 'Bedroom', 'bedroom'),
      roomPoly(60 + 22 * G, 60 + 14 * G, 8 * G, 8 * G, 'Bathroom', 'bathroom'),
    ],
  },

  // ── 2 Bed / 2 Bath ────────────────────────────────────────────────────────
  {
    id: '2br2ba',
    name: '2 Bed / 2 Bath',
    thumbnail: '🏡',
    description: '1,050 sq ft two-bedroom apartment',
    walls: [
      // Outer 40×26 ft
      ...rect(60, 60, 40 * G, 26 * G),
      // Center hallway wall
      { x1: 60 + 20 * G, y1: 60, x2: 60 + 20 * G, y2: 60 + 16 * G, thickness: 8 },
      // Bedroom 1 (left)
      { x1: 60, y1: 60 + 16 * G, x2: 60 + 18 * G, y2: 60 + 16 * G, thickness: 8 },
      // Bath 1
      { x1: 60 + 12 * G, y1: 60 + 16 * G, x2: 60 + 12 * G, y2: 60 + 26 * G, thickness: 8 },
      // Bedroom 2 (right)
      { x1: 60 + 22 * G, y1: 60 + 16 * G, x2: 60 + 40 * G, y2: 60 + 16 * G, thickness: 8 },
      // Bath 2
      { x1: 60 + 28 * G, y1: 60 + 16 * G, x2: 60 + 28 * G, y2: 60 + 26 * G, thickness: 8 },
    ],
    doors: [
      { x: 60 + 18 * G, y: 60 + 26 * G, width: 3 * G, angle: 180, swing: 90 },
      { x: 60 + 20 * G, y: 60 + 6 * G, width: 2.5 * G, angle: 0, swing: 90 },
      { x: 60 + 5 * G, y: 60 + 16 * G, width: 2.5 * G, angle: 90, swing: 90 },
      { x: 60 + 24 * G, y: 60 + 16 * G, width: 2.5 * G, angle: 90, swing: 90 },
      { x: 60 + 12 * G, y: 60 + 20 * G, width: 2 * G, angle: 0, swing: 90 },
      { x: 60 + 28 * G, y: 60 + 20 * G, width: 2 * G, angle: 0, swing: 90 },
    ],
    windows: [
      { x: 60 + 5 * G, y: 60, width: 4 * G },
      { x: 60 + 25 * G, y: 60, width: 4 * G },
      { x: 60, y: 60 + 8 * G, width: 3 * G },
      { x: 60 + 37 * G, y: 60 + 8 * G, width: 3 * G },
    ],
    rooms: [
      roomPoly(60, 60, 20 * G, 16 * G, 'Living Room', 'living room'),
      roomPoly(60 + 20 * G, 60, 20 * G, 16 * G, 'Kitchen / Dining', 'kitchen'),
      roomPoly(60, 60 + 16 * G, 12 * G, 10 * G, 'Bedroom 1', 'bedroom'),
      roomPoly(60 + 12 * G, 60 + 16 * G, 10 * G, 10 * G, 'Bath 1', 'bathroom'),
      roomPoly(60 + 22 * G, 60 + 16 * G, 6 * G, 10 * G, 'Bedroom 2', 'bedroom'),
      roomPoly(60 + 28 * G, 60 + 16 * G, 12 * G, 10 * G, 'Bath 2', 'bathroom'),
    ],
  },

  // ── Ranch Single Floor ────────────────────────────────────────────────────
  {
    id: 'ranch',
    name: 'Ranch Style',
    thumbnail: '🏘️',
    description: '1,400 sq ft single-floor ranch home',
    walls: [
      // Outer 50×28 ft
      ...rect(60, 60, 50 * G, 28 * G),
      // Left wing: bedrooms top, baths right
      { x1: 60 + 18 * G, y1: 60, x2: 60 + 18 * G, y2: 60 + 15 * G, thickness: 8 },
      { x1: 60, y1: 60 + 15 * G, x2: 60 + 18 * G, y2: 60 + 15 * G, thickness: 8 },
      { x1: 60 + 9 * G, y1: 60, x2: 60 + 9 * G, y2: 60 + 15 * G, thickness: 8 },
      // Master bath
      { x1: 60 + 9 * G, y1: 60 + 8 * G, x2: 60 + 18 * G, y2: 60 + 8 * G, thickness: 8 },
      // Right side: living / kitchen / garage
      { x1: 60 + 32 * G, y1: 60, x2: 60 + 32 * G, y2: 60 + 28 * G, thickness: 8 },
      { x1: 60 + 18 * G, y1: 60 + 15 * G, x2: 60 + 32 * G, y2: 60 + 15 * G, thickness: 8 },
    ],
    doors: [
      { x: 60 + 22 * G, y: 60 + 28 * G, width: 3 * G, angle: 180, swing: 90 },
      { x: 60 + 3 * G, y: 60 + 15 * G, width: 2.5 * G, angle: 90, swing: 90 },
      { x: 60 + 12 * G, y: 60 + 15 * G, width: 2.5 * G, angle: 90, swing: 90 },
      { x: 60 + 18 * G, y: 60 + 10 * G, width: 2.5 * G, angle: 0, swing: 90 },
      { x: 60 + 26 * G, y: 60 + 15 * G, width: 2.5 * G, angle: 90, swing: 90 },
      { x: 60 + 32 * G, y: 60 + 10 * G, width: 2.5 * G, angle: 0, swing: 90 },
    ],
    windows: [
      { x: 60 + 2 * G, y: 60, width: 3 * G },
      { x: 60 + 12 * G, y: 60, width: 3 * G },
      { x: 60 + 22 * G, y: 60, width: 4 * G },
      { x: 60 + 38 * G, y: 60, width: 4 * G },
      { x: 60, y: 60 + 6 * G, width: 3 * G },
    ],
    rooms: [
      roomPoly(60, 60, 9 * G, 15 * G, 'Bedroom 1', 'bedroom'),
      roomPoly(60 + 9 * G, 60, 9 * G, 8 * G, 'Master Bedroom', 'bedroom'),
      roomPoly(60 + 9 * G, 60 + 8 * G, 9 * G, 7 * G, 'Master Bath', 'bathroom'),
      roomPoly(60, 60 + 15 * G, 18 * G, 13 * G, 'Bedroom 2 / Flex', 'bedroom'),
      roomPoly(60 + 18 * G, 60, 14 * G, 15 * G, 'Living Room', 'living room'),
      roomPoly(60 + 18 * G, 60 + 15 * G, 14 * G, 13 * G, 'Kitchen / Dining', 'kitchen'),
      roomPoly(60 + 32 * G, 60, 18 * G, 28 * G, 'Garage', 'garage'),
    ],
  },

  // ── Open Kitchen + Living Combo ───────────────────────────────────────────
  {
    id: 'open-kitchen',
    name: 'Open Kitchen + Living',
    thumbnail: '🍳',
    description: 'Modern open-concept great room with island',
    walls: [
      // Outer 35×22 ft
      ...rect(60, 60, 35 * G, 22 * G),
      // Half-wall / island indicator (decorative)
      { x1: 60 + 14 * G, y1: 60 + 10 * G, x2: 60 + 22 * G, y2: 60 + 10 * G, thickness: 4 },
      // Laundry / pantry corner
      { x1: 60 + 28 * G, y1: 60, x2: 60 + 28 * G, y2: 60 + 8 * G, thickness: 8 },
      { x1: 60 + 28 * G, y1: 60 + 8 * G, x2: 60 + 35 * G, y2: 60 + 8 * G, thickness: 8 },
    ],
    doors: [
      { x: 60 + 14 * G, y: 60 + 22 * G, width: 3 * G, angle: 180, swing: 90 },
      { x: 60 + 28 * G, y: 60 + 4 * G, width: 2 * G, angle: 0, swing: 90 },
    ],
    windows: [
      { x: 60 + 5 * G, y: 60, width: 5 * G },
      { x: 60 + 16 * G, y: 60, width: 6 * G },
      { x: 60, y: 60 + 8 * G, width: 3 * G },
      { x: 60 + 32 * G, y: 60 + 12 * G, width: 3 * G },
    ],
    rooms: [
      roomPoly(60, 60, 28 * G, 22 * G, 'Living / Kitchen', 'living room'),
      roomPoly(60 + 28 * G, 60, 7 * G, 8 * G, 'Pantry / Laundry', 'room'),
      roomPoly(60 + 28 * G, 60 + 8 * G, 7 * G, 14 * G, 'Dining / Entry', 'dining'),
    ],
  },
]
