import { useEffect } from 'react'
import { TriangleAlert } from 'lucide-react'
import StockStatusBadge from './StockStatusBadge'
import { useAppTranslations } from '../context/LanguageContext'
import { getStockStatus, getLocalizedUnit } from '../utils/inventoryUtils'
import { useLockBodyScroll } from '../utils/useLockBodyScroll'

function LowStockAlertModal({ alert, onClose, onViewInventory }) {
  const t = useAppTranslations()
  useLockBodyScroll(true)

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Out-of-stock products first, because they are the most urgent.
  const items = [...alert.items].sort((a, b) => {
    const aOut = getStockStatus(a) === 'out-of-stock' ? 0 : 1
    const bOut = getStockStatus(b) === 'out-of-stock' ? 0 : 1
    return aOut - bOut
  })

  const allOut = items.every((item) => getStockStatus(item) === 'out-of-stock')
  const isSummary = alert.kind === 'summary'

  let title
  let message
  if (isSummary) {
    title = items.length === 1
      ? t.inventory.alerts.summaryOne
      : t.inventory.alerts.summaryMany.replace('{count}', items.length)
    message = t.inventory.alerts.summaryMessage
  } else if (allOut) {
    title = t.inventory.alerts.outTitle
    message = t.inventory.alerts.outMessage.replace('{name}', items[0].name)
  } else {
    title = t.inventory.alerts.lowTitle
    message = t.inventory.alerts.lowMessage.replace('{name}', items[0].name)
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="stock-alert-title"
        aria-describedby="stock-alert-message"
        className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-2xl bg-white p-6 shadow-xl"
      >
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
            allOut ? 'bg-danger-bg text-danger-text' : 'bg-warn-bg text-warn-text'
          }`}
        >
          <TriangleAlert size={22} aria-hidden="true" />
        </div>

        <h2 id="stock-alert-title" className="mt-4 text-xl font-semibold text-ink">
          {title}
        </h2>
        <p id="stock-alert-message" className="mt-1 text-sm text-muted">
          {message}
        </p>

        <ul className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                <p className="text-xs text-muted">
                  {item.quantity} {getLocalizedUnit(item.unit, t.inventory.unitLabels)} {t.inventory.alerts.left} · {t.inventory.alerts.minimum.replace('{quantity}', item.lowStockThreshold)}
                </p>
              </div>
              <StockStatusBadge status={getStockStatus(item)} />
            </li>
          ))}
        </ul>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-line px-5 py-2 text-sm font-medium text-ink transition-colors hover:bg-cream"
          >
            {t.inventory.alerts.dismiss}
          </button>
          <button
            type="button"
            onClick={onViewInventory}
            className="rounded-full bg-forest px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-deep"
          >
            {t.inventory.alerts.goToInventory}
          </button>
        </div>
      </div>
    </div>
  )
}

export default LowStockAlertModal