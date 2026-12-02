import { NavLink } from 'react-router-dom'
import { CircleHelp, Home, Package, Settings, TrendingUp } from 'lucide-react'
import { useAppTranslations } from '../context/LanguageContext'

const links = [
  { to: '/dashboard', id: 'dashboard', icon: Home, end: true },
  { to: '/inventory', id: 'inventory', icon: Package },
  { to: '/analytics', id: 'analytics', icon: TrendingUp },
  { to: '/help', id: 'help', icon: CircleHelp },
  { to: '/settings', id: 'settings', icon: Settings },
]

function DashboardSidebar({ open, onNavigate }) {
  const t = useAppTranslations()

  return (
    <aside className="sidebar" aria-hidden={!open}>
      <nav className="sidebar__nav">
        {links.map(({ to, id, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            tabIndex={open ? 0 : -1}
            onClick={onNavigate}
            className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
          >
            <Icon size={19} strokeWidth={2} />
            <span>{t.navigation.pages[id]}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}

export default DashboardSidebar
