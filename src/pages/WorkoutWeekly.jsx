import { useState, useMemo, useRef } from 'react'
import {
  DndContext, DragOverlay, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import {
  SortableContext, verticalListSortingStrategy, useSortable, arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Plus, ChevronDown, ChevronUp, X, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { muscleGroupLabels } from '../data/exercises'
import { fmt, progressStatusColor, progressStatusLabel } from '../utils/formatters'
import DataTag from '../components/common/DataTag'
import { weekDays, weekDayLabels } from '../data/workoutSessions'

// ── Add Session Modal ──────────────────────────────────────────────────────────
function AddSessionModal({ onClose, onSave, existingDays }) {
  const [form, setForm] = useState({ day: 'Monday', label: '', sessionKey: '' })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.label.trim()) return
    onSave({
      day: form.day,
      dayLabel: weekDayLabels[form.day],
      label: form.label.trim(),
      sessionKey: form.sessionKey.trim() || form.day.slice(0, 1),
      type: 'workout',
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-border rounded-xl w-full max-w-sm">
        <div className="panel-header">
          <span className="text-sm font-semibold text-text-primary">Nuova Sessione</span>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary">✕</button>
        </div>
        <div className="p-4 space-y-3">
          <SRow label="Giorno">
            <select value={form.day} onChange={e => set('day', e.target.value)} className="input-field">
              {weekDays.map(d => <option key={d} value={d}>{weekDayLabels[d]}</option>)}
            </select>
          </SRow>
          <SRow label="Etichetta *">
            <input type="text" value={form.label} onChange={e => set('label', e.target.value)} className="input-field" placeholder="es. Petto e Tricipiti" />
          </SRow>
          <SRow label="Chiave sessione">
            <input type="text" value={form.sessionKey} onChange={e => set('sessionKey', e.target.value)} className="input-field" placeholder="A, B, E…" maxLength={3} />
          </SRow>
        </div>
        <div className="px-4 pb-4 flex items-center justify-between">
          <span className="text-2xs text-text-muted">* obbligatorio</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="btn-ghost">Annulla</button>
            <button onClick={handleSave} disabled={!form.label.trim()} className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed">
              Crea
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function SRow({ label, children }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-text-muted w-28 flex-shrink-0">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  )
}

// ── Target helpers ────────────────────────────────────────────────────────────
function parseTargetLoad(str) {
  if (!str) return null
  const m = str.match(/@\s*([\d.]+)(?:\s*[-–]\s*[\d.]+)?\s*kg/)
  if (m) return parseFloat(m[1])
  const m2 = str.match(/([\d.]+)\s*kg/)
  if (m2) return parseFloat(m2[1])
  return null
}

function MiniCircle({ targetStr, currentValue, color, title, onClick, isEditing }) {
  const SIZE = 30, STROKE = 3
  const r = (SIZE - STROKE * 2) / 2
  const circ = 2 * Math.PI * r
  const target = parseTargetLoad(targetStr)
  const pct = (target && currentValue && target > 0)
    ? Math.min(100, Math.round((currentValue / target) * 100))
    : null
  const offset = pct !== null ? circ * (1 - pct / 100) : circ

  return (
    <div
      className="relative flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
      style={{
        width: SIZE, height: SIZE,
        outline: isEditing ? `2px solid ${color}` : 'none',
        outlineOffset: 2,
        borderRadius: '50%',
      }}
      title={title}
      onClick={onClick}
    >
      <svg width={SIZE} height={SIZE} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={r} fill="none" stroke="#2d3748" strokeWidth={STROKE} />
        <circle
          cx={SIZE / 2} cy={SIZE / 2} r={r} fill="none"
          stroke={pct !== null ? color : '#3f4f60'}
          strokeWidth={STROKE}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-semibold text-text-primary" style={{ fontSize: 7 }}>
          {pct !== null ? `${pct}%` : '—'}
        </span>
      </div>
    </div>
  )
}

// ── SortableExerciseRow ────────────────────────────────────────────────────────
function SortableExerciseRow({ exerciseId, exercises, aiStatuses, onRemove, sessionId }) {
  const ex = exercises.find(e => e.id === exerciseId)
  const aiStatus = aiStatuses.find(s => s.exerciseId === exerciseId)
  const { updateExercise } = useApp()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: exerciseId })

  const [editingTarget, setEditingTarget] = useState(null) // 'shortTerm' | 'nextMonth' | null
  const [editValue, setEditValue] = useState('')
  const canceledRef = useRef(false)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  }

  if (!ex) return null

  const startEdit = (field) => {
    canceledRef.current = false
    setEditValue(ex.targets?.[field] || '')
    setEditingTarget(field)
  }

  const confirmEdit = () => {
    if (!editingTarget) return
    updateExercise(exerciseId, {
      targets: { ...ex.targets, [editingTarget]: editValue.trim() },
    })
    setEditingTarget(null)
  }

  const handleBlur = () => {
    if (canceledRef.current) { canceledRef.current = false; return }
    confirmEdit()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') { e.currentTarget.blur() }
    if (e.key === 'Escape') { canceledRef.current = true; setEditingTarget(null) }
  }

  const targetLabels = { shortTerm: 'Target Giugno', nextMonth: 'Target Luglio' }

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-2 px-3 py-2.5 border-b border-border/50 group hover:bg-surface-3/30 transition-colors">
      <button {...attributes} {...listeners} className="text-text-muted hover:text-text-secondary cursor-grab active:cursor-grabbing">
        <GripVertical size={13} />
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-text-primary truncate">{ex.name}</span>
          <span className="text-2xs text-text-muted">{muscleGroupLabels[ex.muscleGroupPrimary] || ex.muscleGroupPrimary}</span>
        </div>
        <div className="flex items-center gap-3 mt-0.5 text-2xs text-text-muted">
          <span>{ex.currentVolume.sets}×{ex.currentVolume.reps}</span>
          <span>{fmt.weight(ex.currentLoad.value)}</span>
          {aiStatus && (
            <span className={`font-medium ${progressStatusColor(aiStatus.status)}`}>
              {progressStatusLabel(aiStatus.status)}
            </span>
          )}
        </div>
      </div>

      {/* Circles + inline edit popover */}
      <div className="relative flex items-center gap-1 flex-shrink-0">
        <MiniCircle
          targetStr={ex.targets?.shortTerm}
          currentValue={ex.currentLoad?.value}
          color="#3b82f6"
          title="Clicca per modificare target Giugno"
          isEditing={editingTarget === 'shortTerm'}
          onClick={() => editingTarget === 'shortTerm' ? null : startEdit('shortTerm')}
        />
        <MiniCircle
          targetStr={ex.targets?.nextMonth}
          currentValue={ex.currentLoad?.value}
          color="#a855f7"
          title="Clicca per modificare target Luglio"
          isEditing={editingTarget === 'nextMonth'}
          onClick={() => editingTarget === 'nextMonth' ? null : startEdit('nextMonth')}
        />

        {editingTarget && (
          <div className="absolute bottom-full right-0 mb-1.5 z-30 bg-surface-3 border border-border rounded-lg p-2.5 shadow-xl w-52">
            <p className="text-2xs font-medium mb-1.5" style={{ color: editingTarget === 'shortTerm' ? '#3b82f6' : '#a855f7' }}>
              {targetLabels[editingTarget]}
            </p>
            <input
              autoFocus
              type="text"
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleBlur}
              className="w-full bg-surface-2 border border-border rounded px-2 py-1 text-xs text-text-primary focus:outline-none focus:border-accent-blue"
              placeholder="es. 3×10 @ 20 kg"
            />
            <p className="text-2xs text-text-muted mt-1.5">↵ salva · Esc annulla</p>
          </div>
        )}
      </div>

      <button
        onClick={() => onRemove(exerciseId, sessionId)}
        className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-accent-red transition-all p-0.5 rounded"
      >
        <X size={12} />
      </button>
    </div>
  )
}

