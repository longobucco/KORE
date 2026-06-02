# Kore

Personal training & nutrition dashboard. Built with React + Vite + Tailwind CSS.

## Setup

```bash
npm install
```

Copy the example data files and fill them in with your own data:

```bash
cp src/data/athlete.example.js       src/data/athlete.js
cp src/data/bodyMetrics.example.js   src/data/bodyMetrics.js
cp src/data/exercises.example.js     src/data/exercises.js
cp src/data/exerciseLogs.example.js  src/data/exerciseLogs.js
cp src/data/nutrition.example.js     src/data/nutrition.js
cp src/data/runningSessions.example.js src/data/runningSessions.js
cp src/data/workoutSessions.example.js src/data/workoutSessions.js
```

Each file has inline comments explaining the expected structure.

## Run

```bash
npm run dev
```

App runs at `http://localhost:5173`. All data is stored in `localStorage` — nothing is sent anywhere.

## Build

```bash
npm run build
```
