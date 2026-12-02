// Fallback dashboard data (same shape as GET /api/dashboard).
// `minutesAgo` is converted to a real timestamp when used.
export const revenueByPeriod = {
  week: { amount: 31480, previous: 29150 },
  month: { amount: 124350, previous: 111027 },
  year: { amount: 1452300, previous: 1245000 },
}

export const recentActivities = [
  { id: 1, type: 'stock_added', productName: 'Parle-G', quantityChange: 50, newStock: 200, minutesAgo: 12 },
  { id: 2, type: 'product_added', productName: 'Amul Milk 1L', price: 65, minutesAgo: 120 },
  { id: 3, type: 'bill_generated', billNumber: 'BIL-0018', itemCount: 5, amount: 560, minutesAgo: 240 },
  { id: 4, type: 'stock_added', productName: 'Aashirvaad Atta', quantityChange: 20, newStock: 80, minutesAgo: 300 },
  { id: 5, type: 'stock_removed', productName: 'Maggi Noodles', quantityChange: -10, newStock: 15, minutesAgo: 360 },
]
