import { TriangleAlert } from 'lucide-react'
import StockStatusBadge from './StockStatusBadge'
import { useAppTranslations } from '../context/LanguageContext'
import {
  getStockStatus,
  getStockPercent,
  formatPrice,
  getCategoryEmoji,
  getLocalizedCategory,
  getLocalizedUnit,
} from '../utils/inventoryUtils'

const barColors = {
  'in-stock': 'bg-sage',
  'low-stock': 'bg-warn-bar',
  'out-of-stock': 'bg-danger-bg',
}

function ProductTable({ products, emptyMessage, onSelectProduct }) {
  const t = useAppTranslations()

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line py-12 text-center text-sm text-muted">
        {emptyMessage}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-muted">
            <th className="px-3 py-3 font-medium">{t.inventory.productName}</th>
            <th className="px-3 py-3 font-medium">{t.inventory.category}</th>
            <th className="px-3 py-3 font-medium">{t.inventory.stockLevel}</th>
            <th className="px-3 py-3 font-medium">{t.inventory.amount}</th>
            <th className="px-3 py-3 font-medium">{t.inventory.statusLabel}</th>
          </tr>
        </thead>

        <tbody>
          {products.map((product) => {
            const status = getStockStatus(product)
            const isLow = status === 'low-stock'

            return (
              <tr
                key={product.id}
                className={`border-b border-line last:border-0 ${isLow ? 'bg-warn-bg/30' : ''}`}
              >
                <td className="px-3 py-4">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    aria-label={t.inventory.openActions.replace('{name}', product.name)}
                    title={t.inventory.actionHint}
                    className="flex items-center gap-3 rounded-lg text-left transition-colors hover:text-forest"
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 items-center justify-center rounded-lg bg-sage-light text-lg"
                    >
                      {getCategoryEmoji(product.category)}
                    </span>
                    <span className="font-medium underline-offset-4 hover:underline">
                      {product.name}
                    </span>
                    {isLow && (
                      <TriangleAlert
                        size={15}
                        aria-label={t.inventory.lowStockWarning}
                        className="text-warn-text"
                      />
                    )}
                  </button>
                </td>

                <td className="px-3 py-4 text-ink">
                  {getLocalizedCategory(product.category, t.inventory.categories)}
                </td>

                <td className="px-3 py-4">
                  <div className="w-40">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-ink">{product.quantity} {t.inventory.units}</span>
                      <span className="text-muted">{t.inventory.minimum.replace('{quantity}', product.lowStockThreshold)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
                      <div
                        className={`h-full rounded-full ${barColors[status]}`}
                        style={{ width: `${getStockPercent(product)}%` }}
                      />
                    </div>
                  </div>
                </td>

                <td className="px-3 py-4 text-ink">
                  {formatPrice(product.price, getLocalizedUnit(product.unit, t.inventory.unitLabels))}
                </td>

                <td className="px-3 py-4">
                  <StockStatusBadge status={status} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default ProductTable