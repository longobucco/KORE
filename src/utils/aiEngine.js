// AI Engine — transparent rule-based recommendations
// Each output carries: reason, rule, confidence, dataUsed

const CONFIDENCE = { HIGH: 'high', MEDIUM: 'medium', LOW: 'low' }
const SOURCE = { OBSERVED: 'observed_data', COMPUTED: 'computed_metric', AI_REC: 'ai_recommendation', TARGET: 'user_target' }

// ─── Weight helpers ───────────────────────────────────────────────────────────
export function computeWeeklyAvg(dailyWeights) {
  if (!dailyWeights.length) return null
  const sum = dailyWeights.reduce((a, d) => a + d.weightKg, 0)
  return +(sum / dailyWeights.length).toFixed(2)
}

export function computeWeightTrend(bodyMetrics) {
  if (bodyMetrics.length < 3) return { trend: 'insufficient_data', rateKgPerWeek: null }
  const sorted = [...bodyMetrics].sort((a, b) => a.date.localeCompare(b.date))
  const recent = sorted.slice(-4)
  const first = recent[0]
  const last = recent[recent.length - 1]
  const days = (new Date(last.date) - new Date(first.date)) / 86400000
  if (days === 0) return { trend: 'insufficient_data', rateKgPerWeek: null }
  const ratePerWeek = +((last.weightKg - first.weightKg) / days * 7).toFixed(2)

  let trend
  if (ratePerWeek > 0.35) trend = 'too_fast'
  else if (ratePerWeek > 0.05) trend = 'slow_positive'
  else if (ratePerWeek >= -0.05) trend = 'stable'
  else if (ratePerWeek > -0.35) trend = 'slow_negative'
  else trend = 'too_fast_negative'

  return { trend, rateKgPerWeek: ratePerWeek, source: SOURCE.COMPUTED }
}

// ─── Nutrition recommendations ────────────────────────────────────────────────
export function analyzeNutrition(nutritionPhase, weightTrend, bodyMetrics) {
  const alerts = []
  const recommendations = []
  const { phase, maintenanceKcal, targetKcal, currentKcal, rules } = nutritionPhase

  if (phase === 'lean_bulk') {
    const idealSurplus = [200, 300]
    const actualSurplus = currentKcal - maintenanceKcal

    if (weightTrend.trend === 'stable' || weightTrend.trend === 'slow_negative') {
      recommendations.push({
        type: 'increase_calories',
        newKcal: currentKcal + rules.increaseStepKcal,
        reason: 'Il peso è stagnante da 2+ settimane in fase lean bulk.',
        rule: 'Se il peso non sale in lean bulk per 2 settimane → +100-150 kcal.',
        confidence: CONFIDENCE.HIGH,
        dataUsed: [`weightTrend: ${weightTrend.trend}`, `rateKgPerWeek: ${weightTrend.rateKgPerWeek}`],
        source: SOURCE.AI_REC,
      })
    }

    if (weightTrend.trend === 'too_fast') {
      const waistCheck = bodyMetrics.slice(-4)
      const waistDiff = waistCheck.length > 1
        ? (waistCheck[waistCheck.length - 1].waistCm || 0) - (waistCheck[0].waistCm || 0)
        : 0

      recommendations.push({
        type: 'reduce_calories',
        newKcal: currentKcal - 150,
        reason: `Peso aumenta troppo velocemente (${weightTrend.rateKgPerWeek} kg/sett). Ridurre surplus.`,
        rule: 'Se peso cresce >0.35 kg/settimana in lean bulk → ridurre calorie di 150 kcal.',
        confidence: CONFIDENCE.HIGH,
        dataUsed: [`rateKgPerWeek: ${weightTrend.rateKgPerWeek}`],
        source: SOURCE.AI_REC,
      })

      if (waistDiff > rules.miniCutIfWaistRisesTooCm) {
        alerts.push({
          type: 'mini_cut_warning',
          severity: 'warning',
          message: `Girovita aumentato di ${waistDiff.toFixed(1)} cm. Valutare mini-cut se trend continua.`,
          rule: 'Se girovita +>4 cm durante lean bulk → considerare mini-cut.',
          confidence: CONFIDENCE.MEDIUM,
          dataUsed: [`waistCmDiff: ${waistDiff.toFixed(1)}`],
          source: SOURCE.AI_REC,
        })
      }
    }

    if (actualSurplus < idealSurplus[0]) {
      alerts.push({
        type: 'surplus_too_low',
        severity: 'info',
        message: `Surplus attuale (${actualSurplus} kcal) sotto il range ottimale 200-300 kcal per lean bulk.`,
        rule: 'Lean bulk: surplus 200-300 kcal sopra il mantenimento.',
        confidence: CONFIDENCE.MEDIUM,
        dataUsed: [`currentKcal: ${currentKcal}`, `maintenanceKcal: ${maintenanceKcal}`],
        source: SOURCE.AI_REC,
      })
    }
  }

  if (phase === 'cut' || phase === 'mini_cut') {
    const deficit = maintenanceKcal - currentKcal
    if (deficit < 250 || deficit > 600) {
      alerts.push({
        type: 'deficit_out_of_range',
        severity: 'warning',
        message: `Deficit attuale (${deficit} kcal) fuori dal range ottimale 250-500 kcal per il cut.`,
        rule: 'Cut: deficit moderato 250-500 kcal/giorno.',
        confidence: CONFIDENCE.HIGH,
        dataUsed: [`deficit: ${deficit}`, `phase: ${phase}`],
        source: SOURCE.AI_REC,
      })
    }
  }

  return { alerts, recommendations }
}

