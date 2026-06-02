// Copy this file to athlete.js and fill in your own data
export const athlete = {
  id: 'athlete_1',
  name: 'Your Name',
  heightCm: 175,
  age: 25,
  currentWeightKg: 70,
  goalWeightKg: 75,
  maintenanceKcal: 2800,
  currentPhase: 'lean_bulk',
  sports: ['workout', 'running'],
}

export const phases = {
  lean_bulk:   { label: 'Lean Bulk',   color: 'accent-green',  bgClass: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/50' },
  bulk:        { label: 'Bulk',        color: 'accent-green',  bgClass: 'bg-green-900/40 text-green-300 border-green-700/50' },
  cut:         { label: 'Cut',         color: 'accent-red',    bgClass: 'bg-red-900/40 text-red-300 border-red-700/50' },
  mini_cut:    { label: 'Mini-Cut',    color: 'accent-amber',  bgClass: 'bg-amber-900/40 text-amber-300 border-amber-700/50' },
  maintenance: { label: 'Mantenimento',color: 'accent-blue',   bgClass: 'bg-blue-900/40 text-blue-300 border-blue-700/50' },
  transition:  { label: 'Transizione', color: 'accent-purple', bgClass: 'bg-purple-900/40 text-purple-300 border-purple-700/50' },
  deload:      { label: 'Deload',      color: 'accent-cyan',   bgClass: 'bg-cyan-900/40 text-cyan-300 border-cyan-700/50' },
}
