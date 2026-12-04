import { MEASURED } from '../data/measured';

export const NAV_ITEMS = [
  { key: 'drive', label: 'Drive' },
  { key: 'energy', label: 'Numbers' },
  { key: 'build', label: 'Build it' },
  { key: 'proof', label: 'Proof and plan' },
];

export default function Header({ activeTab, onSelectTab }) {
  const measuredCount = MEASURED.runs.length;
  const isMeasured = measuredCount > 0;

  return (
    <header>
      <div className="top">
        <div className="brand">
          Vibe<b>Sense</b>
        </div>
        <span className="chip">Quasar 5.0 · Track 4</span>
        <span className={isMeasured ? 'chip' : 'chip warn'}>
          {isMeasured
            ? `MODEL calibrated with ${measuredCount} bench runs`
            : 'Model only · bench data pending'}
        </span>
        <div className="sp" />
        <span className="chip">Team POTENTIALS</span>
      </div>
      <nav aria-label="Primary sections">
        {NAV_ITEMS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={activeTab === key ? 'on' : ''}
            onClick={() => onSelectTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>
    </header>
  );
}
