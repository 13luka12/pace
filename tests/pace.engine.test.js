const { t, done } = require('./h');
const E = require('../js/engine.js');
const { EX } = require('../js/exercises.js');
const { PROGRAMS } = require('../js/programs.js');
E.configure({ calibrateRir: 3, doubleJump: false, stallDeload: 4, perWeek: 2, volumeInsights: false, failureRir: 1, failureWarn: 0.3, easyWarn: null, gapWarn: 5, symptoms: true, badges: E.PACE_BADGES });
const DAY = E.DAY, now = Date.now();
const S = (w, r, rir) => ({ w, r, rir: rir === undefined ? null : rir });
const slot = { low: 10, high: 15, inc: 2.5 };
const last = sets => ({ sets, low: 10, high: 15 });

t('calibrate asks for 3 in reserve', /about 3 left/.test(E.suggestTarget(slot, null, 0).reason));
t('no double jump even when easy', E.suggestTarget(slot, last([S(20, 15, 4), S(20, 15, 4)]), 0).weight === 22.5);
t('3 stalls do NOT deload', E.suggestTarget(slot, last([S(20, 12), S(20, 12)]), 3).action === 'add-reps');
t('4 stalls deload', E.suggestTarget(slot, last([S(20, 12), S(20, 12)]), 4).action === 'deload');
t('recalibrate uses 3 RIR', (() => { const r = E.suggestTarget({ low: 8, high: 12, inc: 2.5 }, { sets: [S(40, 15)], low: 10, high: 15 }, 0); return r.action === 'recalibrate' && r.weight <= 42.5; })());
// cardio progression: minutes then level
const cs = { low: 10, high: 20, inc: 1 };
t('cardio: add minutes', (r => r.action === 'add-reps' && r.weight === 3 && r.reps === 13)(E.suggestTarget(cs, { sets: [S(3, 12)], low: 10, high: 20 }, 0)));
t('cardio: level up after 20 min', (r => r.action === 'load-up' && r.weight === 4 && r.reps === 10)(E.suggestTarget(cs, { sets: [S(3, 20)], low: 10, high: 20 }, 0)));

// cardio excluded from tonnage, PRs, volume
const mk = (id, at, exs, extra) => Object.assign({ id, runId: 'r', dayId: 'A', dayName: 'A', startedAt: at - 1, finishedAt: at, exercises: exs }, extra || {});
const bike = (w, r) => ({ exId: 'recumbent_bike', cardio: true, low: 10, high: 20, inc: 1, sets: [S(w, r)] });
const lp = (w, r) => ({ exId: 'leg_press', low: 10, high: 15, inc: 5, sets: [S(w, r, 3), S(w, r, 3)] });
const ss = [mk('a', now - 4 * DAY, [bike(3, 12), lp(60, 12)]), mk('b', now - 2 * DAY, [bike(5, 20), lp(65, 12)])];
t('tonnage ignores cardio', E.tonnage(ss) === 60 * 12 * 2 + 65 * 12 * 2);
t('PRs ignore cardio', E.prList(ss).every(p => p.exId !== 'recumbent_bike') && E.prList(ss).length === 1);
t('weekly sets ignore cardio', !(E.weeklySets(ss, EX, now, 14).back > 0));

