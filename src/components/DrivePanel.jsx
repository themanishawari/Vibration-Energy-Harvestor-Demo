import { computeHeadline } from '../model/energyModel';
import { fmt, human, mW } from '../model/formatters';
import TruckStage from './TruckStage';
import DriveControls from './DriveControls';
import StorageHud from './StorageHud';

export default function DrivePanel({ isActive, simRef, controls, telemetry, actions }) {
  const hl = computeHeadline(controls.N);
  const pingLabel = isFinite(hl.T)
    ? hl.T < 90
      ? `${Math.round(hl.T)} s`
      : `${(hl.T / 60).toFixed(1)} min`
    : 'none';

  return (
    <section className={`panel ${isActive ? 'on' : ''}`}>
      <h1>A truck tracker that never needs a battery change</h1>
      <p className="lead">
        Vibration from the road and engine charges a supercapacitor, which powers a small fleet
        tracker at 3.3 V. Drive the truck and watch the numbers. They come from our energy model until
        we replace them with bench measurements.
      </p>
      <p className="verdict">
        On a rough road at 60 km/h {controls.N === 1 ? 'one unit banks' : 'four units bank'}{' '}
        <b>{mW(hl.p)}</b> into the supercap. That is enough for a tracker ping every{' '}
        <b>{pingLabel}</b>, but only <b>{fmt(hl.duty * 100, 0)} %</b> of the time on a continuous
        20 mA load. With the harvester stopped, a full supercap holds 20 mA for{' '}
        <b>{human(hl.ride)}</b>.
      </p>

      <div className="drive">
        <div>
          <TruckStage
            simRef={simRef}
            isActive={isActive}
            onPotholeImpact={actions.onPotholeImpact}
          />
          <DriveControls controls={controls} actions={actions} />
        </div>
        <StorageHud telemetry={telemetry} simRef={simRef} />
      </div>
    </section>
  );
}
