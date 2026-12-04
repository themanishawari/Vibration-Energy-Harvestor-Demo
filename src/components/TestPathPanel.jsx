import { useState } from 'react';
import { MEASURED } from '../data/measured';
import {
  BENCH_PROTOCOL,
  CSV_COLUMNS,
  SAFETY_ITEMS,
  TRUCK_PATH_STAGES,
} from '../data/testPlanData';

export default function TestPathPanel({ isActive }) {
  const [showCsv, setShowCsv] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyCsv = async () => {
    try {
      await navigator.clipboard.writeText(CSV_COLUMNS);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className={`panel ${isActive ? 'on panel-spacer' : ''}`}>
      <h1>Test procedure and path to a real truck</h1>
      <p className="lead">
        What we will measure on the bench, how we repeat it, and the staged route to authorised
        truck testing. The bench rig is disclosed as a rig, not a truck.
      </p>

      <div className="grid g2">
        <div className="card">
          <h3>Bench protocol (repeat three times)</h3>
          <ol className="steps">
            {BENCH_PROTOCOL.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn pri" onClick={() => setShowCsv((v) => !v)}>
              {showCsv
                ? 'Hide data-log columns'
                : 'Show data-log columns (copy into a sheet)'}
            </button>
            {showCsv && (
              <button type="button" className="btn" onClick={handleCopyCsv}>
                {copied ? 'Copied!' : 'Copy CSV header'}
              </button>
            )}
          </div>
          {showCsv && <pre className="mono csv-out">{CSV_COLUMNS}</pre>}
        </div>

        <div className="card">
          <h3>Safety</h3>
          <ul style={{ paddingLeft: 18 }}>
            {SAFETY_ITEMS.map((item) => (
              <li key={item} style={{ margin: '5px 0' }}>
                {item}
              </li>
            ))}
          </ul>
          <h3 style={{ marginTop: 12 }}>Demonstration video</h3>
          <div className="note">
            {MEASURED.videoUrl ? (
              <a
                style={{ color: 'var(--teal)' }}
                href={MEASURED.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Watch the rig lighting the load
              </a>
            ) : (
              'Video of the rig powering the load and a meter reading 3.3 V: to be recorded and linked here.'
            )}
          </div>
        </div>
      </div>

      <h2>Path to a real truck</h2>
      <div className="grid g4">
        {TRUCK_PATH_STAGES.map((stage) => (
          <div className="card" key={stage.title}>
            <h3>{stage.title}</h3>
            <div className="note">{stage.detail}</div>
          </div>
        ))}
      </div>

      <h2>Phase 2 projection (not part of the prototype claim)</h2>
      <div className="card">
        <p>
          A per-wheel version places an electromagnetic unit in parallel with each hydraulic damper.
          Published work reports watts per wheel, but we have not measured it and the problem
          statement asks for about 66 mW. Phase 2 is therefore shown only as an upside: the Drive
          tab can display four units, and the Energy tab shows what four units change. It is not
          part of the prototype claim.
        </p>
        <p className="note" style={{ marginTop: 6 }}>
          The dampers and mounts are safety-critical; nothing here modifies them, and any truck
          fitting needs authorisation.
        </p>
      </div>
    </section>
  );
}
