import { useCallback, useEffect, useRef, useState } from 'react';
import { MODEL, pStored, stepNode } from '../model/energyModel';

const INITIAL_V = 3.6;

export function useSimulation() {
  const simRef = useRef({
    road: 'rough',
    speed: 60,
    targetSpeed: 60,
    warp: 60,
    mode: 'tracker',
    N: 1,
    engine: true,
    node: { E: 0.5 * MODEL.C * INITIAL_V * INITIAL_V, on: true, V: INITIAL_V, Pload: 0, Pout: 0 },
    clock: 0,
    hist: [],
    pend: 0,
    hitReq: false,
  });

  const [controls, setControls] = useState({
    road: 'rough',
    targetSpeed: 60,
    warp: 60,
    mode: 'tracker',
    N: 1,
  });

  const [telemetry, setTelemetry] = useState({
    speed: 60,
    road: 'rough',
    mode: 'tracker',
    N: 1,
    node: { E: 0.5 * MODEL.C * INITIAL_V * INITIAL_V, on: true, V: INITIAL_V, Pload: 0, Pout: 0 },
    clock: 0,
    tick: 0,
  });

  const setRoad = useCallback((road) => {
    simRef.current.road = road;
    setControls((prev) => ({ ...prev, road }));
  }, []);

  const setTargetSpeed = useCallback((targetSpeed) => {
    simRef.current.targetSpeed = targetSpeed;
    setControls((prev) => ({ ...prev, targetSpeed }));
  }, []);

  const setWarp = useCallback((warp) => {
    simRef.current.warp = warp;
    setControls((prev) => ({ ...prev, warp }));
  }, []);

  const setMode = useCallback((mode) => {
    simRef.current.mode = mode;
    setControls((prev) => ({ ...prev, mode }));
  }, []);

  const setHarvesterCount = useCallback((N) => {
    simRef.current.N = N;
    setControls((prev) => ({ ...prev, N }));
  }, []);

  const triggerPothole = useCallback(() => {
    const s = simRef.current;
    s.hitReq = true;
    if (s.speed < 5) {
      s.targetSpeed = 30;
      setControls((prev) => ({ ...prev, targetSpeed: 30 }));
    }
  }, []);

  const stopTruck = useCallback(() => {
    simRef.current.targetSpeed = 0;
    setControls((prev) => ({ ...prev, targetSpeed: 0 }));
  }, []);

  const drainSupercap = useCallback(() => {
    const s = simRef.current;
    s.node = {
      ...s.node,
      E: 0.5 * MODEL.C * 0.2 * 0.2,
      V: 0.2,
      on: false,
    };
  }, []);

  const onPotholeImpact = useCallback(() => {
    const s = simRef.current;
    s.pend += MODEL.Epot * MODEL.etaR * MODEL.etaC * s.N;
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastT = performance.now();
    let lastUiSync = lastT;
    let tickCount = 0;

    function loop(now) {
      const dt = Math.max(0, Math.min(0.1, (now - lastT) / 1000));
      lastT = now;

      const s = simRef.current;
      const dv = s.targetSpeed - s.speed;
      s.speed += Math.sign(dv) * Math.min(Math.abs(dv), 18 * dt);

      // Electrical integration
      let rem = dt * s.warp;
      while (rem > 0) {
        const h = Math.min(rem, 0.25);
        rem -= h;
        const pNow = pStored(s.speed, s.road) * s.N;
        const Pin = pNow * (1 + 0.08 * Math.sin(s.clock * 1.7 + 1) * Math.sin(s.clock * 0.31));
        s.node = stepNode(s.node, h, { Pin, mode: s.mode });
        s.clock += h;
      }

      if (s.pend > 0) {
        const maxE = 0.5 * MODEL.C * MODEL.Vmax * MODEL.Vmax;
        const nextE = Math.min(s.node.E + s.pend, maxE);
        s.node = { ...s.node, E: nextE, V: Math.sqrt((2 * nextE) / MODEL.C) };
        s.pend = 0;
      }

      // Record oscilloscope history (last 180 simulated seconds)
      s.hist.push([s.clock, s.node.V]);
      while (s.hist.length && s.hist[0][0] < s.clock - 180) {
        s.hist.shift();
      }

      // Sync React HUD / Energy views at ~20 Hz for smooth telemetry & low CPU usage
      if (now - lastUiSync >= 50) {
        lastUiSync = now;
        tickCount += 1;
        setTelemetry({
          speed: s.speed,
          road: s.road,
          mode: s.mode,
          N: s.N,
          node: s.node,
          clock: s.clock,
          tick: tickCount,
        });
      }

      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return {
    simRef,
    controls,
    telemetry,
    actions: {
      setRoad,
      setTargetSpeed,
      setWarp,
      setMode,
      setHarvesterCount,
      triggerPothole,
      stopTruck,
      drainSupercap,
      onPotholeImpact,
    },
  };
}
