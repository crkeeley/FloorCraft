/**
 * PDF Export for FloorCraft
 * Generates a multi-page PDF:
 *   Page 1:   Cover — project name, stats, budget summary
 *   Page 2:   Floor plan image (captured from canvas)
 *   Page 3+:  Per-room pages — overview, sun, mood board swatches, brief, budget
 */

import jsPDF from 'jspdf'

const PW = 210  // A4 width mm
const PH = 297  // A4 height mm
const M  = 14   // margin mm

// ── colour palette ────────────────────────────────────────────────────────────
const C = {
  bg:      [15,  15,  15],
  panel:   [26,  26,  26],
  border:  [42,  42,  42],
  white:   [229, 229, 229],
  muted:   [120, 120, 120],
  accent:  [99,  102, 241],
  amber:   [217, 119, 6],
  green:   [74,  222, 128],
  red:     [248, 113, 113],
}

function rgb(arr) { return { r: arr[0], g: arr[1], b: arr[2] } }

function setFill(doc, arr)   { doc.setFillColor(arr[0], arr[1], arr[2]) }
function setDraw(doc, arr)   { doc.setDrawColor(arr[0], arr[1], arr[2]) }
function setColor(doc, arr)  { doc.setTextColor(arr[0], arr[1], arr[2]) }

function drawPage(doc) {
  setFill(doc, C.bg)
  doc.rect(0, 0, PW, PH, 'F')
}

function sectionHeader(doc, text, y) {
  setColor(doc, C.muted)
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.text(text.toUpperCase(), M, y)
  setDraw(doc, C.border)
  doc.setLineWidth(0.2)
  doc.line(M, y + 1.5, PW - M, y + 1.5)
  return y + 6
}

function kv(doc, key, value, x, y, wide = false) {
  setColor(doc, C.muted)
  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'normal')
  doc.text(key, x, y)
  setColor(doc, C.white)
  doc.setFont('helvetica', 'bold')
  doc.text(String(value), x + (wide ? 50 : 35), y)
  return y + 5
}

function badge(doc, text, x, y, color = C.accent) {
  doc.setFontSize(6.5)
  doc.setFont('helvetica', 'bold')
  const w = doc.getTextWidth(text) + 4
  setFill(doc, color)
  doc.roundedRect(x, y - 3.5, w, 5, 1, 1, 'F')
  setColor(doc, [255, 255, 255])
  doc.text(text, x + 2, y)
  return x + w + 2
}

