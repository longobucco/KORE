// Copy this file to exercises.js and fill in your own exercise library.
// Each exercise object represents one movement in your training plan.
export const exerciseLibrary = [
  // {
  //   id: 'ex_example',
  //   name: 'Exercise Name',
  //   category: 'main_lift',       // 'main_lift' | 'accessory' | 'skill' | 'core'
  //   muscleGroupPrimary: 'chest', // see muscleGroups below
  //   muscleGroupsSecondary: ['triceps'],
  //   equipment: 'dumbbells',      // 'dumbbells' | 'bodyweight' | 'band' | 'barbell' | 'cables' | 'machine'
  //   currentLoad: { type: 'dumbbell_each', value: 20, unit: 'kg' },
  //   currentVolume: { sets: 4, reps: '12' },
  //   difficulty: { mode: 'load_based', label: 'moderate' }, // label: 'low' | 'moderate' | 'high'
  //   targets: { shortTerm: 'Target for next month', nextMonth: 'Target for month after', deadline: 'YYYY-MM-DD' },
  //   techniqueQuality: 'good',    // 'good' | 'acceptable' | 'poor'
  //   progressStatus: 'progressing', // 'progressing' | 'stable' | 'stalled' | 'technique_limited'
  //   notes: '',
  //   day: 'Monday', session: 'A', // empty string if not assigned to a specific day/session
  // },
]

export const muscleGroups = [
  'chest', 'back', 'front_delts', 'side_delts', 'rear_delts',
  'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core', 'rotator_cuff',
]

export const muscleGroupLabels = {
  chest: 'Petto',
  back: 'Schiena',
  front_delts: 'Deltoide Ant.',
  side_delts: 'Deltoide Lat.',
  rear_delts: 'Deltoide Post.',
  biceps: 'Bicipiti',
  triceps: 'Tricipiti',
  quads: 'Quadricipiti',
  hamstrings: 'Femorali',
  glutes: 'Glutei',
  calves: 'Polpacci',
  core: 'Core',
  rotator_cuff: 'Cuffia rot.',
}
