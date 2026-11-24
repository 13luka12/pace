const { t, done } = require('./h');
const { device, boot } = require('./dom');
(async () => {
  const dev = device();
  let A = await boot(dev);
  t('boots clean', A.errors.length === 0, A.errors);
  t('first run shows safety guidance', !!A.$('.safety') && /not medical advice/.test(A.text()));
  t('two Pace programs offered', A.$$('[data-act="start-run"]').length === 2 && A.text().includes('Pace 1: Supported Strength') && A.text().includes('Pace 2: Building Upright'));
  t('no Block II wording', !/Block II/.test(A.text()));
  A.click(A.$$('[data-act="start-run"]')[0]); await A.settle();
  t('Pace 1 started, 8 weeks', A.text().includes('Week 1 of 8') && A.$$('.segbar i').length === 8);
  t('2 day chips', A.$$('[data-act="home-day"]').length === 2);
  t('preview starts with recumbent bike', A.$('.preview li').textContent.includes('Recumbent Bike'));

  // check-in gate
  A.click('[data-act="start-session"]'); await A.settle();
  t('check-in sheet before workout', !!A.$('.sheet') && A.text().includes('How are you today?') && !A.state().active);
  t('no "after last session" question on first session', !A.text().includes('After your last session'));
  t('defaults to full', A.$('.cirec').classList.contains('full'));
  A.click('[data-act="ci"][data-k="energy"][data-v="4"]'); A.click('[data-act="ci"][data-k="pain"][data-v="3"]'); A.click('[data-act="ci"][data-k="dizzy"][data-v="none"]');
  t('selections highlighted', A.$('[data-act="ci"][data-k="pain"][data-v="3"]').classList.contains('on'));
  A.click('[data-act="ci"][data-k="pain"][data-v="7"]');
  t('pain 7 recommends lighter', A.$('.cirec').classList.contains('lighter') && /pain 7\/10/.test(A.$('.cirec').textContent));
  A.click('[data-act="ci"][data-k="pain"][data-v="9"]');
  t('pain 9 recommends gentle', A.$('.cirec').classList.contains('gentle'));
  A.click('[data-act="ci"][data-k="pain"][data-v="3"]');
  t('back to full', A.$('.cirec').classList.contains('full'));
  A.click('[data-act="ci-rest"]'); await A.settle();
  t('rest today closes without a session', !A.$('.sheet') && !A.state().active && /Rest days/.test(A.toast()));

  // full session
  A.click('[data-act="start-session"]');
  A.click('[data-act="ci"][data-k="energy"][data-v="4"]'); A.click('[data-act="ci"][data-k="pain"][data-v="3"]'); A.click('[data-act="ci"][data-k="dizzy"][data-v="none"]');
  A.click('[data-act="ci-start"]'); await A.settle();
  let a = A.state().active;
  t('workout started, full mode', a && a.mode === 'full' && a.exercises.length === 7);
  t('check-in stored', a.checkin.energy === 4 && a.checkin.pain === 3 && a.checkin.dizzy === 'none' && a.checkin.recommended === 'full');
  t('cardio labels: Level / Minutes', A.$('label[for="in-w"]').textContent === 'Level' && A.$('label[for="in-r"]').textContent === 'Minutes');
  t('cardio coach asks for a level', A.$('.coach-t').textContent.includes('Pick a level') && /talking/.test(A.$('.coach-why').textContent));
  t('no RIR row for cardio', !A.$('.rir'));
  A.type('#in-w', '3'); A.type('#in-r', '12'); A.click('[data-act="log"]'); await A.settle();
  t('cardio logged as level × minutes', a.exercises[0].sets[0].w === 3 && a.exercises[0].sets[0].r === 12 && !a.exercises[0].sets[0].pr);
  t('moved to leg press with joint-care note', A.$('.exname').textContent === 'Leg Press' && /locking your knees/.test(A.text()));
  async function completeAll(api, w, r, rir) {
    for (let g = 0; g < 60; g++) {
      const s = api.state().active; if (!s) return;
      const i = s.exercises.findIndex(e => e.sets.length < e.planned); if (i < 0) return;
      if (s.cursor !== i) api.click('[data-act="goto"][data-i="' + i + '"]');
      api.type('#in-w', String(s.exercises[i].cardio ? 3 : w)); api.type('#in-r', String(s.exercises[i].cardio ? 15 : r));
      { const rb = api.$('[data-act="rir"][data-v="' + rir + '"]'); if (rb) api.click(rb); } api.click('[data-act="log"]');
    }
  }
  await completeAll(A, 40, 15, 3);
  A.click('[data-act="finish"]'); await A.settle(80);
  t('summary asks how you feel now', A.text().includes('How do you feel right now?'));
  A.click('[data-act="feel"][data-v="same"]');
  let s1 = A.state().sessions[0];
  t('session saved with mode, check-in, feel', s1.mode === 'full' && s1.checkin.pain === 3 && s1.feel === 'same');
  t('cardio flagged on stored exercise', s1.exercises[0].cardio === true && !s1.exercises[1].cardio);
  t('pace badge on summary', A.text().includes('First Step'));
  A.click('[data-act="nav"][data-v="home"]');

  // second session A (same day for test): load-up expected on leg press; lighter mode must hold it
  A.click(A.$$('[data-act="home-day"]')[0]); A.click('[data-act="start-session"]');
  t('"after last session" asked now', A.text().includes('After your last session'));
  A.click('[data-act="ci"][data-k="pain"][data-v="6"]'); A.click('[data-act="ci"][data-k="flare"]');
  t('pain + flare -> lighter with reasons', A.$('.cirec').classList.contains('lighter') && /flare/.test(A.$('.cirec').textContent));
  A.click('[data-act="ci-start"]'); await A.settle();
  a = A.state().active;
  const lp = a.exercises.find(e => e.exId === 'leg_press');
  t('lighter: one set fewer', lp.planned === 1 && a.exercises[0].planned === 1);
  t('lighter: +30 s rest', lp.rest === 150);
  t('lighter: no increase (held at last weight)', lp.target.weight === 40 && /no increases/.test(lp.target.reason), lp.target);
  t('lighter: cardio holds minutes too', a.exercises[0].target.reps === 12 && /same level and time/.test(a.exercises[0].target.reason), a.exercises[0].target);
  t('lighter chip in header', A.$('.wk-title').textContent.includes('Lighter'));
  await completeAll(A, 30, 12, 2);
  A.click('[data-act="finish"]'); await A.settle(80); A.click('[data-act="nav"][data-v="home"]');
  t('lighter session excluded from progression', A.state().sessions[1].deload === true && A.state().sessions[1].mode === 'lighter');

  // third session: full again -> progression from the last FULL session (40×15 -> load up)
  A.click(A.$$('[data-act="home-day"]')[0]); A.click('[data-act="start-session"]'); A.click('[data-act="ci-start"]'); await A.settle();
  const lp3 = A.state().active.exercises.find(e => e.exId === 'leg_press');
  t('full session progresses from last full session', lp3.target.action === 'load-up' && lp3.target.weight === 45, lp3.target);
  A.confirm('[data-act="discard"]'); await A.settle();

  // gentle
  A.click(A.$$('[data-act="home-day"]')[1]); A.click('[data-act="start-session"]');
  A.click('[data-act="ci"][data-k="energy"][data-v="1"]');
  t('energy very low -> gentle', A.$('.cirec').classList.contains('gentle'));
  A.click('[data-act="ci-start"]'); await A.settle();
  a = A.state().active;
  t('gentle: cardio + 2 exercises, 1 set each', a.mode === 'gentle' && a.exercises.length === 3 && a.exercises.every(e => e.planned === 1) && a.exercises[0].cardio, a.exercises.map(e => e.exId + ':' + e.planned));
  A.confirm('[data-act="discard"]'); await A.settle();

  // Pace 2 + dizziness -> standing exercises swapped
  A.click('[data-act="nav"][data-v="programs"]'); A.click('[data-act="open-program"][data-id="pace-2"]'); A.confirm('[data-act="start-run"]'); await A.settle();
  t('Pace 2 active', A.text().includes('Pace 2: Building Upright'));
  A.click('[data-act="start-session"]'); A.click('[data-act="ci"][data-k="dizzy"][data-v="mild"]');
  t('mild dizziness alone keeps full', A.$('.cirec').classList.contains('full'));
  A.click('[data-act="ci-start"]'); await A.settle();
  a = A.state().active;
  const ids = a.exercises.map(e => e.exId);
  t('standing exercises swapped for seated', ids.indexOf('box_squat') < 0 && ids.indexOf('standing_calf_raise') < 0 && ids.indexOf('seated_calf_raise') > -1, ids);
  t('swap explained', a.exercises.some(e => /Swapped from Box Squat/.test(e.target.reason)));
  A.confirm('[data-act="discard"]'); await A.settle();
  A.click('[data-act="start-session"]'); A.click('[data-act="ci"][data-k="dizzy"][data-v="none"]'); A.click('[data-act="ci-start"]'); await A.settle();
  t('no dizziness: standing exercise kept with standing tip', A.state().active.exercises[1].exId === 'box_squat' && (A.click('[data-act="goto"][data-i="1"]'), /Standing: rise slowly/.test(A.text())));
  A.confirm('[data-act="discard"]'); await A.settle();

  // progress
  A.click('[data-act="nav"][data-v="progress"]'); await A.settle();
  t('symptom chart', !!A.$('.chart .lp') && !!A.$('.chart .le'));
  t('mode counts', A.text().includes('Lighter') && A.$$('.stats3 .stat').length >= 3);
  t('cardio card', A.text().includes('Cardio · first → latest') && A.text().includes('Lvl 3'));
  t('lift chart excludes cardio', !Array.from(A.$('select[data-act-change="chart-ex"]').options).some(o => /Bike|Rowing/.test(o.textContent)));
  t('14 pace badges', A.$$('.badge').length === 14 && A.$$('.badge.on').some(b => /Listened/.test(b.textContent)));
  t('no growth-target band', !A.$('.vol-band'));

  // storage separation
  t('uses its own storage key', dev.ls.getItem('pace:state') && dev.ls.getItem('b2:state') === null);
  const dbs = await dev.idb.databases();
  t('uses its own database', dbs.some(d => d.name === 'pace') && !dbs.some(d => d.name === 'block-ii'), dbs);

  // reject Block II backup
  A.click('[data-act="nav"][data-v="more"]');
  t('safety section in More', !!A.$('.safety'));
  A.w.FileReader = function () { this.readAsText = () => { this.result = JSON.stringify({ app: 'Block II Trainer', format: 3, state: { schema: 3, sessions: [], runs: [] } }); this.onload(); }; };
  const inp = A.$('input[data-act-change="import"]'); Object.defineProperty(inp, 'files', { value: [{}] }); inp.dispatchEvent(new A.w.Event('change', { bubbles: true }));
  await A.settle(60);
  t('Block II backup rejected', /from Block II Trainer/.test(A.toast()));
  t('no errors', A.errors.length === 0, A.errors);

  // relaunch persistence
  A.kill(); await A.settle(60);
  const B = await boot(dev);
  t('relaunch keeps sessions & check-ins', B.state().sessions.length === 2 && B.state().sessions[0].checkin.pain === 3);
  t('relaunch no errors', B.errors.length === 0, B.errors);
  done('pace ui');
})().catch(e => { console.error('CRASH', e); process.exit(1); });
