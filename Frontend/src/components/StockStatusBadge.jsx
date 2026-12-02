import { useAppTranslations } from '../context/LanguageContext'

const badgeStyles = {
  'in-stock': { key: 'inStock', classes: 'bg-sage-light text-deep' },
  'low-stock': { key: 'lowStock', classes: 'bg-warn-bg text-warn-text' },
  'out-of-stock': { key: 'outOfStock', classes: 'bg-danger-bg text-danger-text' },
}

function StockStatusBadge({ status }) {
  const { key, classes } = badgeStyles[status]
  const label = useAppTranslations().inventory.status[key]

  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${classes}`}
    >
      {label}
    </span>
  )
}

export default StockStatusBadge