# VibeSense — Battery-Free Truck Tracker

Modular React + Vite + Three.js application converted from the standalone VibeSense prototype (`Quasar 5.0 · Track 4 · Team POTENTIALS`) and configured for zero-config deployment on Vercel.

## Project Structure

```text
vibesense-react/
├── index.html                  # App shell + Newsreader & Source Sans 3 fonts
├── package.json                # React 19, Vite 8, Three.js dependencies
├── vite.config.js              # Vite React build configuration
├── vercel.json                 # Vercel framework preset & SPA rewrites
└── src/
    ├── main.jsx                # React root mount
    ├── App.jsx                 # Tab routing & live simulation wiring
    ├── styles/
    │   └── global.css          # Editorial warm-paper design tokens & layout
    ├── model/
    │   ├── energyModel.js      # Pure physics & electrical integration model
    │   └── formatters.js       # Unit & time formatting utilities
    ├── data/
    │   ├── measured.js         # Single entry point to drop in real bench runs & K
    │   ├── requirements.js     # Quasar 5.0 checklist data
    │   ├── circuitBlocks.js    # Interactive SVG schematic block definitions
    │   ├── bomData.js          # Prototype BOM & harvester trade-off matrix
    │   └── testPlanData.js     # Bench protocol, safety checklist & truck stages
    ├── hooks/
    │   └── useSimulation.js    # Real-time simulation loop & state actions
    ├── scene/
    │   └── createTruckScene.js # Encapsulated Three.js 3D truck, harvesters & orbit controls
    └── components/
        ├── Header.jsx
        ├── DrivePanel.jsx
        ├── TruckStage.jsx
        ├── DriveControls.jsx
        ├── StorageHud.jsx
        ├── ScopeCanvas.jsx
        ├── EnergyPanel.jsx
        ├── LossWaterfall.jsx
        ├── LimitsPlot.jsx
        ├── CircuitPanel.jsx
        ├── BomPanel.jsx
        ├── RequirementsPanel.jsx
        └── TestPathPanel.jsx
```

## Local Development

Requires **Node.js 22+**.

```bash
npm install
npm run dev
```

Build and preview production output locally:

```bash
npm run build
npm run preview
```

## Deploy to Vercel

### Option 1: Git Import (Recommended)
1. Push this folder to a GitHub, GitLab, or Bitbucket repository.
2. Open [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel automatically detects `vercel.json` (`framework: "vite"`, `buildCommand: "npm run build"`, `outputDirectory: "dist"`).
4. Click **Deploy**.

### Option 2: Vercel CLI
```bash
npm i -g vercel
vercel
# For production:
vercel --prod
```

## Entering Real Bench Data

Edit `src/data/measured.js` after running bench tests to record runs and set the calibration factor `K`. Once `MEASURED.runs` is non-empty, the header status chip, checklist badges, and bench results table update automatically.
