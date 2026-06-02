import { useLocation } from 'react-router-dom'
import { Bell, Scale } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { fmt, trendLabel, trendColor } from '../../utils/formatters'

const routeLabels = {
  '/': 'Dashboard',
  '/workout': 'Allenamento',
  '/exercises': 'Libreria Esercizi',
  '/running': 'Tracking Corsa',
  '/nutrition': 'Nutrizione & Fasi',
  '/ai': 'AI Coach',
  '/timeline': 'Storico & Timeline',
  '/settings': 'Impostazioni Atleta',
}

export default function Topbar() {
  const { pathname } = useLocation()
  const { currentWeight, weeklyAvg, weightTrend, nutritionPhase, currentPhaseData, aiAssessment } = useApp()
  const alertCount = aiAssessment?.alerts?.length || 0
  const pageLabel = routeLabels[pathname] || 'Dashboard'

  const surplus = nutritionPhase.currentKcal - nutritionPhase.maintenanceKcal

  return (
    <header className="h-12 bg-surface-1 border-b border-border flex items-center px-5 gap-6 flex-shrink-0">
      {/* Page title */}
      <span className="text-sm font-semibold text-text-primary min-w-[160px]">{pageLabel}</span>

      <div className="w-px h-5 bg-border" />

      {/* Context strip */}
      <div className="flex items-center gap-5 text-xs flex-1">

        <Stat label="Peso" value={fmt.weight(currentWeight)} dataType="observed" />
        <Stat label="Media 7g" value={fmt.weight(weeklyAvg)} dataType="computed" />

        <div className="flex items-center gap-1">
          <span className="text-text-muted">Trend</span>
          <span className={`font-medium ${trendColor(weightTrend.trend)}`}>
            {trendLabel(weightTrend.trend)}
          </span>
          {weightTrend.rateKgPerWeek != null && (
            <span className="text-text-muted">({fmt.diff(weightTrend.rateKgPerWeek)} kg/sett)</span>
          )}
        </div>

        <div className="w-px h-4 bg-border" />

        <div className="flex items-center gap-1">
          <span className="text-text-muted">Fase</span>
          <span className={`px-1.5 py-0.5 rounded text-2xs font-medium border ${currentPhaseData.bgClass}`}>
            {currentPhaseData.label}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-text-muted">Kcal</span>
          <span className="text-text-primary font-medium">{fmt.kcal(nutritionPhase.currentKcal)}</span>
          <span className={`text-2xs ${surplus >= 0 ? 'text-accent-green' : 'text-accent-red'}`}>
            ({fmt.surplus(surplus)})
          </span>
        </div>
      </div>

      {/* Alerts */}
      {alertCount > 0 && (
        <button className="relative p-1.5 rounded hover:bg-surface-3 transition-colors">
          <Bell size={15} className="text-accent-amber" />
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-accent-amber text-surface-0 text-2xs flex items-center justify-center font-bold">
            {alertCount}
          </span>
        </button>
      )}
    </header>
  )
}

function Stat({ label, value, dataType }) {
  const dotColor = dataType === 'observed' ? 'bg-blue-400' : dataType === 'computed' ? 'bg-violet-400' : 'bg-amber-400'
  return (
    <div className="flex items-center gap-1">
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor} flex-shrink-0`} title={dataType} />
      <span className="text-text-muted">{label}</span>
      <span className="text-text-primary font-medium">{value}</span>
    </div>
  )
}
