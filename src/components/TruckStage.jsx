import { useEffect, useRef, useState } from 'react';
import { createTruckScene } from '../scene/createTruckScene';

const VIEW_BUTTONS = [
  { key: 'truck', label: 'Truck' },
  { key: 'em', label: 'Harvester' },
  { key: 'pz', label: 'Piezo' },
  { key: 'box', label: 'Node box' },
];

export default function TruckStage({ simRef, isActive, onPotholeImpact }) {
  const canvasRef = useRef(null);
  const sceneCtrlRef = useRef(null);
  const labelRefs = useRef({ em: null, pz: null, box: null });
  const isActiveRef = useRef(isActive);
  const [glError, setGlError] = useState(null);

  useEffect(() => {
    isActiveRef.current = isActive;
    if (isActive && sceneCtrlRef.current) {
      sceneCtrlRef.current.resize();
    }
  }, [isActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let ctrl = null;
    try {
      ctrl = createTruckScene({
        canvas,
        getState: () => simRef.current,
        getLabelEl: (key) => labelRefs.current[key],
        onPotholeImpact,
      });
      sceneCtrlRef.current = ctrl;
    } catch (err) {
      console.error(err);
      setGlError(String((err && err.message) || err).slice(0, 140));
      return undefined;
    }

    let rafId = 0;
    let lastT = performance.now();

    function animate(now) {
      const dt = Math.max(0, Math.min(0.1, (now - lastT) / 1000));
      lastT = now;
      if (isActiveRef.current && sceneCtrlRef.current) {
        try {
          sceneCtrlRef.current.frame(dt);
        } catch (err) {
          console.error(err);
        }
      }
      rafId = requestAnimationFrame(animate);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      sceneCtrlRef.current = null;
      ctrl.dispose();
    };
  }, [simRef, onPotholeImpact]);

  return (
    <div className="stage">
      {!glError ? (
        <canvas ref={canvasRef} className="stage-canvas" />
      ) : (
        <div className="nogl">
          3D view could not start ({glError}).
          <br />
          All numbers and charts still run live.
        </div>
      )}
      <div className="tag">MODEL · drag to orbit</div>
      <div className="lbl" ref={(el) => (labelRefs.current.em = el)}>
        EM harvester (parallel to damper)
      </div>
      <div className="lbl o" ref={(el) => (labelRefs.current.pz = el)}>
        Piezo on engine mount (wake-up)
      </div>
      <div className="lbl g" ref={(el) => (labelRefs.current.box = el)}>
        Sealed node: charger · supercap · regulator · MCU
      </div>
      <div className="views">
        {VIEW_BUTTONS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => sceneCtrlRef.current && sceneCtrlRef.current.setView(key)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
