import { Link } from 'react-router-dom'
import { BarChart3, ChevronRight, Database, FileText, Plus } from 'lucide-react'
import { useAppTranslations } from '../context/LanguageContext'

export default function QuickActions() {
  const t = useAppTranslations()
  const actions = [
    { to: '/inventory', title: t.dashboard.addProduct, text: t.dashboard.addProductDescription, icon: Plus, tone: 'green' },
    { to: '/inventory', title: t.dashboard.updateStock, text: t.dashboard.updateStockDescription, icon: Database, tone: 'gold' },
    { to: '/inventory', title: t.dashboard.createBill, text: t.dashboard.createBillDescription, icon: FileText, tone: 'sage' },
    { to: '/analytics', title: t.dashboard.viewAnalytics, text: t.dashboard.viewAnalyticsDescription, icon: BarChart3, tone: 'amber' },
  ]

  return (
    <section className="card">
      <div className="card__head">
        <div>
          <h2>{t.dashboard.quickActions}</h2>
          <p>{t.dashboard.commonTasks}</p>
        </div>
      </div>

      <div className="quick-grid">
        {actions.map(({ to, title, text, icon: Icon, tone }) => (
          <Link key={title} to={to} className={`quick tone-bg--${tone}`}>
            <span className={`quick__icon tone--${tone}`}>
              <Icon size={20} />
            </span>
            <span className="quick__text">
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
            <ChevronRight size={16} className="quick__chev" />
          </Link>
        ))}
      </div>
    </section>
  )
}
