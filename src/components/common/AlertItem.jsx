import { AlertTriangle, Info, CheckCircle, XCircle } from 'lucide-react'
import { severityBg, severityColor, confidenceLabel } from '../../utils/formatters'
import DataTag from './DataTag'

const icons = {
  warning: AlertTriangle,
  info: Info,
  critical: XCircle,
  success: CheckCircle,
}

export default function AlertItem({ alert, expanded = false }) {
  const Icon = icons[alert.severity] || Info
  return (
    <div className={`rounded border p-3 ${severityBg(alert.severity)}`}>
      <div className="flex items-start gap-2">
        <Icon size={14} className={`mt-0.5 flex-shrink-0 ${severityColor(alert.severity)}`} />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-text-primary leading-snug">{alert.message}</p>
          {expanded && (
            <div className="mt-2 space-y-1">
              <p className="text-xs text-text-muted">
                <span className="text-text-secondary font-medium">Regola: </span>{alert.rule}
              </p>
              <p className="text-xs text-text-muted">
                <span className="text-text-secondary font-medium">Confidenza: </span>
                {confidenceLabel(alert.confidence)}
              </p>
              <p className="text-xs text-text-muted">
                <span className="text-text-secondary font-medium">Dati: </span>
                {alert.dataUsed?.join(' · ')}
              </p>
            </div>
          )}
        </div>
        <DataTag type="ai" className="flex-shrink-0" />
      </div>
    </div>
  )
}
