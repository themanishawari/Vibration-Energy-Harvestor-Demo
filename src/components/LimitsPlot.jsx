import { useEffect, useRef } from 'react';
import { pStored, ROADS } from '../model/energyModel';

const ROAD_COLORS = {
  smooth: '#8a8478',
  good: '#8a5d0e',
  rough: '#2a5f8f',
  broken: '#b3402f',
};

export default function LimitsPlot() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const g = c.getContext('2d');
    const W = c.width;
    const H = c.height;

    g.fillStyle = '#fbf9f4';
    g.fillRect(0, 0, W, H);

    const X = (v) => 50 + (v / 100) * (W - 70);
    const Y = (p) => H - 30 - (Math.min(p, 25e-3) / 25e-3) * (H - 50);

    g.strokeStyle = '#ddd6c8';
    g.fillStyle = '#7a7468';
    g.font = '600 24px Source Sans 3, sans-serif';
    g.lineWidth = 1;

    [0, 5, 10, 15, 20, 25].forEach((p) => {
      g.beginPath();
      g.moveTo(50, Y(p * 1e-3));
      g.lineTo(W - 10, Y(p * 1e-3));
      g.stroke();
      g.fillText(String(p), 8, Y(p * 1e-3) + 5);
    });

    [0, 25, 50, 75, 100].forEach((v) => g.fillText(String(v), X(v) - 8, H - 8));
    g.fillText('mW', 8, 16);
    g.fillText('km/h', W - 60, H - 8);

    Object.keys(ROADS).forEach((r) => {
      g.strokeStyle = ROAD_COLORS[r];
      g.lineWidth = 3;
      g.beginPath();
      for (let v = 0; v <= 100; v += 2) {
        const p = pStored(v, r);
        if (v === 0) g.moveTo(X(v), Y(p));
        else g.lineTo(X(v), Y(p));
      }
      g.stroke();
      g.fillStyle = ROAD_COLORS[r];
      g.fillText(ROADS[r].name.split(' ')[0], X(100) - 90, Y(pStored(100, r)) - 6);
    });
  }, []);

  return (
    <div className="card">
      <h3>
        Harvest versus speed by road <span className="badge b-mod">model</span>
      </h3>
      <canvas ref={canvasRef} className="plot" width={700} height={320} style={{ height: 200 }} />
      <div className="note">
        Power into the supercap, one unit. Drops past ~75 km/h as the road band moves off the 12 Hz
        tuning.
      </div>
    </div>
  );
}
