import { useRef, useState } from 'react'
import { Bell, Calendar, ChevronDown, Menu } from 'lucide-react'
import BrandLogo from './BrandLogo'
import ProfileMenu from './ProfileMenu'
import user from '../data/user'
import { useAppTranslations } from '../context/LanguageContext'
import useClickOutside from '../utils/useClickOutside'

function DashboardHeader({
  onToggleSidebar,
  sidebarOpen,
  period,
  onPeriodChange,
  alertCount,
  onOpenAlerts,
  onSignOut,
}) {
  const [periodOpen, setPeriodOpen] = useState(false)
  const [showEmptyNotifications, setShowEmptyNotifications] = useState(false)
  const periodRef = useRef(null)
  const notificationRef = useRef(null)
  const t = useAppTranslations()
  const periods = [
    { value: 'week', label: t.sales.last7 },
    { value: 'month', label: t.sales.thisMonth },
    { value: 'year', label: t.dashboard.thisYear },
  ]
  useClickOutside(periodRef, () => setPeriodOpen(false))
  useClickOutside(notificationRef, () => setShowEmptyNotifications(false))
  const current = periods.find((item) => item.value === period) ?? periods[1]
  const hour = new Date().getHours()
  const greetingKey = hour < 12
    ? 'goodMorning'
    : hour < 17
      ? 'goodAfternoon'
      : 'goodEvening'

  function handleNotificationsClick() {
    if (alertCount > 0) {
      setShowEmptyNotifications(false)
      onOpenAlerts()
      return
    }
    setShowEmptyNotifications((open) => !open)
  }

  return (
    <header className="header header-divider">
      <button
        className="icon-btn burger"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? t.navigation.close : t.navigation.open}
        aria-expanded={sidebarOpen}
      >
        <Menu
          size={22}
          className={`transition-transform duration-300 ${sidebarOpen ? 'rotate-180' : ''}`}
        />
      </button>
      <BrandLogo />
      <div className="header__greeting">
        <h1 className="page-heading-title">
          {t.dashboard[greetingKey]}, {user.name}
          <span className="wave" aria-hidden="true">👋</span>
        </h1>
        <p className="page-heading-subtitle">{t.pages.subtitles.dashboard}</p>
      </div>
      <div className="header__actions">
        <div className="dropdown" ref={periodRef}>
          <button
            className="period-btn"
            onClick={() => setPeriodOpen((open) => !open)}
            aria-haspopup="listbox"
          >
            <Calendar size={16} />
            <span>{current.label}</span>
            <ChevronDown size={15} />
          </button>
          {periodOpen && (
            <ul className="dropdown__menu" role="listbox">
              {periods.map((item) => (
                <li key={item.value}>
                  <button
                    role="option"
                    aria-selected={item.value === period}
                    className={item.value === period ? 'is-selected' : ''}
                    onClick={() => {
                      onPeriodChange(item.value)
                      setPeriodOpen(false)
                    }}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="relative" ref={notificationRef}>
          <button
            className="icon-btn bell"
            type="button"
            aria-label={
              alertCount > 0
                ? t.header.stockAlerts.replace('{count}', alertCount)
                : t.header.notifications
            }
            aria-expanded={showEmptyNotifications}
            onClick={handleNotificationsClick}
          >
            <Bell size={20} />
            {alertCount > 0 && <span className="bell__dot" />}
          </button>
          {showEmptyNotifications && (
            <div className="absolute right-0 top-full z-20 mt-2 w-56 rounded-xl border border-line bg-white p-4 text-center text-sm text-muted shadow-lg">
              {t.header.caughtUp}
            </div>
          )}
        </div>
        <ProfileMenu onSignOut={onSignOut} />
      </div>
    </header>
  )
}

export default DashboardHeader
