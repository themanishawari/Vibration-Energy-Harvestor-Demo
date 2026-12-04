import { MEASURED } from '../data/measured';
import { REQUIREMENTS, STATUS_BADGES } from '../data/requirements';
import { fmt, runStats } from '../model/formatters';

export default function RequirementsPanel({ isActive }) {
  const measured = MEASURED.runs.length > 0;
  const countStatus = (k) => REQUIREMENTS.filter((r) => r.status === k).length;
  const pStats = measured ? runStats(MEASURED.runs, 'P_harv_mW') : null;
  const vStats = measured ? runStats(MEASURED.runs, 'V_out_V') : null;

  return (
    <section className={`panel ${isActive ? 'on' : ''}`}>
      <h1>Problem statement checklist</h1>
      <p className="lead">
        Each essential requirement from the Quasar 5.0 statement, what we have for it today and what
        is still to be measured. A green badge appears only when bench data has been entered.
      </p>

      <div className="grid g4" style={{ marginBottom: 12 }}>
        {[
          ['designed', 'Designed'],
          ['modelled', 'Modelled'],
          ['pending', 'Bench data pending'],
        ].map(([k, label]) => (
          <div className="card kpi" key={k}>
            <div className="v">{countStatus(k)}/8</div>
            <div className="l">{label}</div>
          </div>
        ))}
        <div className="card kpi">
          <div className="v">{measured ? MEASURED.runs.length : 0}</div>
          <div className="l">bench runs recorded</div>
        </div>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Requirement</th>
              <th>What the statement asks</th>
              <th>Our answer</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {REQUIREMENTS.map((r) => {
              const st =
                measured &&
                (r.title === 'Measured performance' || r.title === 'Repeatable test')
                  ? 'ok'
                  : r.status;
              const badge = STATUS_BADGES[st];
              return (
                <tr key={r.title}>
                  <td>
                    <b>{r.title}</b>
                  </td>
                  <td className="note">{r.ask}</td>
                  <td>
                    {r.answer}
                    <div className="note" style={{ marginTop: 4 }}>
                      {r.note}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${badge.cls}`}>{badge.label}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h2>Bench results</h2>
      <div className="card">
        {measured ? (
          <>
            <div className="note">
              Rig: {MEASURED.rig}
              {MEASURED.date ? ` · ${MEASURED.date}` : ''}
            </div>
            <table>
              <thead>
                <tr>
                  <th>Run</th>
                  <th>a RMS (g)</th>
                  <th>f (Hz)</th>
                  <th>Harvested (mW)</th>
                  <th>3.3 V rail (V)</th>
                  <th>Load (mA)</th>
                  <th>Ride-through (s)</th>
                </tr>
              </thead>
              <tbody>
                {MEASURED.runs.map((r, idx) => (
                  <tr key={r.label || idx}>
                    <td>{r.label}</td>
                    <td>{r.a_rms_g}</td>
                    <td>{r.f_hz}</td>
                    <td>{r.P_harv_mW}</td>
                    <td>
                      {r.V_out_V}
                      {r.V_out_sd_mV != null ? ` ± ${r.V_out_sd_mV} mV` : ''}
                    </td>
                    <td>{r.I_load_mA}</td>
                    <td>{r.ride_s}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pStats && (
              <div style={{ marginTop: 8 }} className="mono">
                Harvested: {fmt(pStats.m, 2)} ± {fmt(pStats.sd, 2)} mW (n={pStats.n})
                {vStats
                  ? ` · rail ${fmt(vStats.m, 3)} ± ${fmt(vStats.sd * 1000, 0)} mV`
                  : ''}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="warnbox">
              No bench results recorded yet. The Drive and Energy tabs are model predictions. The
              first bench run will set the calibration factor K and replace the ÷2…×2 uncertainty
              band.
            </div>
            <div className="note" style={{ marginTop: 8 }}>
              Rig: {MEASURED.rig}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
