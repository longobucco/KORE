import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { phases } from '../data/athlete'
import { fmt } from '../utils/formatters'
import DataTag from '../components/common/DataTag'

function Field({ label, type = 'text', value, onChange, unit, dataType = 'observed' }) {
  return (
    <div className="flex items-center gap-3">
      <label className="text-xs text-text-muted w-44 flex-shrink-0">{label}</label>
      <div className="flex items-center gap-2 flex-1">
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="bg-surface-3 border border-border rounded px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent-blue w-32"
        />
        {unit && <span className="text-xs text-text-muted">{unit}</span>}
        <DataTag type={dataType} />
      </div>
    </div>
  )
}

function SelectField({ label, value, onChange, options, dataType = 'observed' }) {
  return (
    <div className="flex items-center gap-3">
      <label className="text-xs text-text-muted w-44 flex-shrink-0">{label}</label>
      <div className="flex items-center gap-2">
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="bg-surface-3 border border-border rounded px-2.5 py-1.5 text-xs text-text-primary focus:outline-none focus:border-accent-blue"
        >
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <DataTag type={dataType} />
      </div>
    </div>
  )
}

export default function AthleteSettings() {
  const { athlete, updateAthlete, nutritionPhase, updateNutrition } = useApp()
  const [saved, setSaved] = useState(false)
  const [athleteDraft, setAthleteDraft] = useState({ ...athlete })
  const [nutritionDraft, setNutritionDraft] = useState({ ...nutritionPhase })

  const setA = (k, v) => setAthleteDraft(d => ({ ...d, [k]: v }))
  const setN = (k, v) => setNutritionDraft(d => ({ ...d, [k]: v }))

  const handleSave = () => {
    updateAthlete({
      ...athleteDraft,
      currentWeightKg: +athleteDraft.currentWeightKg,
      goalWeightKg: +athleteDraft.goalWeightKg,
      maintenanceKcal: +athleteDraft.maintenanceKcal,
      heightCm: +athleteDraft.heightCm,
      age: +athleteDraft.age,
    })
    updateNutrition({
      ...nutritionDraft,
      maintenanceKcal: +nutritionDraft.maintenanceKcal,
      targetKcal: +nutritionDraft.targetKcal,
      currentKcal: +nutritionDraft.currentKcal,
      proteinTargetG: +nutritionDraft.proteinTargetG,
      currentProteinG: +nutritionDraft.currentProteinG,
      estimatedDurationWeeks: +nutritionDraft.estimatedDurationWeeks,
      targetWeightKg: +nutritionDraft.targetWeightKg,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const phaseOptions = Object.entries(phases).map(([k, v]) => ({ value: k, label: v.label }))

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-text-primary">Impostazioni Atleta</h2>
          <p className="text-xs text-text-muted">Profilo, obiettivi e configurazione programma</p>
        </div>
        <button
          onClick={handleSave}
          className={`btn-primary ${saved ? 'bg-accent-green hover:bg-green-600' : ''}`}
        >
          {saved ? '✓ Salvato' : 'Salva modifiche'}
        </button>
      </div>

      {/* Athlete profile */}
      <div className="panel">
        <div className="panel-header">
          <span className="text-sm font-medium text-text-primary">Profilo Atleta</span>
        </div>
        <div className="p-4 space-y-3">
          <Field label="Nome" value={athleteDraft.name} onChange={v => setA('name', v)} />
          <Field label="Altezza" type="number" value={athleteDraft.heightCm} onChange={v => setA('heightCm', v)} unit="cm" />
          <Field label="Età" type="number" value={athleteDraft.age} onChange={v => setA('age', v)} unit="anni" />
          <Field label="Peso attuale" type="number" value={athleteDraft.currentWeightKg} onChange={v => setA('currentWeightKg', v)} unit="kg" />
          <Field label="Peso obiettivo" type="number" value={athleteDraft.goalWeightKg} onChange={v => setA('goalWeightKg', v)} unit="kg" dataType="target" />
          <Field label="Kcal mantenimento stimato" type="number" value={athleteDraft.maintenanceKcal} onChange={v => setA('maintenanceKcal', v)} unit="kcal" dataType="computed" />
          <SelectField
            label="Fase attuale"
            value={athleteDraft.currentPhase}
            onChange={v => setA('currentPhase', v)}
            options={phaseOptions}
          />
        </div>
      </div>

      {/* Nutrition settings */}
      <div className="panel">
        <div className="panel-header">
          <span className="text-sm font-medium text-text-primary">Configurazione Nutrizione</span>
        </div>
        <div className="p-4 space-y-3">
          <Field label="Kcal mantenimento" type="number" value={nutritionDraft.maintenanceKcal} onChange={v => setN('maintenanceKcal', v)} unit="kcal" dataType="computed" />
          <Field label="Kcal target di fase" type="number" value={nutritionDraft.targetKcal} onChange={v => setN('targetKcal', v)} unit="kcal" dataType="target" />
          <Field label="Kcal attuali" type="number" value={nutritionDraft.currentKcal} onChange={v => setN('currentKcal', v)} unit="kcal" />
          <Field label="Proteine target" type="number" value={nutritionDraft.proteinTargetG} onChange={v => setN('proteinTargetG', v)} unit="g" dataType="target" />
          <Field label="Proteine attuali" type="number" value={nutritionDraft.currentProteinG} onChange={v => setN('currentProteinG', v)} unit="g" />
          <Field label="Peso target fase" type="number" value={nutritionDraft.targetWeightKg} onChange={v => setN('targetWeightKg', v)} unit="kg" dataType="target" />
          <Field label="Durata stimata (sett.)" type="number" value={nutritionDraft.estimatedDurationWeeks} onChange={v => setN('estimatedDurationWeeks', v)} unit="settimane" dataType="target" />
          <Field label="Data inizio fase" type="date" value={nutritionDraft.startDate} onChange={v => setN('startDate', v)} />
        </div>
      </div>

      {/* Legend */}
      <div className="panel p-4">
        <p className="text-xs font-medium text-text-primary mb-3">Legenda tipi di dato</p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <DataTag type="observed" />
            <span className="text-text-muted">Dato osservato direttamente (misurato)</span>
          </div>
          <div className="flex items-center gap-2">
            <DataTag type="computed" />
            <span className="text-text-muted">Metrica calcolata dai dati osservati</span>
          </div>
          <div className="flex items-center gap-2">
            <DataTag type="ai" />
            <span className="text-text-muted">Suggerimento del motore AI (non dato reale)</span>
          </div>
          <div className="flex items-center gap-2">
            <DataTag type="target" />
            <span className="text-text-muted">Target impostato dall'utente / programma</span>
          </div>
        </div>
      </div>
    </div>
  )
}
