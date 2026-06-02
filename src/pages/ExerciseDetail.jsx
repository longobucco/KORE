import { useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts'
import { ArrowLeft, Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { muscleGroupLabels } from '../data/exercises'
import { fmt, progressStatusColor, progressStatusLabel, techniqueColor, techniqueLabel, confidenceLabel } from '../utils/formatters'
import DataTag from '../components/common/DataTag'

const techniqueOptions = [
  { value: 'perfect', label: 'Perfetta' },
  { value: 'good', label: 'Buona' },
  { value: 'moderate', label: 'Accettabile' },
  { value: 'poor', label: 'Da migliorare' },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-3 border border-border rounded px-2.5 py-2 text-xs">
      <p className="text-text-muted mb-1">{label}</p>
      {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
}

// ── Add Log Modal ──────────────────────────────────────────────────────────────
function AddLogModal({ exercise, onClose, onSave }) {
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    performedLoad: exercise.currentLoad.value,
    performedSets: exercise.currentVolume.sets,
    performedReps: Array(exercise.currentVolume.sets).fill(exercise.currentVolume.reps).join(', '),
    rir: '',
    techniqueQuality: exercise.techniqueQuality,
    pain: false,
    notes: '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.date || !form.performedLoad) return
    const repsArray = form.performedReps
      .split(/[,\s]+/)
      .map(r => parseInt(r, 10))
      .filter(n => !isNaN(n) && n > 0)
    if (repsArray.length === 0) return
    onSave({
      exerciseId: exercise.id,
      date: form.date,
      performedLoad: +form.performedLoad,
      performedSets: repsArray.length,
      performedReps: repsArray,
      rir: form.rir !== '' ? +form.rir : null,
      techniqueQuality: form.techniqueQuality,
      pain: form.pain,
      notes: form.notes,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-border rounded-xl w-full max-w-md">
        <div className="panel-header">
          <span className="text-sm font-semibold text-text-primary">Registra Sessione</span>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>
        <div className="p-4 space-y-3">
          <Row label="Data">
            <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className="input-field" />
          </Row>
          <Row label="Carico (kg) *">
            <input type="number" value={form.performedLoad} onChange={e => set('performedLoad', e.target.value)} className="input-field" step="0.5" min={0} />
          </Row>
          <Row label="Reps per set *">
            <input
              type="text"
              value={form.performedReps}
              onChange={e => set('performedReps', e.target.value)}
              className="input-field"
              placeholder="es. 10, 10, 9 (una per set)"
            />
          </Row>
          <Row label="RIR">
            <input type="number" value={form.rir} onChange={e => set('rir', e.target.value)} className="input-field" min={0} max={5} placeholder="0–5" />
          </Row>
          <Row label="Tecnica">
            <select value={form.techniqueQuality} onChange={e => set('techniqueQuality', e.target.value)} className="input-field">
              {techniqueOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Row>
          <Row label="Dolore/disagio">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.pain} onChange={e => set('pain', e.target.checked)} className="accent-accent-red" />
              <span className="text-xs text-text-secondary">Sì</span>
            </label>
          </Row>
          <Row label="Note">
            <input type="text" value={form.notes} onChange={e => set('notes', e.target.value)} className="input-field" placeholder="..." />
          </Row>
        </div>
        <div className="px-4 pb-4 flex items-center justify-between">
          <span className="text-2xs text-text-muted">* obbligatorio</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost">Annulla</button>
            <button
              onClick={handleSave}
              disabled={!form.date || !form.performedLoad || !form.performedReps}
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

// ── Edit Exercise Modal ────────────────────────────────────────────────────────
function EditExerciseModal({ exercise, onClose, onSave }) {
  const [form, setForm] = useState({
    loadValue: exercise.currentLoad.value,
    loadUnit: exercise.currentLoad.unit,
    sets: exercise.currentVolume.sets,
    reps: exercise.currentVolume.reps,
    techniqueQuality: exercise.techniqueQuality,
    targetShort: exercise.targets.shortTerm,
    targetMonth: exercise.targets.nextMonth,
    notes: exercise.notes || '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    onSave({
      currentLoad: { ...exercise.currentLoad, value: +form.loadValue, unit: form.loadUnit },
      currentVolume: { sets: +form.sets, reps: form.reps },
      techniqueQuality: form.techniqueQuality,
      targets: { ...exercise.targets, shortTerm: form.targetShort, nextMonth: form.targetMonth },
      notes: form.notes,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-border rounded-xl w-full max-w-md">
        <div className="panel-header">
          <span className="text-sm font-semibold text-text-primary">Modifica Esercizio</span>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>
        <div className="p-4 space-y-3">
          <Row label="Carico attuale">
            <div className="flex gap-2">
              <input type="number" value={form.loadValue} onChange={e => set('loadValue', e.target.value)} className="input-field" step="0.5" min={0} />
              <input type="text" value={form.loadUnit} onChange={e => set('loadUnit', e.target.value)} className="input-field" style={{ width: 56 }} placeholder="kg" />
            </div>
          </Row>
          <Row label="Serie × Reps">
            <div className="flex gap-2 items-center">
              <input type="number" value={form.sets} onChange={e => set('sets', e.target.value)} className="input-field" min={1} max={10} />
              <span className="text-text-muted text-xs">×</span>
              <input type="text" value={form.reps} onChange={e => set('reps', e.target.value)} className="input-field" placeholder="10" />
            </div>
          </Row>
          <Row label="Tecnica">
            <select value={form.techniqueQuality} onChange={e => set('techniqueQuality', e.target.value)} className="input-field">
              {techniqueOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Row>
          <Row label="Target breve">
            <input type="text" value={form.targetShort} onChange={e => set('targetShort', e.target.value)} className="input-field" placeholder="es. 4x10 @ 20 kg" />
          </Row>
          <Row label="Target mese">
            <input type="text" value={form.targetMonth} onChange={e => set('targetMonth', e.target.value)} className="input-field" placeholder="es. 4x12 @ 22 kg" />
          </Row>
          <Row label="Note">
            <input type="text" value={form.notes} onChange={e => set('notes', e.target.value)} className="input-field" placeholder="..." />
          </Row>
        </div>
        <div className="px-4 pb-4 flex justify-end gap-2">
          <button onClick={onClose} className="btn-ghost">Annulla</button>
          <button onClick={handleSave} className="btn-primary">Salva</button>
        </div>
      </div>
    </div>
  )
}

function Row({ label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-xs text-text-muted w-32 flex-shrink-0 pt-1.5">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  )
}

// ── Target circular progress ───────────────────────────────────────────────────
function parseTargetLoad(str) {
  if (!str) return null
  const m = str.match(/@\s*([\d.]+)(?:\s*[-–]\s*[\d.]+)?\s*kg/)
  if (m) return parseFloat(m[1])
  const m2 = str.match(/([\d.]+)\s*kg/)
  if (m2) return parseFloat(m2[1])
  return null
}

function CircleProgress({ label, targetStr, currentValue, color }) {
  const SIZE = 68
  const STROKE = 5
  const r = (SIZE - STROKE * 2) / 2
  const circ = 2 * Math.PI * r
  const target = parseTargetLoad(targetStr)
  const pct = (target && currentValue && target > 0)
    ? Math.min(100, Math.round((currentValue / target) * 100))
    : null
  const offset = pct !== null ? circ * (1 - pct / 100) : circ

  return (
    <div className="flex flex-col items-center gap-1.5 min-w-0">
      <div className="relative flex-shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={r} fill="none" stroke="#2d3748" strokeWidth={STROKE} />
          <circle
            cx={SIZE / 2} cy={SIZE / 2} r={r} fill="none"
            stroke={pct !== null ? color : '#3f4f60'}
            strokeWidth={STROKE}
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.4s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xs font-semibold text-text-primary">
            {pct !== null ? `${pct}%` : '—'}
          </span>
        </div>
      </div>
      <span className="text-2xs font-medium" style={{ color }}>{label}</span>
      <span className="text-2xs text-text-muted text-center leading-snug max-w-[90px]">{targetStr || '—'}</span>
    </div>
  )
}

// ── Main ExerciseDetail ────────────────────────────────────────────────────────
export default function ExerciseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { exercises, exerciseLogs, aiAssessment, addExerciseLog, deleteExerciseLog, updateExercise } = useApp()

  const [showLogModal, setShowLogModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)

  const ex = exercises.find(e => e.id === id)
  const logs = useMemo(() =>
    exerciseLogs.filter(l => l.exerciseId === id).sort((a, b) => a.date.localeCompare(b.date)),
    [exerciseLogs, id])

  const aiStatus = aiAssessment.exerciseStatuses.find(s => s.exerciseId === id)

  if (!ex) return (
    <div className="text-text-muted text-sm p-8">Esercizio non trovato.</div>
  )

  const loadChartData = logs.map(l => ({
    date: fmt.dateShort(l.date),
    Carico: l.performedLoad,
    'Rep medie': +(l.performedReps.reduce((a, b) => a + b, 0) / l.performedReps.length).toFixed(1),
  }))

  const repsChartData = logs.map(l => ({
    date: fmt.dateShort(l.date),
    'Reps totali': l.performedReps.reduce((a, b) => a + b, 0),
  }))

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-1.5 rounded hover:bg-surface-3 text-text-muted hover:text-text-primary transition-colors mt-0.5"
        >
          <ArrowLeft size={15} />
        </button>
        <div className="flex-1">
          <h2 className="text-base font-semibold text-text-primary">{ex.name}</h2>
          <div className="flex items-center gap-3 mt-1 text-xs text-text-secondary">
            <span>{muscleGroupLabels[ex.muscleGroupPrimary]}</span>
            <span>·</span>
            <span>{ex.muscleGroupsSecondary.map(m => muscleGroupLabels[m] || m).join(', ')}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowEditModal(true)}
            className="btn-ghost border border-border flex items-center gap-1.5 text-xs"
          >
            <Pencil size={12} /> Modifica
          </button>
          <button
            onClick={() => setShowLogModal(true)}
            className="btn-primary flex items-center gap-1.5 text-xs"
          >
            <Plus size={12} /> Registra
          </button>
        </div>
        {aiStatus && (
          <div className="text-right flex-shrink-0">
            <span className={`text-sm font-semibold ${progressStatusColor(aiStatus.status)}`}>
              {progressStatusLabel(aiStatus.status)}
            </span>
            <p className="text-2xs text-text-muted mt-0.5">Valutazione AI</p>
          </div>
        )}
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <InfoCard label="Volume attuale" value={`${ex.currentVolume.sets}×${ex.currentVolume.reps}`} type="observed" />
        <InfoCard label="Carico attuale" value={`${ex.currentLoad.value} ${ex.currentLoad.unit}`} type="observed" />
        <InfoCard label="Tecnica" value={techniqueLabel(ex.techniqueQuality)} type="observed"
          valueClass={techniqueColor(ex.techniqueQuality)} />
        <InfoCard label="Target breve" value={ex.targets.shortTerm} type="target" />
      </div>

      {/* Target progress circles */}
      <div className="panel p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary">Progressione Target</span>
            <DataTag type="target" />
          </div>
          <span className="text-2xs text-text-muted">vs carico attuale ({ex.currentLoad.value} {ex.currentLoad.unit})</span>
        </div>
        <div className="flex items-start gap-6 flex-wrap">
          <CircleProgress
            label="Giugno"
            targetStr={ex.targets.shortTerm}
            currentValue={ex.currentLoad.value}
            color="#3b82f6"
          />
          <CircleProgress
            label="Luglio"
            targetStr={ex.targets.nextMonth}
            currentValue={ex.currentLoad.value}
            color="#a855f7"
          />
          {ex.targets.deadline && (
            <div className="flex flex-col justify-center gap-1 ml-auto text-right">
              <span className="text-2xs text-text-muted">Scadenza</span>
              <span className="text-xs text-text-secondary font-medium">{fmt.date(ex.targets.deadline)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Progressione Carico</span>
              <DataTag type="observed" />
            </div>
          </div>
          <div className="p-4 h-48">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <p className="text-xs text-text-muted">Nessun log. Registra la prima sessione.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={loadChartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="Carico" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="Rep medie" stroke="#22c55e" strokeWidth={2} dot={{ r: 2 }} strokeDasharray="4 2" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Volume Totale (Reps)</span>
              <DataTag type="computed" />
            </div>
          </div>
          <div className="p-4 h-48">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <p className="text-xs text-text-muted">Nessun dato.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={repsChartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="Reps totali" fill="#a855f7" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* AI Assessment panel */}
      {aiStatus && (
        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Valutazione AI</span>
              <DataTag type="ai" />
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-text-muted mb-1">Stato rilevato</p>
              <p className={`text-sm font-semibold ${progressStatusColor(aiStatus.status)}`}>
                {progressStatusLabel(aiStatus.status)}
              </p>
              <p className="text-xs text-text-secondary mt-1">{aiStatus.suggestionLabel || aiStatus.suggestion}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Prossimo passo</p>
              <p className="text-sm text-text-primary">{aiStatus.progression?.label || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-1">Confidenza · Dati usati</p>
              <p className="text-xs text-text-secondary">{confidenceLabel(aiStatus.confidence)}</p>
              <p className="text-xs text-text-muted mt-1">{aiStatus.dataUsed?.join(' · ')}</p>
            </div>
          </div>
          {ex.notes && (
            <div className="px-4 pb-4">
              <p className="text-xs text-text-muted">Note: <span className="text-text-secondary">{ex.notes}</span></p>
            </div>
          )}
        </div>
      )}

      {/* Log table */}
      <div className="panel">
        <div className="panel-header">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-primary">Storico Sessioni</span>
            <DataTag type="observed" />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-text-muted">{logs.length} sessioni</span>
            <button
              onClick={() => setShowLogModal(true)}
              className="btn-primary btn-sm flex items-center gap-1"
            >
              <Plus size={11} /> Nuova
            </button>
          </div>
        </div>
        {logs.length === 0 ? (
          <div className="p-8 flex flex-col items-center gap-3">
            <p className="text-sm text-text-muted">Nessuna sessione registrata.</p>
            <button onClick={() => setShowLogModal(true)} className="btn-primary flex items-center gap-1.5">
              <Plus size={13} /> Registra prima sessione
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="text-left px-4 py-2 font-medium">Data</th>
                  <th className="text-left px-4 py-2 font-medium">Carico</th>
                  <th className="text-left px-4 py-2 font-medium">Set</th>
                  <th className="text-left px-4 py-2 font-medium">Reps per set</th>
                  <th className="text-left px-4 py-2 font-medium">Reps tot.</th>
                  <th className="text-left px-4 py-2 font-medium">RIR</th>
                  <th className="text-left px-4 py-2 font-medium">Tecnica</th>
                  <th className="text-left px-4 py-2 font-medium">Note</th>
                  <th className="px-4 py-2" />
                </tr>
              </thead>
              <tbody>
                {[...logs].reverse().map(log => (
                  <tr key={log.id} className="border-b border-border/30 table-row-hover group">
                    <td className="px-4 py-2.5 font-mono text-text-secondary">{fmt.date(log.date)}</td>
                    <td className="px-4 py-2.5 font-mono text-text-primary">{log.performedLoad} kg</td>
                    <td className="px-4 py-2.5 text-text-secondary">{log.performedSets}</td>
                    <td className="px-4 py-2.5 font-mono text-text-secondary">{log.performedReps.join(', ')}</td>
                    <td className="px-4 py-2.5 font-mono text-text-primary font-medium">
                      {log.performedReps.reduce((a, b) => a + b, 0)}
                    </td>
                    <td className="px-4 py-2.5 text-text-secondary">{log.rir ?? '—'}</td>
                    <td className="px-4 py-2.5">
                      <span className={techniqueColor(log.techniqueQuality)}>
                        {techniqueLabel(log.techniqueQuality)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-text-muted">{log.notes || '—'}</td>
                    <td className="px-4 py-2.5">
                      <button
                        onClick={() => deleteExerciseLog(log.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-text-muted hover:text-accent-red"
                        title="Elimina"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showLogModal && (
        <AddLogModal
          exercise={ex}
          onClose={() => setShowLogModal(false)}
          onSave={addExerciseLog}
        />
      )}
      {showEditModal && (
        <EditExerciseModal
          exercise={ex}
          onClose={() => setShowEditModal(false)}
          onSave={(updates) => updateExercise(ex.id, updates)}
        />
      )}
    </div>
  )
}

function InfoCard({ label, value, type, valueClass }) {
  return (
    <div className="kpi-card">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs text-text-muted">{label}</span>
        <DataTag type={type} />
      </div>
      <span className={`text-sm font-semibold ${valueClass || 'text-text-primary'}`}>{value}</span>
    </div>
  )
}
