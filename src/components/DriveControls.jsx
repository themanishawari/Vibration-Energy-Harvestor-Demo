import { ROADS } from '../model/energyModel';

export default function DriveControls({ controls, actions }) {
  return (
    <div className="card" style={{ marginTop: 10 }}>
      <div className="ctrl">
        <div>
          <label htmlFor="road-select">Road</label>
          <select
            id="road-select"
            value={controls.road}
            onChange={(e) => actions.setRoad(e.target.value)}
          >
            {Object.entries(ROADS).map(([key, road]) => (
              <option key={key} value={key}>
                {road.name} ({road.g60} g @60)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="speed-range">
            Speed: <span className="mono">{controls.targetSpeed}</span> km/h
          </label>
          <input
            id="speed-range"
            type="range"
            min={0}
            max={100}
            value={controls.targetSpeed}
            onChange={(e) => actions.setTargetSpeed(Number(e.target.value))}
          />
        </div>

        <div>
          <label htmlFor="warp-select">Time warp (electrical model only)</label>
          <select
            id="warp-select"
            value={controls.warp}
            onChange={(e) => actions.setWarp(Number(e.target.value))}
          >
            <option value={1}>×1 real time</option>
            <option value={10}>×10</option>
            <option value={60}>×60</option>
            <option value={300}>×300</option>
          </select>
        </div>

        <div>
          <label>Load on the 3.3 V rail</label>
          <div className="seg">
            <button
              type="button"
              className={`btn ${controls.mode === 'tracker' ? 'on' : ''}`}
              onClick={() => actions.setMode('tracker')}
            >
              Adaptive tracker
            </button>
            <button
              type="button"
              className={`btn ${controls.mode === 'ref' ? 'on' : ''}`}
              onClick={() => actions.setMode('ref')}
            >
              20 mA reference
            </button>
          </div>
        </div>

        <div>
          <label>Harvesters fitted</label>
          <div className="seg">
            <button
              type="button"
              className={`btn ${controls.N === 1 ? 'on' : ''}`}
              onClick={() => actions.setHarvesterCount(1)}
            >
              Phase 1 · one unit
            </button>
            <button
              type="button"
              className={`btn ${controls.N === 4 ? 'on' : ''}`}
              onClick={() => actions.setHarvesterCount(4)}
            >
              Phase 2 · four (projection)
            </button>
          </div>
        </div>

        <div>
          <label>Actions</label>
          <div className="seg">
            <button type="button" className="btn pri" onClick={actions.triggerPothole}>
              Hit a pothole
            </button>
            <button type="button" className="btn" onClick={actions.stopTruck}>
              Stop truck
            </button>
            <button type="button" className="btn" onClick={actions.drainSupercap}>
              Empty supercap
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