// ─── Exercise evaluation ──────────────────────────────────────────────────────
export function classifyExercise(exercise, logs) {
  const exLogs = logs
    .filter(l => l.exerciseId === exercise.id)
    .sort((a, b) => a.date.localeCompare(b.date))

  if (exLogs.length < 2) {
    return {
      status: 'insufficient_data',
      label: 'Dati insufficienti',
      suggestion: null,
      confidence: CONFIDENCE.LOW,
      dataUsed: ['< 2 log disponibili'],
      source: SOURCE.COMPUTED,
    }
  }

  const recent = exLogs.slice(-4)
  const last = recent[recent.length - 1]
  const first = recent[0]

  // Check technique
  const badTechCount = recent.filter(l => l.techniqueQuality === 'bad').length
  const acceptableTechCount = recent.filter(l => l.techniqueQuality === 'acceptable').length
  if (badTechCount >= 2 || (badTechCount >= 1 && acceptableTechCount >= 1)) {
    return {
      status: 'technique_limited',
      label: 'Tecnica limitante',
      suggestion: 'improve_technique_first',
      suggestionLabel: 'Migliorare la tecnica prima di aumentare il carico.',
      confidence: CONFIDENCE.HIGH,
      dataUsed: [`badTech: ${badTechCount}`, `acceptableTech: ${acceptableTechCount}`],
      source: SOURCE.COMPUTED,
    }
  }

  // Check load progression
  const loadGain = last.performedLoad - first.performedLoad
  const avgRepsLast = last.performedReps.reduce((a, b) => a + b, 0) / last.performedReps.length
  const avgRepsFirst = first.performedReps.reduce((a, b) => a + b, 0) / first.performedReps.length
  const repsGain = avgRepsLast - avgRepsFirst

  // Stall: same load, no reps improvement in 3+ sessions
  const lastThree = exLogs.slice(-3)
  const sameLoad = lastThree.every(l => l.performedLoad === last.performedLoad)
  const sameReps = lastThree.every(l => {
    const avg = l.performedReps.reduce((a, b) => a + b, 0) / l.performedReps.length
    return Math.abs(avg - avgRepsLast) < 0.5
  })

  if (sameLoad && sameReps && lastThree.length >= 3) {
    return {
      status: 'stalled',
      label: 'Stallo',
      suggestion: 'increase_load',
      suggestionLabel: 'Incremento micro-carico consigliato o cambio stimolo.',
      confidence: CONFIDENCE.HIGH,
      dataUsed: [`stableSessions: 3`, `load: ${last.performedLoad}`, `avgReps: ${avgRepsLast.toFixed(1)}`],
      source: SOURCE.COMPUTED,
    }
  }

  // Too aggressive: RIR 0 multiple sessions + load jumps
  const tooHard = recent.filter(l => (l.rir || 0) <= 0).length >= 2
  if (tooHard) {
    return {
      status: 'overloaded',
      label: 'Sovraccarico',
      suggestion: 'reduce_fatigue',
      suggestionLabel: 'Ridurre il carico o il volume. RIR troppo basso ripetuto.',
      confidence: CONFIDENCE.MEDIUM,
      dataUsed: [`sessions with RIR≤0: ${tooHard}`],
      source: SOURCE.COMPUTED,
    }
  }

  // Improving: load or reps gain
  if (loadGain > 0 || repsGain > 0.5) {
    return {
      status: 'improving',
      label: 'In progressione',
      suggestion: 'maintain',
      suggestionLabel: 'Continuare la progressione attuale.',
      confidence: CONFIDENCE.HIGH,
      dataUsed: [`loadGain: +${loadGain} kg`, `repsGain: +${repsGain.toFixed(1)} reps`],
      source: SOURCE.COMPUTED,
    }
  }

  return {
    status: 'stable',
    label: 'Stabile',
    suggestion: 'increase_reps',
    suggestionLabel: 'Provare ad aumentare le ripetizioni prima del carico.',
    confidence: CONFIDENCE.MEDIUM,
    dataUsed: [`loadGain: ${loadGain}`, `repsGain: ${repsGain.toFixed(1)}`],
    source: SOURCE.COMPUTED,
  }
}

