// Claude API integration — called from the browser via a local proxy or direct fetch
// For MVP we call the API directly from the client using the key from env
// In production, route through a backend to keep the key secure.

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'
const MODEL = 'claude-sonnet-4-20250514'

function getApiKey() {
  return import.meta.env.VITE_ANTHROPIC_API_KEY || ''
}

/**
 * Analyze an inspiration image and extract design data.
 * @param {string} dataUrl  - base64 data URL of the image
 * @returns {Promise<{palette, style_tags, materials, furniture_suggestions}>}
 */
export async function analyzeInspirationImage(dataUrl) {
  const apiKey = getApiKey()
  if (!apiKey) {
    throw new Error('No API key found. Add VITE_ANTHROPIC_API_KEY to your .env file.')
  }

  // Extract base64 content and media type
  const [header, base64Data] = dataUrl.split(',')
  const mediaTypeMatch = header.match(/data:([^;]+);/)
  const mediaType = mediaTypeMatch ? mediaTypeMatch[1] : 'image/jpeg'

  const payload = {
    model: MODEL,
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: base64Data,
            },
          },
          {
            type: 'text',
            text: `Analyze this interior design inspiration image. Return a JSON object with exactly these fields:
{
  "palette": ["#hex1", "#hex2", "#hex3", "#hex4", "#hex5"],
  "style_tags": ["style1", "style2", "style3"],
  "materials": ["material1", "material2", "material3"],
  "furniture_suggestions": ["suggestion1", "suggestion2", "suggestion3", "suggestion4"]
}

Rules:
- palette: 5 dominant hex colors visible in the image
- style_tags: 2-4 interior design style labels (e.g. minimalist, industrial, boho, farmhouse, Scandinavian, mid-century modern, contemporary, coastal, rustic)
- materials: 2-5 materials/finishes visible (e.g. white oak, marble, concrete, brushed brass, linen, terracotta)
- furniture_suggestions: 3-5 specific furniture or fixture ideas that would complement this style

Return ONLY the raw JSON. No markdown, no explanation.`,
          },
        ],
      },
    ],
  }

  const res = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-calls': 'true',
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error ${res.status}`)
  }

  const data = await res.json()
  const text = data.content?.[0]?.text || '{}'

  try {
    return JSON.parse(text)
  } catch {
    // Try to extract JSON from the response
    const match = text.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('Could not parse API response as JSON')
  }
}

/**
 * Generate a design brief for a room given its details and inspiration images.
 */
export async function generateDesignBrief(room, analysisResults) {
  const apiKey = getApiKey()
  if (!apiKey) throw new Error('No API key found.')

  const stylesFound = [...new Set(analysisResults.flatMap(a => a.style_tags || []))]
  const materialsFound = [...new Set(analysisResults.flatMap(a => a.materials || []))]

  const payload = {
    model: MODEL,
    max_tokens: 800,
    messages: [
      {
        role: 'user',
        content: `Create a concise interior design brief for a ${room.type} room (${room.sqft} sq ft) called "${room.label}".

Based on the user's inspiration images, the detected:
- Styles: ${stylesFound.join(', ') || 'not yet analyzed'}
- Materials: ${materialsFound.join(', ') || 'not yet analyzed'}

Write 3-4 paragraphs covering:
1. Overall design direction and mood
2. Key material and finish recommendations
3. Lighting recommendations
4. Furniture layout principles for this room size

Keep it practical, inspiring, and under 300 words.`,
      },
    ],
  }

  const res = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-calls': 'true',
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error ${res.status}`)
  }

  const data = await res.json()
  return data.content?.[0]?.text || ''
}

/**
 * Analyze a mood board's swatches and return a cohesion score + suggestions.
 */
export async function analyzeMoodBoard(room, swatches) {
  const apiKey = getApiKey()
  if (!apiKey) throw new Error('No API key found.')

  const swatchDescriptions = swatches.map(sw => {
    if (sw.isImage) return `${sw.type}: [uploaded image — "${sw.label}"]`
    if (sw.isColor) return `${sw.type}: ${sw.value} (${sw.label})`
    return `${sw.type}: ${sw.label}`
  }).join('\n')

  const payload = {
    model: MODEL,
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: `You are an expert interior designer. Analyze this mood board for a ${room.type} room (${room.sqft} sq ft).

Mood board contents:
${swatchDescriptions}

Return a JSON object with exactly this shape:
{
  "score": <integer 0-100>,
  "suggestions": ["suggestion1", "suggestion2", "suggestion3"]
}

Rules:
- score: overall design cohesion (100 = perfectly harmonious, 0 = clashing)
- suggestions: 2-4 actionable improvements or compliments. Be specific about which elements clash or complement.

Return ONLY the raw JSON. No markdown.`,
      },
    ],
  }

  const res = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-calls': 'true',
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `API error ${res.status}`)
  }

  const data = await res.json()
  const text = data.content?.[0]?.text || '{}'
  try {
    return JSON.parse(text)
  } catch {
    const match = text.match(/\{[\s\S]*\}/)
    if (match) return JSON.parse(match[0])
    throw new Error('Could not parse mood board analysis response')
  }
}
