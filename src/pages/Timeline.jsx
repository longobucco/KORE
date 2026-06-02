import { useMemo } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { useApp } from '../context/AppContext'
import { fmt, trendColor, trendLabel } from '../utils/formatters'
import DataTag from '../components/common/DataTag'
import { phases } from '../data/athlete'
import { runningSessions, runTypes } from '../data/runningSessions'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-3 border border-border rounded px-2.5 py-2 text-xs">
      <p className="text-text-muted mb-1">{label}</p>
      {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
}

export default function Timeline() {
  const { bodyMetrics, nutritionHistory, exerciseLogs, runningSessions: runs, exercises } = useApp()

  // Combined weight + kcal timeline
  const combinedData = useMemo(() => {
    const byDate = {}
    bodyMetrics.forEach(m => {
      byDate[m.date] = { ...byDate[m.date], date: m.date, Peso: m.weightKg, Girovita: m.waistCm }
    })
    nutritionHistory.forEach(n => {
      byDate[n.date] = { ...byDate[n.date], date: n.date, Kcal: n.kcal }
    })
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date)).map(d => ({
      ...d,
      date: fmt.dateShort(d.date),
    }))
  }, [bodyMetrics, nutritionHistory])

  // Key exercise trends
  const keyExercises = ['ex_db_bench_press', 'ex_lat_pulldown', 'ex_ohp_db', 'ex_leg_press']
  const exerciseTrendData = useMemo(() => {
    const byDate = {}
    exerciseLogs.filter(l => keyExercises.includes(l.exerciseId)).forEach(log => {
      const ex = exercises.find(e => e.id === log.exerciseId)
      if (!ex) return
      if (!byDate[log.date]) byDate[log.date] = { date: log.date }
      byDate[log.date][ex.name.split(' ').slice(0, 2).join(' ')] = log.performedLoad
    })
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date)).map(d => ({
      ...d,
      date: fmt.dateShort(d.date),
    }))
  }, [exerciseLogs, exercises])

  // Milestones (auto-detected)
  const milestones = useMemo(() => {
    const ms = []
    // Weight milestones
    bodyMetrics.forEach((m, i) => {
      if (i === 0) ms.push({ date: m.date, type: 'weight', label: `Inizio: ${m.weightKg} kg`, color: 'text-accent-blue' })
    })
    if (bodyMetrics.length > 0) {
      const last = bodyMetrics[bodyMetrics.length - 1]
      ms.push({ date: last.date, type: 'weight', label: `Peso attuale: ${last.weightKg} kg`, color: 'text-accent-green' })
    }
    // Phase changes
    nutritionHistory.forEach((n, i) => {
      if (i === 0 || n.phase !== nutritionHistory[i - 1].phase) {
        ms.push({ date: n.date, type: 'phase', label: `Fase: ${phases[n.phase]?.label || n.phase}`, color: 'text-accent-purple' })
      }
    })
    // Exercise PRs (load increases)
    const byEx = {}
    exerciseLogs.forEach(log => {
      if (!byEx[log.exerciseId]) byEx[log.exerciseId] = log.performedLoad
      else if (log.performedLoad > byEx[log.exerciseId]) {
        const ex = exercises.find(e => e.id === log.exerciseId)
        if (ex) ms.push({ date: log.date, type: 'pr', label: `PR: ${ex.name.split(' ')[0]} → ${log.performedLoad} kg`, color: 'text-accent-amber' })
        byEx[log.exerciseId] = log.performedLoad
      }
    })
    return ms.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 15)
  }, [bodyMetrics, nutritionHistory, exerciseLogs, exercises])

  const exColors = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7']

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-text-primary">Storico & Timeline</h2>
        <p className="text-xs text-text-muted">Cronologia peso, calorie, carichi e performance</p>
      </div>

      {/* Weight + kcal combined chart */}
      <div className="panel">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary">Peso & Calorie nel tempo</span>
            <DataTag type="observed" />
          </div>
        </div>
        <div className="p-4 h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={combinedData} margin={{ top: 4, right: 30, bottom: 0, left: -10 }}>
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="w" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
              <YAxis yAxisId="k" orientation="right" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line yAxisId="w" type="monotone" dataKey="Peso" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} connectNulls />
              <Line yAxisId="k" type="monotone" dataKey="Kcal" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="5 3" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Exercise load trends */}
      <div className="panel">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary">Progressione Carichi (esercizi chiave)</span>
            <DataTag type="observed" />
          </div>
        </div>
        <div className="p-4 h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={exerciseTrendData} margin={{ top: 4, right: 10, bottom: 0, left: -20 }}>
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              {Object.keys(exerciseTrendData[0] || {}).filter(k => k !== 'date').map((key, i) => (
                <Line key={key} type="monotone" dataKey={key} stroke={exColors[i % exColors.length]}
                  strokeWidth={2} dot={{ r: 2 }} connectNulls />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="px-4 pb-3 flex flex-wrap gap-3">
          {Object.keys(exerciseTrendData[0] || {}).filter(k => k !== 'date').map((key, i) => (
            <span key={key} className="text-2xs flex items-center gap-1" style={{ color: exColors[i % exColors.length] }}>
              ● {key}
            </span>
          ))}
        </div>
      </div>

      {/* Running timeline */}
      <div className="panel">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary">Cronologia Corsa</span>
            <DataTag type="observed" />
          </div>
        </div>
        <div className="p-4 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={[...runs].sort((a, b) => a.date.localeCompare(b.date)).map(r => ({
                date: fmt.dateShort(r.date),
                Km: r.distanceKm,
                RPE: r.rpe,
              }))}
              margin={{ top: 4, right: 20, bottom: 0, left: -20 }}
            >
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="km" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="rpe" orientation="right" domain={[0, 10]} tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line yAxisId="km" type="monotone" dataKey="Km" stroke="#06b6d4" strokeWidth={2} dot={{ r: 2 }} />
              <Line yAxisId="rpe" type="monotone" dataKey="RPE" stroke="#f97316" strokeWidth={1.5} dot={{ r: 2 }} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Milestones */}
      <div className="panel">
        <div className="panel-header">
          <span className="text-sm font-medium text-text-primary">Milestone & Eventi</span>
          <DataTag type="computed" />
        </div>
        <div className="divide-y divide-border/30">
          {milestones.map((m, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${
                m.type === 'pr' ? 'bg-accent-amber' :
                m.type === 'phase' ? 'bg-accent-purple' :
                'bg-accent-blue'
              }`} />
              <span className="text-xs text-text-muted font-mono w-16 flex-shrink-0">{fmt.date(m.date)}</span>
              <span className={`text-xs flex-1 ${m.color}`}>{m.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