function fmt(n) {
  return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${Math.round(n)}`
}

// ── Budget mini-calc (mirrors BudgetEstimator) ────────────────────────────────
const FLOORING_PDF = {
  hardwood: { low: 8, high: 18 }, lvp: { low: 3, high: 8 }, tile: { low: 5, high: 15 },
  carpet: { low: 2, high: 7 }, concrete: { low: 6, high: 14 },
}
const LIGHTING_PDF  = {
  basic: { low: 200, high: 600 }, midrange: { low: 600, high: 1800 }, highend: { low: 1800, high: 5000 },
}
const CABINETRY_PDF = {
  stock: { low: 60, high: 120 }, semi: { low: 120, high: 250 }, custom: { low: 250, high: 600 },
}
const CTOPS_PDF     = {
  laminate: { low: 20, high: 50 }, quartz: { low: 50, high: 120 }, granite: { low: 40, high: 100 }, marble: { low: 60, high: 150 },
}
const LABOR_M       = { diy: 0, low: 0.4, mid: 0.65, high: 1.0 }

function roomBudget(room, cfg = {}) {
  const sqft = room.sqft || 0
  const lM   = LABOR_M[cfg.laborMode || 'mid'] || 0.65
  const fl   = FLOORING_PDF[cfg.flooringType || 'lvp']
  let low  = Math.round(fl.low  * sqft * (1 + lM))
  let high = Math.round(fl.high * sqft * (1 + lM))
  const perim = 4 * Math.sqrt(sqft)
  low  += Math.round(0.75 * perim * 9)
  high += Math.round(1.75 * perim * 9)
  const lt = LIGHTING_PDF[cfg.lightingTier || 'midrange']
  low += lt.low; high += lt.high
  if (['kitchen', 'bathroom'].includes(room.type?.toLowerCase())) {
    const linFt = cfg.cabinetLinFt || 10
    const cab   = CABINETRY_PDF[cfg.cabinetTier || 'semi']
    low  += Math.round(cab.low  * linFt * (1 + lM))
    high += Math.round(cab.high * linFt * (1 + lM))
    const ct = CTOPS_PDF[cfg.ctopType || 'quartz']
    low  += Math.round(ct.low  * linFt * 2 * (1 + lM * 0.5))
    high += Math.round(ct.high * linFt * 2 * (1 + lM * 0.5))
  }
  return { low, high }
}

// ── Main export function ──────────────────────────────────────────────────────
export async function exportToPDF(storeState, canvasDataUrl) {
  const { projectName, rooms, walls, moodBoards, budgets, designBriefs, inspirationImages } = storeState
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  doc.setFont('helvetica')

  // ── PAGE 1: Cover ──────────────────────────────────────────────────────────
  drawPage(doc)

  // Logo strip
  setFill(doc, C.accent)
  doc.rect(0, 0, PW, 18, 'F')
  setColor(doc, [255, 255, 255])
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text('FloorCraft', M, 11.5)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text('AI-Powered Interior Design', M + 38, 11.5)
  doc.setFontSize(7.5)
  setColor(doc, [200, 200, 255])
  doc.text(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), PW - M, 11.5, { align: 'right' })

  // Project name
  setColor(doc, C.white)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text(projectName, M, 38)

  // Stats row
  const totalSqft = rooms.reduce((s, r) => s + (r.sqft || 0), 0)
  const budgetRows = rooms.map(r => roomBudget(r, budgets[r.id] || {}))
  const projLow    = budgetRows.reduce((s, b) => s + b.low, 0)
  const projHigh   = budgetRows.reduce((s, b) => s + b.high, 0)

  let sx = M
  const statY = 48
  const stats = [
    { label: 'Rooms', value: rooms.length },
    { label: 'Total Area', value: `${totalSqft} sq ft` },
    { label: 'Walls', value: walls.length },
    { label: 'Est. Budget', value: `${fmt(projLow)} – ${fmt(projHigh)}` },
  ]
  stats.forEach(st => {
    setFill(doc, C.panel)
    doc.roundedRect(sx, statY, 40, 16, 2, 2, 'F')
    setColor(doc, C.muted)
    doc.setFontSize(7)
    doc.setFont('helvetica', 'normal')
    doc.text(st.label, sx + 4, statY + 6)
    setColor(doc, C.white)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(String(st.value), sx + 4, statY + 13)
    sx += 44
  })

  // Room list table
  let y = 74
  y = sectionHeader(doc, 'Room Summary', y)

  const colW = [55, 25, 20, 50]
  const headers = ['Room', 'Type', 'Sq Ft', 'Est. Cost Range']
  setColor(doc, C.muted)
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  let cx = M
  headers.forEach((h, i) => { doc.text(h, cx, y); cx += colW[i] })
  y += 4

  rooms.forEach((room, idx) => {
    const { low, high } = roomBudget(room, budgets[room.id] || {})
    if (idx % 2 === 0) {
      setFill(doc, C.panel)
      doc.rect(M - 2, y - 3.5, PW - M * 2 + 4, 7, 'F')
    }
    setColor(doc, C.white)
    doc.setFontSize(7.5)
    doc.setFont('helvetica', 'normal')
    cx = M
    const cols = [room.label, room.type, `${room.sqft}`, `${fmt(low)} – ${fmt(high)}`]
    cols.forEach((v, i) => { doc.text(String(v), cx, y); cx += colW[i] })
    y += 7
    if (y > PH - 20) { doc.addPage(); drawPage(doc); y = M + 10 }
  })

  // ── PAGE 2: Floor Plan ─────────────────────────────────────────────────────
  if (canvasDataUrl) {
    doc.addPage()
    drawPage(doc)
    y = M
    y = sectionHeader(doc, 'Floor Plan', y)

    const imgW = PW - M * 2
    const imgH = Math.min(imgW * 0.65, PH - y - M - 10)
    try {
      doc.addImage(canvasDataUrl, 'PNG', M, y, imgW, imgH, '', 'FAST')
    } catch (e) {
      setColor(doc, C.muted)
      doc.setFontSize(8)
      doc.text('(Floor plan image could not be embedded)', M, y + 20)
    }
  }

  // ── PAGES 3+: Per-room cards ───────────────────────────────────────────────
  rooms.forEach(room => {
    doc.addPage()
    drawPage(doc)

    // Room header
    setFill(doc, C.panel)
    doc.rect(0, 0, PW, 22, 'F')
    setColor(doc, C.white)
    doc.setFontSize(14)
    doc.setFont('helvetica', 'bold')
    doc.text(room.label, M, 13)
    setColor(doc, C.muted)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.text(`${room.type} · ${room.sqft} sq ft`, M, 19)

    y = 30

    // Overview section
    y = sectionHeader(doc, 'Overview', y)
    kv(doc, 'Square footage', `${room.sqft} sq ft`, M, y)
    y += 5
    kv(doc, 'Room type', room.type || '—', M, y)
    y += 8

    // Budget section
    const bCfg = budgets[room.id] || {}
    const { low, high } = roomBudget(room, bCfg)
    y = sectionHeader(doc, 'Budget Estimate', y)
    kv(doc, 'Flooring', bCfg.flooringType || 'LVP', M, y)
    y += 5
    kv(doc, 'Lighting', bCfg.lightingTier || 'Mid-range', M, y)
    y += 5
    kv(doc, 'Labor mode', bCfg.laborMode || 'Mid region', M, y)
    y += 5
    setFill(doc, C.panel)
    doc.roundedRect(M, y, PW - M * 2, 10, 2, 2, 'F')
    setColor(doc, C.muted)
    doc.setFontSize(7.5)
    doc.text('Estimated Range', M + 4, y + 6.5)
    setColor(doc, C.green)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text(`${fmt(low)} – ${fmt(high)}`, PW - M - 4, y + 6.5, { align: 'right' })
    y += 15

    // Design brief
    const brief = designBriefs[room.id]
    if (brief?.text) {
      y = sectionHeader(doc, 'Design Brief', y)
      setColor(doc, [190, 190, 190])
      doc.setFontSize(7.5)
      doc.setFont('helvetica', 'normal')
      const lines = doc.splitTextToSize(brief.text, PW - M * 2)
      const maxLines = Math.min(lines.length, 18)
      doc.text(lines.slice(0, maxLines), M, y)
      y += maxLines * 4 + 4
    }

    // Mood board swatches
    const board = moodBoards[room.id]
    if (board?.swatches?.length) {
      if (y > PH - 60) { doc.addPage(); drawPage(doc); y = M + 10 }
      y = sectionHeader(doc, `Mood Board (${board.swatches.length} swatches)`, y)
      const swatchSize = 16
      const gap = 3
      let sx2 = M
      board.swatches.slice(0, 12).forEach((sw, i) => {
        if (sx2 + swatchSize > PW - M) { sx2 = M; y += swatchSize + gap + 8 }
        if (sw.isColor && /^#[0-9a-fA-F]{3,6}$/.test(sw.value)) {
          const hex = sw.value.replace('#', '')
          const r2 = parseInt(hex.substring(0, 2), 16)
          const g2 = parseInt(hex.substring(2, 4), 16)
          const b2 = parseInt(hex.substring(4, 6), 16)
          setFill(doc, [r2, g2, b2])
          doc.roundedRect(sx2, y, swatchSize, swatchSize, 1, 1, 'F')
        } else if (sw.isImage && sw.value?.startsWith('data:image')) {
          try {
            doc.addImage(sw.value, 'JPEG', sx2, y, swatchSize, swatchSize, '', 'FAST')
          } catch { /* skip */ }
        } else {
          setFill(doc, C.panel)
          doc.roundedRect(sx2, y, swatchSize, swatchSize, 1, 1, 'F')
          setColor(doc, C.muted)
          doc.setFontSize(5)
          doc.text(sw.label?.slice(0, 8) || '?', sx2 + 1, y + 9)
        }
        setColor(doc, C.muted)
        doc.setFontSize(5.5)
        doc.text((sw.label || '').slice(0, 9), sx2, y + swatchSize + 3.5, { maxWidth: swatchSize })
        sx2 += swatchSize + gap
      })

      if (board.cohesionScore !== null && board.cohesionScore !== undefined) {
        y += swatchSize + 10
        const scoreColor = board.cohesionScore >= 80 ? C.green : board.cohesionScore >= 60 ? C.amber : C.red
        setColor(doc, C.muted)
        doc.setFontSize(7.5)
        doc.setFont('helvetica', 'normal')
        doc.text('Cohesion Score:', M, y)
        setColor(doc, scoreColor)
        doc.setFont('helvetica', 'bold')
        doc.text(`${board.cohesionScore}/100`, M + 32, y)
        y += 5
        if (board.cohesionSuggestions?.length) {
          setColor(doc, [170, 170, 170])
          doc.setFontSize(7)
          doc.setFont('helvetica', 'normal')
          board.cohesionSuggestions.slice(0, 3).forEach(s => {
            const lines = doc.splitTextToSize(`• ${s}`, PW - M * 2)
            doc.text(lines, M, y)
            y += lines.length * 3.5
          })
        }
      }
      y += 6
    }

    // Inspiration images (up to 3 thumbnails per room)
    const imgs = (inspirationImages[room.id] || []).filter(img => img.dataUrl)
    if (imgs.length) {
      if (y > PH - 60) { doc.addPage(); drawPage(doc); y = M + 10 }
      y = sectionHeader(doc, `Inspiration Images (${imgs.length})`, y)
      const thumbW = (PW - M * 2 - 4) / 3
      const thumbH = thumbW * 0.66
      imgs.slice(0, 3).forEach((img, i) => {
        try {
          doc.addImage(img.dataUrl, 'JPEG', M + i * (thumbW + 2), y, thumbW, thumbH, '', 'FAST')
        } catch { /* skip corrupted */ }
      })
      y += thumbH + 4

      // Show first image's style tags if analyzed
      const firstAnalysis = imgs.find(i => i.analysis && !i.analysis.error)?.analysis
      if (firstAnalysis) {
        const tags = [...(firstAnalysis.style_tags || []), ...(firstAnalysis.materials || [])].slice(0, 8)
        let tx = M
        tags.forEach(tag => {
          tx = badge(doc, tag, tx, y + 4, C.accent)
          if (tx > PW - M - 20) { tx = M; y += 7 }
        })
        y += 8
      }
    }
  })

  // ── Save ───────────────────────────────────────────────────────────────────
  const filename = `${projectName.replace(/\s+/g, '-').toLowerCase()}-floorcraft.pdf`
  doc.save(filename)
}
