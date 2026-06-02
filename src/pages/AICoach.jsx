import { useState } from 'react'
import { Brain, ChevronDown, ChevronUp, Check, AlertTriangle, Info } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { fmt, progressStatusColor, progressStatusLabel, trendLabel, trendColor, confidenceLabel, severityBg, severityColor } from '../utils/formatters'
import DataTag from '../components/common/DataTag'
import AlertItem from '../components/common/AlertItem'

function SectionHeader({ title, subtitle, children }) {
  return (
    <div className="panel-header">
      <div>
        <span className="text-sm font-medium text-text-primary">{title}</span>
        {subtitle && <p className="text-2xs text-text-muted mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

function RecommendationCard({ rec }) {
  const [open, setOpen] = useState(false)
  const isIncrease = rec.type === 'increase_calories'
  return (
    <div className={`rounded border p-3 ${isIncrease ? 'bg-emerald-900/20 border-emerald-700/40' : 'bg-amber-900/20 border-amber-700/40'}`}>
      <div className="flex items-start gap-2">
        <div className={`mt-0.5 text-xs font-bold ${isIncrease ? 'text-accent-green' : 'text-accent-amber'}`}>
          {isIncrease ? '↑' : '↓'}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-primary">
              {isIncrease ? 'Aumentare calorie' : 'Ridurre calorie'} → {rec.newKcal?.toLocaleString()} kcal
            </p>
            <button onClick={() => setOpen(o => !o)} className="text-text-muted ml-2">
              {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>
          <p className="text-xs text-text-muted mt-0.5">{rec.reason}</p>
          {open && (
            <div className="mt-2 pt-2 border-t border-white/10 space-y-1">
              <p className="text-xs"><span className="text-text-secondary font-medium">Regola: </span><span className="text-text-muted">{rec.rule}</span></p>
              <p className="text-xs"><span className="text-text-secondary font-medium">Confidenza: </span><span className="text-text-muted">{confidenceLabel(rec.confidence)}</span></p>
              <p className="text-xs"><span className="text-text-secondary font-medium">Dati usati: </span><span className="text-text-muted">{rec.dataUsed?.join(' · ')}</span></p>
            </div>
          )}
        </div>
        <DataTag type="ai" />
      </div>
    </div>
  )
}

function ExerciseStatusRow({ exStatus }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-border/30">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-surface-3/30 transition-colors"
      >
        <span className="flex-1 text-left text-xs text-text-primary">{exStatus.exerciseName}</span>
        <span className={`text-xs font-medium ${progressStatusColor(exStatus.status)}`}>
          {progressStatusLabel(exStatus.status)}
        </span>
        <span className="text-xs text-text-muted">{exStatus.progression?.label}</span>
        {open ? <ChevronUp size={12} className="text-text-muted" /> : <ChevronDown size={12} className="text-text-muted" />}
      </button>
      {open && (
        <div className="px-4 pb-3 bg-surface-1/30 space-y-1.5">
          {exStatus.suggestionLabel && (
            <p className="text-xs text-text-secondary">{exStatus.suggestionLabel}</p>
          )}
          <p className="text-2xs text-text-muted">
            <span className="text-text-disabled">Confidenza: </span>{confidenceLabel(exStatus.confidence)}
          </p>
          <p className="text-2xs text-text-muted">
            <span className="text-text-disabled">Dati: </span>{exStatus.dataUsed?.join(' · ')}
          </p>
        </div>
      )}
    </div>
  )
}

export default function AICoach() {
  const { aiAssessment, weightTrend, nutritionPhase, currentPhaseData, athlete } = useApp()

  const statusGroups = {
    improving: aiAssessment.exerciseStatuses.filter(e => ['improving', 'progressing'].includes(e.status)),
    stable: aiAssessment.exerciseStatuses.filter(e => e.status === 'stable'),
    stalled: aiAssessment.exerciseStatuses.filter(e => e.status === 'stalled'),
    attention: aiAssessment.exerciseStatuses.filter(e => ['overloaded', 'technique_limited'].includes(e.status)),
  }

  const overallStatus = aiAssessment.programSummary.overallStatus
  const overallConfig = {
    good: { label: 'Ottimo', color: 'text-accent-green', bg: 'bg-emerald-900/30 border-emerald-700/40' },
    ok: { label: 'Buono', color: 'text-accent-blue', bg: 'bg-blue-900/30 border-blue-700/40' },
    attention: { label: 'Attenzione richiesta', color: 'text-accent-amber', bg: 'bg-amber-900/30 border-amber-700/40' },
  }[overallStatus] || { label: 'Ok', color: 'text-accent-blue', bg: 'bg-blue-900/30 border-blue-700/40' }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-amber-900/40 border border-amber-700/40 flex items-center justify-center">
          <Brain size={16} className="text-accent-amber" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-text-primary">AI Coach</h2>
          <p className="text-xs text-text-muted">Analisi automatica · Aggiornata: {aiAssessment.date}</p>
        </div>
        <DataTag type="ai" className="ml-auto" />
      </div>

      {/* Overall status card */}
      <div className={`rounded-lg border p-4 ${overallConfig.bg}`}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-text-muted mb-1">Stato generale del programma</p>
            <p className={`text-lg font-bold ${overallConfig.color}`}>{overallConfig.label}</p>
            <div className="flex items-center gap-4 mt-2 text-xs text-text-muted">
              <span>{statusGroups.improving.length} esercizi in progresso</span>
              <span>{statusGroups.stalled.length} in stallo</span>
              <span>{statusGroups.attention.length} richiedono attenzione</span>
            </div>
          </div>
          <div className="text-right text-xs">
            <p className="text-text-muted">Peso trend</p>
            <p className={`font-semibold ${trendColor(weightTrend.trend)}`}>{trendLabel(weightTrend.trend)}</p>
            {weightTrend.rateKgPerWeek != null && (
              <p className="text-text-muted">{fmt.diff(weightTrend.rateKgPerWeek)} kg/sett</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Phase assessment */}
        <div className="panel">
          <SectionHeader title="Valutazione Fase Nutrizionale" subtitle="Analisi AI della fase corrente" />
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Fase rilevata</span>
              <div className="flex items-center gap-1.5">
                <span className={`px-2 py-0.5 rounded text-xs font-medium border ${currentPhaseData.bgClass}`}>
                  {currentPhaseData.label}
                </span>
                <DataTag type="observed" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Kcal raccomandate</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-text-primary">
                  {aiAssessment.calorieRecommendation?.toLocaleString()} kcal
                </span>
                <DataTag type="ai" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Media peso 7g</span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-text-primary">{fmt.weight(aiAssessment.weeklyAvgKg)}</span>
                <DataTag type="computed" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Surplus / Deficit</span>
              <div className="flex items-center gap-1.5">
                {(() => {
                  const s = nutritionPhase.currentKcal - nutritionPhase.maintenanceKcal
                  return (
                    <span className={`text-sm font-semibold ${s >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
                      {s >= 0 ? '+' : ''}{s} kcal
                    </span>
                  )
                })()}
                <DataTag type="computed" />
              </div>
            </div>

            {/* Nutrition recommendations */}
            {aiAssessment.nutritionRecommendations?.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-border">
                {aiAssessment.nutritionRecommendations.map((rec, i) => (
                  <RecommendationCard key={i} rec={rec} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* All alerts */}
        <div className="panel">
          <SectionHeader
            title="Alert attivi"
            subtitle={`${aiAssessment.alerts.length} notifiche dal motore AI`}
          >
            <DataTag type="ai" />
          </SectionHeader>
          <div className="p-3 space-y-2">
            {aiAssessment.alerts.length === 0 ? (
              <div className="flex items-center gap-2 py-3">
                <Check size={14} className="text-accent-green" />
                <p className="text-xs text-text-muted">Nessun alert. Tutto nella norma.</p>
              </div>
            ) : (
              aiAssessment.alerts.map((alert, i) => (
                <AlertItem key={i} alert={alert} expanded />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Exercise statuses */}
      <div className="panel">
        <SectionHeader
          title="Stato Esercizi"
          subtitle="Classificazione AI per ogni esercizio in programma"
        >
          <div className="flex items-center gap-3 text-2xs text-text-muted">
            <span className="text-accent-green">● {statusGroups.improving.length} progresso</span>
            <span className="text-accent-blue">● {statusGroups.stable.length} stabile</span>
            <span className="text-accent-amber">● {statusGroups.stalled.length} stallo</span>
            <span className="text-accent-red">● {statusGroups.attention.length} attenzione</span>
          </div>
        </SectionHeader>
        <div>
          {aiAssessment.exerciseStatuses.map(ex => (
            <ExerciseStatusRow key={ex.exerciseId} exStatus={ex} />
          ))}
        </div>
      </div>

      {/* Running analysis */}
      {aiAssessment.runningAnalysis && (
        <div className="panel">
          <SectionHeader title="Analisi Corsa" subtitle="Impatto sul recupero sistemico">
            <DataTag type="computed" />
          </SectionHeader>
          <div className="p-4 flex flex-wrap gap-6">
            <div>
              <p className="text-xs text-text-muted mb-0.5">Km ultimi 4 run</p>
              <p className="text-sm font-semibold text-text-primary">{fmt.km(aiAssessment.runningAnalysis.last4TotalKm)}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-0.5">Minuti totali</p>
              <p className="text-sm font-semibold text-text-primary">{aiAssessment.runningAnalysis.last4TotalMin}'</p>
            </div>
            <div>
              <p className="text-xs text-text-muted mb-0.5">RPE medio</p>
              <p className={`text-sm font-semibold ${aiAssessment.runningAnalysis.last4AvgRpe > 7 ? 'text-accent-red' : aiAssessment.runningAnalysis.last4AvgRpe > 5 ? 'text-accent-amber' : 'text-accent-green'}`}>
                {aiAssessment.runningAnalysis.last4AvgRpe}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Transparency notice */}
      <div className="bg-surface-1 border border-border/50 rounded-lg p-4">
        <p className="text-xs text-text-muted leading-relaxed">
          <span className="text-text-secondary font-medium">Trasparenza AI: </span>
          Tutte le valutazioni AI sono basate su regole esplicite, non su modelli black-box.
          Ogni suggerimento riporta la regola generatrice, i dati usati e il livello di confidenza.
          I dati contrassegnati <span className="text-blue-400">OBS</span> sono osservati direttamente,
          quelli <span className="text-violet-400">CALC</span> sono calcolati dai dati,
          quelli <span className="text-amber-400">AI</span> sono raccomandazioni del motore.
          La decisione finale spetta sempre all'atleta.
        </p>
      </div>
    </div>
  )
}
