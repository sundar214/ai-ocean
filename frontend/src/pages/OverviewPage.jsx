import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ScanSearch,
  Box,
  Flower2,
  ShieldAlert,
  Droplets,
  ArrowRight,
  Clock,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts'
import StatCard from '../components/StatCard'
import { oceanApi } from '../services/api'

export default function OverviewPage() {
  const [overview, setOverview] = useState(null)
  const [analytics, setAnalytics] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      oceanApi.getDashboardOverview(),
      oceanApi.getDashboardAnalytics(),
      oceanApi.getRecentActivity(8),
    ])
      .then(([ov, an, act]) => {
        setOverview(ov)
        setAnalytics(an)
        setActivity(act.items || [])
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Ocean Monitoring Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Unified marine AI telemetry across object detection, coral health, and Indian Ocean water chemistry.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/detection"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition-colors"
          >
            Run Detection <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/water-quality"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors"
          >
            Predict Water Quality
          </Link>
        </div>
      </div>

      {/* 5 Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Underwater Images"
          value={loading ? '—' : overview?.total_underwater_images ?? 0}
          subtitle="Analyzed with YOLOv8"
          icon={ScanSearch}
          accent="ocean"
        />
        <StatCard
          title="Detected Objects"
          value={loading ? '—' : overview?.total_detected_objects ?? 0}
          subtitle="Marine fauna & debris"
          icon={Box}
          accent="navy"
        />
        <StatCard
          title="Coral Classified"
          value={loading ? '—' : overview?.total_coral_classified ?? 0}
          subtitle="NOAA ESD CNN"
          icon={Flower2}
          accent="teal"
        />
        <StatCard
          title="Damage Analyses"
          value={loading ? '—' : overview?.total_coral_damage ?? 0}
          subtitle="Reef condition checks"
          icon={ShieldAlert}
          accent="amber"
        />
        <StatCard
          title="Water Predictions"
          value={loading ? '—' : overview?.total_water_quality ?? 0}
          subtitle="GLODAP Random Forest"
          icon={Droplets}
          accent="ocean"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <h2 className="text-sm font-bold text-navy-900">Detected Underwater Object Categories</h2>
          <p className="text-xs text-slate-500 mb-4">Aggregated across recent YOLOv8 inference runs</p>
          {analytics?.underwater_object_distribution?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.underwater_object_distribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Run underwater object detection to populate category distributions.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <h2 className="text-sm font-bold text-navy-900">Coral Health & Damage Distribution</h2>
          <p className="text-xs text-slate-500 mb-4">Combined classification and damage assessment counts</p>
          {analytics?.coral_classification_distribution?.length ||
          analytics?.coral_damage_distribution?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    ...(analytics.coral_classification_distribution || []).map((d) => ({
                      name: `Class: ${d.name}`,
                      count: d.count,
                    })),
                    ...(analytics.coral_damage_distribution || []).map((d) => ({
                      name: `Dmg: ${d.name}`,
                      count: d.count,
                    })),
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400">
              Classify coral reef images to view health vs. bleaching trends.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Water Quality Trend + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <h2 className="text-sm font-bold text-navy-900">Recent Water Quality Predictions (Dissolved O₂ & Nitrate)</h2>
          <p className="text-xs text-slate-500 mb-4">Historical model estimates (µmol/kg)</p>
          {analytics?.water_quality_recent_series?.length ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.water_quality_recent_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="id" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="oxygen" stroke="#0284c7" strokeWidth={2} name="Dissolved O₂" />
                  <Line type="monotone" dataKey="nitrate" stroke="#0d9488" strokeWidth={2} name="Nitrate" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex items-center justify-center text-xs text-slate-400">
              Submit water-quality predictions to visualize historical parameter trends.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5">
          <h2 className="text-sm font-bold text-navy-900 mb-3">Recent Activity</h2>
          {activity.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No inference logs recorded yet.</p>
          ) : (
            <ul className="space-y-2.5 max-h-60 overflow-y-auto">
              {activity.map((item) => (
                <li key={item.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <p className="font-medium text-navy-900">{item.summary}</p>
                  <div className="flex items-center justify-between text-slate-400 mt-1">
                    <span>{item.module_name}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {item.processing_duration_ms ? `${item.processing_duration_ms.toFixed(0)} ms` : '—'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
