import { useEffect, useRef } from 'react';
import { MODEL } from '../model/energyModel';

export default function ScopeCanvas({ simRef, tick }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const g = c.getContext('2d');
    const W = c.width;
    const H = c.height;

    g.clearRect(0, 0, W, H);
    g.fillStyle = '#fbf9f4';
    g.fillRect(0, 0, W, H);

    const y = (v) => H - 10 - (v / 5.5) * (H - 20);
    g.strokeStyle = '#ddd6c8';
    g.lineWidth = 1;
    g.font = '18px Source Sans 3, sans-serif';
    g.fillStyle = '#7a7468';

    [1, 2, 3, 4, 5].forEach((v) => {
      g.beginPath();
      g.moveTo(0, y(v));
      g.lineTo(W, y(v));
      g.stroke();
      g.fillText(`${v}V`, 4, y(v) - 3);
    });

    g.setLineDash([6, 6]);
    g.strokeStyle = '#2f7d4f';
    g.beginPath();
    g.moveTo(0, y(MODEL.Vmin));
    g.lineTo(W, y(MODEL.Vmin));
    g.stroke();
    g.setLineDash([]);

    const { hist, clock } = simRef.current;
    if (hist.length > 0) {
      g.strokeStyle = '#b4501e';
      g.lineWidth = 3;
      g.beginPath();
      const t0 = clock - 180;
      hist.forEach(([t, v], i) => {
        const x = ((t - t0) / 180) * W;
        if (i === 0) g.moveTo(x, y(v));
        else g.lineTo(x, y(v));
      });
      g.stroke();
    }
  }, [simRef, tick]);

  return <canvas ref={canvasRef} className="plot" width={600} height={240} style={{ marginTop: 8 }} />;
}
