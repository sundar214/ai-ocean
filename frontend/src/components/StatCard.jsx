export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'ocean' }) {
  const accentMap = {
    ocean: 'bg-sky-50 text-sky-700 border-sky-100',
    teal: 'bg-teal-50 text-teal-700 border-teal-100',
    navy: 'bg-slate-100 text-navy-900 border-slate-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 flex items-start justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
        <p className="mt-2 text-2xl font-bold text-navy-900">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`p-2.5 rounded-lg border ${accentMap[accent] || accentMap.ocean}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  )
}
