import { MEASURED } from '../data/measured';

// ── ENERGY MODEL (every constant is an assumption until bench-calibrated) ──────────────────
// Inertial electromagnetic harvester, base-excited, resonant, electrical damping matched to
// mechanical damping. Derivation: P_max = m·A² / (16·ω·ζm) (A = peak base acceleration).
export const MODEL = {
  m: 0.12,            // kg   moving magnet stack (7 ring magnets + rod)
  fn: 12,             // Hz   tuned near wheel-hop / axle band
  zeta: 0.05,         // -    mechanical damping ratio
  bw: 3.5,            // Hz   half-width of usable band (magnetic-spring widening)
  etaR: 0.65,         // -    rectifier efficiency (low-Vf Schottky bridge, small coil voltage)
  etaC: 0.80,         // -    bq25570-class MPPT boost charger efficiency at µW-mW input
  etaB: 0.85,         // -    buck-boost to 3.3 V at light load
  K: MEASURED.K ?? 1.0, // -  calibration factor, set from bench data (1.0 = uncalibrated)
  Kunc: [0.5, 2.0],   // -    uncertainty band applied until calibrated
  C: 1.0,             // F    supercapacitor (2 x 2.7 V in series, balanced)
  Vmax: 5.0,          // V    charger over-voltage limit (derated from 5.4 V)
  Vmin: 2.2,          // V    buck-boost minimum input before brown-out
  Vrestart: 3.0,      // V    restart hysteresis
  Ileak: 8e-6,        // A    supercap leakage (assumed)
  Pq: 25e-6,          // W    regulator + charger quiescent
  Epot: 5e-3,         // J    energy delivered to one harvester by one pothole hit (assumed)
  Eping: 0.060,       // J    one tracker ping: 3.3 V x 120 mA x 150 ms
  Psleep: 35e-6,      // W    node deep sleep (bare module, 10 uA)
  Iref: 0.020,        // A    problem-statement reference load
  Vrail: 3.3,
};

export const ROADS = {
  smooth: { name: 'Smooth expressway', g60: 0.04 },
  good: { name: 'Average highway', g60: 0.08 },
  rough: { name: 'Rough state road', g60: 0.18 },
  broken: { name: 'Broken / potholed', g60: 0.30 },
};

export const G = 9.81;

// Vertical acceleration in the harvester band, g RMS. ISO 8608: accel PSD ∝ speed, so RMS ∝ √v.
export function aBand(v, road) {
  return v <= 0 ? 0 : ROADS[road].g60 * Math.sqrt(v / 60);
}

// Centre of the road-excited band (Hz) rises gently with speed
export function fCentre(v) {
  return 8 + 0.08 * v;
}

export function bwFactor(v, M = MODEL) {
  const d = (fCentre(v) - M.fn) / M.bw;
  return 1 / (1 + d * d);
}

// Maximum electrical power at the harvester terminals, per unit (W)
export function pTerminal(v, road, M = MODEL) {
  const A = Math.SQRT2 * G * aBand(v, road);
  const w = 2 * Math.PI * M.fn;
  return ((M.K * M.m * A * A) / (16 * w * M.zeta)) * bwFactor(v, M);
}

// Power into the supercap per unit after rectifier + charger (W)
export function pStored(v, road, M = MODEL) {
  return pTerminal(v, road, M) * M.etaR * M.etaC;
}

// Tracker interval (s) chosen from stored voltage (adaptive duty-cycling)
export function pingInterval(V) {
  if (V >= 4.5) return 10;
  if (V >= 4.0) return 30;
  if (V >= 3.4) return 60;
  if (V >= 2.6) return 300;
  return 900;
}

export function trackerPower(V, M = MODEL) {
  return M.Psleep + M.Eping / pingInterval(V);
}

// Minimum RMS band acceleration (g) for a given 3.3 V rail load power, N units
export function aMin(Pload, N, M = MODEL) {
  const unit = pStored(60, 'rough', M) / Math.pow(aBand(60, 'rough'), 2);
  const Pin = Pload / M.etaB + M.Pq + M.Ileak * 4.0;
  return Math.sqrt(Pin / (unit * N));
}

export function usableEnergy(M = MODEL, Vlow = null) {
  const lo = Vlow == null ? M.Vmin : Vlow;
  return 0.5 * M.C * (M.Vmax * M.Vmax - lo * lo);
}

// One integration step of the storage node; returns new state
export function stepNode(s, dt, inputs, M = MODEL) {
  const { Pin, mode } = inputs;
  let E = s.E;
  const V = Math.sqrt((2 * E) / M.C);
  let on = s.on;
  if (on && V < M.Vmin) on = false;
  if (!on && V >= M.Vrestart) on = true;
  let Pload = 0;
  if (on) {
    Pload = mode === 'ref' ? M.Vrail * M.Iref : trackerPower(V, M);
  }
  const Pout = (on ? Pload / M.etaB : 0) + M.Pq + M.Ileak * V;
  E += (Pin - Pout) * dt;
  E = Math.max(0, Math.min(E, 0.5 * M.C * M.Vmax * M.Vmax));
  return { E, on, V: Math.sqrt((2 * E) / M.C), Pload, Pout };
}

// Headline numbers computed from the model at fixed reference conditions (rough road, 60 km/h)
export function computeHeadline(N, M = MODEL) {
  const per = pStored(60, 'rough', M);
  const p = per * N;
  const pq = M.Pq + M.Ileak * 4;
  const Pavail = Math.max(0, p - pq);
  const iMax = (Pavail * M.etaB) / M.Vrail;
  const Pref = M.Vrail * M.Iref;
  const duty = Math.min(1, iMax / M.Iref);
  const room = Pavail * M.etaB - M.Psleep;
  const T = room > 0 ? M.Eping / room : Infinity;
  const ride = usableEnergy(M) / (Pref / M.etaB + pq);
  return { p, T, duty, iMax, ride, per };
}
