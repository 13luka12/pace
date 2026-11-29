/* Pace programs.
   Rehab phases follow UK hospital physiotherapy leaflets for first/cervical rib resection (e.g. Colchester, Frimley,
   Worcestershire NHS) and Michigan Medicine's post-op TOS program: early gentle movement, no lifting heavier than a cup
   of tea and arm below shoulder height for 2 weeks, no extremes of outward rotation/abduction for 8 weeks, and no body
   weight through the arms for 12 weeks. The surgeon's own instructions always take priority.
   Gym programs: Fu & Levine POTS protocol (recumbent first, lower-body strength, gradually upright); fibromyalgia
   resistance-training reviews (moderate intensity, twice a week); hypermobility guidance (controlled, mid-range).
   Adapted for thoracic outlet syndrome: no overhead work, no pushing through the arms, no heavy carrying.
   IDs must never change: logged sessions reference them. */
(function (root) {
  'use strict';
  function s(exId, sets, low, high, rest, extra) {
    var o = { exId: exId, sets: sets, low: low, high: high == null ? low : high, rest: rest };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  var REHAB_NOTE = 'Follow your surgeon\'s and physio\'s instructions first. If they differ from this plan, theirs win.';
  var GYM_NOTES = [
    'Start only after the rehab phases, once your surgeon or physio clears you for the gym.',
    'Thoracic outlet: no overhead lifting, no pushing up through your arms, and no heavy carrying. Arm work stays light, with elbows below shoulder height.',
    'Pacing: finish sets with 2–3 reps in reserve. Moderate strength training twice a week reduced fibromyalgia pain in studies.',
    'POTS: seated and lying exercise first, building towards upright (Fu & Levine).',
    'Hypermobility: slow, controlled, mid-range reps. Never lock knees or elbows.'
  ];
  var PROGRAMS = [
    {
      id: 'prehab', builtin: true, calendar: true, fromWeek: -1, toWeek: 0, perWeek: 6, weeks: 2, next: 'rehab-1', group: 'Rehab at home',
      name: 'Prep: Before surgery', short: 'The 1–2 weeks before surgery',
      desc: 'Keeps you moving and rehearses the exercises you\'ll do straight after surgery, so they feel familiar when you\'re sore. Gentle walking keeps fitness up, and leg and calf work helps with POTS. Nothing here should bring on your arm symptoms.',
      restrictions: ['Avoid what brings on your arm symptoms: overhead reaching, carrying bags, long phone holds', 'Keep walks gentle. Arrive at surgery rested, not tired', 'Follow your hospital\'s pre-op instructions (fasting, medicines, fluids)'],
      notes: [REHAB_NOTE, 'Getting a bit fitter before major surgery is linked to fewer complications and faster recovery, though most of that research is longer programs before other operations. A week or two is mainly about rehearsal and staying active.'],
      days: [{ id: 'A', name: 'Pre-surgery prep', focus: 'Practise rehab · legs · walk', slots: [
        s('breathing', 2, 8, 8, 20), s('chin_tuck', 2, 10, 10, 20), s('shoulder_blade_squeeze', 2, 10, 10, 20), s('shoulder_roll', 2, 10, 10, 20),
        s('table_slide', 2, 10, 10, 30), s('hand_wrist', 1, 10, 10, 20), s('bed_exit', 1, 3, 3, 30), s('sit_to_stand', 2, 10, 10, 60),
        s('glute_bridge', 2, 10, 10, 45), s('heel_raise_home', 2, 15, 15, 45), s('walk', 1, 20, 20, 30)
      ] }]
    },
    {
      id: 'rehab-1', builtin: true, calendar: true, fromWeek: 1, toWeek: 2, perWeek: 6, weeks: 2, next: 'rehab-2', group: 'Rehab at home',
      name: 'Rehab 1: Protect', short: 'Weeks 1–2 after surgery',
      desc: 'Gentle daily movement while the surgery heals: breathing, neck and hand mobility, small shoulder movements with the arm supported, and short walks. Nothing is lifted.',
      restrictions: ['Lift nothing heavier than a cup of tea', 'Keep your arm below shoulder height', 'No reaching behind you'],
      notes: [REHAB_NOTE, 'Hospital physios usually start gentle arm movement within a few days of surgery. Moving within these limits helps prevent stiffness and scarring.'],
      days: [{ id: 'A', name: 'Daily rehab', focus: 'Breathing · neck · gentle shoulder · walk', slots: [
        s('breathing', 2, 8, 8, 20), s('chin_tuck', 2, 10, 10, 20), s('neck_rotation', 2, 5, 5, 20), s('shoulder_blade_squeeze', 2, 10, 10, 20),
        s('shoulder_roll', 2, 10, 10, 20), s('table_slide', 2, 10, 10, 30), s('hand_wrist', 2, 10, 10, 20), s('ankle_pumps', 2, 20, 20, 20),
        s('walk', 1, 10, 10, 30)
      ] }]
    },
    {
      id: 'rehab-2', builtin: true, calendar: true, fromWeek: 3, toWeek: 5, perWeek: 6, weeks: 3, next: 'rehab-3', group: 'Rehab at home',
      name: 'Rehab 2: Gentle stretching', short: 'Weeks 3–5 after surgery',
      desc: 'Restores range: gentle neck and chest stretches, assisted arm raises lying down, nerve sliders (if your physio OKs them), and easy leg work with no arm use.',
      restrictions: ['Still no heavy lifting', 'No big out-to-the-side or reaching-back stretches', 'No pushing up through your arms'],
      notes: [REHAB_NOTE, 'Stretches should feel gentle. If tingling or numbness goes into the arm, ease off.'],
      days: [{ id: 'A', name: 'Daily rehab', focus: 'Stretches · arm raises · legs · walk', slots: [
        s('breathing', 1, 8, 8, 20), s('chin_tuck', 2, 10, 10, 20), s('upper_trap_stretch', 3, 20, 20, 15), s('neck_side_stretch', 2, 20, 20, 15),
        s('towel_chest_opener', 2, 60, 60, 20), s('stick_flexion', 2, 10, 10, 30), s('shoulder_blade_squeeze', 2, 10, 10, 20),
        s('nerve_glide', 2, 8, 8, 30, { skipWhenSore: true }), s('sit_to_stand', 2, 8, 8, 60), s('glute_bridge', 2, 10, 10, 45),
        s('walk', 1, 15, 15, 30)
      ] }]
    },
    {
      id: 'rehab-3', builtin: true, calendar: true, fromWeek: 6, toWeek: 8, perWeek: 5, weeks: 3, next: 'pace-1', group: 'Rehab at home',
      name: 'Rehab 3: Light strength', short: 'Weeks 6–8 after surgery',
      desc: 'Keeps the stretches and adds very light band work for the shoulder blades and rotator cuff, plus home leg and calf work for POTS.',
      restrictions: ['Lightest band only, with elbows below shoulder height', 'No reaching back and out (e.g. for a seat belt) until week 8', 'No pushing up through your arms until week 12'],
      notes: [REHAB_NOTE, 'Band work only once your surgeon and physio agree. Stop any exercise that brings on arm tingling, numbness or heaviness.'],
      days: [{ id: 'A', name: 'Daily rehab', focus: 'Stretches · light bands · legs · walk', slots: [
        s('chin_tuck', 2, 10, 10, 20), s('upper_trap_stretch', 2, 20, 20, 15), s('towel_chest_opener', 1, 60, 60, 20), s('stick_flexion', 2, 10, 10, 30),
        s('band_row', 2, 12, 12, 45, { skipWhenSore: true }), s('band_er', 2, 12, 12, 45, { skipWhenSore: true }),
        s('sit_to_stand', 2, 10, 10, 60), s('glute_bridge', 2, 12, 12, 45), s('heel_raise_home', 2, 15, 15, 45), s('clamshell', 2, 12, 12, 30),
        s('walk', 1, 20, 20, 30)
      ] }]
    },
    {
      id: 'pace-1', builtin: true, weeks: 8, deloadFinal: true, group: 'Gym (after rehab)',
      name: 'Pace 1: Supported Strength', short: '2 gym days a week · lying and seated',
      desc: 'Rebuilds general strength once rehab is done: recumbent bike, then supported leg and glute work, with very light arm work below shoulder height. Week 8 is lighter.',
      notes: GYM_NOTES,
      days: [
        { id: 'A', name: 'Legs & Back', focus: 'Bike · leg press · light row', slots: [
          s('recumbent_bike', 1, 10, 20, 60), s('leg_press', 2, 10, 15, 120), s('seated_leg_curl', 2, 10, 15, 90),
          s('band_row', 2, 12, 15, 60, { skipWhenSore: true }), s('seated_calf_raise', 2, 12, 20, 75), s('glute_bridge', 2, 10, 15, 75), s('heel_tap', 2, 6, 10, 45)
        ] },
        { id: 'B', name: 'Legs & Shoulders', focus: 'Bike · leg extension · rotator cuff', slots: [
          s('recumbent_bike', 1, 10, 20, 60), s('leg_extension', 2, 10, 15, 90), s('hip_abduction', 2, 12, 20, 75),
          s('band_er', 2, 12, 15, 45, { skipWhenSore: true }), s('seated_cable_row', 2, 10, 15, 90, { skipWhenSore: true }), s('clamshell', 2, 12, 20, 45), s('seated_calf_raise', 2, 12, 20, 60)
        ] }
      ]
    },
    {
      id: 'pace-2', builtin: true, weeks: 8, deloadFinal: true, group: 'Gym (after rehab)',
      name: 'Pace 2: Building Upright', short: '2 gym days a week · short standing work',
      desc: 'The next step once Pace 1 check-ins are mostly good: longer cardio and short standing exercises. Standing work switches to seated on dizzy days.',
      notes: GYM_NOTES,
      days: [
        { id: 'A', name: 'Sit-to-Stand', focus: 'Bike · box squat · light row', slots: [
          s('recumbent_bike', 1, 15, 25, 60), s('box_squat', 2, 8, 12, 120), s('seated_leg_curl', 2, 10, 15, 90),
          s('seated_cable_row', 2, 10, 15, 90, { skipWhenSore: true }), s('standing_calf_raise', 2, 10, 15, 75), s('heel_tap', 2, 6, 10, 45)
        ] },
        { id: 'B', name: 'Step & Shoulders', focus: 'Bike · step-up · rotator cuff', slots: [
          s('recumbent_bike', 1, 15, 25, 60), s('step_up', 2, 8, 12, 120), s('glute_bridge', 2, 10, 15, 75),
          s('chest_supported_row', 2, 10, 15, 90, { skipWhenSore: true }), s('band_er', 2, 12, 15, 45, { skipWhenSore: true }), s('hip_abduction', 2, 12, 20, 60)
        ] }
      ]
    }
  ];
  root.PROGRAMS = PROGRAMS;
  if (typeof module !== 'undefined' && module.exports) module.exports = { PROGRAMS: PROGRAMS };
})(typeof window !== 'undefined' ? window : globalThis);
