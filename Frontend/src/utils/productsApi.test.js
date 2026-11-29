import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchAllProducts } from './productsApi.js'

function mockProducts(t, items, failedPage) {
  return t.mock.method(globalThis, 'fetch', async (url) => {
    const { searchParams } = new URL(url, 'http://localhost')
    const page = Number(searchParams.get('page'))
    const size = Number(searchParams.get('limit'))
    if (page === failedPage) {
      return Response.json({ success: false, message: 'Page unavailable' }, { status: 502 })
    }
    return Response.json({
      success: true,
      data: { items: items.slice((page - 1) * size, page * size), total: items.length },
    })
  })
}

test('products after the first page are included in the catalog', async (t) => {
  const products = Array.from({ length: 1001 }, (_, i) => ({ id: `p${i}` }))
  const fetch = mockProducts(t, products)

  assert.deepEqual(await fetchAllProducts(), products)
  assert.equal(fetch.mock.callCount(), 3)
})

test('an exact-size page needs no extra request', async (t) => {
  const products = Array.from({ length: 500 }, (_, i) => ({ id: `p${i}` }))
  const fetch = mockProducts(t, products)

  assert.deepEqual(await fetchAllProducts(), products)
  assert.equal(fetch.mock.callCount(), 1)
})

test('a later page failure rejects the catalog load', async (t) => {
  const products = Array.from({ length: 501 }, (_, i) => ({ id: `p${i}` }))
  mockProducts(t, products, 2)

  await assert.rejects(fetchAllProducts(), /Page unavailable/)
})
