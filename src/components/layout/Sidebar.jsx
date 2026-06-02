import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Dumbbell, BookOpen, Footprints, Salad,
  Brain, Clock, Settings, Activity, ChevronRight,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'

const nav = [
  { to: '/',           icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/workout',    icon: Dumbbell,        label: 'Allenamento' },
  { to: '/exercises',  icon: BookOpen,        label: 'Esercizi' },
  { to: '/running',    icon: Footprints,      label: 'Corsa' },
  { to: '/nutrition',  icon: Salad,           label: 'Nutrizione' },
  { to: '/ai',         icon: Brain,           label: 'AI Coach' },
  { to: '/timeline',   icon: Clock,           label: 'Storico' },
  { to: '/settings',   icon: Settings,        label: 'Impostazioni' },
]

export default function Sidebar() {
  const { athlete, currentPhaseData, aiAssessment } = useApp()
  const alertCount = aiAssessment?.alerts?.length || 0

  return (
    <aside className="w-52 flex-shrink-0 bg-surface-1 border-r border-border flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-accent-blue flex items-center justify-center">
            <Dumbbell size={14} className="text-white" />
          </div>
          <span className="font-semibold text-text-primary text-sm">Kore</span>
        </div>
      </div>

      {/* Athlete info */}
      <div className="px-4 py-3 border-b border-border">
        <p className="text-xs text-text-muted mb-0.5">Atleta</p>
        <p className="text-sm font-medium text-text-primary">{athlete.name}</p>
        <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-2xs font-medium border mt-1 ${currentPhaseData.bgClass}`}>
          {currentPhaseData.label}
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-2 overflow-y-auto">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-4 py-2 mx-2 rounded text-sm transition-colors relative ${
                isActive
                  ? 'bg-accent-blue/10 text-accent-blue font-medium'
                  : 'text-text-secondary hover:text-text-primary hover:bg-surface-3'
              }`
            }
          >
            <Icon size={15} />
            <span className="flex-1">{label}</span>
            {label === 'AI Coach' && alertCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-accent-amber text-surface-0 text-2xs flex items-center justify-center font-bold">
                {alertCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom status */}
      <div className="px-4 py-3 border-t border-border">
        <div className="flex items-center justify-between text-2xs text-text-muted">
          <span>v0.1.0</span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-green inline-block" />
            Live
          </span>
        </div>
      </div>
    </aside>
  )
}
