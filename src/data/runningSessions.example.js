// Copy this file to runningSessions.js and fill in your own data
export const runningSessions = [
  // {
  //   id: 'run_1',
  //   date: 'YYYY-MM-DD',
  //   type: 'easy',
  //   distanceKm: 5,
  //   durationMin: 30,
  //   avgPaceMinKm: 6.0,
  //   avgHR: 140,
  //   notes: '',
  // },
]

export const runTypes = {
  easy:             { label: 'Facile',       color: 'text-accent-green',  bgClass: 'bg-emerald-900/40 text-emerald-300' },
  easy_progressive: { label: 'Prog.',        color: 'text-accent-cyan',   bgClass: 'bg-cyan-900/40 text-cyan-300' },
  medium:           { label: 'Medio',        color: 'text-accent-blue',   bgClass: 'bg-blue-900/40 text-blue-300' },
  progressive:      { label: 'Progressivo',  color: 'text-accent-blue',   bgClass: 'bg-blue-900/40 text-blue-300' },
  intervals:        { label: 'Intervalli',   color: 'text-accent-red',    bgClass: 'bg-red-900/40 text-red-300' },
  long_run:         { label: 'Lungo',        color: 'text-accent-purple', bgClass: 'bg-purple-900/40 text-purple-300' },
  recovery:         { label: 'Recupero',     color: 'text-accent-amber',  bgClass: 'bg-amber-900/40 text-amber-300' },
}
