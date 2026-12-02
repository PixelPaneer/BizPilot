import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import PeriodSelect from '../components/PeriodSelect'
import { ActivityList } from '../components/RecentActivity'
import { useLanguage } from '../context/LanguageContext'
import { fetchActivity } from '../utils/api'
import { useLoad } from '../utils/useLoad'

function ActivityHistory({ period }) {
  const { language, t: { app: t } } = useLanguage()
  const load = useCallback(() => fetchActivity(period), [period])
  const initial = useLoad(load)
  const [older, setOlder] = useState(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState(false)
  const nextCursor = older ? older.nextCursor : initial.value?.nextCursor

  async function loadMore() {
    if (!nextCursor || isLoadingMore) return
    setIsLoadingMore(true)
    setLoadMoreError(false)
    try {
      const page = await fetchActivity(period, nextCursor)
      setOlder((current) => ({ items: [...(current?.items ?? []), ...page.items], nextCursor: page.nextCursor }))
    } catch {
      setLoadMoreError(true)
    } finally {
      setIsLoadingMore(false)
    }
  }

  if (initial.isLoading) return <p className="loading" role="status">{t.common.loading}</p>
  if (initial.error) {
    return (
      <div className="card" role="alert">
        <p>{t.dashboard.activityLoadError}</p>
        <button type="button" className="link-more mt-3" onClick={initial.retry}>{t.common.tryAgain}</button>
      </div>
    )
  }

  const items = [...initial.value.items, ...(older?.items ?? [])]
  if (items.length === 0) return <p className="card text-center text-sm text-muted">{t.dashboard.activityEmpty}</p>

  const locale = language === 'Hindi' ? 'hi-IN' : 'en-IN'
  const dayFormatter = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'Asia/Kolkata' })
  const timeFormatter = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })
  const byDate = new Map()
  for (const item of items) {
    const date = dayFormatter.format(new Date(item.createdAt))
    if (!byDate.has(date)) byDate.set(date, [])
    byDate.get(date).push(item)
  }

  return (
    <div className="space-y-4">
      {[...byDate].map(([date, activities]) => (
        <section key={date} className="card" aria-label={date}>
          <h2 className="mb-2 border-b border-line pb-3 text-base font-semibold text-ink">{date}</h2>
          <ActivityList activities={activities} timeFormatter={timeFormatter} />
        </section>
      ))}
      {nextCursor && (
        <div className="flex flex-col items-center gap-2">
          {loadMoreError && <p role="alert" className="text-sm text-danger-text">{t.dashboard.activityLoadError}</p>}
          <button type="button" className="period-btn" disabled={isLoadingMore} onClick={loadMore}>
            {isLoadingMore ? t.common.loading : loadMoreError ? t.common.tryAgain : t.dashboard.activityLoadMore}
          </button>
        </div>
      )}
    </div>
  )
}

export default function ActivityHistoryPage({ initialPeriod }) {
  const { t: { app: t } } = useLanguage()
  const [period, setPeriod] = useState(initialPeriod)

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/dashboard" className="link-more"><ArrowLeft size={14} aria-hidden="true" />{t.pages.labels.dashboard}</Link>
        <PeriodSelect label={t.dashboard.recentActivity} value={period} onChange={setPeriod} />
      </div>
      <ActivityHistory key={period} period={period} />
    </div>
  )
}
