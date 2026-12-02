import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUp, Box, FileText } from 'lucide-react'
import { useAppTranslations } from '../context/LanguageContext'

const TYPE_ICON = {
  stock_added: { Icon: ArrowUp, tone: 'green' },
  stock_removed: { Icon: ArrowDown, tone: 'red' },
  product_added: { Icon: Box, tone: 'gold' },
  bill_generated: { Icon: FileText, tone: 'sage' },
}

function formatTimeAgo(isoDate, t) {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const minutes = Math.max(1, Math.round(diffMs / 60000))
  if (minutes < 60) return t.common.minutesAgo.replace('{count}', minutes)

  const hours = Math.round(minutes / 60)
  if (hours < 24) return t.common.hoursAgo.replace('{count}', hours)

  const days = Math.round(hours / 24)
  return t.common.daysAgo.replace('{count}', days)
}

function formatActivityDetail(activity, t) {
  const quantity = Number(activity.quantityChange)
  if (
    (activity.type === 'stock_added' || activity.type === 'stock_removed') &&
    activity.productName &&
    Number.isFinite(quantity) &&
    activity.newStock !== undefined &&
    activity.newStock !== null
  ) {
    return t.dashboard.activityStockChange
      .replace('{product}', activity.productName)
      .replace('{quantity}', `${quantity > 0 ? '+' : ''}${quantity}`)
      .replace('{units}', t.inventory.units)
      .replace('{newStock}', t.dashboard.newStock)
      .replace('{stock}', String(activity.newStock))
  }

  const price = Number(activity.price)
  if (
    activity.type === 'product_added' &&
    activity.productName &&
    activity.price !== undefined &&
    activity.price !== null &&
    Number.isFinite(price)
  ) {
    return `${activity.productName} • ₹${price.toLocaleString('en-IN')}`
  }

  const amount = Number(activity.amount)
  const itemCount = Number(activity.itemCount)
  if (
    activity.type === 'bill_generated' &&
    activity.billNumber &&
    activity.itemCount !== undefined &&
    activity.itemCount !== null &&
    activity.amount !== undefined &&
    activity.amount !== null &&
    Number.isFinite(itemCount) &&
    Number.isFinite(amount)
  ) {
    return t.dashboard.activityBillDetail
      .replace('{billNumber}', activity.billNumber)
      .replace('{itemCount}', String(itemCount))
      .replace('{items}', t.stock.items)
      .replace('{amount}', amount.toLocaleString('en-IN'))
  }

  return activity.detail ?? ''
}

export default function RecentActivity({ activities }) {
  const t = useAppTranslations()
  const activityTitles = {
    stock_added: t.dashboard.stockUpdated,
    stock_removed: t.dashboard.stockUpdated,
    product_added: t.dashboard.productAdded,
    bill_generated: t.dashboard.billGenerated,
    sale_voided: t.dashboard.saleVoided,
  }

  return (
    <section className="card">
      <div className="card__head">
        <div>
          <h2>{t.dashboard.recentActivity}</h2>
          <p>{t.dashboard.latestUpdates}</p>
        </div>
        <Link to="/inventory" className="link-more">
          {t.dashboard.viewAll} <ArrowRight size={14} />
        </Link>
      </div>

      <ul className="activity-list">
        {activities.length === 0 && (
          <li className="activity__text">{t.dashboard.noActivity}</li>
        )}
        {activities.map((a) => {
          const { Icon, tone } = TYPE_ICON[a.type] || TYPE_ICON.product_added
          return (
            <li key={a.id} className="activity">
              <span className={`activity__icon tone--${tone}`}>
                <Icon size={16} strokeWidth={2.3} />
              </span>
              <span className="activity__text">
                <strong>{activityTitles[a.type] ?? a.title}</strong>
                <span>{formatActivityDetail(a, t)}</span>
              </span>
              <time className="activity__time">{formatTimeAgo(a.createdAt, t)}</time>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