export function getNextProgressionSuggestion(exercise, classification) {
  if (classification.status === 'technique_limited') {
    return { action: 'improve_technique_first', label: 'Tecnica prima del carico', source: SOURCE.AI_REC }
  }
  if (classification.status === 'stalled') {
    const currentLoad = exercise.currentLoad.value
    const step = currentLoad >= 20 ? 2 : 1
    return {
      action: 'increase_load',
      label: `Aumentare a ${currentLoad + step} ${exercise.currentLoad.unit}`,
      newLoad: currentLoad + step,
      source: SOURCE.AI_REC,
    }
  }
  if (classification.status === 'improving') {
    return { action: 'maintain', label: 'Mantenere la progressione', source: SOURCE.AI_REC }
  }
  return { action: 'increase_reps', label: 'Aggiungere 1-2 rep per serie', source: SOURCE.AI_REC }
}

// ─── Weekly muscle volume ─────────────────────────────────────────────────────
export function computeWeeklyVolume(exercises, sessions) {
  const volume = {}
  sessions.forEach(session => {
    session.exerciseIds.forEach(exId => {
      const ex = exercises.find(e => e.id === exId)
      if (!ex) return
      const sets = ex.currentVolume.sets
      const muscles = [ex.muscleGroupPrimary, ...ex.muscleGroupsSecondary]
      muscles.forEach((m, i) => {
        if (!volume[m]) volume[m] = 0
        volume[m] += i === 0 ? sets : Math.floor(sets * 0.4)
      })
    })
  })
  return volume
}

export function evaluateVolumeStatus(muscle, sets) {
  if (sets < 6) return { status: 'low', label: 'Basso', color: 'text-accent-amber' }
  if (sets <= 10) return { status: 'ok', label: 'Ok', color: 'text-accent-blue' }
  if (sets <= 20) return { status: 'optimal', label: 'Ottimale', color: 'text-accent-green' }
  return { status: 'high', label: 'Alto', color: 'text-accent-red' }
}