// symptom insights
const ci = (after, pain, mode) => ({ checkin: { after, pain, energy: 3, dizzy: 'none' }, mode: mode || 'full' });
const worse = [0, 1, 2, 3].map(i => mk('w' + i, now - (8 - i * 2) * DAY, [lp(60, 12)], ci(i % 2 ? 'worse' : 'same', 4)));
t('flags repeated worse-after', E.insights({ sessions: worse, EX, now, progress: null }).some(i => /Felt worse after 2/.test(i.title)));
const rising = [2, 2, 5, 6].map((p, i) => mk('p' + i, now - (8 - i * 2) * DAY, [lp(60, 12)], ci('same', p)));
t('flags rising pain', E.insights({ sessions: rising, EX, now, progress: null }).some(i => /Pain trending up/.test(i.title)));
const falling = [7, 6, 3, 2].map((p, i) => mk('f' + i, now - (8 - i * 2) * DAY, [lp(60, 12)], ci('same', p)));
t('celebrates falling pain', E.insights({ sessions: falling, EX, now, progress: null }).some(i => /Pain trending down/.test(i.title)));
t('no volume nagging for beginners', !E.insights({ sessions: rising, EX, now, progress: null }).some(i => /volume/i.test(i.title)));
const close = [0, 1, 2, 3, 4, 5].map(i => mk('c' + i, now - i * DAY, [{ exId: 'leg_press', low: 10, high: 15, inc: 5, sets: [S(60, 12, 0), S(60, 12, 1), S(60, 12, 1)] }]));
t('warns about working near failure', E.insights({ sessions: close, EX, now, progress: null }).some(i => /close to failure/.test(i.title)));
t('gap warning at 5 days, not 4', !E.insights({ sessions: [mk('g', now - 4 * DAY, [lp(60, 12)])], EX, now }).some(i => /days since/.test(i.title)) &&
  E.insights({ sessions: [mk('g', now - 5 * DAY, [lp(60, 12)])], EX, now }).some(i => /days since/.test(i.title)));

// badges & programs
const st = E.stats({ sessions: [mk('x', now, [lp(60, 12)], { mode: 'gentle', checkin: {} })], runs: [] }, PROGRAMS, now);
t('pace badges used', E.badgeList() === E.PACE_BADGES);
t('Listened to Your Body badge', E.earnedBadges(st).indexOf('listen') > -1 && E.earnedBadges(st).indexOf('first') > -1);
const gym = PROGRAMS.filter(p => !p.calendar), rehab = PROGRAMS.filter(p => p.calendar && p.fromWeek >= 1), prep = PROGRAMS.find(p => p.id === 'prehab');
t('Pace 1 has no standing exercises', gym[0].days.every(d => d.slots.every(s => !EX[s.exId].standing)));
t('standing exercises all have seated swaps', PROGRAMS.every(p => p.days.every(d => d.slots.every(s => !EX[s.exId].standing || EX[EX[s.exId].seatedAlt]))));
t('gym sessions start with recumbent cardio', gym.every(p => p.days.every(d => EX[d.slots[0].exId].cardio)));
t('gym: 2 days/week, 8 weeks', gym.every(p => p.days.length === 2 && p.weeks === 8 && p.deloadFinal));
t('gym sessions roughly 40–50 min', gym.every(p => p.days.every(d => { const m = d.slots.reduce((a, s) => a + (EX[s.exId].cardio ? s.high * 60 * 0.8 : s.sets * (s.rest + 40)), 0) / 60; return m >= 35 && m <= 50; })));
// thoracic outlet safety: nothing overhead, no weight through the arms, no rowing machine, no heavy carrying
const UNSAFE = ['lat_pulldown', 'machine_shoulder_press', 'ohp', 'seated_db_press', 'rowing_machine', 'incline_push_up', 'push_up', 'dip', 'db_floor_press',
  'side_plank_knee', 'bird_dog', 'pallof_press', 'dead_bug', 'pull_up', 'weighted_chin_up', 'db_shrug', 'deadlift', 'trap_bar_deadlift', 'rdl', 'hanging_leg_raise'];
const used = []; PROGRAMS.forEach(p => p.days.forEach(d => d.slots.forEach(s => used.push(s.exId))));
t('no TOS-unsafe exercises in any program', used.every(id => UNSAFE.indexOf(id) < 0), used.filter(id => UNSAFE.indexOf(id) > -1));
t('rehab covers weeks 1–8 with no gaps', rehab.length === 3 && rehab[0].fromWeek === 1 && rehab[2].toWeek === 8 && rehab[1].fromWeek === rehab[0].toWeek + 1 && rehab[2].fromWeek === rehab[1].toWeek + 1);
t('prep covers the 2 weeks before surgery and leads into rehab 1', prep && prep.fromWeek === -1 && prep.toWeek === 0 && prep.next === 'rehab-1');
{ const surg = new Date(2026, 11, 7).getTime(), pp = now => E.runProgress({ id: 'r', anchor: surg, startedAt: 0 }, prep, [], now);
  t('29 Nov is inside prep', !pp(new Date(2026, 10, 29, 17).getTime()).early && !pp(new Date(2026, 10, 29, 17).getTime()).complete && pp(new Date(2026, 10, 29, 17).getTime()).daysSince === -8);
  t('prep completes on surgery day', pp(new Date(2026, 11, 7, 9).getTime()).complete);
  t('more than 2 weeks out is early', pp(new Date(2026, 10, 20).getTime()).early); }
