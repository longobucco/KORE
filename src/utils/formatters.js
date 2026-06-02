export const fmt = {
  weight: (v) => v != null ? `${v} kg` : '—',
  kcal:   (v) => v != null ? `${v.toLocaleString()} kcal` : '—',
  protein:(v) => v != null ? `${v} g` : '—',
  pace:   (v) => v || '—',
  km:     (v) => v != null ? `${v} km` : '—',
  min:    (v) => v != null ? `${v}'` : '—',
  cm:     (v) => v != null ? `${v} cm` : '—',
  date:   (iso) => {
    if (!iso) return '—'
    const [y, m, d] = iso.split('-')
    return `${d}/${m}/${y}`
  },
  dateShort: (iso) => {
    if (!iso) return '—'
    const [, m, d] = iso.split('-')
    return `${d}/${m}`
  },
  diff: (v) => {
    if (v == null) return '—'
    return v >= 0 ? `+${v}` : `${v}`
  },
  surplus: (v) => {
    if (v == null) return '—'
    return v >= 0 ? `+${v} kcal` : `${v} kcal`
  },
}

export function rpeColor(rpe) {
  if (rpe <= 4) return 'text-accent-green'
  if (rpe <= 6) return 'text-accent-blue'
  if (rpe <= 7) return 'text-accent-amber'
  return 'text-accent-red'
}

export function techniqueLabel(q) {
  const map = { good: 'Buona', acceptable: 'Accettabile', bad: 'Da migliorare' }
  return map[q] || q
}

export function techniqueColor(q) {
  const map = { good: 'text-accent-green', acceptable: 'text-accent-amber', bad: 'text-accent-red' }
  return map[q] || 'text-text-secondary'
}

export function progressStatusLabel(s) {
  const map = {
    improving: 'In progresso',
    stable: 'Stabile',
    stalled: 'Stallo',
    overloaded: 'Sovraccarico',
    technique_limited: 'Tecnica limitante',
    progressing: 'In progresso',
    insufficient_data: 'Dati insuff.',
  }
  return map[s] || s
}

export function progressStatusColor(s) {
  const map = {
    improving: 'text-accent-green',
    progressing: 'text-accent-green',
    stable: 'text-accent-blue',
    stalled: 'text-accent-amber',
    overloaded: 'text-accent-red',
    technique_limited: 'text-accent-purple',
    insufficient_data: 'text-text-muted',
  }
  return map[s] || 'text-text-secondary'
}

export function confidenceLabel(c) {
  const map = { high: 'Alta', medium: 'Media', low: 'Bassa' }
  return map[c] || c
}

export function severityColor(s) {
  const map = { warning: 'text-accent-amber', info: 'text-accent-blue', critical: 'text-accent-red', success: 'text-accent-green' }
  return map[s] || 'text-text-secondary'
}

export function severityBg(s) {
  const map = {
    warning: 'bg-amber-900/20 border-amber-700/40',
    info: 'bg-blue-900/20 border-blue-700/40',
    critical: 'bg-red-900/20 border-red-700/40',
    success: 'bg-emerald-900/20 border-emerald-700/40',
  }
  return map[s] || 'bg-surface-3 border-border'
}

export function trendLabel(t) {
  const map = {
    too_fast: 'Troppo rapido',
    slow_positive: 'Lento positivo',
    stable: 'Stabile',
    slow_negative: 'Lento negativo',
    too_fast_negative: 'Calo rapido',
    insufficient_data: 'Dati insuff.',
  }
  return map[t] || t
}

export function trendColor(t) {
  const map = {
    too_fast: 'text-accent-amber',
    slow_positive: 'text-accent-green',
    stable: 'text-accent-blue',
    slow_negative: 'text-accent-amber',
    too_fast_negative: 'text-accent-red',
    insufficient_data: 'text-text-muted',
  }
  return map[t] || 'text-text-secondary'
}
