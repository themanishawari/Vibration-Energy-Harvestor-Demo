export const BENCH_PROTOCOL = [
  'Mount the harvester on the shaker; fix a phone or accelerometer on the same plate and log amplitude and frequency.',
  'Start with the supercap discharged to 0 V (cold start). Record time until the charger starts.',
  'Run at a stated frequency and amplitude for 10 minutes; log harvester voltage and current, cap voltage, rail voltage.',
  'Connect the 165 Ω reference load at 3.3 V and log load current, rail droop and runtime.',
  'Stop the shaker; time how long the rail stays at 3.3 V (ride-through).',
  'Repeat steps 2–5 three times under identical settings; report mean ± SD.',
  'Repeat at three frequencies and three amplitudes to build the break-even plot.',
];

export const SAFETY_ITEMS = [
  'Magnet stack guarded against pinch; keep away from phones, cards and pacemakers.',
  'Supercap behind a 1 A fuse with a bleed resistor; discharge before handling; never short a charged cell.',
  'Cells kept below 2.7 V each by balancing; charger over-voltage fixed at 5.0 V.',
  'Rig bolted to the table with a guard; shaker amplitude limited and logged.',
  'No change to any vehicle part. Truck installation only with written authorisation from the owner and the organisers.',
];

export const TRUCK_PATH_STAGES = [
  {
    title: 'Stage 0 · Bench rig',
    detail:
      'Shaker or eccentric-mass table; phone accelerometer; all prototype requirements are demonstrated here.',
  },
  {
    title: 'Stage 1 · Ride-along recording',
    detail:
      'Phone accelerometer taped to a truck frame, recording only. Replay the recorded vibration on the bench rig.',
  },
  {
    title: 'Stage 2 · Two-wheeler test',
    detail:
      'Triumph Speed 400 as a rough proxy. A single-cylinder bike is not truck evidence; reported as such.',
  },
  {
    title: 'Stage 3 · Authorised truck',
    detail:
      "Clamp-on mount on a chassis rail with the owner's written permission. No change to dampers, engine mounts or wiring.",
  },
];

export const CSV_COLUMNS =
  'run,date,f_hz,a_rms_g,P_harvest_mW,Vcap_start_V,Vcap_end_V,V_out_V,V_out_ripple_mV,I_load_mA,t_charge_s,ride_through_s,notes';