// ── SessionColumn ─────────────────────────────────────────────────────────────
function SessionColumn({ session, exercises, aiStatuses, onReorder, onRemoveExercise, onDeleteSession }) {
  const [collapsed, setCollapsed] = useState(false)
  const exIds = session.exerciseIds

  const totalSets = useMemo(() =>
    exIds.reduce((sum, id) => {
      const ex = exercises.find(e => e.id === id)
      return sum + (ex?.currentVolume.sets || 0)
    }, 0), [exIds, exercises])

  return (
    <div className="panel flex flex-col">
      {/* Header */}
      <div className="panel-header group/header">
        <div
          className="flex-1 cursor-pointer"
          onClick={() => setCollapsed(c => !c)}
        >
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-text-primary">{session.dayLabel}</span>
            <span className="text-2xs text-text-muted bg-surface-3 px-1.5 py-0.5 rounded">Sessione {session.sessionKey}</span>
          </div>
          <p className="text-2xs text-text-muted mt-0.5">{session.label}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xs text-text-muted">{exIds.length} es. · {totalSets} set</span>
          <button
            onClick={() => onDeleteSession(session.id)}
            className="opacity-0 group-hover/header:opacity-100 transition-opacity text-text-muted hover:text-accent-red p-0.5"
            title="Elimina sessione"
          >
            <Trash2 size={12} />
          </button>
          <button onClick={() => setCollapsed(c => !c)}>
            {collapsed ? <ChevronDown size={13} className="text-text-muted" /> : <ChevronUp size={13} className="text-text-muted" />}
          </button>
        </div>
      </div>

      {/* Exercises */}
      {!collapsed && (
        <SortableContext items={exIds} strategy={verticalListSortingStrategy}>
          <div className="flex-1 min-h-[80px]">
            {exIds.length === 0 ? (
              <div className="px-3 py-6 text-center text-2xs text-text-muted">
                Trascina esercizi qui
              </div>
            ) : (
              exIds.map(id => (
                <SortableExerciseRow
                  key={id}
                  exerciseId={id}
                  exercises={exercises}
                  aiStatuses={aiStatuses}
                  onRemove={onRemoveExercise}
                  sessionId={session.id}
                />
              ))
            )}
          </div>
        </SortableContext>
      )}
    </div>
  )
}

