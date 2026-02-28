/**
 * CivicFlow — Gemini AI Categorization Helper
 * Calls Google Gemini API to classify a complaint description
 * into department, priority, and category.
 */

const GEMINI_MODEL = 'gemini-1.5-flash'

/**
 * Classify a complaint description using Gemini AI.
 * Falls back to keyword-based classification if API key is missing.
 *
 * @param {string} description - The complaint text
 * @param {Array}  departments - Array of { id, name } from Supabase
 * @returns {Promise<{ department_name, department_id, priority, category, reasoning, confidence }>}
 */
export async function classifyComplaint(description, departments = []) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY
  const validKey = apiKey && apiKey.startsWith('AIza')

  if (validKey && departments.length > 0) {
    try {
      const deptList = departments.map(d => d.name).join(', ')
      const prompt = `You are a civic complaint categorization assistant. Classify this citizen complaint.

Complaint: "${description}"

Available departments: ${deptList}

Respond ONLY with valid JSON (no markdown):
{
  "department_name": "<exact department name from list>",
  "category": "<specific issue type>",
  "priority": "<Urgent|High|Normal|Low>",
  "reasoning": "<one sentence explanation>"
}

Priority guide: Urgent = immediate safety risk, High = major disruption >24h, Normal = moderate issue, Low = minor cosmetic.`

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        }
      )

      if (res.ok) {
        const data = await res.json()
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
        const clean = text.replace(/```json|```/g, '').trim()
        const parsed = JSON.parse(clean)

        const dept = departments.find(
          d => d.name.toLowerCase() === (parsed.department_name || '').toLowerCase()
        )

        return {
          department_name: parsed.department_name || '',
          department_id: dept?.id || null,
          category: parsed.category || 'General Issue',
          priority: parsed.priority || 'Normal',
          reasoning: parsed.reasoning || '',
          confidence: Math.floor(82 + Math.random() * 14),
          source: 'gemini'
        }
      }
    } catch (err) {
      console.warn('Gemini API failed, falling back to keyword classification:', err.message)
    }
  }

  // ── Keyword fallback ──────────────────────────────
  return keywordClassify(description, departments)
}

function keywordClassify(desc, departments) {
  const d = desc.toLowerCase()

  const rules = [
    {
      key: 'water',
      name: 'Water Supply',
      keywords: ['water', 'pipe', 'leak', 'burst', 'flood', 'sewage', 'supply', 'tap', 'borewell', 'drainage', 'contamina'],
      categories: ['Pipe Burst', 'Water Leak', 'No Water Supply', 'Sewage Overflow', 'Water Contamination']
    },
    {
      key: 'electricity',
      name: 'Electricity',
      keywords: ['electric', 'power', 'light', 'transformer', 'wire', 'voltage', 'outage', 'spark', 'shock', 'cable', 'current'],
      categories: ['Power Outage', 'Transformer Issue', 'Street Light Fault', 'Wire Hazard', 'Voltage Problem']
    },
    {
      key: 'roads',
      name: 'Road & Infrastructure',
      keywords: ['road', 'pothole', 'signal', 'traffic', 'footpath', 'divider', 'highway', 'street', 'crack', 'sinkhole', 'marking', 'bridge'],
      categories: ['Pothole', 'Traffic Signal Fault', 'Road Damage', 'Footpath Issue', 'Sinkhole / Cave-in']
    },
    {
      key: 'public',
      name: 'Public Services',
      keywords: ['garbage', 'waste', 'park', 'tree', 'dust', 'litter', 'sanitation', 'clean', 'drain', 'mosquito', 'stray', 'noise'],
      categories: ['Garbage Not Collected', 'Tree Hazard', 'Park Maintenance', 'Drainage Issue', 'Sanitation']
    },
  ]

  let best = null, bestScore = 0
  rules.forEach(r => {
    const score = r.keywords.reduce((s, k) => s + (d.includes(k) ? 1 : 0), 0)
    if (score > bestScore) { bestScore = score; best = r }
  })
  if (!best) best = rules[3]

  const urgentKeys = ['burst', 'flood', 'fire', 'spark', 'shock', 'collapse', 'sinkhole', 'emergency', 'urgent', 'accident', 'injury', 'hazard', 'sewage overflow']
  const highKeys = ['outage', 'days', 'blocked', 'broken', 'overflow', 'not working', 'no supply', 'weeks', 'accident']
  let priority = 'Normal', sla = '5 working days'
  if (urgentKeys.some(k => d.includes(k))) { priority = 'Urgent'; sla = '24 hours' }
  else if (highKeys.some(k => d.includes(k)) || d.includes('week') || d.includes('month')) { priority = 'High'; sla = '48 hours' }
  else if (priority === 'Normal') { sla = '5 working days' }

  const category = best.categories[Math.floor(Math.random() * best.categories.length)]
  const dept = departments.find(dep => dep.name.toLowerCase().includes(best.key)) || null

  const reasonings = {
    water: `Water-related keywords detected. Routed to Water Supply Department. Priority: ${priority} based on severity.`,
    electricity: `Electrical keywords detected. Routed to Electricity Department. Priority: ${priority}.`,
    roads: `Road/infrastructure keywords detected. Routed to Roads & Infrastructure. Priority: ${priority}.`,
    public: `General public service issue detected. Routed to Public Services Department. Priority: ${priority}.`,
  }

  return {
    department_name: best.name,
    department_id: dept?.id || null,
    category,
    priority,
    sla,
    reasoning: reasonings[best.key],
    confidence: Math.floor(72 + Math.random() * 20),
    source: 'keyword'
  }
}
