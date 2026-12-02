import { resolveDateRange } from '../../utils/salesUtils'
import { useAppTranslations, useLanguage } from '../../context/LanguageContext'
import DateRangeFilter from './DateRangeFilter'

export default function SalesInsightsHeader({ dateRange, onDateRangeChange }) {
  const { start, end, days } = resolveDateRange(dateRange)
  const t = useAppTranslations().sales
  const { language } = useLanguage()
  const locale = language === 'Hindi' ? 'hi-IN' : 'en-IN'
  const formatDay = (date) => date.toLocaleDateString(locale, { day: 'numeric', month: 'short' })
  const comparedUnit = days === 1 ? t.day : t.days

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="sales-heading text-2xl font-semibold tracking-tight sm:text-[30px]">
          {t.title}
        </h1>
        <p className="sales-muted mt-1">
          {t.subtitle}
        </p>
        <p className="sales-date-badge mt-3 inline-flex flex-wrap items-center gap-x-2 rounded-full px-3 py-1 text-xs font-medium">
          <span>
            {formatDay(start)} – {formatDay(end)} {end.getFullYear()}
          </span>
          <span aria-hidden="true">•</span>
          <span>{t.comparePrevious.replace('{count}', days).replace('{unit}', comparedUnit)}</span>
        </p>
      </div>
      <DateRangeFilter value={dateRange} onChange={onDateRangeChange} />
    </header>
  )
}