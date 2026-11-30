export const CATEGORY_COLORS = {
  Bakery: '#244F3D',
  Fruits: '#E6A18A',
  Dairy: '#E3B567',
  Snacks: '#8FB89E',
  Beverages: '#C9B8A3',
  Vegetables: '#65A30D',
  Meat: '#DC2626',
  Medicine: '#8B5CF6',
  Hardware: '#475569',
  'Staples & Grains': '#D97706',
  Household: '#14B8A6',
  'Personal Care': '#DB2777',
  Stationery: '#2563EB',
  Other: '#64748B',
  Others: '#7C6A5C',
}

export const FALLBACK_COLOR = '#B9B2A5'

export function getCategoryColor(category) {
  const name = String(category ?? '').trim()
  if (!name) return FALLBACK_COLOR
  if (Object.hasOwn(CATEGORY_COLORS, name)) return CATEGORY_COLORS[name]

  let hash = 2166136261
  for (let i = 0; i < name.length; i += 1) {
    hash = Math.imul(hash ^ name.charCodeAt(i), 16777619)
  }

  return `hsl(${(hash >>> 0) % 360} 68% 46%)`
}

export const TIME_VIEWS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]
