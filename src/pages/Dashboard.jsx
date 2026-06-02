import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts'
import { Scale, Flame, TrendingUp, ChevronRight, Plus } from 'lucide-react'
import { useApp } from '../context/AppContext'
import KpiCard from '../components/common/KpiCard'
import AlertItem from '../components/common/AlertItem'
import DataTag from '../components/common/DataTag'
import {
  fmt, trendLabel, trendColor, progressStatusLabel, progressStatusColor,
} from '../utils/formatters'
import { evaluateVolumeStatus as evs } from '../utils/aiEngine'
import { muscleGroupLabels } from '../data/exercises'

// ── Weight Modal ───────────────────────────────────────────────────────────────
function AddWeightModal({ onClose, onSaveDaily, onSaveWeekly }) {
  const [tab, setTab] = useState('daily')
  const today = new Date().toISOString().split('T')[0]
  const [daily, setDaily] = useState({ date: today, weightKg: '' })
  const [weekly, setWeekly] = useState({ date: today, weightKg: '', waistCm: '', notes: '' })

  const handleSave = () => {
    if (tab === 'daily') {
      if (!daily.date || !daily.weightKg) return
      onSaveDaily({ date: daily.date, weightKg: +daily.weightKg })
    } else {
      if (!weekly.date || !weekly.weightKg) return
      onSaveWeekly({
        date: weekly.date,
        weightKg: +weekly.weightKg,
        waistCm: weekly.waistCm ? +weekly.waistCm : null,
        notes: weekly.notes,
      })
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-border rounded-xl w-full max-w-sm">
        <div className="panel-header">
          <span className="text-sm font-semibold text-text-primary">Registra Peso</span>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>
        {/* Tabs */}
        <div className="flex border-b border-border">
          {[['daily', 'Peso giornaliero'], ['weekly', 'Check-in settimanale']].map(([t, l]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-xs font-medium transition-colors ${
                tab === t ? 'text-accent-blue border-b-2 border-accent-blue' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="p-4 space-y-3">
          {tab === 'daily' ? (
            <>
              <WRow label="Data">
                <input type="date" value={daily.date} onChange={e => setDaily(d => ({ ...d, date: e.target.value }))} className="input-field" />
              </WRow>
              <WRow label="Peso (kg) *">
                <input type="number" value={daily.weightKg} onChange={e => setDaily(d => ({ ...d, weightKg: e.target.value }))} className="input-field" step="0.1" min={30} max={200} placeholder="68.5" />
              </WRow>
            </>
          ) : (
            <>
              <WRow label="Data">
                <input type="date" value={weekly.date} onChange={e => setWeekly(d => ({ ...d, date: e.target.value }))} className="input-field" />
              </WRow>
              <WRow label="Peso (kg) *">
                <input type="number" value={weekly.weightKg} onChange={e => setWeekly(d => ({ ...d, weightKg: e.target.value }))} className="input-field" step="0.1" min={30} max={200} placeholder="68.2" />
              </WRow>
              <WRow label="Girovita (cm)">
                <input type="number" value={weekly.waistCm} onChange={e => setWeekly(d => ({ ...d, waistCm: e.target.value }))} className="input-field" step="0.5" placeholder="80" />
              </WRow>
              <WRow label="Note">
                <input type="text" value={weekly.notes} onChange={e => setWeekly(d => ({ ...d, notes: e.target.value }))} className="input-field" placeholder="..." />
              </WRow>
            </>
          )}
        </div>
        <div className="px-4 pb-4 flex items-center justify-between">
          <span className="text-2xs text-text-muted">* obbligatorio</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost">Annulla</button>
            <button
              onClick={handleSave}
              disabled={tab === 'daily' ? (!daily.date || !daily.weightKg) : (!weekly.date || !weekly.weightKg)}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Salva
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function WRow({ label, children }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-text-muted w-28 flex-shrink-0">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-3 border border-border rounded px-2.5 py-2 text-xs">
      <p className="text-text-muted mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value} kg
        </p>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const {
    currentWeight, weeklyAvg, weightTrend,
    bodyMetrics, dailyWeights,
    nutritionPhase, currentPhaseData,
    aiAssessment, exercises, exerciseLogs,
    runningSessions, weeklyVolume, athlete,
    addBodyMetric, addDailyWeight,
  } = useApp()
  const [showWeightModal, setShowWeightModal] = useState(false)

  // Chart data — daily weights if available, otherwise weekly check-ins
  const weightChartData = useMemo(() => {
    const source = dailyWeights.length > 0 ? dailyWeights.slice(-14) : bodyMetrics.slice(-8)
    return source.map(m => ({ date: fmt.dateShort(m.date), Peso: m.weightKg }))
  }, [dailyWeights, bodyMetrics])

  const surplus = nutritionPhase.currentKcal - nutritionPhase.maintenanceKcal

  // Top 5 exercises by status
  const exerciseSummary = useMemo(() => {
    return aiAssessment.exerciseStatuses.slice(0, 6)
  }, [aiAssessment])

  // Volume chart
  const volumeData = useMemo(() => {
    return Object.entries(weeklyVolume)
      .filter(([m, v]) => v > 0 && muscleGroupLabels[m])
      .sort((a, b) => b[1] - a[1])
      .map(([m, v]) => {
        const status = evs(m, v)
        return { muscle: muscleGroupLabels[m], sets: v, status: status.status }
      })
  }, [weeklyVolume])

  // Last 5 runs
  const recentRuns = useMemo(() =>
    [...runningSessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
    [runningSessions])

  const programStatus = aiAssessment.programSummary.overallStatus
  const programStatusConfig = {
    good: { label: 'Ottimo', color: 'text-accent-green', bg: 'bg-emerald-900/20 border-emerald-700/40' },
    ok: { label: 'Buono', color: 'text-accent-blue', bg: 'bg-blue-900/20 border-blue-700/40' },
    attention: { label: 'Attenzione', color: 'text-accent-amber', bg: 'bg-amber-900/20 border-amber-700/40' },
  }[programStatus] || { label: 'Ok', color: 'text-accent-blue', bg: 'bg-blue-900/20 border-blue-700/40' }

  const volumeBarColor = (status) => {
    const map = { low: '#f59e0b', ok: '#3b82f6', optimal: '#22c55e', high: '#ef4444' }
    return map[status] || '#64748b'
  }

  return (
    <div className="space-y-5">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <KpiCard
          label="Peso attuale"
          value={fmt.weight(currentWeight)}
          sub={`Target: ${fmt.weight(athlete.goalWeightKg)}`}
          dataType="observed"
          icon={Scale}
          accentColor="text-accent-blue"
        />
        <KpiCard
          label="Media 7 giorni"
          value={fmt.weight(weeklyAvg)}
          sub={`Trend: ${trendLabel(weightTrend.trend)}`}
          dataType="computed"
        >
          <span className={`text-2xs font-medium ${trendColor(weightTrend.trend)}`}>
            {weightTrend.rateKgPerWeek != null && `${fmt.diff(weightTrend.rateKgPerWeek)} kg/sett`}
          </span>
        </KpiCard>
        <KpiCard
          label="Calorie attuali"
          value={fmt.kcal(nutritionPhase.currentKcal)}
          sub={`${surplus >= 0 ? 'Surplus' : 'Deficit'} ${Math.abs(surplus)} kcal`}
          dataType="observed"
          icon={Flame}
          accentColor="text-accent-amber"
        />
        <KpiCard
          label="Kcal raccomandate"
          value={fmt.kcal(aiAssessment.calorieRecommendation)}
          sub="Suggerimento AI"
          dataType="ai"
        />
        <KpiCard
          label="Proteine target"
          value={fmt.protein(nutritionPhase.proteinTargetG)}
          sub={`Attuali: ${fmt.protein(nutritionPhase.currentProteinG)}`}
          dataType="target"
        />
        <KpiCard
          label="Prog. in avanzamento"
          value={`${aiAssessment.programSummary.improvingExercises}/${exercises.length}`}
          sub={`${aiAssessment.programSummary.stalledExercises} in stallo`}
          dataType="computed"
          icon={TrendingUp}
          accentColor="text-accent-green"
        />
        <KpiCard
          label="Stato programma"
          value={programStatus.toUpperCase()}
          dataType="computed"
        >
          <span className={`text-xs font-medium ${programStatusConfig.color}`}>{programStatusConfig.label}</span>
        </KpiCard>
      </div>

      {/* Middle row: weight chart + volume */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Weight trend chart */}
        <div className="panel lg:col-span-3">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Andamento Peso</span>
              <DataTag type="observed" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-text-muted">
                {dailyWeights.length > 0 ? 'ultimi 14 giorni' : 'ultime 8 rilevazioni'}
              </span>
              <button
                onClick={() => setShowWeightModal(true)}
                className="btn-ghost btn-sm flex items-center gap-1 border border-border text-xs"
              >
                <Plus size={11} /> Peso
              </button>
            </div>
          </div>
          <div className="p-4 h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weightChartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone" dataKey="Peso" stroke="#3b82f6"
                  strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly volume */}
        <div className="panel lg:col-span-2">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Volume Settimanale</span>
              <DataTag type="computed" />
            </div>
            <span className="text-xs text-text-muted">set/muscolo</span>
          </div>
          <div className="p-4" style={{ height: Math.max(180, volumeData.length * 26 + 16) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={volumeData} layout="vertical" margin={{ top: 0, right: 20, bottom: 0, left: 4 }}>
                <XAxis type="number" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="muscle" type="category" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={80} />
                <Tooltip
                  formatter={(v) => [`${v} set`, '']}
                  contentStyle={{ background: '#22303f', border: '1px solid #2d3748', borderRadius: 6, fontSize: 11 }}
                  labelStyle={{ color: '#94a3b8' }}
                />
                <Bar dataKey="sets" radius={[0, 3, 3, 0]}>
                  {volumeData.map((entry, i) => (
                    <Cell key={i} fill={volumeBarColor(entry.status)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom row: exercises + runs + alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Exercise status */}
        <div className="panel">
          <div className="panel-header">
            <span className="text-sm font-medium text-text-primary">Stato Esercizi</span>
            <Link to="/exercises" className="text-xs text-accent-blue hover:underline flex items-center gap-0.5">
              Tutti <ChevronRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {exerciseSummary.map(ex => (
              <div key={ex.exerciseId} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs text-text-primary truncate flex-1">{ex.exerciseName}</span>
                <span className={`text-xs font-medium flex-shrink-0 ${progressStatusColor(ex.status)}`}>
                  {progressStatusLabel(ex.status)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent runs */}
        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Corse Recenti</span>
              <DataTag type="observed" />
            </div>
            <Link to="/running" className="text-xs text-accent-blue hover:underline flex items-center gap-0.5">
              Tutte <ChevronRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-border">
            {recentRuns.map(run => (
              <div key={run.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-text-primary">{fmt.date(run.date)}</p>
                  <p className="text-2xs text-text-muted">{run.type.replace('_', ' ')} · {fmt.km(run.distanceKm)}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs text-text-secondary font-mono">{run.paceMinPerKm}<span className="text-text-muted">/km</span></p>
                  <p className="text-2xs text-text-muted">RPE {run.rpe}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Alerts */}
        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Alert AI</span>
              {aiAssessment.alerts.length > 0 && (
                <span className="bg-accent-amber/20 text-accent-amber text-2xs font-medium px-1.5 py-0.5 rounded border border-amber-700/40">
                  {aiAssessment.alerts.length}
                </span>
              )}
              <DataTag type="ai" />
            </div>
            <Link to="/ai" className="text-xs text-accent-blue hover:underline flex items-center gap-0.5">
              Dettaglio <ChevronRight size={12} />
            </Link>
          </div>
          <div className="p-3 space-y-2">
            {aiAssessment.alerts.length === 0 ? (
              <p className="text-xs text-text-muted py-2">Nessun alert attivo. Programma in ordine.</p>
            ) : (
              aiAssessment.alerts.slice(0, 3).map((alert, i) => (
                <AlertItem key={i} alert={alert} expanded={false} />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Phase info strip */}
      <div className="panel">
        <div className="p-4 flex flex-wrap items-center gap-6">
          <div>
            <span className="text-xs text-text-muted block mb-0.5">Fase attuale</span>
            <span className={`px-2 py-1 rounded text-xs font-medium border ${currentPhaseData.bgClass}`}>
              {currentPhaseData.label}
            </span>
          </div>
          <StatInline label="Mantenimento stimato" value={fmt.kcal(nutritionPhase.maintenanceKcal)} type="computed" />
          <StatInline label="Target fase" value={fmt.kcal(nutritionPhase.targetKcal)} type="target" />
          <StatInline label="Peso target" value={fmt.weight(nutritionPhase.targetWeightKg)} type="target" />
          <StatInline label="Durata stimata" value={`${nutritionPhase.estimatedDurationWeeks} sett.`} type="target" />
          <StatInline label="Settimane (fase)" value={`${nutritionPhase.weeksSoFar} / ${nutritionPhase.estimatedDurationWeeks}`} type="computed" />
          <StatInline label="Proteine target" value={fmt.protein(nutritionPhase.proteinTargetG)} type="target" />
        </div>
      </div>

      {showWeightModal && (
        <AddWeightModal
          onClose={() => setShowWeightModal(false)}
          onSaveDaily={addDailyWeight}
          onSaveWeekly={addBodyMetric}
        />
      )}
    </div>
  )
}

function StatInline({ label, value, type }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-2xs text-text-muted">{label}</span>
      <div className="flex items-center gap-1">
        <span className="text-sm font-medium text-text-primary">{value}</span>
        <DataTag type={type} />
      </div>
    </div>
  )
}
