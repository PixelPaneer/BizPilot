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

// Colors for categories that are not in the list above. Each new name takes the next unused color,
// so two categories on the page never look alike. After the list runs out, a color is worked out
// from the name.
const EXTRA_COLORS = [
  '#2F7D5B',
  '#E07A5F',
  '#3D85C6',
  '#E9B44C',
  '#8E6BBF',
  '#D1495B',
  '#2A9D8F',
  '#C27C0E',
  '#6C8EAD',
  '#B5838D',
  '#7A9E3E',
  '#5C6B73',
]
const assignedColors = new Map()

function hashedColor(name) {
  let hash = 2166136261
  for (let i = 0; i < name.length; i += 1) {
    hash = Math.imul(hash ^ name.charCodeAt(i), 16777619)
  }
  return `hsl(${(hash >>> 0) % 360} 68% 46%)`
}

export function getCategoryColor(category) {
  const name = String(category ?? '').trim()
  if (!name) return FALLBACK_COLOR
  if (Object.hasOwn(CATEGORY_COLORS, name)) return CATEGORY_COLORS[name]

  if (!assignedColors.has(name)) {
    assignedColors.set(name, EXTRA_COLORS[assignedColors.size] ?? hashedColor(name))
  }
  return assignedColors.get(name)
}

export const TIME_VIEWS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]
