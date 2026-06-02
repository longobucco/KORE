// Copy this file to nutrition.js and fill in your own data
export const nutritionPhase = {
  phase: 'lean_bulk',
  maintenanceKcal: 2800,
  targetKcal: 3000,
  currentKcal: 2900,
  proteinTargetG: 140,
  currentProteinG: 135,
  surplusOrDeficitKcal: 200,
  startDate: '2026-01-01',
  targetWeightKg: 75,
  estimatedDurationWeeks: 20,
  weeksSoFar: 0,
  rules: {
    increaseCaloriesIfWeightStallsWeeks: 2,
    increaseStepKcal: 125,
    miniCutIfWaistRisesTooCm: 4,
    miniCutIfWeightGainPerWeekExceedsKg: 0.4,
  },
  notes: '',
}

export const nutritionHistory = [
  // { date: 'YYYY-MM-DD', kcal: 2800, protein: 140, phase: 'lean_bulk' },
]
