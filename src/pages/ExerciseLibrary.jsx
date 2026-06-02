import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { muscleGroupLabels } from '../data/exercises'
import { fmt, progressStatusColor, progressStatusLabel, techniqueColor, techniqueLabel } from '../utils/formatters'
import DataTag from '../components/common/DataTag'

const categoryLabels = {
  main_lift: 'Multiarticolare', accessory: 'Complementare',
  core: 'Core', skill: 'Skill', running_drill: 'Running Drill',
}

const muscleGroupOptions = Object.entries(muscleGroupLabels).map(([k, v]) => ({ value: k, label: v }))

const categoryOptions = Object.entries(categoryLabels).map(([k, v]) => ({ value: k, label: v }))

// ── Add Exercise Modal ─────────────────────────────────────────────────────────
function AddExerciseModal({ onClose, onSave }) {
  const [form, setForm] = useState({
    name: '',
    category: 'accessory',
    muscleGroupPrimary: 'chest',
    muscleGroupsSecondary: '',
    equipment: '',
    loadValue: '',
    loadUnit: 'kg',
    sets: 3,
    reps: '10',
    techniqueQuality: 'good',
    targetShort: '',
    notes: '',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.name.trim() || !form.loadValue) return
    onSave({
      name: form.name.trim(),
      category: form.category,
      muscleGroupPrimary: form.muscleGroupPrimary,
      muscleGroupsSecondary: form.muscleGroupsSecondary
        .split(',').map(s => s.trim()).filter(Boolean),
      equipment: form.equipment,
      currentLoad: { type: 'load_based', value: +form.loadValue, unit: form.loadUnit },
      currentVolume: { sets: +form.sets, reps: form.reps },
      difficulty: { mode: 'load_based', label: 'moderate' },
      targets: {
        shortTerm: form.targetShort || `${form.sets}x${form.reps} @ ${form.loadValue} ${form.loadUnit}`,
        nextMonth: '',
        deadline: '',
      },
      techniqueQuality: form.techniqueQuality,
      progressStatus: 'stable',
      notes: form.notes,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-border rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="panel-header sticky top-0 bg-surface-2 z-10">
          <span className="text-sm font-semibold text-text-primary">Nuovo Esercizio</span>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>
        <div className="p-4 space-y-3">
          <Row label="Nome *">
            <input type="text" value={form.name} onChange={e => set('name', e.target.value)} className="input-field" placeholder="es. Squat bilanciere" />
          </Row>
          <Row label="Categoria">
            <select value={form.category} onChange={e => set('category', e.target.value)} className="input-field">
              {categoryOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Row>
          <Row label="Muscolo primario">
            <select value={form.muscleGroupPrimary} onChange={e => set('muscleGroupPrimary', e.target.value)} className="input-field">
              {muscleGroupOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Row>
          <Row label="Muscoli secondari">
            <input type="text" value={form.muscleGroupsSecondary} onChange={e => set('muscleGroupsSecondary', e.target.value)} className="input-field" placeholder="es. triceps, front_delts (separati da virgola)" />
          </Row>
          <Row label="Attrezzatura">
            <input type="text" value={form.equipment} onChange={e => set('equipment', e.target.value)} className="input-field" placeholder="es. barbell, dumbbells, machine" />
          </Row>
          <Row label="Carico attuale *">
            <div className="flex gap-2">
              <input type="number" value={form.loadValue} onChange={e => set('loadValue', e.target.value)} className="input-field" min={0} step={0.5} placeholder="20" />
              <input type="text" value={form.loadUnit} onChange={e => set('loadUnit', e.target.value)} className="input-field" style={{ width: 56 }} placeholder="kg" />
            </div>
          </Row>
          <Row label="Volume (serie × reps)">
            <div className="flex gap-2 items-center">
              <input type="number" value={form.sets} onChange={e => set('sets', e.target.value)} className="input-field" min={1} max={10} />
              <span className="text-text-muted text-xs">×</span>
              <input type="text" value={form.reps} onChange={e => set('reps', e.target.value)} className="input-field" placeholder="10" />
            </div>
          </Row>
          <Row label="Tecnica">
            <select value={form.techniqueQuality} onChange={e => set('techniqueQuality', e.target.value)} className="input-field">
              <option value="perfect">Perfetta</option>
              <option value="good">Buona</option>
              <option value="moderate">Accettabile</option>
              <option value="poor">Da migliorare</option>
            </select>
          </Row>
          <Row label="Target breve">
            <input type="text" value={form.targetShort} onChange={e => set('targetShort', e.target.value)} className="input-field" placeholder="es. 4x10 @ 25 kg" />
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
              disabled={!form.name.trim() || !form.loadValue}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Aggiungi
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-xs text-text-muted w-36 flex-shrink-0 pt-1.5">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  )
}

// ── Main ExerciseLibrary ───────────────────────────────────────────────────────
export default function ExerciseLibrary() {
  const { exercises, aiAssessment, addExercise, deleteExercise } = useApp()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filterMuscle, setFilterMuscle] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [showAddModal, setShowAddModal] = useState(false)

  const allMuscles = useMemo(() =>
    [...new Set(exercises.map(e => e.muscleGroupPrimary))], [exercises])

  const filtered = useMemo(() => {
    return exercises.filter(ex => {
      const aiSt = aiAssessment.exerciseStatuses.find(s => s.exerciseId === ex.id)
      const matchSearch = ex.name.toLowerCase().includes(search.toLowerCase()) ||
        (muscleGroupLabels[ex.muscleGroupPrimary] || '').toLowerCase().includes(search.toLowerCase())
      const matchMuscle = filterMuscle === 'all' || ex.muscleGroupPrimary === filterMuscle
      const matchStatus = filterStatus === 'all' || (aiSt && aiSt.status === filterStatus)
      return matchSearch && matchMuscle && matchStatus
    })
  }, [exercises, aiAssessment, search, filterMuscle, filterStatus])

  const handleDelete = (e, exerciseId) => {
    e.stopPropagation()
    if (window.confirm('Eliminare questo esercizio? Verrà rimosso anche da tutte le sessioni.')) {
      deleteExercise(exerciseId)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Libreria Esercizi</h2>
          <p className="text-xs text-text-muted">{exercises.length} esercizi nel programma</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary flex items-center gap-1.5"
        >
          <Plus size={13} /> Nuovo esercizio
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cerca..."
            className="bg-surface-2 border border-border rounded pl-7 pr-3 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-blue w-48"
          />
        </div>
        <select
          value={filterMuscle}
          onChange={e => setFilterMuscle(e.target.value)}
          className="bg-surface-2 border border-border rounded px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent-blue"
        >
          <option value="all">Tutti i muscoli</option>
          {allMuscles.map(m => (
            <option key={m} value={m}>{muscleGroupLabels[m] || m}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="bg-surface-2 border border-border rounded px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent-blue"
        >
          <option value="all">Tutti gli stati</option>
          <option value="improving">In progresso</option>
          <option value="stable">Stabile</option>
          <option value="stalled">Stallo</option>
          <option value="overloaded">Sovraccarico</option>
          <option value="technique_limited">Tecnica</option>
        </select>
        <span className="text-xs text-text-muted">{filtered.length} risultati</span>
      </div>

      {/* Table */}
      <div className="panel">
        <div className="panel-header">
          <span className="text-sm font-medium text-text-primary">Esercizi</span>
          <DataTag type="observed" />
        </div>
        {filtered.length === 0 ? (
          <div className="p-8 flex flex-col items-center gap-3">
            <p className="text-sm text-text-muted">Nessun esercizio trovato.</p>
            <button onClick={() => setShowAddModal(true)} className="btn-primary flex items-center gap-1.5">
              <Plus size={13} /> Aggiungi esercizio
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="text-left px-4 py-2.5 font-medium">Nome</th>
                  <th className="text-left px-4 py-2.5 font-medium">Muscolo</th>
                  <th className="text-left px-4 py-2.5 font-medium">Categoria</th>
                  <th className="text-left px-4 py-2.5 font-medium">Volume</th>
                  <th className="text-left px-4 py-2.5 font-medium">Carico</th>
                  <th className="text-left px-4 py-2.5 font-medium">Tecnica</th>
                  <th className="text-left px-4 py-2.5 font-medium">Stato AI</th>
                  <th className="text-left px-4 py-2.5 font-medium">Target</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(ex => {
                  const aiSt = aiAssessment.exerciseStatuses.find(s => s.exerciseId === ex.id)
                  return (
                    <tr
                      key={ex.id}
                      className="border-b border-border/30 table-row-hover cursor-pointer group"
                      onClick={() => navigate(`/exercises/${ex.id}`)}
                    >
                      <td className="px-4 py-2.5 text-text-primary font-medium">{ex.name}</td>
                      <td className="px-4 py-2.5 text-text-secondary">{muscleGroupLabels[ex.muscleGroupPrimary] || ex.muscleGroupPrimary}</td>
                      <td className="px-4 py-2.5 text-text-muted">{categoryLabels[ex.category] || ex.category}</td>
                      <td className="px-4 py-2.5 font-mono text-text-secondary">{ex.currentVolume.sets}×{ex.currentVolume.reps}</td>
                      <td className="px-4 py-2.5 font-mono text-text-secondary">{ex.currentLoad.value} {ex.currentLoad.unit}</td>
                      <td className="px-4 py-2.5">
                        <span className={techniqueColor(ex.techniqueQuality)}>{techniqueLabel(ex.techniqueQuality)}</span>
                      </td>
                      <td className="px-4 py-2.5">
                        {aiSt && (
                          <span className={`font-medium ${progressStatusColor(aiSt.status)}`}>
                            {progressStatusLabel(aiSt.status)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-text-muted max-w-[180px] truncate">{ex.targets.shortTerm}</td>
                      <td className="px-4 py-2.5">
                        <button
                          onClick={(e) => handleDelete(e, ex.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-text-muted hover:text-accent-red"
                          title="Elimina"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAddModal && (
        <AddExerciseModal onClose={() => setShowAddModal(false)} onSave={addExercise} />
      )}
    </div>
  )
}