// ── ExercisePickerPanel ───────────────────────────────────────────────────────
function ExercisePickerPanel({ exercises, workoutSessions, onAddToSession }) {
  const [search, setSearch] = useState('')
  const [selectedSession, setSelectedSession] = useState(workoutSessions[0]?.id || '')

  const assignedIds = workoutSessions.flatMap(s => s.exerciseIds)
  const filtered = exercises.filter(ex =>
    ex.name.toLowerCase().includes(search.toLowerCase()) ||
    (muscleGroupLabels[ex.muscleGroupPrimary] || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="panel flex flex-col h-full">
      <div className="panel-header">
        <span className="text-sm font-medium text-text-primary">Libreria Esercizi</span>
        <DataTag type="observed" />
      </div>
      <div className="p-3 border-b border-border">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Cerca esercizio..."
          className="w-full bg-surface-3 border border-border rounded px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-blue"
        />
      </div>
      <div className="p-3 border-b border-border">
        <select
          value={selectedSession}
          onChange={e => setSelectedSession(e.target.value)}
          className="w-full bg-surface-3 border border-border rounded px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent-blue"
        >
          {workoutSessions.map(s => (
            <option key={s.id} value={s.id}>{s.dayLabel} — {s.label}</option>
          ))}
        </select>
      </div>
      <div className="flex-1 overflow-y-auto">
        {filtered.map(ex => {
          const isAssigned = assignedIds.includes(ex.id)
          return (
            <div key={ex.id} className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border/30 hover:bg-surface-3/30 group">
              <div className="flex-1 min-w-0">
                <p className="text-xs text-text-primary truncate">{ex.name}</p>
                <p className="text-2xs text-text-muted">{muscleGroupLabels[ex.muscleGroupPrimary] || ex.muscleGroupPrimary}</p>
              </div>
              <button
                onClick={() => onAddToSession(ex.id, selectedSession)}
                className={`text-2xs px-2 py-1 rounded border transition-colors ${
                  isAssigned
                    ? 'text-text-muted border-border cursor-default'
                    : 'text-accent-blue border-accent-blue/50 hover:bg-accent-blue/10'
                }`}
                disabled={isAssigned}
              >
                {isAssigned ? 'Aggiunto' : '+ Add'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Main WorkoutWeekly ────────────────────────────────────────────────────────
export default function WorkoutWeekly() {
  const {
    exercises, workoutSessions,
    reorderExercisesInSession, moveExerciseToSession,
    addWorkoutSession, deleteWorkoutSession,
    aiAssessment,
  } = useApp()

  const [activeId, setActiveId] = useState(null)
  const [showAddSession, setShowAddSession] = useState(false)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const findSessionOfExercise = (id) =>
    workoutSessions.find(s => s.exerciseIds.includes(id))

  const handleDragEnd = ({ active, over }) => {
    setActiveId(null)
    if (!over || active.id === over.id) return

    const fromSession = findSessionOfExercise(active.id)
    const toSession = findSessionOfExercise(over.id) || workoutSessions.find(s => s.id === over.id)

    if (!fromSession || !toSession) return

    if (fromSession.id === toSession.id) {
      const oldIndex = fromSession.exerciseIds.indexOf(active.id)
      const newIndex = fromSession.exerciseIds.indexOf(over.id)
      if (oldIndex !== -1 && newIndex !== -1) {
        reorderExercisesInSession(fromSession.id, arrayMove(fromSession.exerciseIds, oldIndex, newIndex))
      }
    } else {
      moveExerciseToSession(active.id, toSession.id)
    }
  }

  const activeExercise = exercises.find(e => e.id === activeId)

  const handleRemoveExercise = (exerciseId, sessionId) => {
    const session = workoutSessions.find(s => s.id === sessionId)
    if (session) {
      reorderExercisesInSession(sessionId, session.exerciseIds.filter(id => id !== exerciseId))
    }
  }

  const handleAddToSession = (exerciseId, sessionId) => {
    moveExerciseToSession(exerciseId, sessionId)
  }

  const handleDeleteSession = (sessionId) => {
    if (window.confirm('Eliminare questa sessione? Gli esercizi rimarranno in libreria.')) {
      deleteWorkoutSession(sessionId)
    }
  }

  // Week days grid: active sessions + rest days
  const sessionsByDay = weekDays.reduce((acc, d) => {
    acc[d] = workoutSessions.filter(s => s.day === d)
    return acc
  }, {})

  return (
    <div className="flex gap-4 h-full">
      {/* Main board */}
      <div className="flex-1 min-w-0 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-text-primary">Split Settimanale</h2>
            <p className="text-xs text-text-muted mt-0.5">Trascina gli esercizi tra le sessioni per riorganizzare</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddSession(true)}
              className="btn-primary flex items-center gap-1.5 text-xs"
            >
              <Plus size={12} /> Sessione
            </button>
            <div className="flex items-center gap-2 text-2xs text-text-muted">
              <span className="w-2 h-2 rounded-full bg-accent-green inline-block" /> Progresso
              <span className="w-2 h-2 rounded-full bg-accent-amber inline-block ml-2" /> Stallo
              <span className="w-2 h-2 rounded-full bg-accent-red inline-block ml-2" /> Sovraccarico
            </div>
          </div>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={({ active }) => setActiveId(active.id)}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {workoutSessions.map(session => (
              <SessionColumn
                key={session.id}
                session={session}
                exercises={exercises}
                aiStatuses={aiAssessment.exerciseStatuses}
                onReorder={reorderExercisesInSession}
                onRemoveExercise={handleRemoveExercise}
                onDeleteSession={handleDeleteSession}
              />
            ))}
          </div>

          <DragOverlay>
            {activeExercise && (
              <div className="bg-surface-3 border border-accent-blue rounded px-3 py-2 shadow-xl text-xs text-text-primary opacity-90">
                {activeExercise.name}
              </div>
            )}
          </DragOverlay>
        </DndContext>

        {/* Rest days */}
        <div className="flex gap-2 flex-wrap">
          {weekDays.filter(d => !workoutSessions.find(s => s.day === d)).map(d => (
            <div key={d} className="px-3 py-2 bg-surface-1 border border-border/50 rounded text-xs text-text-muted">
              {weekDayLabels[d]} — Riposo
            </div>
          ))}
        </div>

        {/* Exercise detail table */}
        <div className="panel">
          <div className="panel-header">
            <span className="text-sm font-medium text-text-primary">Dettaglio Esercizi</span>
            <DataTag type="computed" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th className="text-left px-4 py-2 font-medium">Esercizio</th>
                  <th className="text-left px-4 py-2 font-medium">Muscolo</th>
                  <th className="text-left px-4 py-2 font-medium">Volume</th>
                  <th className="text-left px-4 py-2 font-medium">Carico</th>
                  <th className="text-left px-4 py-2 font-medium">Target</th>
                  <th className="text-left px-4 py-2 font-medium">Stato AI</th>
                  <th className="text-left px-4 py-2 font-medium">Prossimo passo</th>
                </tr>
              </thead>
              <tbody>
                {exercises.map(ex => {
                  const aiSt = aiAssessment.exerciseStatuses.find(s => s.exerciseId === ex.id)
                  return (
                    <tr key={ex.id} className="border-b border-border/30 table-row-hover">
                      <td className="px-4 py-2.5 text-text-primary font-medium">{ex.name}</td>
                      <td className="px-4 py-2.5 text-text-secondary">{muscleGroupLabels[ex.muscleGroupPrimary] || ex.muscleGroupPrimary}</td>
                      <td className="px-4 py-2.5 font-mono text-text-secondary">{ex.currentVolume.sets}×{ex.currentVolume.reps}</td>
                      <td className="px-4 py-2.5 font-mono text-text-secondary">{ex.currentLoad.value} {ex.currentLoad.unit}</td>
                      <td className="px-4 py-2.5 text-text-muted">{ex.targets.shortTerm}</td>
                      <td className="px-4 py-2.5">
                        {aiSt && (
                          <span className={`font-medium ${progressStatusColor(aiSt.status)}`}>
                            {progressStatusLabel(aiSt.status)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-text-muted">
                        {aiSt?.progression?.label || '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Sidebar picker */}
      <div className="w-60 flex-shrink-0 hidden xl:flex flex-col" style={{ height: 'calc(100vh - 7rem)' }}>
        <ExercisePickerPanel
          exercises={exercises}
          workoutSessions={workoutSessions}
          onAddToSession={handleAddToSession}
        />
      </div>

      {showAddSession && (
        <AddSessionModal
          onClose={() => setShowAddSession(false)}
          onSave={addWorkoutSession}
        />
      )}
    </div>
  )
}
