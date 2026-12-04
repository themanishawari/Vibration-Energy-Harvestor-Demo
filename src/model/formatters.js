export function fmt(x, d = 1) {
  return x.toFixed(d);
}

export function mW(w) {
  return (w * 1e3 >= 10 ? (w * 1e3).toFixed(1) : (w * 1e3).toFixed(2)) + ' mW';
}

export function human(sec) {
  if (!isFinite(sec)) return 'continuous';
  if (sec < 90) return Math.round(sec) + ' s';
  if (sec < 5400) return (sec / 60).toFixed(sec < 600 ? 1 : 0) + ' min';
  return (sec / 3600).toFixed(1) + ' h';
}

export function formatClock(clockSec) {
  const m = Math.floor(clockSec / 60);
  const s = Math.floor(clockSec % 60);
  return (
    String(Math.floor(m / 60)).padStart(2, '0') +
    ':' +
    String(m % 60).padStart(2, '0') +
    ':' +
    String(s).padStart(2, '0')
  );
}

export function runStats(runs, key) {
  const a = runs.map((r) => r[key]).filter((x) => typeof x === 'number');
  if (!a.length) return null;
  const m = a.reduce((s, x) => s + x, 0) / a.length;
  const sd =
    a.length > 1
      ? Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1))
      : 0;
  return { m, sd, n: a.length };
}
