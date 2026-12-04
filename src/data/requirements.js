export const REQUIREMENTS = [
  {
    title: 'Vibration-to-electric conversion',
    ask: 'A working mechanism that converts truck-representative vibration into measurable electrical energy.',
    answer:
      'Resonant inertial electromagnetic harvester (ring magnets through a coil). Piezo stack on the engine mount for wake-up. Truck-representative input: bench shaker driven with road profiles recorded from a truck.',
    status: 'designed',
    note: 'Model gives the expected output; bench measurement not yet taken.',
  },
  {
    title: 'Usable power conditioning',
    ask: 'Rectification, power management and voltage conversion matched to the harvester output.',
    answer:
      'Low-Vf Schottky rectifier with TVS clamp into a bq25570-class nano-power MPPT charger with a programmable 5.0 V over-voltage limit.',
    status: 'designed',
    note: 'Rectifier loss at low coil voltage is the main unknown; measure open-circuit coil voltage first.',
  },
  {
    title: 'Energy storage',
    ask: 'Energy enters a supercapacitor or battery with suitable protection.',
    answer:
      '1 F supercap (two 2.7 V cells in series, balanced), charger over-voltage at 5.0 V, series fuse, no battery to swap.',
    status: 'designed',
    note: 'Model: charging from 3.6 V on a rough road at 60 km/h.',
  },
  {
    title: 'Regulated 3.3 V output',
    ask: 'Nominal 3.3 V measured with the load connected; report range and stability.',
    answer:
      'TPS63802-class buck-boost keeps 3.3 V down to about 2.2 V on the capacitor and handles radio bursts.',
    status: 'designed',
    note: 'Output ripple and droop during a ping to be measured with a scope.',
  },
  {
    title: 'Target load under 20 mA',
    ask: 'A defined load below 20 mA at 3.3 V, or the maximum verified load and the gap explained.',
    answer:
      'Two loads: the adaptive tracker (about 0.4 mW average) and a 165 Ω resistor drawing 20 mA. The model says one unit sustains the 20 mA load only part of the time (see Energy budget); we will report the maximum verified duty.',
    status: 'modelled',
    note: 'Gap to 20 mA continuous is stated, not hidden.',
  },
  {
    title: 'Measured performance',
    ask: 'Harvester V and I, charging, output voltage, load current, runtime, test settings, losses.',
    answer:
      'Data-log template and logging plan below; INA219 meters run from a bench supply so they do not load the node.',
    status: 'pending',
    note: 'No measured values entered yet.',
  },
  {
    title: 'Repeatable test',
    ask: 'Repeat at least one test under identical conditions; report variation; disclose the rig.',
    answer:
      'Three identical runs reported as mean ± SD. Rig: shaker or eccentric-mass table with phone-accelerometer measurement. Disclosed as a rig.',
    status: 'pending',
    note: 'Runs not yet recorded.',
  },
  {
    title: 'Safe prototype',
    ask: 'Secure assembly, safe connections, safe supercap handling; approved rig unless a truck test is authorised.',
    answer:
      'Guarded magnet assembly, fused supercap, sealed enclosure, no change to a vehicle. Truck use only with written authorisation.',
    status: 'designed',
    note: 'Checklist in the Test tab.',
  },
];

export const STATUS_BADGES = {
  modelled: { cls: 'b-mod', label: 'modelled' },
  designed: { cls: 'b-des', label: 'designed' },
  pending: { cls: 'b-pend', label: 'bench data pending' },
  ok: { cls: 'b-ok', label: 'measured' },
};
