import { aBand, fCentre, MODEL, pingInterval, pStored, trackerPower } from '../model/energyModel';
import { fmt, formatClock, mW } from '../model/formatters';
import ScopeCanvas from './ScopeCanvas';

export default function StorageHud({ telemetry, simRef }) {
  const { node, speed, road, mode, N, clock, tick } = telemetry;
  const V = node.V;
  const pNow = pStored(speed, road) * N;
  const load = node.on ? (mode === 'ref' ? MODEL.Vrail * MODEL.Iref : trackerPower(V)) : 0;
  const maxE = 0.5 * MODEL.C * MODEL.Vmax * MODEL.Vmax;
  const barPct = Math.min(100, (V / MODEL.Vmax) * 100);

  const railText = node.on
    ? '3.30 V regulated'
    : V < MODEL.Vmin
      ? 'Brown-out, recharging'
      : 'Waiting to restart (3.0 V)';

  const nodeText = !node.on
    ? 'unpowered'
    : mode === 'ref'
      ? '20 mA test load'
      : `ping every ${pingInterval(V)} s`;

  return (
    <div className="card hud">
      <h3>
        Storage and 3.3 V rail <span className="badge b-mod">model</span>
      </h3>
      <div className="row">
        <span className="k">Supercap (1 F)</span>
        <span className="v">{fmt(V, 2)} V</span>
      </div>
      <div className="bar">
        <i style={{ width: `${barPct}%` }} />
      </div>
      <div className="row">
        <span className="k">Stored energy</span>
        <span className="v">
          {fmt(node.E, 2)} J of {fmt(maxE, 1)} J
        </span>
      </div>
      <div className="row">
        <span className="k">3.3 V rail</span>
        <span className={`rail ${node.on ? 'on' : 'off'}`}>{railText}</span>
      </div>
      <div className="row">
        <span className="k">Rail load</span>
        <span className="v">
          {node.on ? (mode === 'ref' ? '20 mA · ' : 'avg ') + mW(load) : 'off'}
        </span>
      </div>
      <div className="row">
        <span className="k">Harvest into cap</span>
        <span className="v">{mW(pNow)}</span>
      </div>
      <div className="row">
        <span className="k">Model range (÷2 … ×2)</span>
        <span className="v">
          {mW(pNow * MODEL.Kunc[0])} – {mW(pNow * MODEL.Kunc[1])}
        </span>
      </div>
      <div className="row">
        <span className="k">Vibration in band</span>
        <span className="v">
          {fmt(aBand(speed, road), 3)} g RMS · {fmt(fCentre(speed), 1)} Hz
        </span>
      </div>
      <div className="row">
        <span className="k">Simulated clock</span>
        <span className="v">{formatClock(clock)}</span>
      </div>
      <div className="row">
        <span className="k">Node</span>
        <span className="v">{nodeText}</span>
      </div>
      <ScopeCanvas simRef={simRef} tick={tick} />
      <div className="note" style={{ marginTop: 4 }}>
        Teal: supercap voltage · dashed: 3.3 V rail limit · last 3 simulated minutes
      </div>
      <div className="warnbox" style={{ marginTop: 10 }}>
        These are model numbers, not measurements. Bench results go in the Proof tab once we have
        them.
      </div>
    </div>
  );
}
