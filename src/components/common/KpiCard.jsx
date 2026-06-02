import DataTag from './DataTag'

export default function KpiCard({ label, value, sub, delta, deltaPositiveIsGood = true, dataType = 'observed', icon: Icon, accentColor, children }) {
  const isDeltaPositive = delta > 0
  const isDeltaGood = deltaPositiveIsGood ? isDeltaPositive : !isDeltaPositive
  const deltaColor = delta == null ? '' : isDeltaGood ? 'text-accent-green' : 'text-accent-red'

  return (
    <div className="kpi-card flex flex-col gap-1 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-text-muted truncate">{label}</span>
        <div className="flex items-center gap-1.5">
          <DataTag type={dataType} />
          {Icon && <Icon size={13} className={accentColor || 'text-text-muted'} />}
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-xl font-semibold text-text-primary leading-tight">{value}</span>
        {delta != null && (
          <span className={`text-xs font-medium ${deltaColor}`}>
            {delta > 0 ? '+' : ''}{delta}
          </span>
        )}
      </div>
      {sub && <span className="text-xs text-text-muted">{sub}</span>}
      {children}
    </div>
  )
}
