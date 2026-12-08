import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  ScanSearch,
  Flower2,
  ShieldAlert,
  Droplets,
  MapPin,
  BarChart3,
  History,
  Settings,
  Search,
  Bell,
  User,
  Waves,
  Menu,
  X,
} from 'lucide-react'
import { oceanApi } from '../services/api'

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/detection', label: 'Underwater Object Detection', icon: ScanSearch },
  { to: '/coral', label: 'Coral Reef Classification', icon: Flower2 },
  { to: '/damage', label: 'Coral Damage Detection', icon: ShieldAlert },
  { to: '/water-quality', label: 'Water Quality Prediction', icon: Droplets },
  { to: '/ocean-map', label: 'Ocean Map', icon: MapPin },
  { to: '/models', label: 'Model Performance', icon: BarChart3 },
  { to: '/history', label: 'Prediction History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [notifOpen, setNotifOpen] = useState(false)
  const [activities, setActivities] = useState([])
  const [health, setHealth] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    oceanApi.getHealth().then(setHealth).catch(() => {})
    oceanApi.getRecentActivity(6).then((d) => setActivities(d.items || [])).catch(() => {})
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const q = searchQuery.trim().toLowerCase()
    if (!q) return
    const match = NAV_ITEMS.find((item) => item.label.toLowerCase().includes(q))
    if (match) {
      navigate(match.to)
      setSearchQuery('')
    } else {
      navigate('/history')
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-navy-900">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-68 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center shadow-sm">
              <Waves className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-900 leading-tight">AI Ocean</p>
              <p className="text-[11px] font-medium text-teal-600 tracking-wide">INTELLIGENCE</p>
            </div>
          </div>
          <button
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-50 text-sky-700 border border-sky-200/70'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">System Status</span>
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                health?.status === 'healthy' ? 'text-teal-600' : 'text-amber-600'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  health?.status === 'healthy' ? 'bg-teal-500' : 'bg-amber-500'
                }`}
              />
              {health ? `${health.models_loaded}/${health.total_models} Models` : 'Connecting...'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1">
            <button
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <form onSubmit={handleSearch} className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to module or search history..."
                className="w-full pl-9 pr-4 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              onClick={() => setNotifOpen((v) => !v)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 relative"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {activities.length > 0 && (
                <span className="w-2 h-2 bg-sky-600 rounded-full absolute top-1.5 right-1.5" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Recent Activity
                </p>
                {activities.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">No recent predictions yet.</p>
                ) : (
                  <ul className="space-y-2 max-h-64 overflow-y-auto">
                    {activities.map((a) => (
                      <li key={a.id} className="text-xs p-2 rounded-lg bg-slate-50 border border-slate-100">
                        <p className="font-medium text-navy-900">{a.summary}</p>
                        <p className="text-slate-400 mt-0.5">{a.module_name}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex items-center gap-2.5 pl-3 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-navy-900">Dr. Marine Researcher</p>
                <p className="text-[11px] text-slate-500">Oceanography Lab</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
