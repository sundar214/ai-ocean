import { Link } from 'react-router-dom'

const MODULES = [
  {
    to: '/detection',
    number: '01',
    category: 'IMAGE ANALYSIS',
    title: 'Underwater Object Detection',
    description:
      'Find marine life, underwater equipment, and debris in ocean images with AI-assisted detection.',
    action: 'Explore image detection',
    colors: { border: 'hover:border-teal-300', action: 'text-teal-900' },
  },
  {
    to: '/coral',
    number: '02',
    category: 'REEF HEALTH',
    title: 'Coral Reef Analysis',
    description:
      'Identify coral imagery and assess reef condition, including bleaching and other signs of damage.',
    action: 'Explore coral analysis',
    colors: { border: 'hover:border-rose-300', action: 'text-rose-800' },
  },
  {
    to: '/water-quality',
    number: '03',
    category: 'WATER SCIENCE',
    title: 'Water Quality Prediction',
    description:
      'Estimate oxygen, nitrate, phosphate, and pH from ocean temperature, salinity, depth, and location.',
    action: 'Explore water quality',
    colors: { border: 'hover:border-amber-300', action: 'text-amber-900' },
  },
]

export default function OverviewPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-9 px-4 py-10 sm:px-6 sm:py-14">
      <header className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-900 sm:text-sm">
          Explore the ocean with AI
        </p>
        <h1 className="mt-4 text-3xl font-bold uppercase tracking-[0.09em] text-slate-800 sm:text-5xl">
          AI Ocean Intelligence
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base sm:leading-7">
          Choose a tool to explore underwater imagery, understand coral reef health, or estimate ocean water quality.
        </p>
      </header>

      <section aria-label="AI ocean tools" className="grid gap-4 md:grid-cols-3">
        {MODULES.map(({ to, number, category, title, description, action, colors }) => (
          <Link
            key={to}
            to={to}
            className={`group flex min-h-64 flex-col rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 hover:bg-white hover:shadow-[0_4px_16px_rgba(27,45,43,0.07)] focus-visible:outline-teal-800 sm:p-6 ${colors.border}`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-semibold tracking-[0.16em] text-slate-500">{category}</span>
              <span className="text-xs font-medium tabular-nums text-slate-400">{number}</span>
            </div>
            <h2 className="mt-5 text-lg font-semibold leading-6 text-slate-800">{title}</h2>
            <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{description}</p>
            <span className={`mt-6 inline-flex items-center text-sm font-semibold ${colors.action}`}>
              {action}
            </span>
          </Link>
        ))}
      </section>
    </div>
  )
}
