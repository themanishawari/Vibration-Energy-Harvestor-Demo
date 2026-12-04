import { aBand, MODEL, pTerminal, ROADS } from '../model/energyModel';
import { fmt, mW } from '../model/formatters';

export default function LossWaterfall({ speed, road, N, Vcap }) {
  const per = pTerminal(speed, road) * N;
  const rect = per * (1 - MODEL.etaR);
  const pre = per * MODEL.etaR;
  const chg = pre * (1 - MODEL.etaC);
  const stored = per * MODEL.etaR * MODEL.etaC;
  const pq = MODEL.Pq + MODEL.Ileak * Vcap;
  const avail = Math.max(0, stored - pq);
  const load = avail * MODEL.etaB;
  const bbl = avail - load;

  const bars = [
    ['Harvester terminals', per, '#b4501e'],
    ['– rectifier loss', rect, '#b3402f'],
    ['– charger loss', chg, '#b3402f'],
    ['– quiescent + leakage', Math.min(stored, pq), '#8a5d0e'],
    ['– buck-boost loss', bbl, '#b3402f'],
    ['= power at 3.3 V rail', load, '#2f7d4f'],
  ];

  const mx = Math.max(per, 1e-6);

  return (
    <div className="card">
      <h3>
        Loss waterfall at current settings <span className="badge b-mod">model</span>
      </h3>
      <div>
        {bars.map(([label, val, color]) => (
          <div className="wf" key={label}>
            <span>{label}</span>
            <span className="t">
              <i style={{ width: `${Math.min(100, (val / mx) * 100)}%`, background: color }} />
            </span>
            <span className="mono">{mW(val)}</span>
          </div>
        ))}
      </div>
      <div className="note" style={{ marginTop: 6 }}>
        {ROADS[road].name}, {Math.round(speed)} km/h, {N} unit{N > 1 ? 's' : ''}:{' '}
        {fmt(aBand(speed, road), 3)} g RMS in band. Usable fraction of terminal power:{' '}
        {per > 0 ? fmt((load / per) * 100, 0) : 0} %.
      </div>
    </div>
  );
}
