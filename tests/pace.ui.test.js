const { t, done } = require('./h');
const { device, boot } = require('./dom');
const DAY = 864e5;
const iso = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
(async () => {
  const dev = device();
  let A = await boot(dev);
  const setDate = (api, ms) => { const el = api.$('#set-surgery'); el.value = iso(ms); el.dispatchEvent(new api.w.Event('change', { bubbles: true })); };
  t('boots clean', A.errors.length === 0, A.errors);
  t('three tabs only', A.$$('.nav-i').length === 3 && A.$$('.nav-i').map(b => b.textContent).join() === 'Today,Plan,More');
  t('welcome + grouped plan', A.text().includes('Rehab at home') && A.text().includes('Gym (after rehab)') && A.$$('[data-act="open-program"]').length === 6);
  t('safety guidance on first run', !!A.$('.safety'));

  // rehab 1 needs a surgery date
  A.click('[data-act="open-program"][data-id="rehab-1"]');
  t('rehab detail shows restrictions + date field', A.text().includes('cup of tea') && !!A.$('#set-surgery'));
  A.click('[data-act="start-run"]'); await A.settle();
  t('cannot start without surgery date', /surgery date/.test(A.toast()) && !A.state().runs.length);
  setDate(A, Date.now() - 3 * DAY); await A.settle();
  t('surgery date saved', A.state().settings.surgeryDate > 0);
  A.click('[data-act="start-run"]'); await A.settle();
  t('rehab 1 started', A.state().runs.length === 1 && A.state().runs[0].programId === 'rehab-1');
  t('home: week 1 after surgery', A.text().includes('Week 1 after surgery'));
  t('home: remember card', !!A.$('.remember') && A.text().includes('below shoulder height'));
  t('home: today list, no stats', A.$$('.plainlist li').length === 9 && !A.$('.stats4') && !A.$('.insight') && !A.$('.hero-num'));

  // simplified check-in
  A.click('[data-act="start-session"]'); await A.settle();
  t('check-in: 5 short questions (no "after last" first time)', A.$$('.ciq').length === 5 && !A.text().includes('After last session'));
  t('check-in asks about arm symptoms', A.text().includes('Arm tingling'));
  A.click('[data-act="ci"][data-k="arm"][data-v="yes"]');
  t('arm symptoms -> lighter', A.$('.cirec').classList.contains('lighter'));
  A.click('[data-act="ci-start"]'); await A.settle();
  let a = A.state().active;
  t('lighter: walk swapped to seated marching', a.exercises.some(e => e.exId === 'seated_march') && !a.exercises.some(e => e.exId === 'walk'));
  t('arm answer stored', a.checkin.arm === 'yes' && a.mode === 'lighter');
  A.confirm('[data-act="discard"]'); await A.settle();

  A.click('[data-act="start-session"]');
  ['energy|4', 'pain|3', 'dizzy|none', 'arm|no'].forEach(x => { const [k, v] = x.split('|'); A.click('[data-act="ci"][data-k="' + k + '"][data-v="' + v + '"]'); });
  t('all fine -> full', A.$('.cirec').classList.contains('full'));
  A.click('[data-act="ci-start"]'); await A.settle();
  a = A.state().active;
  t('full session: 9 exercises', a.mode === 'full' && a.exercises.length === 9);
  t('no-load exercise: reps only, no weight field', !A.$('#in-w') && !!A.$('#in-r'));
  t('target shown simply', A.$('.target').textContent === '2 × 8');
  t('no coach essay or RIR', !A.$('.coach') && !A.$('.rir'));
  t('done button', A.$('[data-act="log"]').textContent.includes('Done'));
  A.click('[data-act="log"]'); await A.settle();
  t('logged as 0 kg × 8, no PR', a.exercises[0].sets[0].w === 0 && a.exercises[0].sets[0].r === 8 && !a.exercises[0].sets[0].pr);
  A.click('[data-act="skip-ex"]');
  t('skip exercise', a.exercises[0].planned === 1 && a.cursor === 1);
  A.click('#toast [data-toast="undo"]'); a = A.state().active;
  t('undo skip', a.exercises[0].planned === 2 && a.cursor === 0);
  async function completeAll(api) {
    for (let g = 0; g < 80; g++) {
      const s = api.state().active; if (!s) return;
      const i = s.exercises.findIndex(e => e.sets.length < e.planned); if (i < 0) return;
      if (s.cursor !== i) api.click('[data-act="goto"][data-i="' + i + '"]');
      if (api.$('#in-w') && api.$('#in-w').value === '') api.type('#in-w', '20');
      api.click('[data-act="log"]');
    }
  }
  await completeAll(A);
  const walk = A.state().active.exercises.find(e => e.exId === 'walk');
  t('walk logged in minutes', walk.sets[0].r === 10);
  A.click('[data-act="finish"]'); await A.settle(80);
  t('simple summary', A.text().includes('Session done') && !/XP|Level|PR/.test(A.text()));
  A.click('[data-act="feel"][data-v="better"]');
  const s1 = A.state().sessions[0];
  t('session stored with check-in & feel', s1.checkin.arm === 'no' && s1.feel === 'better' && s1.exercises.length === 9);
  A.click('[data-act="nav"][data-v="home"]');
  t('home shows last session line', A.text().includes('Last session'));

  // phase change after time passes
  A.click('[data-act="nav"][data-v="more"]');
  t('More: surgery date prefilled', A.$('#set-surgery').value === iso(Date.now() - 3 * DAY));
  t('More: no stats/badges/health tables', !A.$('.badge') && !A.$('.lvl-badge') && !A.text().includes('IndexedDB'));
  setDate(A, Date.now() - 16 * DAY); await A.settle();
  A.click('[data-act="nav"][data-v="home"]');
  t('week 3 after surgery', A.text().includes('Week 3 after surgery'));
  t('offers next phase', A.text().includes('Move on to Rehab 2'));
  A.click('.card.accent [data-act="start-run"]'); await A.settle();
  t('rehab 2 active', A.state().runs.find(r => !r.endedAt).programId === 'rehab-2' && A.text().includes('No pushing up through your arms'));

  // starting a phase too early
  A.click('[data-act="nav"][data-v="programs"]'); A.click('[data-act="open-program"][data-id="rehab-3"]'); A.click('[data-act="start-run"]'); await A.settle();
  t('too-early phase suggests the right one', A.text().includes('This phase starts at week 6') && A.text().includes('Switch to Rehab 2'));
  A.click('.card.accent [data-act="start-run"]'); await A.settle();
  t('switched back', A.state().runs.find(r => !r.endedAt).programId === 'rehab-2');

  // rehab 3 on a sore day: band work dropped
  A.click('[data-act="nav"][data-v="more"]'); setDate(A, Date.now() - 40 * DAY); await A.settle();
  A.click('[data-act="nav"][data-v="programs"]'); A.click('[data-act="open-program"][data-id="rehab-3"]'); A.click('[data-act="start-run"]'); await A.settle();
  A.click('[data-act="start-session"]'); A.click('[data-act="ci"][data-k="arm"][data-v="yes"]'); A.click('[data-act="ci-start"]'); await A.settle();
  let ids = A.state().active.exercises.map(e => e.exId);
  t('sore day drops band work', ids.indexOf('band_row') < 0 && ids.indexOf('band_er') < 0 && ids.indexOf('stick_flexion') > -1, ids);
  A.confirm('[data-act="discard"]'); await A.settle();
  A.click('[data-act="start-session"]'); A.click('[data-act="ci-start"]'); await A.settle();
  ids = A.state().active.exercises.map(e => e.exId);
  t('normal day keeps band work', ids.indexOf('band_row') > -1 && ids.indexOf('band_er') > -1);
  A.confirm('[data-act="discard"]'); await A.settle();

  // gym program after rehab
  A.click('[data-act="nav"][data-v="programs"]'); A.click('[data-act="open-program"][data-id="pace-1"]');
  t('gym notes mention clearance & TOS', A.text().includes('clears you') && A.text().includes('no overhead lifting'));
  A.click('[data-act="start-run"]'); await A.settle();
  A.click('[data-act="start-session"]'); A.click('[data-act="ci-start"]'); await A.settle();
  t('gym cardio first, level field shown', A.state().active.exercises[0].exId === 'recumbent_bike' && !!A.$('#in-w'));
  A.click('[data-act="next"]');
  t('leg press has weight + reps', !!A.$('#in-w') && A.$('.exname').textContent === 'Leg Press');
  A.click('[data-act="info"]');
  t('how-to sheet: steps/tips/avoid, no muscle map', A.$$('.steps li').length === 3 && !A.$('.bodymap') && A.text().includes('Avoid'));
  A.click('.sheet-bg'); A.confirm('[data-act="discard"]'); await A.settle();

  // prep before surgery
  A.click('[data-act="nav"][data-v="more"]'); setDate(A, Date.now() + 8 * DAY); await A.settle();
  A.click('[data-act="nav"][data-v="programs"]'); A.click('[data-act="open-program"][data-id="prehab"]'); A.click('[data-act="start-run"]'); await A.settle();
  t('prep: "Surgery in 8 days"', A.text().includes('Surgery in 8 days') && A.text().includes('Prep: Before surgery'));
  t('prep: remember card', A.text().includes('overhead reaching'));
  A.click('[data-act="start-session"]'); A.click('[data-act="ci-start"]'); await A.settle();
  t('prep session includes bed-exit practice', A.state().active.exercises.some(e => e.exId === 'bed_exit'));
  A.confirm('[data-act="discard"]'); await A.settle();
  A.click('[data-act="nav"][data-v="more"]'); setDate(A, Date.now()); await A.settle(); A.click('[data-act="nav"][data-v="home"]');
  t('surgery day offers Rehab 1', A.text().includes('Move on to Rehab 1'));

  // storage separation & persistence
  t('own storage key', dev.ls.getItem('pace:state') && dev.ls.getItem('b2:state') === null);
  t('no errors', A.errors.length === 0, A.errors);
  A.kill(); await A.settle(60);
  const B = await boot(dev);
  t('relaunch keeps everything', B.state().sessions.length === 1 && B.state().settings.surgeryDate > 0 && B.state().runs.length >= 4);
  t('relaunch no errors', B.errors.length === 0, B.errors);
  done('pace ui');
})().catch(e => { console.error('CRASH', e.stack.split('\n').slice(0,4).join(' | ')); process.exit(1); });
