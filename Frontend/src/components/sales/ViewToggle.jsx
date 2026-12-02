// The Daily / Weekly / Monthly pill switch, also reused for Revenue / Units Sold.

import { TIME_VIEWS } from './salesConstants'
import { useAppTranslations } from '../../context/LanguageContext'

export default function ViewToggle({ value, onChange, options = TIME_VIEWS }) {
  const t = useAppTranslations().sales
  const labels = {
    daily: t.daily,
    weekly: t.weekly,
    monthly: t.monthly,
    revenue: t.revenue,
    units: t.unitsSold,
  }

  return (
    <div className="sales-view-toggle inline-flex rounded-xl p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
            value === option.value
              ? 'sales-view-active shadow-sm'
              : 'sales-view-inactive'
          }`}
        >
          {labels[option.value] ?? option.label}
        </button>
      ))}
    </div>
  )
}