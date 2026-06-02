import { useState } from 'react'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { Flame, Target, TrendingUp } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { phases } from '../data/athlete'
import { fmt } from '../utils/formatters'
import DataTag from '../components/common/DataTag'
import AlertItem from '../components/common/AlertItem'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-3 border border-border rounded px-2.5 py-2 text-xs">
      <p className="text-text-muted mb-1">{label}</p>
      {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
}

function EditField({ label, children }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-text-muted w-44 flex-shrink-0">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  )
}

export default function Nutrition() {
  const {
    nutritionPhase, nutritionHistory, updateNutrition, addNutritionEntry,
    currentPhaseData, athlete, aiAssessment,
  } = useApp()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(nutritionPhase)
  const set = (k, v) => setDraft(d => ({ ...d, [k]: v }))
  const setRule = (k, v) => setDraft(d => ({ ...d, rules: { ...d.rules, [k]: v } }))

  const surplus = nutritionPhase.currentKcal - nutritionPhase.maintenanceKcal
  const nutritionAlerts = aiAssessment.alerts.filter(a =>
    ['surplus_too_low', 'deficit_out_of_range', 'mini_cut_warning'].includes(a.type)
  )
  const nutritionRecs = aiAssessment.nutritionRecommendations || []

  const phaseProgress = Math.min(100, Math.round((nutritionPhase.weeksSoFar / nutritionPhase.estimatedDurationWeeks) * 100))
  const weightProgress = nutritionPhase.targetWeightKg && athlete.currentWeightKg
    ? Math.min(100, Math.max(0, Math.round(
        ((athlete.currentWeightKg - (athlete.currentWeightKg - 1.8)) /
          (nutritionPhase.targetWeightKg - (athlete.currentWeightKg - 1.8))) * 100
      )))
    : 0

  const handleSave = () => {
    if (+draft.currentKcal !== nutritionPhase.currentKcal || +draft.currentProteinG !== nutritionPhase.currentProteinG) {
      addNutritionEntry({
        date: new Date().toISOString().split('T')[0],
        kcal: +draft.currentKcal,
        protein: +draft.currentProteinG,
        phase: draft.phase || nutritionPhase.phase,
      })
    }
    updateNutrition(draft)
    setEditing(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Nutrizione & Fasi</h2>
          <p className="text-xs text-text-muted">Gestione calorie, surplus/deficit, obiettivi di fase</p>
        </div>
        <div className="flex items-center gap-2">
          {editing && (
            <button onClick={() => { setDraft(nutritionPhase); setEditing(false) }} className="btn-ghost">
              Annulla
            </button>
          )}
          <button
            onClick={() => {
              if (editing) { handleSave() }
              else { setDraft(nutritionPhase); setEditing(true) }
            }}
            className={editing ? 'btn-primary' : 'btn-ghost border border-border'}
          >
            {editing ? 'Salva' : 'Modifica'}
          </button>
        </div>
      </div>

      {/* Inline edit form */}
      {editing && (
        <div className="panel p-4 space-y-3 border border-accent-blue/30">
          <p className="text-xs font-medium text-accent-blue mb-2">Modifica parametri nutrizionali</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <EditField label="Fase">
              <select value={draft.phase} onChange={e => set('phase', e.target.value)} className="input-field">
                {Object.entries(phases).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </EditField>
            <EditField label="Kcal attuali">
              <input type="number" value={draft.currentKcal} onChange={e => set('currentKcal', +e.target.value)} className="input-field" min={1000} max={6000} step={50} />
            </EditField>
            <EditField label="Mantenimento (kcal)">
              <input type="number" value={draft.maintenanceKcal} onChange={e => set('maintenanceKcal', +e.target.value)} className="input-field" min={1500} max={5000} step={50} />
            </EditField>
            <EditField label="Proteine attuali (g)">
              <input type="number" value={draft.currentProteinG} onChange={e => set('currentProteinG', +e.target.value)} className="input-field" min={50} max={400} step={5} />
            </EditField>
            <EditField label="Proteine target (g)">
              <input type="number" value={draft.proteinTargetG} onChange={e => set('proteinTargetG', +e.target.value)} className="input-field" min={50} max={400} step={5} />
            </EditField>
            <EditField label="Peso target (kg)">
              <input type="number" value={draft.targetWeightKg || ''} onChange={e => set('targetWeightKg', +e.target.value)} className="input-field" min={40} max={150} step={0.5} />
            </EditField>
            <EditField label="Settimane fase completate">
              <input type="number" value={draft.weeksSoFar} onChange={e => set('weeksSoFar', +e.target.value)} className="input-field" min={0} max={52} />
            </EditField>
            <EditField label="Durata stimata fase (sett.)">
              <input type="number" value={draft.estimatedDurationWeeks} onChange={e => set('estimatedDurationWeeks', +e.target.value)} className="input-field" min={1} max={52} />
            </EditField>
          </div>
          <div className="border-t border-border pt-3 space-y-3">
            <p className="text-xs font-medium text-text-secondary">Regole di progressione</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <EditField label="Stallo peso prima di aumentare kcal (sett.)">
                <input type="number" value={draft.rules?.increaseCaloriesIfWeightStallsWeeks ?? 2} onChange={e => setRule('increaseCaloriesIfWeightStallsWeeks', +e.target.value)} className="input-field" min={1} max={8} />
              </EditField>
              <EditField label="Step aumento kcal">
                <input type="number" value={draft.rules?.increaseStepKcal ?? 100} onChange={e => setRule('increaseStepKcal', +e.target.value)} className="input-field" min={50} max={500} step={50} />
              </EditField>
              <EditField label="Mini-cut se girovita aumenta di (cm)">
                <input type="number" value={draft.rules?.miniCutIfWaistRisesTooCm ?? 3} onChange={e => setRule('miniCutIfWaistRisesTooCm', +e.target.value)} className="input-field" min={1} max={10} step={0.5} />
              </EditField>
              <EditField label="Mini-cut se peso/sett > (kg)">
                <input type="number" value={draft.rules?.miniCutIfWeightGainPerWeekExceedsKg ?? 0.5} onChange={e => setRule('miniCutIfWeightGainPerWeekExceedsKg', +e.target.value)} className="input-field" min={0.1} max={2} step={0.1} />
              </EditField>
            </div>
          </div>
          <EditField label="Note di fase">
            <input type="text" value={draft.notes || ''} onChange={e => set('notes', e.target.value)} className="input-field" placeholder="Note sulla fase..." />
          </EditField>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="kpi-card">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-text-muted">Fase attuale</span>
            <DataTag type="observed" />
          </div>
          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${currentPhaseData.bgClass}`}>
            {currentPhaseData.label}
          </span>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-text-muted">Kcal attuali</span>
            <DataTag type="observed" />
          </div>
          <span className="text-xl font-semibold text-text-primary">{nutritionPhase.currentKcal.toLocaleString()}</span>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-text-muted">Mantenimento</span>
            <DataTag type="computed" />
          </div>
          <span className="text-xl font-semibold text-text-primary">{nutritionPhase.maintenanceKcal.toLocaleString()}</span>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-text-muted">{surplus >= 0 ? 'Surplus' : 'Deficit'}</span>
            <DataTag type="computed" />
          </div>
          <span className={`text-xl font-semibold ${surplus >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
            {surplus >= 0 ? '+' : ''}{surplus} kcal
          </span>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-text-muted">Proteine target</span>
            <DataTag type="target" />
          </div>
          <span className="text-xl font-semibold text-text-primary">{nutritionPhase.proteinTargetG} g</span>
          <p className="text-2xs text-text-muted mt-0.5">
            {(nutritionPhase.proteinTargetG / athlete.currentWeightKg).toFixed(1)} g/kg
          </p>
        </div>
        <div className="kpi-card">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-text-muted">Settimane fase</span>
            <DataTag type="computed" />
          </div>
          <span className="text-xl font-semibold text-text-primary">{nutritionPhase.weeksSoFar}</span>
          <p className="text-2xs text-text-muted">/ {nutritionPhase.estimatedDurationWeeks} sett.</p>
        </div>
      </div>

      {/* Progress bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="panel p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-text-primary">Avanzamento fase</span>
            <DataTag type="computed" />
          </div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-2xs text-text-muted">Sett. {nutritionPhase.weeksSoFar} / {nutritionPhase.estimatedDurationWeeks}</span>
            <span className="text-2xs text-text-secondary font-medium">{phaseProgress}%</span>
          </div>
          <div className="w-full bg-surface-3 rounded-full h-2">
            <div className="bg-accent-blue h-2 rounded-full transition-all" style={{ width: `${phaseProgress}%` }} />
          </div>
          <div className="flex justify-between mt-2 text-2xs text-text-muted">
            <span>Inizio: {fmt.date(nutritionPhase.startDate)}</span>
            <span>Target: {fmt.weight(nutritionPhase.targetWeightKg)}</span>
          </div>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-text-primary">Macros raccomandati AI</span>
            <DataTag type="ai" />
          </div>
          {nutritionRecs.length > 0 ? (
            <div className="space-y-2">
              {nutritionRecs.map((rec, i) => (
                <div key={i} className="bg-surface-3 rounded p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-primary font-medium">
                      {rec.type === 'increase_calories' ? '↑ Aumenta calorie' : '↓ Riduci calorie'}
                    </span>
                    <span className="text-xs text-accent-blue font-mono">{rec.newKcal?.toLocaleString()} kcal</span>
                  </div>
                  <p className="text-2xs text-text-muted mt-1">{rec.reason}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-text-muted">Calorie attuali nella norma per la fase.</p>
          )}
        </div>
      </div>

      {/* Calories history chart */}
      <div className="panel">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary">Storico Calorie</span>
            <DataTag type="observed" />
          </div>
        </div>
        <div className="p-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={nutritionHistory.map(h => ({ date: fmt.dateShort(h.date), Kcal: h.kcal, Proteine: h.protein }))}
              margin={{ top: 4, right: 20, bottom: 0, left: 0 }}
            >
              <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine yAxisId="left" y={nutritionPhase.maintenanceKcal} stroke="#64748b" strokeDasharray="3 3" label={{ value: 'Mant.', position: 'right', fill: '#64748b', fontSize: 9 }} />
              <Line yAxisId="left" type="monotone" dataKey="Kcal" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
              <Line yAxisId="right" type="monotone" dataKey="Proteine" stroke="#22c55e" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Alerts + phase settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Nutrition alerts */}
        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Alert Nutrizionali</span>
              <DataTag type="ai" />
            </div>
          </div>
          <div className="p-3 space-y-2">
            {nutritionAlerts.length === 0 ? (
              <p className="text-xs text-text-muted py-2">Nessun alert nutrizionale attivo.</p>
            ) : (
              nutritionAlerts.map((a, i) => <AlertItem key={i} alert={a} expanded />)
            )}
          </div>
        </div>

        {/* Phase rules */}
        <div className="panel">
          <div className="panel-header">
            <span className="text-sm font-medium text-text-primary">Regole di Fase Attive</span>
          </div>
          <div className="p-4 space-y-3 text-xs">
            <RuleRow
              label="Aumenta kcal se peso stagna per"
              value={`${nutritionPhase.rules.increaseCaloriesIfWeightStallsWeeks} settimane`}
              type="target"
            />
            <RuleRow
              label="Step aumento calorie"
              value={`+${nutritionPhase.rules.increaseStepKcal} kcal`}
              type="target"
            />
            <RuleRow
              label="Mini-cut se girovita > "
              value={`+${nutritionPhase.rules.miniCutIfWaistRisesTooCm} cm`}
              type="target"
            />
            <RuleRow
              label="Mini-cut se peso/sett > "
              value={`${nutritionPhase.rules.miniCutIfWeightGainPerWeekExceedsKg} kg`}
              type="target"
            />
            <div className="pt-2 border-t border-border">
              <p className="text-2xs text-text-muted">{nutritionPhase.notes}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function RuleRow({ label, value, type }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-muted">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className="text-text-primary font-medium">{value}</span>
        <DataTag type={type} />
      </div>
    </div>
  )
}
