export const CIRCUIT_BLOCKS = [
  {
    id: 'em',
    x: 15,
    y: 24,
    label: 'EM harvester',
    sublabel: 'ring magnets + coil',
    color: '#b4501e',
    title: 'EM coil harvester',
    detail:
      'A magnet stack slides through a copper coil as the mass moves, inducing AC. Tuned near 12 Hz (wheel-hop band) with magnetic springs to widen the band. Output is small: the model expects a few hundred mV to a few volts. To verify: open-circuit coil voltage on the bench, because it decides whether the rectifier can work.',
  },
  {
    id: 'rect',
    x: 165,
    y: 24,
    label: 'Rectifier + TVS',
    sublabel: 'Schottky bridge',
    color: '#b4501e',
    title: 'Low-loss rectifier and clamp',
    detail:
      'Four Schottky diodes lose about 0.2–0.4 V each pair-wise, which can swallow a weak coil. If the coil gives under ~1 V peak, wind more turns or use a voltage doubler. A 5.1 V TVS protects the charger from impact spikes (its input limit is 5.1 V). Modelled efficiency 65 %.',
  },
  {
    id: 'chg',
    x: 315,
    y: 24,
    label: 'bq25570',
    sublabel: 'MPPT boost charger',
    color: '#2f7d4f',
    title: 'Nano-power energy-harvesting charger',
    detail:
      'Boosts the rectified input into the storage capacitor with maximum power point tracking and a programmable over-voltage limit (set to 5.0 V). Its on-chip buck (about 110 mA peak) is not used for the rail because radio bursts exceed it. To verify: cold start from a fully empty supercap, and the minimum input voltage that starts charging.',
  },
  {
    id: 'cap',
    x: 465,
    y: 24,
    label: 'Supercap 1 F',
    sublabel: '2 × 2.7 V, balanced',
    color: '#2f7d4f',
    title: 'Supercapacitor, 1 F at 5.0 V',
    detail:
      'Two 2.7 V cells in series with balancing resistors; operating limit 5.0 V leaves margin for engine-bay heat. 12.5 J at 5.0 V. Leakage is modelled at 8 µA. A 1 A fuse and a bleed resistor handle safety. To verify: leakage after 24 h and capacitance at temperature.',
  },
  {
    id: 'bb',
    x: 615,
    y: 24,
    label: 'Buck-boost 3.3 V',
    sublabel: 'TPS63802-class',
    color: '#2f7d4f',
    title: 'Regulated 3.3 V rail',
    detail:
      'Holds 3.3 V as the capacitor falls from 5.0 V to about 2.2 V and supplies radio bursts of a few hundred mA, so usable energy is about 10 J instead of 6.7 J with a plain buck. To verify: rail ripple, droop during a ping, quiescent current.',
  },
  {
    id: 'load',
    x: 765,
    y: 24,
    label: 'Tracker node',
    sublabel: 'ESP32 + radio',
    color: '#2a5f8f',
    title: 'Tracker load',
    detail:
      'Wakes, takes a fix or sensor reading, sends a short packet (modelled 120 mA for 150 ms), then sleeps. The ping interval stretches automatically as the capacitor voltage falls (adaptive duty-cycling). A bare module sleeps at about 10 µA; a development board can draw 5–20 mA asleep, so use a bare module.',
  },
  {
    id: 'pz',
    x: 15,
    y: 190,
    label: 'Engine piezo',
    sublabel: 'stack, 20–75 Hz',
    color: '#2a5f8f',
    title: 'Piezoelectric element',
    detail:
      'Picks up engine vibration (a 4-cylinder diesel fires at 2 × rpm/60, about 20–75 Hz). Delivers high voltage and microamps. Used only as a wake and engine-on signal, not as the main energy source.',
  },
  {
    id: 'ltc',
    x: 165,
    y: 190,
    label: 'LTC3588-1',
    sublabel: 'piezo harvester IC',
    color: '#2a5f8f',
    title: 'Piezo energy-harvesting IC',
    detail:
      'Full-wave rectifier and nano-power buck for high-impedance piezo inputs. Output is regulated at or below 3.6 V, so it powers the wake circuit on its own rail instead of feeding the 5 V supercap.',
  },
  {
    id: 'wake',
    x: 315,
    y: 190,
    label: 'Wake accelerometer',
    sublabel: 'IRQ to MCU',
    color: '#2a5f8f',
    title: 'Zero-power wake-up',
    detail:
      'A motion pulse wakes the tracker from sleep so it does not poll. Tamper alerts when the truck is parked use the same path.',
  },
  {
    id: 'ina',
    x: 615,
    y: 190,
    label: 'INA219 × 2',
    sublabel: 'bench only',
    color: '#6b655b',
    title: 'Power monitors (test instruments)',
    detail:
      'One at the charger input and one at the rail. Each draws about 1 mA, which would swamp the node, so they run from the bench supply during tests and are not part of the field unit.',
  },
  {
    id: 'ref',
    x: 765,
    y: 190,
    label: '165 Ω load',
    sublabel: '20 mA at 3.3 V',
    color: '#6b655b',
    title: 'Reference load',
    detail:
      "The problem statement's 20 mA target load. The model says one unit sustains it only about 8 % of the time on a rough road at 60 km/h; the bench report states the maximum verified load and duty cycle.",
  },
];
