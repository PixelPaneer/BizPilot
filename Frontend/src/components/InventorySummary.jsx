import { Package, PackageX, TriangleAlert } from 'lucide-react'
import SummaryCard from './SummaryCard'
import { useAppTranslations } from '../context/LanguageContext'
import { getStockCounts } from '../utils/inventoryUtils'

function InventorySummary({ products }) {
  const counts = getStockCounts(products)
  const t = useAppTranslations()
  return (
    <section aria-label={t.inventory.summary} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <SummaryCard label={t.inventory.totalProducts} value={counts.total} icon={Package} tone="sage" />
      <SummaryCard label={t.inventory.lowStock} value={counts.lowStock} icon={TriangleAlert} tone="amber" />
      <SummaryCard label={t.inventory.outOfStock} value={counts.outOfStock} icon={PackageX} tone="red" />
    </section>
  )
}

export default InventorySummary
