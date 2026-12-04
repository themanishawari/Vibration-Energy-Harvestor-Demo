import * as THREE from 'three';
import { aBand, pingInterval, pStored } from '../model/energyModel';

export const CAMERA_VIEWS = {
  truck: [-0.75, 0.3, 10, 0.2, -0.7],
  em: [-0.35, 0.1, 3.0, -1.5, -1.35],
  pz: [-0.55, 0.12, 2.4, -2.6, -1.3],
  box: [0.25, 0.22, 2.4, -0.35, -1.25],
};

export function createTruckScene({ canvas, getState, getLabelEl, onPotholeImpact }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  if (!renderer.getContext()) {
    renderer.dispose();
    throw new Error('WebGL context unavailable');
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e12);
  scene.fog = new THREE.Fog(0x0b0e12, 16, 38);

  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (resizeObserver) resizeObserver.observe(canvas);
  window.addEventListener('resize', resize);

  // Lights (decay=1 on point lights preserves r128 visual glow in modern Three.js)
  scene.add(new THREE.AmbientLight(0x232040, 2.8));
  const sun = new THREE.DirectionalLight(0xfff5e0, 2.2);
  sun.position.set(6, 12, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    near: 0.5,
    far: 40,
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
  });
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x4fc3f7, 1.1);
  fill.position.set(-8, 3, -4);
  scene.add(fill);

  const bluePoint = new THREE.PointLight(0x35b0ba, 4, 5, 1);
  const orangePoint = new THREE.PointLight(0xe08a4a, 3, 4, 1);
  const greenPoint = new THREE.PointLight(0x81c784, 2.5, 4, 1);
  [bluePoint, orangePoint, greenPoint].forEach((l) => scene.add(l));

  const uf = new THREE.PointLight(0xffffff, 1.4, 6, 1);
  uf.position.set(-0.6, -1.7, 1.9);
  scene.add(uf);

  // Road surface
  const rc = document.createElement('canvas');
  rc.width = 256;
  rc.height = 256;
  const rg = rc.getContext('2d');
  rg.fillStyle = '#23272c';
  rg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    rg.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    rg.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  rg.fillStyle = '#d8d2b0';
  rg.fillRect(0, 124, 128, 8);

  const rtex = new THREE.CanvasTexture(rc);
  rtex.wrapS = rtex.wrapT = THREE.RepeatWrapping;
  rtex.repeat.set(10, 1);
  if ('colorSpace' in rtex && THREE.SRGBColorSpace) {
    rtex.colorSpace = THREE.SRGBColorSpace;
  }

  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 8),
    new THREE.MeshStandardMaterial({ map: rtex, roughness: 0.9, metalness: 0.0 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = -2.1;
  road.receiveShadow = true;
  scene.add(road);

  const verge = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x151a14, roughness: 1 })
  );
  verge.rotation.x = -Math.PI / 2;
  verge.position.y = -2.11;
  scene.add(verge);

  const posts = [];
  const postGeo = new THREE.BoxGeometry(0.1, 0.9, 0.1);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xcfd4d8, roughness: 0.6 });
  for (let i = 0; i < 16; i++) {
    for (const z of [-4.6, 4.6]) {
      const m = new THREE.Mesh(postGeo, postMat);
      m.position.set(-24 + i * 3.2, -1.65, z);
      scene.add(m);
      posts.push(m);
    }
  }

  const holes = [];
  const holeGeo = new THREE.CircleGeometry(0.42, 20);
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x07080a });
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(holeGeo, holeMat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(1.5, 1, 1);
    m.position.set(100, -2.09, -1.0 + (i % 2) * 2.0);
    scene.add(m);
    holes.push({ m, active: false, hit: [false, false] });
  }

  const mk = (c, o = {}) =>
    new THREE.MeshStandardMaterial(Object.assign({ color: c, metalness: 0.5, roughness: 0.4 }, o));

  const mat = {
    magnet: mk(0x7ab8f5, { emissive: 0x1a5fc8, emissiveIntensity: 0.7 }),
    magnetAlt: mk(0x3a7ad0, { emissive: 0x0a3a9a, emissiveIntensity: 0.7 }),
  };

  // Sub-assemblies placed onto the rig
  const piezoG = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const d = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20),
      mk(i % 2 ? 0xfff5b0 : 0xb0860a, { emissive: 0xf5a623, emissiveIntensity: 0.3 })
    );
    d.position.y = -0.1 + i * 0.032;
    piezoG.add(d);
  }
  [-0.15, 0.3].forEach((y) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 20), mk(0xb0b8c0));
    d.position.y = y;
    piezoG.add(d);
  });
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.5, 10), mk(0x888f96));
  bolt.position.y = 0.07;
  piezoG.add(bolt);

  const pcbG = new THREE.Group();
  const bd = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.016, 0.44),
    mk(0x1a5c20, { emissive: 0x1a5c20, emissiveIntensity: 0.15 })
  );
  pcbG.add(bd);
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.24, 20),
    mk(0x1a1a1a, { emissive: 0x4cb782, emissiveIntensity: 0.3 })
  );
  cap.position.set(-0.14, 0.136, -0.08);
  pcbG.add(cap);
  const capb = new THREE.Mesh(
    new THREE.CylinderGeometry(0.076, 0.076, 0.05, 20),
    mk(0x4cb782, { emissive: 0x4cb782, emissiveIntensity: 0.4 })
  );
  capb.position.set(-0.14, 0.23, -0.08);
  pcbG.add(capb);
  [
    [0.1, 0.012, 0.12],
    [0.16, 0.012, -0.1],
    [-0.12, 0.012, 0.12],
  ].forEach((p) => {
    const ic = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.06), mk(0x0d0d0d));
    ic.position.set(...p);
    pcbG.add(ic);
  });

  const espG = new THREE.Group();
  const eb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.016, 0.28), mk(0x0a1a40));
  espG.add(eb);
  const sh = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.03, 0.18),
    mk(0x8899aa, { metalness: 0.95, roughness: 0.1 })
  );
  sh.position.set(-0.06, 0.023, 0);
  espG.add(sh);
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.018, 0.018),
    mk(0x00ff88, { emissive: 0x00ff88, emissiveIntensity: 2 })
  );
  led.position.set(0.1, 0.02, -0.1);
  espG.add(led);

  // ── VEHICLE RIG ──
  // Scale: 1 unit = 1 metre. Truck faces -x, z is lateral, y is up, ground at y = -2.1.
  const GROUND = -2.1;
  const TR = 0.42;
  const TW = 0.24;
  const AXY = GROUND + TR;
  const RAILY = -1.28;
  const RAILZ = 0.4;
  const FAX = -2.15;
  const RAX = 1.05;

  const rig = new THREE.Group();
  rig.position.y = 0.015;
  scene.add(rig);

  const cabG = new THREE.Group();
  cabG.position.y = -0.18;
  rig.add(cabG);

  let cur = rig;

  const M = {
    paint: new THREE.MeshPhysicalMaterial({
      color: 0x103d73,
      metalness: 0.25,
      roughness: 0.38,
      clearcoat: 0.6,
      clearcoatRoughness: 0.25,
    }),
    white: new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.2, roughness: 0.5 }),
    bed: new THREE.MeshStandardMaterial({ color: 0x6d7782, metalness: 0.4, roughness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x4a5560, metalness: 0.8, roughness: 0.4 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1d2329, metalness: 0.7, roughness: 0.5 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe3e8ed, metalness: 0.5, roughness: 0.22 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xaab4bd, metalness: 0.9, roughness: 0.25 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, metalness: 0.0, roughness: 0.95 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x151516, metalness: 0.0, roughness: 0.92 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xb9c2ca, metalness: 0.7, roughness: 0.35 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x9fc4d6,
      metalness: 0.0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
    }),
    frame: new THREE.MeshStandardMaterial({ color: 0x0e1113, metalness: 0.3, roughness: 0.7 }),
    lens: new THREE.MeshStandardMaterial({
      color: 0xfff7d6,
      emissive: 0xffe9a0,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    }),
    tail: new THREE.MeshStandardMaterial({
      color: 0xc81e14,
      emissive: 0xc81e14,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    }),
    amber: new THREE.MeshStandardMaterial({
      color: 0xe8940c,
      emissive: 0xe8940c,
      emissiveIntensity: 0.8,
      roughness: 0.3,
    }),
    tank: new THREE.MeshStandardMaterial({ color: 0xb7c0c8, metalness: 0.85, roughness: 0.3 }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xcd7a30,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x35b0ba,
      emissiveIntensity: 0.25,
    }),
    former: new THREE.MeshStandardMaterial({
      color: 0x9fd3d8,
      metalness: 0.1,
      roughness: 0.2,
      transparent: true,
      opacity: 0.32,
    }),
    box: new THREE.MeshStandardMaterial({ color: 0x59636d, metalness: 0.2, roughness: 0.6 }),
    lid: new THREE.MeshStandardMaterial({
      color: 0x9cc3d1,
      metalness: 0.0,
      roughness: 0.08,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  };

  const box = (w, h, d, x, y, z, m, p) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    (p || cur).add(o);
    return o;
  };

  const cyl = (rt, rb, h, x, y, z, m, axis, seg, p) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m);
    if (axis === 'z') o.rotation.x = Math.PI / 2;
    if (axis === 'x') o.rotation.z = Math.PI / 2;
    o.position.set(x, y, z);
    o.castShadow = true;
    (p || cur).add(o);
    return o;
  };

  const between = (a, b, r, m, p) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m);
    o.position.copy(va).add(vb).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    o.castShadow = true;
    (p || cur).add(o);
    return o;
  };

  // 1. Ladder frame
  [-1, 1].forEach((s) => {
    box(6.3, 0.2, 0.06, 0.15, RAILY, s * RAILZ, M.dark);
    box(6.3, 0.035, 0.15, 0.15, RAILY + 0.1, s * (RAILZ + 0.045), M.dark);
    box(6.3, 0.035, 0.15, 0.15, RAILY - 0.1, s * (RAILZ + 0.045), M.dark);
  });
  [-2.75, -1.75, -0.7, 0.45, 1.75, 2.9].forEach((x) =>
    box(0.08, 0.13, 2 * RAILZ, x, RAILY, 0, M.steel)
  );

  // 2. Cab
  cur = cabG;
  const prof = new THREE.Shape();
  prof.moveTo(-3.12, -0.78);
  prof.lineTo(-3.12, -0.12);
  prof.lineTo(-3.06, -0.02);
  prof.lineTo(-2.9, 0.78);
  prof.quadraticCurveTo(-2.86, 0.95, -2.62, 0.97);
  prof.lineTo(-1.72, 0.97);
  prof.quadraticCurveTo(-1.5, 0.97, -1.46, 0.8);
  prof.lineTo(-1.42, -0.78);
  prof.lineTo(-3.12, -0.78);

  const cabGeo = new THREE.ExtrudeGeometry(prof, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 12,
  });
  cabGeo.translate(0, 0, -0.92);
  const cab = new THREE.Mesh(cabGeo, M.paint);
  cab.castShadow = true;
  cab.receiveShadow = true;
  cur.add(cab);

  const CZ = 0.962;
  const rake = Math.atan(0.16 / 0.8);
  const wsF = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.64), M.frame);
  wsF.geometry.rotateY(-Math.PI / 2);
  wsF.rotation.z = -rake;
  wsF.position.set(-3.022, 0.405, 0);
  cur.add(wsF);

  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.58), M.glass);
  ws.geometry.rotateY(-Math.PI / 2);
  ws.rotation.z = -rake;
  ws.position.set(-3.034, 0.41, 0);
  cur.add(ws);

  const win = new THREE.Shape();
  win.moveTo(-2.8, 0.12);
  win.lineTo(-1.98, 0.12);
  win.lineTo(-1.98, 0.68);
  win.lineTo(-2.68, 0.68);
  win.lineTo(-2.8, 0.12);

  const quarter = new THREE.Shape();
  quarter.moveTo(-1.9, 0.14);
  quarter.lineTo(-1.62, 0.14);
  quarter.lineTo(-1.62, 0.66);
  quarter.lineTo(-1.9, 0.66);
  quarter.lineTo(-1.9, 0.14);

  [-1, 1].forEach((s) => {
    const fz = s * (CZ + 0.003);
    [win, quarter].forEach((sh) => {
      const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.frame);
      f.scale.set(1.04, 1.06, 1);
      f.position.set(sh === win ? 0.085 : 0.012, -0.03, fz);
      cur.add(f);
      const g = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.glass);
      g.position.set(0, 0, fz + s * 0.002);
      cur.add(g);
    });
    box(0.012, 1.45, 0.006, -2.97, -0.05, s * CZ, M.frame);
    box(0.012, 1.45, 0.006, -1.92, -0.05, s * CZ, M.frame);
    box(1.06, 0.012, 0.006, -2.445, -0.74, s * CZ, M.frame);
    box(0.14, 0.03, 0.03, -2.12, -0.12, s * (CZ + 0.012), M.chrome);
    box(1.62, 0.05, 0.004, -2.28, -0.42, s * (CZ + 0.002), M.white);
    box(0.03, 0.03, 0.14, -2.86, 0.38, s * (CZ + 0.07), M.dark);
    box(0.05, 0.3, 0.12, -2.86, 0.3, s * (CZ + 0.16), M.frame);
    box(0.04, 0.15, 0.32, -3.18, -0.28, s * 0.7, M.dark);
    box(0.03, 0.12, 0.28, -3.205, -0.28, s * 0.7, M.lens);
    box(0.03, 0.07, 0.14, -3.19, -0.28, s * 0.46, M.amber);
    box(0.02, 0.28, 0.4, FAX + 0.55, GROUND + 0.3, s * 0.86, M.rubber);
  });

  box(0.04, 0.36, 1.0, -3.19, -0.46, 0, M.frame);
  for (let i = 0; i < 6; i++) {
    box(0.03, 0.018, 0.96, -3.215, -0.3 - i * 0.055, 0, M.chrome);
  }
  box(0.22, 0.2, 2.02, -3.24, -0.98, 0, M.dark);
  box(0.23, 0.035, 2.02, -3.245, -0.9, 0, M.chrome);
  box(0.14, 0.035, 1.84, -3.03, 0.86, 0, M.paint);
  [-0.45, 0, 0.45].forEach((z) => box(0.05, 0.05, 0.1, -2.98, 0.88, z, M.amber));
  box(0.34, 0.05, 0.5, -2.15, 1.02, 0, M.white);

  // 3. Cargo bed
  cur = rig;
  const BX0 = -1.15;
  const BL = 4.15;
  const BCX = BX0 + BL / 2;
  const BW = 2.05;
  box(BL, 0.09, BW, BCX, -1.0, 0, M.bed);
  for (let x = BX0 + 0.2; x < BX0 + BL; x += 0.55) {
    box(0.08, 0.1, BW - 0.08, x, -1.095, 0, M.steel);
  }
  [-1, 1].forEach((s) => {
    box(BL, 0.62, 0.05, BCX, -0.64, s * (BW / 2 - 0.02), M.bed);
    box(BL, 0.05, 0.1, BCX, -0.31, s * (BW / 2 - 0.02), M.steel);
    for (let x = BX0 + 0.05; x < BX0 + BL; x += 0.52) {
      box(0.07, 0.64, 0.06, x, -0.64, s * (BW / 2 + 0.02), M.steel);
    }
  });
  box(0.07, 1.05, BW, BX0 - 0.02, -0.46, 0, M.bed);
  box(0.06, 0.62, BW, BX0 + BL + 0.03, -0.64, 0, M.bed);
  [-0.7, 0.7].forEach((z) => box(0.05, 0.62, 0.05, BX0 + BL + 0.07, -0.64, z, M.chrome));
  [-0.92, 0.92].forEach((z) => box(0.05, 0.14, 0.16, BX0 + BL + 0.09, -0.92, z, M.tail));
  box(0.18, 0.18, 1.9, 3.22, -1.22, 0, M.dark);

  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 160;
  const cx = cv.getContext('2d');
  cx.clearRect(0, 0, 1024, 160);
  cx.fillStyle = '#143f78';
  cx.font = '600 84px "Source Sans 3", "Arial Narrow", sans-serif';
  cx.textBaseline = 'middle';
  cx.fillText('VIBESENSE LOGISTICS', 30, 84);
  const tex = new THREE.CanvasTexture(cv);
  if ('colorSpace' in tex && THREE.SRGBColorSpace) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  [-1, 1].forEach((s) => {
    const d = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.36),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    d.position.set(BCX + 0.2 * s, -0.64, s * (BW / 2 + 0.062));
    if (s < 0) d.rotation.y = Math.PI;
    cur.add(d);
  });

  // 4. Wheels & axles
  const tyreGeo = (() => {
    const hw = TW / 2;
    const pr = [
      [0.6, -0.95],
      [0.78, -1.0],
      [0.93, -0.92],
      [1.0, -0.62],
      [1.0, 0.62],
      [0.93, 0.92],
      [0.78, 1.0],
      [0.6, 0.95],
    ];
    const g = new THREE.LatheGeometry(
      pr.map(([r, a]) => new THREE.Vector2(TR * r, hw * a)),
      44
    );
    g.rotateX(Math.PI / 2);
    return g;
  })();

  const wheels = [];
  function makeWheel(parent, x, z) {
    const w = new THREE.Group();
    w.position.set(x, AXY, z);
    parent.add(w);
    wheels.push(w);
    const t = new THREE.Mesh(tyreGeo, M.tyre);
    t.castShadow = true;
    t.receiveShadow = true;
    w.add(t);
    [-0.07, 0, 0.07].forEach((a) => {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(TR - 0.003, 0.009, 6, 56), M.rubber);
      rib.position.z = a;
      w.add(rib);
    });
    cyl(0.255, 0.255, 0.15, 0, 0, 0, M.rim, 'z', 28, w);
    cyl(0.12, 0.12, 0.17, 0, 0, 0, M.alu, 'z', 20, w);
    cyl(0.06, 0.06, 0.19, 0, 0, 0, M.chrome, 'z', 14, w);
    for (let b = 0; b < 8; b++) {
      const a = (b / 8) * Math.PI * 2;
      cyl(0.014, 0.014, 0.18, Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0, M.chrome, 'z', 6, w);
    }
    return w;
  }

  const frontAxle = new THREE.Group();
  const rearAxle = new THREE.Group();
  cur.add(frontAxle);
  cur.add(rearAxle);

  box(0.08, 0.1, 1.7, FAX, AXY + 0.05, 0, M.steel, frontAxle);
  [-1, 1].forEach((s) => {
    makeWheel(frontAxle, FAX, s * 0.84);
    box(0.12, 0.16, 0.1, FAX, AXY, s * 0.74, M.dark, frontAxle);
  });
  between([FAX - 0.12, AXY - 0.02, -0.7], [FAX - 0.12, AXY - 0.02, 0.7], 0.014, M.dark, frontAxle);

  cyl(0.055, 0.055, 1.62, RAX, AXY, 0, M.steel, 'z', 16, rearAxle);
  const diff = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14), M.dark);
  diff.scale.set(0.85, 0.95, 1.0);
  diff.position.set(RAX, AXY, 0);
  diff.castShadow = true;
  rearAxle.add(diff);

  [-1, 1].forEach((s) => {
    cyl(0.3, 0.3, 0.16, RAX, AXY, s * 0.6, M.dark, 'z', 24, rearAxle);
    [-1, 1].forEach((d) => makeWheel(rearAxle, RAX, s * (0.84 + d * 0.125)));
  });

  function leafPack(parent, ax) {
    [-1, 1].forEach((s) => {
      for (let k = 0; k < 4; k++) {
        const L = 0.62 - k * 0.12;
        const drop = k * 0.012;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(ax - L, -1.43 - drop * 0.4, s * RAILZ),
          new THREE.Vector3(ax - L * 0.5, -1.51 - drop, s * RAILZ),
          new THREE.Vector3(ax, -1.545 - drop, s * RAILZ),
          new THREE.Vector3(ax + L * 0.5, -1.51 - drop, s * RAILZ),
          new THREE.Vector3(ax + L, -1.43 - drop * 0.4, s * RAILZ),
        ]);
        const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.011, 6), M.steel);
        m.castShadow = true;
        parent.add(m);
      }
      box(0.14, 0.03, 0.16, ax, -1.57, s * RAILZ, M.dark, parent);
      cyl(0.02, 0.02, 0.14, ax - 0.64, -1.43, s * RAILZ, M.chrome, 'z', 8, parent);
      cyl(0.02, 0.02, 0.14, ax + 0.64, -1.43, s * RAILZ, M.chrome, 'z', 8, parent);
    });
  }
  leafPack(frontAxle, FAX);
  leafPack(rearAxle, RAX);

  [-1, 1].forEach((s) => {
    const mg = new THREE.Mesh(
      new THREE.CylinderGeometry(TR + 0.06, TR + 0.06, 0.64, 28, 1, true, Math.PI / 2, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0x20262c,
        metalness: 0.5,
        roughness: 0.6,
        side: THREE.DoubleSide,
      })
    );
    mg.rotation.x = Math.PI / 2;
    mg.position.set(RAX, AXY, s * 0.84);
    mg.castShadow = true;
    cur.add(mg);
    box(0.02, 0.3, 0.56, RAX + 0.5, GROUND + 0.3, s * 0.84, M.rubber);
  });

  // 5. Engine & driveline
  const eng = new THREE.Group();
  eng.position.set(-2.45, -1.33, 0);
  cur.add(eng);
  box(0.95, 0.4, 0.56, 0, 0, 0, M.steel, eng);
  box(0.86, 0.09, 0.48, 0, 0.23, 0, M.dark, eng);
  box(0.8, 0.14, 0.44, 0, -0.26, 0, M.dark, eng);
  cyl(0.08, 0.08, 0.2, -0.2, 0.1, 0.3, M.alu, 'z', 16, eng);
  cyl(0.06, 0.06, 0.12, 0.38, 0.05, -0.31, M.dark, 'z', 14, eng);
  box(0.52, 0.34, 0.38, 0.72, -0.02, 0, M.steel, eng);
  between([-1.75, -1.4, 0], [0.95, AXY + 0.02, 0], 0.035, M.dark);
  [-1, 1].forEach((s) => box(0.3, 0.04, 0.16, -2.62, -1.22, s * 0.34, M.steel));

  // 6. Tanks, battery, exhaust
  cyl(0.2, 0.2, 0.95, -0.45, -1.4, -0.66, M.tank, 'x', 24);
  [-0.75, -0.15].forEach((x) => box(0.04, 0.46, 0.04, x, -1.4, -0.66, M.dark));
  cyl(0.11, 0.11, 0.55, 0.3, -1.38, -0.66, M.tank, 'x', 18);
  box(0.5, 0.26, 0.3, -1.05, -1.32, -0.64, M.dark);
  cyl(0.085, 0.085, 0.5, -1.3, -0.62, -0.86, M.steel, 'y', 18);
  cyl(0.045, 0.045, 1.75, -1.3, 0.5, -0.86, M.steel, 'y', 12);
  cyl(0.075, 0.045, 0.07, -1.3, 1.4, -0.86, M.dark, 'y', 12);
  between([-1.3, -0.62, -0.86], [-1.3, -0.62, -0.4], 0.035, M.steel);

  // 7. Harvesters (parallel with each damper)
  const harvesters = [];
  const HW = 1.45;
  const HH = 0.95;

  function makeHarvester(x, z, topY, key, dxs) {
    const g = new THREE.Group();
    g.position.set(x, topY, z);
    g.scale.set(HW, HH, HW);
    cur.add(g);
    box(0.24, 0.035, 0.22, 0, 0.0, 0, M.dark, g);
    cyl(0.032, 0.032, 0.14, 0, -0.045, 0, M.chrome, 'x', 12, g);
    cyl(0.074, 0.074, 0.3, 0, -0.21, 0, M.former, 'y', 24, g);
    for (let ph = 0; ph < 4; ph++) {
      for (let t = 0; t < 2; t++) {
        const b = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.012, 8, 24), M.copper);
        b.rotation.x = Math.PI / 2;
        b.position.y = -0.1 - ph * 0.065 - t * 0.022;
        g.add(b);
      }
    }
    cyl(0.088, 0.088, 0.025, 0, -0.07, 0, M.steel, 'y', 24, g);
    cyl(0.088, 0.088, 0.025, 0, -0.36, 0, M.steel, 'y', 24, g);

    const rod = new THREE.Group();
    g.add(rod);
    cyl(0.015, 0.015, 0.5, 0, -0.3, 0, M.alu, 'y', 10, rod);
    for (let i = 0; i < 7; i++) {
      cyl(
        0.052,
        0.052,
        0.024,
        0,
        -0.095 - i * 0.036,
        0,
        i % 2 ? mat.magnetAlt : mat.magnet,
        'y',
        20,
        rod
      );
      if (i < 6) {
        cyl(0.054, 0.054, 0.01, 0, -0.095 - i * 0.036 - 0.018, 0, M.alu, 'y', 20, rod);
      }
    }
    cyl(0.032, 0.032, 0.12, 0, -0.545, 0, M.chrome, 'x', 12, rod);
    box(0.14, 0.03, 0.14, 0, -0.585, 0, M.dark, rod);

    const dx = 0.19 * dxs;
    cyl(0.034, 0.034, 0.26, dx, -0.19, 0, M.dark, 'y', 16, g);
    cyl(0.04, 0.04, 0.03, dx, -0.07, 0, M.steel, 'y', 16, g);
    const dRod = new THREE.Group();
    g.add(dRod);
    cyl(0.015, 0.015, 0.3, dx, -0.36, 0, M.chrome, 'y', 10, dRod);
    cyl(0.03, 0.03, 0.11, dx, -0.545, 0, M.chrome, 'x', 12, dRod);
    harvesters.push({ g, rod, dRod, key });
    return g;
  }

  const HY = -1.05;
  makeHarvester(FAX + 0.62, -0.62, HY, 'FR', 1);
  makeHarvester(FAX + 0.62, 0.62, HY, 'FL', 1);
  makeHarvester(RAX - 0.62, -0.62, HY, 'RR', -1);
  makeHarvester(RAX - 0.62, 0.62, HY, 'RL', -1);

  // 8. Piezo on engine mount
  const piezoMount = new THREE.Group();
  piezoMount.position.set(-2.62, -1.3, 0.58);
  cur.add(piezoMount);
  piezoMount.add(piezoG);
  piezoG.position.set(0, 0, 0);
  piezoMount.scale.setScalar(0.42);
  box(0.3, 0.04, 0.26, -2.62, -1.43, 0.52, M.steel);
  between([-2.62, -1.26, 0.3], [-2.62, -1.26, 0.52], 0.014, M.chrome);

  // 9. Sealed sensor box
  const sb = new THREE.Group();
  sb.position.set(-0.35, -1.27, 0.68);
  cur.add(sb);
  box(0.66, 0.3, 0.38, 0, 0, 0, M.lid, sb);
  box(0.64, 0.02, 0.36, 0, -0.13, 0, M.box, sb);
  [
    [-0.3, 0.17],
    [0.3, 0.17],
    [-0.3, -0.17],
    [0.3, -0.17],
  ].forEach(([x, z]) => box(0.03, 0.02, 0.03, x, 0.16, z, M.chrome, sb));
  box(0.04, 0.05, 0.05, 0.35, -0.04, 0.06, M.dark, sb);
  box(0.04, 0.05, 0.05, 0.35, -0.04, -0.06, M.dark, sb);

  const pcbWrap = new THREE.Group();
  pcbWrap.position.set(-0.17, -0.06, 0);
  pcbWrap.scale.setScalar(0.5);
  pcbWrap.add(pcbG);
  sb.add(pcbWrap);

  const espWrap = new THREE.Group();
  espWrap.position.set(0.18, -0.05, 0);
  espWrap.scale.setScalar(0.5);
  espWrap.add(espG);
  sb.add(espWrap);

  // 10. Harness + energy flow particles
  function harness(pts, color) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(c, 40, 0.011, 6),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.5,
        emissive: color,
        emissiveIntensity: 0.7,
      })
    );
    cur.add(mesh);
    return { curve: c, mesh };
  }

  const curves = {
    FL: harness(
      [
        [FAX + 0.62, -1.1, 0.62],
        [FAX + 0.9, -1.16, 0.6],
        [-1.0, -1.2, 0.62],
        [-0.7, -1.2, 0.66],
        [-0.5, -1.2, 0.68],
      ],
      0x1f7f88
    ),
    RL: harness(
      [
        [RAX - 0.62, -1.1, 0.62],
        [RAX - 0.8, -1.16, 0.62],
        [-0.05, -1.2, 0.66],
        [-0.1, -1.2, 0.68],
      ],
      0x1f7f88
    ),
    FR: harness(
      [
        [FAX + 0.62, -1.1, -0.62],
        [FAX + 0.8, -1.22, -0.46],
        [-1.6, -1.4, 0.0],
        [-0.8, -1.38, 0.3],
        [-0.5, -1.3, 0.62],
      ],
      0x2a8a93
    ),
    RR: harness(
      [
        [RAX - 0.62, -1.1, -0.62],
        [RAX - 0.8, -1.24, -0.46],
        [0.5, -1.42, 0.0],
        [-0.1, -1.38, 0.34],
        [-0.2, -1.3, 0.62],
      ],
      0x2a8a93
    ),
    PZ: harness(
      [
        [-2.62, -1.14, 0.58],
        [-2.3, -1.22, 0.6],
        [-1.6, -1.2, 0.64],
        [-0.9, -1.2, 0.68],
        [-0.65, -1.2, 0.68],
      ],
      0xb4622a
    ),
  };

  const particles = [];
  const particleGeo = new THREE.SphereGeometry(0.022, 8, 8);
  Object.entries(curves).forEach(([k, { curve }]) => {
    const n = k === 'PZ' ? 3 : 2;
    const path = curve.getPoints(24).map((v) => [v.x, v.y, v.z]);
    for (let i = 0; i < n; i++) {
      const col = k === 'PZ' ? 0xe08a4a : 0x35b0ba;
      const pm = new THREE.Mesh(
        particleGeo,
        new THREE.MeshStandardMaterial({
          color: col,
          transparent: true,
          opacity: 0.9,
          emissive: col,
          emissiveIntensity: 2.5,
        })
      );
      scene.add(pm);
      particles.push({
        mesh: pm,
        path,
        t: i / n,
        speed: k === 'PZ' ? 0.22 : 0.18,
        hk: k,
      });
    }
  });

  // Camera & orbit controls
  const cam = { th: -0.75, ph: 0.3, r: 10, px: 0.2, py: -0.7 };
  let tgt = { ...cam };
  let drag = false;
  let last = null;
  let userT = 0;

  function setView(k) {
    const v = CAMERA_VIEWS[k];
    if (!v) return;
    tgt = { th: v[0], ph: v[1], r: v[2], px: v[3], py: v[4] };
    userT = 8;
  }

  const onPointerDown = (e) => {
    drag = true;
    last = [e.clientX, e.clientY];
    userT = 8;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
  };
  const onPointerUp = () => {
    drag = false;
  };
  const onPointerMove = (e) => {
    if (!drag || !last) return;
    const dx = e.clientX - last[0];
    const dy = e.clientY - last[1];
    last = [e.clientX, e.clientY];
    if (e.shiftKey || e.buttons === 2) {
      tgt.px -= dx * 0.01;
      tgt.py += dy * 0.01;
    } else {
      tgt.th -= dx * 0.007;
      tgt.ph = Math.max(0.03, Math.min(1.4, tgt.ph + dy * 0.007));
    }
  };
  const onWheel = (e) => {
    tgt.r = Math.max(1.6, Math.min(18, tgt.r + e.deltaY * 0.01));
    e.preventDefault();
  };
  const onContextMenu = (e) => e.preventDefault();

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('contextmenu', onContextMenu);

  const labelDefs = [
    ['em', new THREE.Vector3(FAX + 0.62, -1.38, 0.62)],
    ['pz', new THREE.Vector3(-2.62, -1.28, 0.58)],
    ['box', new THREE.Vector3(-0.35, -1.05, 0.68)],
  ];
  const projVec = new THREE.Vector3();

  // Drive dynamics state
  const bob = { fv: 0, rv: 0, fo: 0, ro: 0 };
  const ph = [Math.random() * 6, Math.random() * 6, Math.random() * 6, Math.random() * 6];
  let t = 0;

  function applyPhaseVisibility(N) {
    harvesters.forEach((h) => {
      h.g.visible = N === 4 || h.key === 'FL';
    });
    Object.entries(curves).forEach(([k, { mesh }]) => {
      mesh.visible = k === 'PZ' || N === 4 || k === 'FL';
    });
  }

  function kick(which, mag) {
    if (which === 'f') bob.fv -= mag;
    else bob.rv -= mag;
  }

  function frame(dt) {
    const S = getState();
    applyPhaseVisibility(S.N);

    t += dt;
    const aB = aBand(S.speed, S.road);
    const amp = 0.003 + 0.045 * aB;
    const noise = (k) =>
      amp *
      (Math.sin(t * 8.5 + ph[k]) * 0.6 +
        Math.sin(t * 13.1 + ph[k] * 2) * 0.4 +
        Math.sin(t * 2.4 + ph[k] * 3) * 0.7);

    ['f', 'r'].forEach((k) => {
      const o = k + 'o';
      const v = k + 'v';
      bob[v] += (-260 * bob[o] - 9 * bob[v]) * dt;
      bob[o] += bob[v] * dt;
    });

    const spdVis = S.speed / 3.6;

    holes.forEach((h) => {
      if (h.active) {
        h.m.position.x += spdVis * dt;
        if (h.m.position.x > 14) {
          h.active = false;
          h.m.position.x = 100;
          h.hit = [false, false];
        }
        const near = (ax) => Math.abs(h.m.position.x - ax) < 0.25;
        if (!h.hit[0] && near(FAX)) {
          h.hit[0] = true;
          kick('f', 0.55);
          onPotholeImpact();
        }
        if (!h.hit[1] && near(RAX)) {
          h.hit[1] = true;
          kick('r', 0.45);
          onPotholeImpact();
        }
      }
    });

    if (S.hitReq) {
      S.hitReq = false;
      const h = holes.find((x) => !x.active);
      if (h) {
        h.active = true;
        h.hit = [false, false];
        h.m.position.x = FAX - 3.2;
      }
    }

    if (S.road === 'broken' && S.speed > 5 && Math.random() < dt * 0.6) {
      const h = holes.find((x) => !x.active);
      if (h) {
        h.active = true;
        h.hit = [false, false];
        h.m.position.x = FAX - 9;
        h.m.position.z = -1.0 + Math.round(Math.random()) * 2.0;
      }
    }

    const frontBob = 0.04 + noise(0) + bob.fo;
    const rearBob = 0.04 + noise(1) + bob.ro;

    rtex.offset.x -= (spdVis * dt) / 6;
    posts.forEach((p) => {
      p.position.x += spdVis * dt;
      if (p.position.x > 26) p.position.x -= 51.2;
    });

    wheels.forEach((w) => {
      w.rotation.z += (spdVis / 0.42) * dt;
    });

    const pNow = pStored(S.speed, S.road) * S.N;
    const act = S.node.on ? 1 : 0.4;
    const rate = Math.min(1, (pNow * 1e3) / 6 + 0.1);

    particles.forEach((p) => {
      const live =
        p.hk === 'PZ'
          ? S.engine && S.speed > 0
          : (S.N === 4 || p.hk === 'FL') && S.speed > 0;
      p.mesh.visible = live;
      if (!live) return;
      p.t = (((p.t + p.speed * dt * (0.4 + rate * 2.2)) % 1) + 1) % 1;
      const n = p.path.length - 1;
      const seg = Math.min(Math.floor(p.t * n), n - 1);
      const frac = p.t * n - seg;
      const a = p.path[seg];
      const b = p.path[seg + 1];
      p.mesh.position.set(
        a[0] + (b[0] - a[0]) * frac,
        a[1] + (b[1] - a[1]) * frac + 0.015,
        a[2] + (b[2] - a[2]) * frac
      );
      p.mesh.material.opacity = 0.9 * Math.min(p.t * 8, (1 - p.t) * 8, 1) * act;
    });

    const pv = Math.min(1, (pNow * 1e3) / 8);
    mat.magnet.emissiveIntensity = 0.4 + pv * 1.3;
    mat.magnetAlt.emissiveIntensity = 0.4 + pv * 1.3;
    bluePoint.intensity = 1.5 + pv * 4;
    orangePoint.intensity = S.engine && S.speed > 0 ? 1.5 + 1.5 * Math.abs(Math.sin(t * 9)) : 0.3;
    greenPoint.intensity = S.node.on ? 1 + 1.2 * Math.abs(Math.sin(t * 1.3)) : 0.1;
    led.material.emissiveIntensity = S.node.on
      ? 1.0 + 1.2 * Math.max(0, Math.sin((S.clock / pingInterval(S.node.V)) * Math.PI * 2))
      : 0;
    piezoG.scale.y = 1 - (S.engine && S.speed > 0 ? 0.04 * Math.abs(Math.sin(t * 18)) : 0);
    rig.rotation.z = Math.sin(t * 2.0) * amp * 0.5;

    frontAxle.position.y = frontBob;
    rearAxle.position.y = rearBob;
    harvesters.forEach((h) => {
      const d = h.key[0] === 'F' ? frontBob : rearBob;
      h.rod.position.y = d / HH;
      h.dRod.position.y = d / HH;
    });

    ['th', 'ph', 'r', 'px', 'py'].forEach((k) => {
      cam[k] += (tgt[k] - cam[k]) * 0.1;
    });
    if (userT > 0) userT -= dt;
    else if (!drag) tgt.th += Math.sin(t * 0.15) * 0.0008;

    camera.position.set(
      cam.px + cam.r * Math.sin(cam.th) * Math.cos(cam.ph),
      cam.py + cam.r * Math.sin(cam.ph),
      cam.r * Math.cos(cam.th) * Math.cos(cam.ph)
    );
    camera.lookAt(cam.px, cam.py, 0);

    renderer.render(scene, camera);

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    labelDefs.forEach(([key, pos]) => {
      const el = getLabelEl(key);
      if (!el) return;
      projVec.copy(pos).project(camera);
      const x = (projVec.x * 0.5 + 0.5) * w;
      const y = (-projVec.y * 0.5 + 0.5) * h;
      if (projVec.z > 1 || x < 0 || x > w || y < 0 || y > h || cam.r > 6.5) {
        el.style.opacity = '0';
      } else {
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.opacity = '1';
      }
    });
  }

  function dispose() {
    if (resizeObserver) resizeObserver.disconnect();
    window.removeEventListener('resize', resize);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('wheel', onWheel);
    canvas.removeEventListener('contextmenu', onContextMenu);

    const disposedGeos = new Set();
    const disposedMats = new Set();
    scene.traverse((obj) => {
      if (obj.geometry && !disposedGeos.has(obj.geometry)) {
        disposedGeos.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!disposedMats.has(m)) {
            disposedMats.add(m);
            if (m.map) m.map.dispose();
            m.dispose();
          }
        });
      }
    });
    rtex.dispose();
    tex.dispose();
    renderer.dispose();
  }

  return { frame, setView, resize, dispose };
}
