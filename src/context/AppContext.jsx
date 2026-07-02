import { createContext, useContext, useState, useMemo, useEffect } from 'react'
import { athlete, phases } from '../data/athlete'
import { bodyMetrics as initialMetrics, dailyWeights as initialDaily } from '../data/bodyMetrics'
import { nutritionPhase as initialNutrition, nutritionHistory as initialNutritionHistory } from '../data/nutrition'
import { exerciseLibrary } from '../data/exercises'
import { workoutSessions as initialSessions } from '../data/workoutSessions'
import { exerciseLogs as initialLogs } from '../data/exerciseLogs'
import { runningSessions as initialRuns } from '../data/runningSessions'
import { runAIAssessment, computeWeeklyAvg, computeWeightTrend, computeWeeklyVolume } from '../utils/aiEngine'

const AppContext = createContext(null)

// Bump this when data files change structure to force a fresh load from source files.
const STORAGE_VERSION = '3'
const STORAGE_KEYS = [
  'wo_athlete', 'wo_bodyMetrics', 'wo_dailyWeights',
  'wo_nutrition', 'wo_nutritionHistory', 'wo_exercises',
  'wo_sessions', 'wo_logs', 'wo_runs',
]

if (localStorage.getItem('wo_version') !== STORAGE_VERSION) {
  STORAGE_KEYS.forEach(k => localStorage.removeItem(k))
  localStorage.setItem('wo_version', STORAGE_VERSION)
}

function useLocalStorage(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored !== null ? JSON.parse(stored) : defaultValue
    } catch {
      return defaultValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {}
  }, [key, value])

  return [value, setValue]
}

