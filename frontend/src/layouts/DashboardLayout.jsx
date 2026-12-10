import { Link, Outlet, useLocation } from 'react-router-dom'

export default function DashboardLayout() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'

  return (
    <div className="min-h-screen bg-[#f5f7f4] text-slate-800">
      {!isHome && (
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-14 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
            <Link
              to="/"
              className="inline-flex items-center rounded-md px-2 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-teal-50 hover:text-teal-900"
            >
              Back to all modules
            </Link>
          </div>
        </header>
      )}

      <main className="mx-auto w-full max-w-7xl">
        <Outlet />
      </main>
    </div>
  )
}