// ─── Running analysis ─────────────────────────────────────────────────────────
export function analyzeRunning(sessions) {
  if (!sessions.length) return { alerts: [], summary: null }

  const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date))
  const last4 = sorted.slice(-4)
  const totalMinutes = last4.reduce((a, s) => a + s.durationMin, 0)
  const totalKm = last4.reduce((a, s) => a + s.distanceKm, 0)
  const avgRpe = (last4.reduce((a, s) => a + s.rpe, 0) / last4.length).toFixed(1)
  const highIntensityCount = last4.filter(s => ['intervals', 'medium'].includes(s.type)).length
  const alerts = []

  if (highIntensityCount >= 3) {
    alerts.push({
      type: 'running_fatigue',
      severity: 'warning',
      message: 'Troppe sessioni ad alta intensità nelle ultime 4 corse. Rischio interferenza con il recupero.',
      rule: 'Max 1-2 sessioni di corsa intensa a settimana in bulk.',
      confidence: CONFIDENCE.MEDIUM,
      dataUsed: [`highIntensitySessions: ${highIntensityCount}`],
      source: SOURCE.AI_REC,
    })
  }

  if (avgRpe > 7) {
    alerts.push({
      type: 'running_rpe_high',
      severity: 'info',
      message: `RPE medio corsa ultimi 4 run: ${avgRpe}. Considerare più sessioni di recupero.`,
      rule: 'In lean bulk, privilegiare corsa a bassa-media intensità (RPE 4-6).',
      confidence: CONFIDENCE.MEDIUM,
      dataUsed: [`avgRpe: ${avgRpe}`],
      source: SOURCE.AI_REC,
    })
  }

  return {
    alerts,
    summary: {
      last4TotalMin: totalMinutes,
      last4TotalKm: +totalKm.toFixed(1),
      last4AvgRpe: +avgRpe,
      source: SOURCE.COMPUTED,
    },
  }
}

// ─── Full AI assessment ───────────────────────────────────────────────────────
export function runAIAssessment({ athlete, bodyMetrics, dailyWeights, nutritionPhase, exercises, exerciseLogs, runningSessions, workoutSessions }) {
  const weekAvg = computeWeeklyAvg(dailyWeights)
  const weightTrend = computeWeightTrend(bodyMetrics)
  const nutritionAnalysis = analyzeNutrition(nutritionPhase, weightTrend, bodyMetrics)
  const runningAnalysis = analyzeRunning(runningSessions)

  const exerciseStatuses = exercises.map(ex => ({
    exerciseId: ex.id,
    exerciseName: ex.name,
    ...classifyExercise(ex, exerciseLogs),
    progression: getNextProgressionSuggestion(ex, classifyExercise(ex, exerciseLogs)),
  }))

  const stalledCount = exerciseStatuses.filter(e => e.status === 'stalled').length
  const improvingCount = exerciseStatuses.filter(e => e.status === 'improving').length
  const weeklyVolume = computeWeeklyVolume(exercises, workoutSessions)

  const programAlerts = []
  if (stalledCount >= 3) {
    programAlerts.push({
      type: 'multiple_stalls',
      severity: 'warning',
      message: `${stalledCount} esercizi in stallo. Valutare deload o variazione di stimolo.`,
      rule: 'Se 3+ esercizi stagnano simultaneamente → considerare deload o cambio programmazione.',
      confidence: CONFIDENCE.MEDIUM,
      dataUsed: [`stalledExercises: ${stalledCount}`],
      source: SOURCE.AI_REC,
    })
  }

  const allAlerts = [
    ...nutritionAnalysis.alerts,
    ...runningAnalysis.alerts,
    ...programAlerts,
  ]

  return {
    date: new Date().toISOString().split('T')[0],
    phaseAssessment: nutritionPhase.phase,
    weightTrend,
    weeklyAvgKg: weekAvg,
    calorieRecommendation: nutritionAnalysis.recommendations.find(r => r.type === 'increase_calories')?.newKcal
      || nutritionAnalysis.recommendations.find(r => r.type === 'reduce_calories')?.newKcal
      || nutritionPhase.currentKcal,
    calorieSource: SOURCE.AI_REC,
    exerciseStatuses,
    weeklyVolume,
    nutritionRecommendations: nutritionAnalysis.recommendations,
    alerts: allAlerts,
    programSummary: {
      improvingExercises: improvingCount,
      stalledExercises: stalledCount,
      overallStatus: stalledCount >= 3 ? 'attention' : improvingCount >= 5 ? 'good' : 'ok',
    },
    runningAnalysis: runningAnalysis.summary,
  }
}
