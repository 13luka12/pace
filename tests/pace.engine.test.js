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
t('Pace 1 has no standing exercises', PROGRAMS[0].days.every(d => d.slots.every(s => !EX[s.exId].standing)));
t('Pace 2 standing exercises all have seated swaps', PROGRAMS[1].days.every(d => d.slots.every(s => !EX[s.exId].standing || EX[EX[s.exId].seatedAlt])));
t('every session starts with recumbent/seated cardio', PROGRAMS.every(p => p.days.every(d => EX[d.slots[0].exId].cardio)));
t('2 days/week, 8 weeks', PROGRAMS.every(p => p.days.length === 2 && p.weeks === 8 && p.deloadFinal));
t('resistance dose within fibro evidence (1–3 sets, 6–20 reps)', PROGRAMS.every(p => p.days.every(d => d.slots.every(s => EX[s.exId].cardio || EX[s.exId].timed || (s.sets >= 1 && s.sets <= 3 && s.low >= 6 && s.high <= 20)))));
t('sessions roughly 40–50 min', PROGRAMS.every(p => p.days.every(d => { const m = d.slots.reduce((a, s) => a + (EX[s.exId].cardio ? s.high * 60 * 0.8 : s.sets * (s.rest + 40)), 0) / 60; return m >= 35 && m <= 50; })));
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
