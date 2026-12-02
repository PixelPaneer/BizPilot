import { useAppTranslations } from '../context/LanguageContext'

function InventoryTabs({ activeTab, onTabChange, counts }) {
  const t = useAppTranslations()
  const tabs = [
    { id: 'all', label: t.inventory.allProducts, count: counts.total },
    { id: 'in-stock', label: t.inventory.inStock, count: counts.inStock },
    { id: 'low-stock', label: t.inventory.lowStock, count: counts.lowStock },
    { id: 'out-of-stock', label: t.inventory.outOfStock, count: counts.outOfStock },
  ]

  return (
    <div role="tablist" aria-label={t.inventory.stockLevel} className="flex flex-wrap gap-2">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onTabChange(tab.id)}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-forest text-white'
                : 'text-muted hover:bg-sage-light hover:text-forest'
            }`}
          >
            {tab.label}
            <span
              className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                isActive ? 'bg-white/20 text-white' : 'bg-sage-light text-forest'
              }`}
            >
              {tab.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default InventoryTabs