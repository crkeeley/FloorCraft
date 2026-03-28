// Replicate API integration for AI room concept image generation
// Uses SDXL via Replicate's REST API

const REPLICATE_API = '/api/replicate/predictions'
const MODEL_VERSION = 'ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4' // SDXL 1.0

function getKey() {
  return import.meta.env.VITE_REPLICATE_API_KEY || ''
}

function buildPrompt(room, images, briefText) {
  const analyses = images.map(img => img.analysis).filter(Boolean)
  const styles = [...new Set(analyses.flatMap(a => a.style_tags || []))].slice(0, 3)
  const materials = [...new Set(analyses.flatMap(a => a.materials || []))].slice(0, 4)

  const styleStr = styles.length ? styles.join(', ') : 'modern contemporary'
  const matStr = materials.length ? materials.join(', ') : 'natural materials'

  const briefSnippet = briefText
    ? briefText.split('\n')[0].slice(0, 120)
    : `beautiful ${room.type} interior`

  return `Interior design render of a ${room.type}, ${room.sqft} square feet. Style: ${styleStr}. Materials: ${matStr}. ${briefSnippet}. Photorealistic, architectural visualization, high-end interior design, 8K render, dramatic lighting, professional photography`
}

const NEGATIVE_PROMPT = 'ugly, blurry, low quality, distorted, cartoon, sketch, watermark, text, furniture missing, dark, overexposed'

async function pollUntilDone(predictionId, key, maxWaitMs = 120000) {
  const start = Date.now()
  while (Date.now() - start < maxWaitMs) {
    await new Promise(r => setTimeout(r, 3000))
    const res = await fetch(`/api/replicate/predictions/${predictionId}`, {
      headers: { Authorization: `Bearer ${key}` },
    })
    if (!res.ok) throw new Error(`Poll error ${res.status}`)
    const data = await res.json()
    if (data.status === 'succeeded') return data.output
    if (data.status === 'failed') throw new Error(data.error || 'Generation failed')
  }
  throw new Error('Generation timed out after 2 minutes')
}

export async function generateRoomConcepts(room, images, briefText, count = 3) {
  const key = getKey()
  if (!key) throw new Error('No Replicate API key. Add VITE_REPLICATE_API_KEY to .env')

  const prompt = buildPrompt(room, images, briefText)
  const results = []

  // Generate `count` variants with slightly varied seeds
  for (let i = 0; i < count; i++) {
    const body = {
      version: MODEL_VERSION,
      input: {
        prompt,
        negative_prompt: NEGATIVE_PROMPT,
        width: 768,
        height: 512,
        num_outputs: 1,
        num_inference_steps: 30,
        guidance_scale: 7.5,
        seed: Math.floor(Math.random() * 2 ** 32),
      },
    }

    const res = await fetch(REPLICATE_API, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.detail || `Replicate error ${res.status}`)
    }

    const prediction = await res.json()
    const output = await pollUntilDone(prediction.id, key)
    const imageUrl = Array.isArray(output) ? output[0] : output

    results.push({ imageUrl, prompt })
  }

  return results
}
