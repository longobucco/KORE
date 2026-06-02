import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import AppShell from './components/layout/AppShell'
import Dashboard from './pages/Dashboard'
import WorkoutWeekly from './pages/WorkoutWeekly'
import ExerciseLibrary from './pages/ExerciseLibrary'
import ExerciseDetail from './pages/ExerciseDetail'
import RunningLog from './pages/RunningLog'
import Nutrition from './pages/Nutrition'
import AICoach from './pages/AICoach'
import Timeline from './pages/Timeline'
import AthleteSettings from './pages/AthleteSettings'

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/workout" element={<WorkoutWeekly />} />
            <Route path="/exercises" element={<ExerciseLibrary />} />
            <Route path="/exercises/:id" element={<ExerciseDetail />} />
            <Route path="/running" element={<RunningLog />} />
            <Route path="/nutrition" element={<Nutrition />} />
            <Route path="/ai" element={<AICoach />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/settings" element={<AthleteSettings />} />
          </Route>
        </Routes>
      </AppProvider>
    </BrowserRouter>
  )
}
