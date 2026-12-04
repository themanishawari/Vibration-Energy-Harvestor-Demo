import { MEASURED } from '../data/measured';
import { aMin, MODEL, trackerPower, usableEnergy } from '../model/energyModel';
import { fmt, human, mW } from '../model/formatters';
import LossWaterfall from './LossWaterfall';
import LimitsPlot from './LimitsPlot';

const BREAK_EVEN_LOADS = [
  ['Adaptive tracker, 60 s ping', trackerPower(3.8)],
  ['Tracker, 10 s ping (full cap)', MODEL.Psleep + MODEL.Eping / 10],
  ['Sensor streaming, 1 mW', 1e-3],
  ['5 mA node, continuous', 3.3 * 0.005],
  ['20 mA reference, continuous', 3.3 * 0.02],
];

export default function EnergyPanel({ isActive, telemetry }) {
  const Efull = 0.5 * MODEL.C * MODEL.Vmax ** 2;
  const Ehi = usableEnergy(MODEL, 3.4);
  const Elo = usableEnergy(MODEL, MODEL.Vmin);
  const pq = MODEL.Pq + MODEL.Ileak * 4;

  const chargeRows = [
    ['Energy at 5.0 V', `${fmt(Efull, 1)} J`],
    ['Usable down to 2.2 V (buck-boost)', `${fmt(Elo, 1)} J`],
    ['Usable down to 3.4 V (plain buck)', `${fmt(Ehi, 1)} J`],
    ['Charge 0 → 5.0 V at 1 mW net', human(Efull / (1e-3 - pq))],
    ['… at 5 mW net', human(Efull / (5e-3 - pq))],
    ['… at 20 mW net', human(Efull / (20e-3 - pq))],
    ['Ride-through, 20 mA constant', human(Elo / ((3.3 * 0.02) / MODEL.etaB + pq))],
    [
      'Ride-through, tracker 60 s ping',
      human(Elo / ((MODEL.Psleep + MODEL.Eping / 60) / MODEL.etaB + pq)),
    ],
  ];

  const constantRows = [
    ['Moving mass m', `${MODEL.m} kg`],
    ['Tuned frequency', `${MODEL.fn} Hz`],
    ['Damping ratio ζ', String(MODEL.zeta)],
    ['Usable half-band', `${MODEL.bw} Hz`],
    ['Rectifier efficiency', String(MODEL.etaR)],
    ['Charger efficiency', String(MODEL.etaC)],
    ['Buck-boost efficiency', String(MODEL.etaB)],
    ['Supercap leakage', `${MODEL.Ileak * 1e6} µA`],
    ['Quiescent power', `${MODEL.Pq * 1e6} µW`],
    ['Ping energy', `${MODEL.Eping * 1e3} mJ`],
    ['Pothole energy per hit', `${MODEL.Epot * 1e3} mJ`],
    ['Calibration K', `${MODEL.K}${MEASURED.K ? ' (from bench)' : ' (uncalibrated)'}`],
  ];

  return (
    <section className={`panel ${isActive ? 'on' : ''}`}>
      <h1>Energy budget and operating limits</h1>
      <p className="lead">
        Where every milliwatt goes between the vibrating mass and the 3.3 V load, and the vibration
        level below which the node stops being self-powered. Settings follow the Drive tab.
      </p>

      <div className="grid g2">
        <LossWaterfall
          speed={telemetry.speed}
          road={telemetry.road}
          N={telemetry.N}
          Vcap={telemetry.node.V}
        />
        <LimitsPlot />
      </div>

      <h2>Break-even: minimum vibration for a self-powered node</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Load on the 3.3 V rail</th>
              <th>Average power</th>
              <th>1 unit needs</th>
              <th>4 units need</th>
              <th>Reading</th>
            </tr>
          </thead>
          <tbody>
            {BREAK_EVEN_LOADS.map(([name, p]) => {
              const a1 = aMin(p, 1);
              const a4 = aMin(p, 4);
              const reading =
                a1 <= 0.12
                  ? 'self-powered on ordinary roads'
                  : a1 <= 0.3
                    ? 'only on rough roads'
                    : 'not self-powered: duty-cycle it';
              return (
                <tr key={name}>
                  <td>{name}</td>
                  <td className="m">{mW(p)}</td>
                  <td className="m">{fmt(a1, 2)} g</td>
                  <td className="m">{fmt(a4, 2)} g</td>
                  <td>{reading}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="note" style={{ marginTop: 6 }}>
          Truck frames typically show 0.1–0.5 g RMS in total; the share inside the harvester band is
          lower. Anything above ~0.3 g in band is not credible for one unit, which is why the 20 mA
          reference load is a duty-cycled test, not a continuous one.
        </div>
      </div>

      <div className="grid g2" style={{ marginTop: 12 }}>
        <div className="card">
          <h3>Charging and ride-through (1 F, 5.0 V limit)</h3>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {chargeRows.map(([item, val]) => (
                <tr key={item}>
                  <td>{item}</td>
                  <td className="m">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h3>
            Model constants <span className="badge b-pend">assumed</span>
          </h3>
          <table>
            <thead>
              <tr>
                <th>Constant</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {constantRows.map(([item, val]) => (
                <tr key={item}>
                  <td>{item}</td>
                  <td className="m">{val}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="note" style={{ marginTop: 6 }}>
            Formula: P<sub>max</sub> = m·A² / (16·ω·ζ), A = peak base acceleration, electrical
            damping matched to mechanical damping. A single bench point sets K and replaces the
            ÷2…×2 uncertainty band.
          </div>
        </div>
      </div>
    </section>
  );
}
