import { useState, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { runTypes } from '../data/runningSessions'
import { fmt, rpeColor } from '../utils/formatters'
import DataTag from '../components/common/DataTag'
import AlertItem from '../components/common/AlertItem'

// ISO week key computed purely on the y-m-d calendar date (UTC math), avoiding
// local-timezone off-by-one issues around week boundaries.
function isoWeekKey(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const dayNum = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - dayNum + 3)
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4))
  const firstDayNum = (firstThursday.getUTCDay() + 6) % 7
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNum + 3)
  const week = 1 + Math.round((date - firstThursday) / (7 * 86400000))
  return `${date.getUTCFullYear()}-W${week}`
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface-3 border border-border rounded px-2.5 py-2 text-xs">
      <p className="text-text-muted mb-1">{label}</p>
      {payload.map(p => <p key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</p>)}
    </div>
  )
}

function AddRunModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'easy',
    durationMin: '',
    distanceKm: '',
    paceMinPerKm: '',
    rpe: 5,
    notes: '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.date || !form.durationMin) return
    const dur = +form.durationMin
    const dist = +form.distanceKm || null
    // auto-calculate pace if both duration and distance are given and pace is empty
    let pace = form.paceMinPerKm
    if (!pace && dur && dist) {
      const totalSec = (dur / dist) * 60
      const mins = Math.floor(totalSec / 60)
      const secs = Math.round(totalSec % 60)
      pace = `${mins}:${secs.toString().padStart(2, '0')}`
    }
    onSave({
      ...form,
      durationMin: dur,
      distanceKm: dist,
      paceMinPerKm: pace || null,
      rpe: +form.rpe,
      recoveryImpact: +form.rpe >= 7 ? 'high' : +form.rpe >= 5 ? 'moderate' : 'low',
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-border rounded-xl w-full max-w-md">
        <div className="panel-header">
          <span className="text-sm font-semibold text-text-primary">Nuova Sessione Corsa</span>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary text-sm">✕</button>
        </div>
        <div className="p-4 space-y-3">
          <Row label="Data">
            <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className="input-field" />
          </Row>
          <Row label="Tipo">
            <select value={form.type} onChange={e => set('type', e.target.value)} className="input-field">
              {Object.entries(runTypes).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Row>
          <Row label="Durata (min) *">
            <input type="number" value={form.durationMin} onChange={e => set('durationMin', e.target.value)} className="input-field" placeholder="30" min={1} />
          </Row>
          <Row label="Distanza (km)">
            <input type="number" value={form.distanceKm} onChange={e => set('distanceKm', e.target.value)} className="input-field" placeholder="5.0" step="0.1" min={0} />
          </Row>
          <Row label="Ritmo (min/km)">
            <input type="text" value={form.paceMinPerKm} onChange={e => set('paceMinPerKm', e.target.value)} className="input-field" placeholder="6:00 (auto se vuoto)" />
          </Row>
          <Row label={`RPE: ${form.rpe}`}>
            <input type="range" min={1} max={10} value={form.rpe} onChange={e => set('rpe', e.target.value)} className="w-full accent-accent-blue" />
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
              disabled={!form.date || !form.durationMin}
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

function Row({ label, children }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-text-muted w-32 flex-shrink-0">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  )
}

function EditRunModal({ run, onClose, onSave }) {
  const [form, setForm] = useState({
    date: run.date,
    type: run.type,
    durationMin: run.durationMin,
    distanceKm: run.distanceKm ?? '',
    paceMinPerKm: run.paceMinPerKm ?? '',
    rpe: run.rpe,
    notes: run.notes ?? '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.date || !form.durationMin) return
    const dur = +form.durationMin
    const dist = +form.distanceKm || null
    let pace = form.paceMinPerKm
    if (!pace && dur && dist) {
      const totalSec = (dur / dist) * 60
      const mins = Math.floor(totalSec / 60)
      const secs = Math.round(totalSec % 60)
      pace = `${mins}:${secs.toString().padStart(2, '0')}`
    }
    onSave({
      ...form,
      durationMin: dur,
      distanceKm: dist,
      paceMinPerKm: pace || null,
      rpe: +form.rpe,
      recoveryImpact: +form.rpe >= 7 ? 'high' : +form.rpe >= 5 ? 'moderate' : 'low',
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-border rounded-xl w-full max-w-md">
        <div className="panel-header">
          <span className="text-sm font-semibold text-text-primary">Modifica Sessione</span>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary text-sm">✕</button>
        </div>
        <div className="p-4 space-y-3">
          <Row label="Data">
            <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className="input-field" />
          </Row>
          <Row label="Tipo">
            <select value={form.type} onChange={e => set('type', e.target.value)} className="input-field">
              {Object.entries(runTypes).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Row>
          <Row label="Durata (min) *">
            <input type="number" value={form.durationMin} onChange={e => set('durationMin', e.target.value)} className="input-field" min={1} />
          </Row>
          <Row label="Distanza (km)">
            <input type="number" value={form.distanceKm} onChange={e => set('distanceKm', e.target.value)} className="input-field" step="0.1" min={0} />
          </Row>
          <Row label="Ritmo (min/km)">
            <input type="text" value={form.paceMinPerKm} onChange={e => set('paceMinPerKm', e.target.value)} className="input-field" placeholder="6:00 (auto se vuoto)" />
          </Row>
          <Row label={`RPE: ${form.rpe}`}>
            <input type="range" min={1} max={10} value={form.rpe} onChange={e => set('rpe', e.target.value)} className="w-full accent-accent-blue" />
          </Row>
          <Row label="Note">
            <input type="text" value={form.notes} onChange={e => set('notes', e.target.value)} className="input-field" placeholder="..." />
          </Row>
        </div>
        <div className="px-4 pb-4 flex justify-end gap-2">
          <button onClick={onClose} className="btn-ghost">Annulla</button>
          <button onClick={handleSave} disabled={!form.date || !form.durationMin} className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed">
            Salva
          </button>
        </div>
      </div>
    </div>
  )
}

export default function RunningLog() {
  const { runningSessions, addRunningSession, updateRunningSession, deleteRunningSession, aiAssessment } = useApp()
  const [showModal, setShowModal] = useState(false)
  const [editingRun, setEditingRun] = useState(null)

  const sorted = useMemo(() =>
    [...runningSessions].sort((a, b) => b.date.localeCompare(a.date)), [runningSessions])

  // Numero progressivo dell'uscita all'interno della stessa settimana ISO (1ª, 2ª, ...)
  const weeklyRunNumbers = useMemo(() => {
    const ascending = [...runningSessions].sort((a, b) => a.date.localeCompare(b.date))
    const counters = {}
    const map = {}
    ascending.forEach(run => {
      const key = isoWeekKey(run.date)
      counters[key] = (counters[key] || 0) + 1
      map[run.id] = counters[key]
    })
    return map
  }, [runningSessions])

  const distChartData = useMemo(() =>
    [...runningSessions].sort((a, b) => a.date.localeCompare(b.date)).slice(-10).map(s => ({
      date: fmt.dateShort(s.date),
      km: s.distanceKm,
    })), [runningSessions])

  const totalKm = runningSessions.reduce((a, s) => a + (s.distanceKm || 0), 0)
  const totalMin = runningSessions.reduce((a, s) => a + s.durationMin, 0)
  const avgRpe = runningSessions.length > 0
    ? (runningSessions.reduce((a, s) => a + s.rpe, 0) / runningSessions.length).toFixed(1)
    : '—'

  const runningAlerts = aiAssessment.alerts.filter(a => a.type?.includes('running'))

  const isEmpty = runningSessions.length === 0

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Tracking Corsa</h2>
          <p className="text-xs text-text-muted">
            {isEmpty ? 'Nessuna sessione registrata' : `${runningSessions.length} sessioni registrate`}
          </p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-1.5">
          <Plus size={13} /> Nuova corsa
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="kpi-card">
          <p className="text-xs text-text-muted mb-1">Km totali</p>
          <div className="flex items-end gap-1.5">
            <span className="text-xl font-semibold text-text-primary">{totalKm > 0 ? totalKm.toFixed(1) : '—'}</span>
            {totalKm > 0 && <span className="text-xs text-text-muted mb-0.5">km</span>}
          </div>
          <DataTag type="computed" className="mt-1" />
        </div>
        <div className="kpi-card">
          <p className="text-xs text-text-muted mb-1">Minuti totali</p>
          <div className="flex items-end gap-1.5">
            <span className="text-xl font-semibold text-text-primary">{totalMin > 0 ? totalMin : '—'}</span>
            {totalMin > 0 && <span className="text-xs text-text-muted mb-0.5">min</span>}
          </div>
          <DataTag type="computed" className="mt-1" />
        </div>
        <div className="kpi-card">
          <p className="text-xs text-text-muted mb-1">RPE medio</p>
          <span className={`text-xl font-semibold ${avgRpe !== '—' ? rpeColor(+avgRpe) : 'text-text-muted'}`}>{avgRpe}</span>
          <DataTag type="computed" className="mt-1 block" />
        </div>
        <div className="kpi-card">
          <p className="text-xs text-text-muted mb-1">Sessioni totali</p>
          <span className="text-xl font-semibold text-text-primary">{runningSessions.length}</span>
          <p className="text-xs text-text-muted mt-1">registrate</p>
        </div>
      </div>

      {/* Chart + alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="panel lg:col-span-2">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Distanza per sessione</span>
              <DataTag type="observed" />
            </div>
          </div>
          <div className="p-4 h-44">
            {isEmpty ? (
              <div className="h-full flex items-center justify-center">
                <p className="text-xs text-text-muted">Nessun dato. Aggiungi la prima corsa.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distChartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="km" fill="#06b6d4" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-text-primary">Alert Corsa</span>
              <DataTag type="ai" />
            </div>
          </div>
          <div className="p-3 space-y-2">
            {runningAlerts.length === 0 ? (
              <p className="text-xs text-text-muted py-2">Nessun alert per la corsa.</p>
            ) : (
              runningAlerts.map((alert, i) => <AlertItem key={i} alert={alert} expanded />)
            )}
          </div>
        </div>
      </div>

      {/* Log table */}
      <div className="panel">
        <div className="panel-header">
          <span className="text-sm font-medium text-text-primary">Log Sessioni</span>
          <DataTag type="observed" />
        </div>
        {isEmpty ? (
          <div className="p-8 flex flex-col items-center gap-3">
            <p className="text-sm text-text-muted">Nessuna sessione registrata.</p>
            <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-1.5">
              <Plus size={13} /> Aggiungi la prima corsa
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="text-left px-4 py-2.5 font-medium">Data</th>
                  <th className="text-left px-4 py-2.5 font-medium">Uscita</th>
                  <th className="text-left px-4 py-2.5 font-medium">Tipo</th>
                  <th className="text-left px-4 py-2.5 font-medium">Durata</th>
                  <th className="text-left px-4 py-2.5 font-medium">Distanza</th>
                  <th className="text-left px-4 py-2.5 font-medium">Ritmo</th>
                  <th className="text-left px-4 py-2.5 font-medium">RPE</th>
                  <th className="text-left px-4 py-2.5 font-medium">Recupero</th>
                  <th className="text-left px-4 py-2.5 font-medium">Note</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {sorted.map(run => {
                  const rt = runTypes[run.type]
                  const impactColor = { low: 'text-accent-green', moderate: 'text-accent-amber', high: 'text-accent-red' }[run.recoveryImpact] || 'text-text-muted'
                  return (
                    <tr key={run.id} className="border-b border-border/30 table-row-hover group">
                      <td className="px-4 py-2.5 font-mono text-text-secondary">{fmt.date(run.date)}</td>
                      <td className="px-4 py-2.5 font-mono text-text-secondary">#{weeklyRunNumbers[run.id]} sett.</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-medium ${rt?.bgClass || 'bg-surface-3 text-text-muted'}`}>
                          {rt?.label || run.type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-text-secondary">{run.durationMin}'</td>
                      <td className="px-4 py-2.5 font-mono text-text-secondary">{run.distanceKm ? `${run.distanceKm} km` : '—'}</td>
                      <td className="px-4 py-2.5 font-mono text-text-primary">{run.paceMinPerKm || '—'}</td>
                      <td className="px-4 py-2.5">
                        <span className={`font-medium ${rpeColor(run.rpe)}`}>{run.rpe}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-medium capitalize ${impactColor}`}>{run.recoveryImpact}</span>
                      </td>
                      <td className="px-4 py-2.5 text-text-muted">{run.notes || '—'}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setEditingRun(run)}
                            className="text-text-muted hover:text-accent-blue"
                            title="Modifica"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => deleteRunningSession(run.id)}
                            className="text-text-muted hover:text-accent-red"
                            title="Elimina"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <AddRunModal onClose={() => setShowModal(false)} onSave={addRunningSession} />
      )}
      {editingRun && (
        <EditRunModal
          run={editingRun}
          onClose={() => setEditingRun(null)}
          onSave={(updates) => updateRunningSession(editingRun.id, updates)}
        />
      )}
    </div>
  )
}