t('prep rehearses the week-1 rehab exercises', ['breathing', 'chin_tuck', 'shoulder_blade_squeeze', 'table_slide'].every(id => prep.days[0].slots.some(s => s.exId === id)));
t('prep has no stretching or band work', prep.days[0].slots.every(s => !/stretch|band|glide|opener/.test(s.exId)));
t('rehab chains to the gym', rehab[0].next === 'rehab-2' && rehab[1].next === 'rehab-3' && rehab[2].next === 'pace-1');
t('every rehab phase lists restrictions', rehab.every(p => p.restrictions && p.restrictions.length >= 2));
t('phase 1: arm below shoulder height, cup-of-tea limit', /shoulder height/.test(rehab[0].restrictions.join()) && /cup of tea/.test(rehab[0].restrictions.join()));
t('phase 1 has no stretching or band work', rehab[0].days[0].slots.every(s => !/stretch|band|glide|opener/.test(s.exId)));
t('band and nerve work skipped on sore days', PROGRAMS.every(p => p.days.every(d => d.slots.every(s => !/^band_|nerve_glide/.test(s.exId) || s.skipWhenSore))));
t('rehab exercises are no-load', rehab.every(p => p.days[0].slots.every(s => EX[s.exId].noLoad || ['glute_bridge', 'clamshell'].indexOf(s.exId) > -1)));
t('fixed rehab targets', rehab.every(p => p.days[0].slots.every(s => s.low === s.high)));
// calendar progress
const now2 = Date.now();
const prg = (days, p) => E.runProgress({ id: 'r', anchor: now2 - days * DAY, startedAt: now2 }, p, [], now2);
t('day 0 = week 1 of rehab 1', prg(0, rehab[0]).weekSince === 1 && !prg(0, rehab[0]).complete);
t('day 14 completes rehab 1', prg(14, rehab[0]).complete && prg(14, rehab[1]).weekSince === 3 && !prg(14, rehab[1]).early);
t('rehab 3 too early at week 4', prg(25, rehab[2]).early);
// daylight saving: Sydney clocks go forward on Sun 4 Oct 2026. Surgery 1 Oct -> 15 Oct must be exactly week 3.
{ process.env.TZ = 'Australia/Sydney'; }
const dst = E.runProgress({ id: 'r', anchor: new Date(2026, 9, 1, 0, 0).getTime(), startedAt: 0 }, rehab[1], [], new Date(2026, 9, 15, 9, 0).getTime());
t('daylight-saving change does not delay a phase', dst.daysSince === 14 && dst.weekSince === 3 && !dst.early, dst);
t('future surgery date: negative days', prg(-5, rehab[0]).daysSince === -5);
t('calendar programs never count as "completed blocks" for badges', E.stats({ sessions: [], runs: [{ id: 'r', programId: 'rehab-1' }] }, PROGRAMS, now2).runsComplete === 0);
// a symptom-stable user (all full sessions) earns weight increases within one 8-week block (8 exposures per exercise)
let seed = 3; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
let hist = [], at = now - 60 * DAY, loads = [];
for (let i = 0; i < 8; i++) {
  const tg = E.targetFor(hist, 'leg_press', { low: 10, high: 15, inc: 5 });
  const w = tg.weight == null ? 40 : tg.weight; loads.push(w + 'x' + tg.reps);
  hist.push(mk('h' + i, at, [{ exId: 'leg_press', low: 10, high: 15, inc: 5, sets: [S(w, rnd() < 0.8 ? tg.reps + 1 : tg.reps, 3), S(w, tg.reps, 3)] }]));
  at += 7 * DAY;
}
t('stable user gets a load increase within the block', loads.some(l => !l.startsWith('40x')), loads);
console.log('  stable-user leg press targets:', loads.join(' '));
done('pace engine');
