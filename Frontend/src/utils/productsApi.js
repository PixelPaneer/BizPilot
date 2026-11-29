import { apiRequest } from './apiClient.js'

const PRODUCT_PAGE_SIZE = 500

export async function fetchAllProducts() {
  const products = new Map()
  for (let page = 1; ; page += 1) {
    const { items, total } = await apiRequest(`/products?limit=${PRODUCT_PAGE_SIZE}&page=${page}`)
    for (const product of items) {
      products.set(product.id, product)
    }
    if (items.length === 0 || page * PRODUCT_PAGE_SIZE >= total) {
      return [...products.values()]
    }
  }
}
