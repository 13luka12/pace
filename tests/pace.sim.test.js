// Surgery day -> 8 weeks of at-home rehab (every 3rd day here, to keep the test quick) -> gym,
// moving phases through the home screen, with a relaunch after every session.
const { t, done } = require('./h');
const { device, boot } = require('./dom');
const DAY = 864e5;
const iso = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
(async () => {
  const dev = device();
  const surgery = Date.now() - 62 * DAY;
  let seed = 9; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  let A = await boot(dev, { now: surgery + 2 * DAY });
  A.click('[data-act="open-program"][data-id="rehab-1"]');
  const el = A.$('#set-surgery'); el.value = iso(surgery); el.dispatchEvent(new A.w.Event('change', { bubbles: true })); await A.settle();
  A.click('[data-act="start-run"]'); await A.settle();
  let errors = [], phaseSeen = {}, restrictionsShown = {}, moved = [];
  for (let d = 2; d <= 58; d += 3) {
    A = await boot(dev, { now: surgery + d * DAY });
    const mv = A.$('.card.accent [data-act="start-run"]');
    if (mv) { moved.push(d + ':' + mv.dataset.id); A.click(mv); await A.settle(); }
    const run = A.state().runs.find(r => !r.endedAt);
    phaseSeen[run.programId] = (phaseSeen[run.programId] || 0) + 1;
    if (A.$('.remember')) restrictionsShown[run.programId] = true;
    A.click('[data-act="start-session"]');
    if (rnd() < 0.25) A.click('[data-act="ci"][data-k="arm"][data-v="yes"]');
    A.click('[data-act="ci-start"]'); await A.settle(10);
    for (let g = 0; g < 80; g++) {
      const a = A.state().active; const i = a.exercises.findIndex(e => e.sets.length < e.planned); if (i < 0) break;
      if (a.cursor !== i) A.click('[data-act="next"]');
      if (A.$('#in-w') && A.$('#in-w').value === '') A.type('#in-w', '20');
      A.click('[data-act="log"]');
    }
    A.click('[data-act="finish"]'); if (A.state().active) A.click('[data-act="finish"]'); await A.settle(40);
    errors = errors.concat(A.errors); A.kill(); await A.settle(20);
  }
  A = await boot(dev, { now: surgery + 60 * DAY });
  const st = A.state();
  t('every session saved across relaunches', st.sessions.length === 19, st.sessions.length);
  t('moved through all phases via the home screen', moved.map(m => m.split(':')[1]).join() === 'rehab-2,rehab-3,pace-1', moved);
  t('phase changes happened on schedule (weeks 3, 6, 9)', moved.map(m => +m.split(':')[0]).every((d, i) => d >= [14, 35, 56][i] && d < [14, 35, 56][i] + 3), moved);
  t('each rehab phase used', phaseSeen['rehab-1'] >= 4 && phaseSeen['rehab-2'] >= 6 && phaseSeen['rehab-3'] >= 6, phaseSeen);
  t('restrictions shown in every rehab phase', restrictionsShown['rehab-1'] && restrictionsShown['rehab-2'] && restrictionsShown['rehab-3']);
  const r1 = st.sessions.filter(s => s.programId === 'rehab-1');
  t('no band or stretch work in weeks 1–2', r1.every(s => s.exercises.every(e => !/band|stretch|glide|opener/.test(e.exId))));
  t('sore days skipped band work', st.sessions.filter(s => s.checkin.arm === 'yes').every(s => s.exercises.every(e => !/^band_|nerve_glide/.test(e.exId))));
  t('all check-ins stored', st.sessions.every(s => s.checkin && s.mode));
  t('no runtime errors', errors.length === 0, errors.slice(0, 3));
  console.log('  phase moves (day:program):', moved.join(' '), '| sessions per phase:', JSON.stringify(phaseSeen));
  done('pace sim');
})().catch(e => { console.error('CRASH', e.stack.split('\n').slice(0, 3).join(' | ')); process.exit(1); });
