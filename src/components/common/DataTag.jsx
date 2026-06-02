// DataTag — marks the epistemic type of a displayed value
const configs = {
  observed:   { label: 'OBS',  cls: 'tag-observed',  title: 'Dato osservato direttamente' },
  computed:   { label: 'CALC', cls: 'tag-computed',  title: 'Metrica calcolata dai dati' },
  ai:         { label: 'AI',   cls: 'tag-ai',        title: 'Suggerimento AI (non dato reale)' },
  target:     { label: 'OBJ',  cls: 'tag-target',    title: 'Target impostato dall\'utente' },
}

export default function DataTag({ type, className = '' }) {
  const c = configs[type] || configs.observed
  return (
    <span className={`${c.cls} ${className}`} title={c.title}>
      {c.label}
    </span>
  )
}
