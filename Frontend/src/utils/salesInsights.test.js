import assert from 'node:assert/strict'
import test from 'node:test'
import { getCategoryColor } from '../components/sales/salesConstants.js'
import { defaultCategories } from '../data/products.js'
import { getCategoryEmoji } from './inventoryUtils.js'
import { getTopCategorySales } from './salesInsights.js'

const categories = [
  { category: 'A', revenue: 600, unitsSold: 1 },
  { category: 'B', revenue: 500, unitsSold: 2 },
  { category: 'C', revenue: 400, unitsSold: 3 },
  { category: 'D', revenue: 300, unitsSold: 4 },
  { category: 'E', revenue: 200, unitsSold: 5 },
  { category: 'F', revenue: 100, unitsSold: 6 },
  { category: 'G', revenue: 50, unitsSold: 7 },
  { category: 'Others', revenue: 25, unitsSold: 8 },
]

test('keeps the top five categories and combines all remaining values into Others', () => {
  assert.deepEqual(getTopCategorySales(categories, 'revenue'), [
    { category: 'A', revenue: 600, unitsSold: 1 },
    { category: 'B', revenue: 500, unitsSold: 2 },
    { category: 'C', revenue: 400, unitsSold: 3 },
    { category: 'D', revenue: 300, unitsSold: 4 },
    { category: 'E', revenue: 200, unitsSold: 5 },
    { category: 'Others', revenue: 175, unitsSold: 21 },
  ])
})

test('chooses the top five by the selected metric and combines the rest', () => {
  const result = getTopCategorySales(categories, 'unitsSold')
  assert.deepEqual(result.slice(0, 5).map((category) => category.category), [
    'G',
    'F',
    'E',
    'D',
    'C',
  ])
  assert.deepEqual(result.at(-1), { category: 'Others', revenue: 1125, unitsSold: 11 })
})

test('gives built-in categories distinct colors', () => {
  const colors = [...defaultCategories, 'Other', 'Others'].map(getCategoryColor)
  assert.equal(new Set(colors).size, colors.length)
})

test('gives custom categories stable, non-gray colors', () => {
  const firstColor = getCategoryColor('Fresh Produce')
  const secondColor = getCategoryColor('Pet Supplies')

  assert.equal(getCategoryColor('Fresh Produce'), firstColor)
  assert.notEqual(firstColor, secondColor)
  assert.notEqual(firstColor, '#B9B2A5')
})

test('uses specific icons for catalog categories and a tag for unknown custom categories', () => {
  const catalogIcons = {
    Sweets: '🍬',
    Cookies: '🍪',
    Bread: '🥖',
    Cakes: '🎂',
    Biscuits: '🥠',
    Noodles: '🍜',
    Pantry: '🥫',
    Others: '🛍️',
  }

  for (const [category, emoji] of Object.entries(catalogIcons)) {
    assert.equal(getCategoryEmoji(category), emoji)
  }

  for (const category of defaultCategories) {
    assert.notEqual(getCategoryEmoji(category), '🏷️')
  }
  assert.equal(getCategoryEmoji('Other'), '📦')
  assert.equal(getCategoryEmoji('Custom category'), '🏷️')
})