export function AppProvider({ children }) {
  const [athleteData, setAthleteData] = useLocalStorage('wo_athlete', athlete)
  const [bodyMetrics, setBodyMetrics] = useLocalStorage('wo_bodyMetrics', initialMetrics)
  const [dailyWeights, setDailyWeights] = useLocalStorage('wo_dailyWeights', initialDaily)
  const [nutritionPhase, setNutritionPhase] = useLocalStorage('wo_nutrition', initialNutrition)
  const [nutritionHistory, setNutritionHistory] = useLocalStorage('wo_nutritionHistory', initialNutritionHistory)
  const [exercises, setExercises] = useLocalStorage('wo_exercises', exerciseLibrary)
  const [workoutSessions, setWorkoutSessions] = useLocalStorage('wo_sessions', initialSessions)
  const [exerciseLogs, setExerciseLogs] = useLocalStorage('wo_logs', initialLogs)
  const [runningSessions, setRunningSessions] = useLocalStorage('wo_runs', initialRuns)
  const [selectedExerciseId, setSelectedExerciseId] = useState(null)

  // Computed metrics
  const weeklyAvg = useMemo(() => computeWeeklyAvg(dailyWeights), [dailyWeights])
  const weightTrend = useMemo(() => computeWeightTrend(bodyMetrics), [bodyMetrics])
  const weeklyVolume = useMemo(
    () => computeWeeklyVolume(exercises, workoutSessions),
    [exercises, workoutSessions]
  )

  // AI Assessment (memoized)
  const aiAssessment = useMemo(() => runAIAssessment({
    athlete: athleteData,
    bodyMetrics,
    dailyWeights,
    nutritionPhase,
    exercises,
    exerciseLogs,
    runningSessions,
    workoutSessions,
  }), [athleteData, bodyMetrics, dailyWeights, nutritionPhase, exercises, exerciseLogs, runningSessions, workoutSessions])

  // ── Body / weight actions ────────────────────────────────────────────────────
  const addBodyMetric = (metric) =>
    setBodyMetrics(prev => [...prev, metric].sort((a, b) => a.date.localeCompare(b.date)))

  const deleteBodyMetric = (date) =>
    setBodyMetrics(prev => prev.filter(m => m.date !== date))

  const addDailyWeight = (entry) =>
    setDailyWeights(prev => [...prev, entry].sort((a, b) => a.date.localeCompare(b.date)))

  const deleteDailyWeight = (date) =>
    setDailyWeights(prev => prev.filter(w => w.date !== date))

  // ── Nutrition actions ────────────────────────────────────────────────────────
  const updateNutrition = (updates) => setNutritionPhase(prev => ({ ...prev, ...updates }))

  const addNutritionEntry = (entry) =>
    setNutritionHistory(prev => [...prev, entry].sort((a, b) => a.date.localeCompare(b.date)))

  const deleteNutritionEntry = (date) =>
    setNutritionHistory(prev => prev.filter(e => e.date !== date))

  // ── Athlete ──────────────────────────────────────────────────────────────────
  const updateAthlete = (updates) => setAthleteData(prev => ({ ...prev, ...updates }))

  // ── Exercise log actions ─────────────────────────────────────────────────────
  const addExerciseLog = (log) =>
    setExerciseLogs(prev => [...prev, { id: `log_${Date.now()}`, ...log }])

  const deleteExerciseLog = (id) =>
    setExerciseLogs(prev => prev.filter(l => l.id !== id))

  // ── Exercise library actions ─────────────────────────────────────────────────
  const updateExercise = (exerciseId, updates) =>
    setExercises(prev => prev.map(e => e.id === exerciseId ? { ...e, ...updates } : e))

  const addExercise = (exercise) =>
    setExercises(prev => [...prev, { id: `ex_${Date.now()}`, ...exercise }])

  const deleteExercise = (exerciseId) => {
    setExercises(prev => prev.filter(e => e.id !== exerciseId))
    setWorkoutSessions(prev => prev.map(s => ({
      ...s,
      exerciseIds: s.exerciseIds.filter(id => id !== exerciseId),
    })))
  }

  // ── Running session actions ──────────────────────────────────────────────────
  const addRunningSession = (run) =>
    setRunningSessions(prev => [...prev, { id: `run_${Date.now()}`, ...run }].sort((a, b) => a.date.localeCompare(b.date)))

  const updateRunningSession = (id, updates) =>
    setRunningSessions(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r))

  const deleteRunningSession = (id) =>
    setRunningSessions(prev => prev.filter(r => r.id !== id))

  // ── Workout session actions ──────────────────────────────────────────────────
  const updateWorkoutSession = (sessionId, updates) =>
    setWorkoutSessions(prev => prev.map(s => s.id === sessionId ? { ...s, ...updates } : s))

  const addWorkoutSession = (session) =>
    setWorkoutSessions(prev => [...prev, { id: `session_${Date.now()}`, exerciseIds: [], ...session }])

  const deleteWorkoutSession = (sessionId) =>
    setWorkoutSessions(prev => prev.filter(s => s.id !== sessionId))

  const moveExerciseToSession = (exerciseId, targetSessionId) => {
    setWorkoutSessions(prev => prev.map(s => ({
      ...s,
      exerciseIds: s.id === targetSessionId
        ? s.exerciseIds.includes(exerciseId) ? s.exerciseIds : [...s.exerciseIds, exerciseId]
        : s.exerciseIds.filter(id => id !== exerciseId),
    })))
  }

  const reorderExercisesInSession = (sessionId, newOrder) =>
    setWorkoutSessions(prev => prev.map(s => s.id === sessionId ? { ...s, exerciseIds: newOrder } : s))

  const currentPhaseData = phases[athleteData.currentPhase] || phases.lean_bulk
  const currentWeight = dailyWeights[dailyWeights.length - 1]?.weightKg ?? athleteData.currentWeightKg

  const value = {
    // Data
    athlete: athleteData, phases, currentPhaseData,
    bodyMetrics, dailyWeights, nutritionPhase, nutritionHistory,
    exercises, workoutSessions, exerciseLogs, runningSessions,
    // Computed
    weeklyAvg, weightTrend, weeklyVolume, currentWeight, aiAssessment,
    // UI state
    selectedExerciseId, setSelectedExerciseId,
    // Actions — body/weight
    addBodyMetric, deleteBodyMetric, addDailyWeight, deleteDailyWeight,
    // Actions — nutrition
    updateNutrition, addNutritionEntry, deleteNutritionEntry,
    // Actions — athlete
    updateAthlete,
    // Actions — exercise logs
    addExerciseLog, deleteExerciseLog,
    // Actions — exercise library
    updateExercise, addExercise, deleteExercise,
    // Actions — running
    addRunningSession, updateRunningSession, deleteRunningSession,
    // Actions — workout sessions
    updateWorkoutSession, addWorkoutSession, deleteWorkoutSession,
    moveExerciseToSession, reorderExercisesInSession,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
