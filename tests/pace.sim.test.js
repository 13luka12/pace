// 8 weeks of Pace 1 through the real UI, with varied check-ins and a relaunch after every session.
const { t, done } = require('./h');
const { device, boot } = require('./dom');
const DAY = 864e5;
(async () => {
  const dev = device();
  let seed = 5; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const start = Date.now() - 60 * DAY;
  const W0 = { recumbent_bike: 3, leg_press: 40, seated_leg_curl: 15, db_floor_press: 6, seated_calf_raise: 15, glute_bridge: 0, dead_bug: 0,
    rowing_machine: 3, leg_extension: 15, hip_abduction: 25, lat_pulldown: 25, chest_supported_row: 20, clamshell: 0, side_plank_knee: 0 };
  const first = {}, lastFull = {}; let errors = []; const modes = { full: 0, lighter: 0, gentle: 0 };
  let A = await boot(dev, { now: start });
  A.click(A.$$('[data-act="start-run"]')[0]); await A.settle();
  for (let s = 0; s < 16; s++) {
    A = await boot(dev, { now: start + s * 3.5 * DAY });
    A.click('[data-act="start-session"]');
    const r = rnd();
    const pain = r < 0.6 ? 3 : r < 0.85 ? 6 : 8;
    A.click('[data-act="ci"][data-k="pain"][data-v="' + pain + '"]');
    A.click('[data-act="ci"][data-k="energy"][data-v="' + (pain >= 8 ? 1 : 3) + '"]');
    if (s > 0) A.click('[data-act="ci"][data-k="after"][data-v="' + (rnd() < 0.8 ? 'same' : 'worse') + '"]');
    A.click('[data-act="ci-start"]'); await A.settle(20);
    const mode = A.state().active.mode; modes[mode]++;
    for (let g = 0; g < 50; g++) {
      const a = A.state().active; const i = a.exercises.findIndex(e => e.sets.length < e.planned); if (i < 0) break;
      if (a.cursor !== i) A.click('[data-act="goto"][data-i="' + i + '"]');
      const ex = a.exercises[i], tg = ex.target;
      const w = tg.weight == null ? W0[ex.exId] : tg.weight;
      const reps = rnd() < 0.8 ? tg.reps : Math.max(1, tg.reps - 1);
      A.type('#in-w', String(w)); A.type('#in-r', String(reps)); { const rb = A.$('[data-act="rir"][data-v="3"]'); if (rb) A.click(rb); } A.click('[data-act="log"]');
      const sc = (w > 0 ? w * (1 + Math.min(reps, 12) / 30) : 0) + reps * 0.01;
      if (!(ex.exId in first)) first[ex.exId] = sc;
      if (mode === 'full') lastFull[ex.exId] = Math.max(lastFull[ex.exId] || 0, sc);
    }
    A.click('[data-act="finish"]'); if (A.state().active) A.click('[data-act="finish"]'); await A.settle(60);
    errors = errors.concat(A.errors); A.kill(); await A.settle(30);
  }
  A = await boot(dev, { now: start + 16 * 3.5 * DAY });
  const st = A.state();
  t('16 sessions saved across 16 relaunches', st.sessions.length === 16, st.sessions.length);
  t('mixed modes happened', modes.full > 0 && modes.lighter + modes.gentle > 0, modes);
  t('every session has a check-in', st.sessions.every(s => s.checkin && typeof s.checkin.pain === 'number'));
  t('block completes after 16 sessions', A.text().includes('Program complete'));
  const progressed = Object.keys(lastFull).filter(k => lastFull[k] > first[k]);
  const regressed = Object.keys(lastFull).filter(k => lastFull[k] < first[k]);
  t('most exercises got stronger (load or reps)', progressed.length >= 8, progressed);
  t('nothing went backwards', regressed.length === 0, regressed);
  t('no runtime errors', errors.length === 0, errors.slice(0, 3));
  A.click('[data-act="nav"][data-v="progress"]');
  t('progress renders after the block', !!A.$('.chart .lp') && A.$$('.badge.on').length >= 4);
  console.log('  modes:', JSON.stringify(modes));
  console.log('  first → best full-session score:'); Object.keys(lastFull).forEach(k => console.log('   ', k.padEnd(22), first[k].toFixed(2) + ' → ' + lastFull[k].toFixed(2)));
  done('pace sim');
})().catch(e => { console.error('CRASH', e); process.exit(1); });
