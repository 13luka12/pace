/* Pace programs: for training with POTS, fibromyalgia, endometriosis and joint hypermobility.
   Built from: Fu & Levine POTS protocol (recumbent/seated first, lower-body resistance, gradual upright);
   fibromyalgia resistance-training reviews (moderate intensity, 1–2 sets of 4–20 reps, twice a week);
   hypermobility guidance (controlled, mid-range, supported strength work). IDs must never change. */
(function (root) {
  'use strict';
  function s(exId, sets, low, high, rest, extra) {
    var o = { exId: exId, sets: sets, low: low, high: high, rest: rest };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  var SHARED = [
    'Pacing over pushing: finish most sets with 2–3 reps still in the tank. Fibromyalgia studies found moderate-intensity strength training twice a week reduced pain.',
    'POTS: exercise programs that start lying down or seated, then build towards upright work, improved symptoms in trials (Fu & Levine; George et al., 2016).',
    'Hypermobility: slow, controlled reps in a mid-range, with no locked knees or elbows. Machines and supported positions add stability.',
    'Endometriosis: research is limited, but exercise is associated with better quality of life and may ease pain. Use lighter or gentle sessions on flare days.'
  ];
  var PROGRAMS = [
    {
      id: 'pace-1', builtin: true,
      name: 'Pace 1: Supported Strength',
      subtitle: '2 days/week · lying and seated · lower-body focus',
      weeks: 8, deloadFinal: true,
      desc: 'Builds a base while keeping you off your feet. Each session starts with 10–20 minutes of recumbent cardio, followed by supported strength work focused on the legs and glutes, which helps blood return from the legs. Week 8 is a lighter consolidation week.',
      notes: SHARED,
      days: [
        { id: 'A', name: 'Legs & Push', focus: 'Recumbent bike · leg press · floor press', slots: [
          s('recumbent_bike', 1, 10, 20, 60), s('leg_press', 2, 10, 15, 120), s('seated_leg_curl', 2, 10, 15, 90),
          s('db_floor_press', 2, 10, 15, 90), s('seated_calf_raise', 2, 12, 20, 75), s('glute_bridge', 2, 10, 15, 75), s('dead_bug', 2, 6, 10, 60)
        ] },
        { id: 'B', name: 'Legs & Pull', focus: 'Rower · leg extension · pulldown', slots: [
          s('rowing_machine', 1, 10, 20, 60), s('leg_extension', 2, 10, 15, 90), s('hip_abduction', 2, 12, 20, 75),
          s('lat_pulldown', 2, 10, 15, 90), s('chest_supported_row', 2, 10, 15, 90), s('clamshell', 2, 12, 20, 45), s('side_plank_knee', 2, 15, 30, 60)
        ] }
      ]
    },
    {
      id: 'pace-2', builtin: true,
      name: 'Pace 2: Building Upright',
      subtitle: '2 days/week · introduces short standing work',
      weeks: 8, deloadFinal: true,
      desc: 'The next step once Pace 1 check-ins are mostly green. Longer cardio, and short standing exercises (box squats, step-ups, calf raises) added between seated work, which is the progression POTS programs use. On dizzy days the app swaps standing exercises for seated ones.',
      notes: SHARED,
      days: [
        { id: 'A', name: 'Sit-to-Stand & Push', focus: 'Recumbent bike · box squat · incline push-up', slots: [
          s('recumbent_bike', 1, 15, 25, 60), s('box_squat', 2, 8, 12, 120), s('seated_leg_curl', 2, 10, 15, 90),
          s('incline_push_up', 2, 8, 15, 90), s('seated_cable_row', 2, 10, 15, 90), s('standing_calf_raise', 2, 10, 15, 75), s('dead_bug', 2, 6, 10, 60)
        ] },
        { id: 'B', name: 'Step & Pull', focus: 'Rower · step-up · pulldown', slots: [
          s('rowing_machine', 1, 15, 25, 60), s('step_up', 2, 8, 12, 120), s('glute_bridge', 2, 10, 15, 75),
          s('lat_pulldown', 2, 10, 15, 90), s('machine_shoulder_press', 2, 10, 15, 90), s('pallof_press', 2, 10, 12, 60), s('hip_abduction', 2, 12, 20, 60)
        ] }
      ]
    }
  ];
  root.PROGRAMS = PROGRAMS;
  if (typeof module !== 'undefined' && module.exports) module.exports = { PROGRAMS: PROGRAMS };
})(typeof window !== 'undefined' ? window : globalThis);
