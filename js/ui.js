/* UI layer. All state changes go through act(); every change is saved before re-render. */
(function () {
  'use strict';
  const E = window.Engine, Store = window.Store, EX = window.EX, EXERCISES = window.EXERCISES;
  const MUSCLES = window.MUSCLES, PATTERNS = window.PATTERNS, BUILTIN = window.PROGRAMS;
  const VERSION = window.APP_VERSION || '3.0.0';
  const app = document.getElementById('app');
  Store.setValidator(E.validateState);
  const APP_NAME = window.APP_NAME || 'Pace';
  // Conservative, symptom-guided coaching (see js/programs.js for the evidence notes).
  E.configure({ calibrateRir: 3, doubleJump: false, stallDeload: 4, perWeek: 2, volumeInsights: false, failureRir: 1,
    failureWarn: 0.3, easyWarn: null, gapWarn: 5, symptoms: true, badges: E.PACE_BADGES,
    titles: ['Seedling', 'Sprout', 'Steady', 'Grounded', 'Rooted', 'Resilient', 'Strong', 'Unshakeable', 'Mountain', 'Evergreen', 'Legend'] });

  let state = null, loaded = false;
  const ui = { view: 'home', sheet: null, summary: null, chartEx: null, builder: null, editing: null, editVals: null,
    homeDay: null, programId: null, undo: null, pickQuery: '', pickMuscle: null, snaps: null, histLimit: 15 };

  // ------------------------------------------------------------ helpers
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => (v == null || v === '' ? '' : String(E.round2(+v)));
  const kg = w => (w == null || w === '' ? '—' : num(w) + ' kg');
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtShort = ts => new Date(ts).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
  const clone = o => JSON.parse(JSON.stringify(o));
  const mmss = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; };
  const fmtRest = s => (s >= 60 ? (s % 60 ? mmss(s) : s / 60 + ' min') : s + ' s');
  const exName = id => (EX[id] ? EX[id].name : id);
  const unitOf = d => (d && d.cardio ? 'min' : d && d.timed ? 'sec' : 'reps');
  // How a set reads for each kind of exercise: 40 kg × 12, BW × 10, Lvl 5 · 15 min, 30 s.
  function fmtSet(d, w, r) {
    d = d || {};
    if (d.cardio) return d.noLoad ? r + ' min' : 'Lvl ' + num(w) + ' · ' + r + ' min';
    if (d.noLoad) return r + (d.timed ? ' s' : ' reps');
    const load = d.added && !(w > 0) ? 'BW' : d.added ? '+' + num(w) + ' kg' : kg(w);
    return load + ' × ' + r + (d.timed ? ' s' : '');
  }
  function fmtLoad(d, w) {
    if (w == null || w === '') return d && d.cardio ? 'Pick a level' : 'Pick a load';
    if (d && d.cardio) return 'Level ' + num(w);
    if (d && d.added && !(w > 0)) return 'Bodyweight';
    return (d && d.added ? '+' : '') + kg(w);
  }

  function defaultState() {
    return { schema: 3, createdAt: Date.now(), customPrograms: [], runs: [], activeRunId: null, sessions: [], active: null,
      settings: { bodyweight: null, sound: true, wakeLock: true }, lastBackupAt: null, lastSnapDay: null, deleted: [] };
  }
  function normalise(s) {
    const d = defaultState();
    Object.keys(d).forEach(k => { if (s[k] === undefined) s[k] = d[k]; });
    s.settings = Object.assign({}, d.settings, s.settings || {});
    ['customPrograms', 'runs', 'sessions', 'deleted'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
    if (s.active && (!Array.isArray(s.active.exercises))) s.active = null;
    if (s.active) { s.active.draft = s.active.draft || {}; if (typeof s.active.cursor !== 'number') s.active.cursor = 0; }
    return s;
  }
  const allPrograms = () => BUILTIN.concat(state.customPrograms || []);
  const getProgram = id => allPrograms().find(p => p.id === id) || null;
  const activeRun = () => state.runs.find(r => r.id === state.activeRunId && !r.endedAt) || null;

  // If another running copy of the app saved since we last did, merge its data in first,
  // so two open copies can never overwrite each other's sessions.
  function syncRemote() {
    if (!loaded) return false;
    const p = Store.peekRemote();
    if (!p) return false;
    const before = JSON.stringify(state);
    state = normalise(E.mergeState(state, p.data));
    return JSON.stringify(state) !== before;
  }
  function save(opts) {
    if (!loaded) return Promise.resolve(false);
    if (!(opts && opts.replace)) syncRemote();
    return Store.save(state, opts);
  }
  let saveT = null;
  function saveSoon() { clearTimeout(saveT); saveT = setTimeout(() => save(), 350); }
  function snap(reason) { return loaded ? Store.snapshot(clone(state), reason) : Promise.resolve(); }

  // ------------------------------------------------------------ icons
  const sv = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const ICON = {
    home: sv('M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
    chart: sv('M4 20V11M10 20V5M16 20v-6M21 20H3'),
    list: sv('M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01'),
    more: sv('M5 12h.01M12 12h.01M19 12h.01'),
    down: sv('M6 9l6 6 6-6'), left: sv('M15 18l-6-6 6-6'), right: sv('M9 18l6-6-6-6'),
    x: sv('M18 6L6 18M6 6l12 12'), plus: sv('M12 5v14M5 12h14'), info: sv('M12 16v-4M12 8h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z'),
    up: sv('M18 15l-6-6-6 6'), swap: sv('M7 7h13l-3-3M17 17H4l3 3')
  };

  // ------------------------------------------------------------ toast (lives outside #app so renders don't wipe it)
  const toastEl = document.createElement('div');
  toastEl.id = 'toast'; toastEl.setAttribute('role', 'status');
  document.body.appendChild(toastEl);
  let toastT = null;
  function toast(msg, actionLabel, action) {
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (actionLabel ? '<button data-toast="' + esc(action) + '">' + esc(actionLabel) + '</button>' : '');
    toastEl.className = 'up';
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastEl.className = ''; }, actionLabel ? 5000 : 2600);
  }
  toastEl.addEventListener('click', ev => {
    const b = ev.target.closest('[data-toast]');
    if (b) { toastEl.className = ''; act(b.dataset.toast, {}, b); }
  });

  // ------------------------------------------------------------ render
  function render() {
    if (!loaded) return;
    let h;
    if (ui.view === 'workout' && state.active) h = viewWorkout();
    else if (ui.view === 'summary' && ui.summary) h = viewSummary();
    else {
      if (ui.view === 'workout' || ui.view === 'summary') ui.view = 'home';
      const views = { home: viewHome, programs: viewPrograms, program: viewProgram, more: viewMore };
      h = (state.active ? resumeBanner() : '') + '<main class="page">' + (views[ui.view] || viewHome)() + '</main>' + navBar();
    }
    app.innerHTML = h + sheetHtml();
    if (ui.view === 'workout' && state.active) wakeOn(); else wakeOff();
    tick();
  }
  function setView(v, extra) {
    ui.view = v; ui.sheet = null; ui.editing = null; ui.editVals = null;
    if (extra) Object.assign(ui, extra);
    render(); window.scrollTo(0, 0);
  }

  function navBar() {
    const item = (v, icon, label) => '<button class="nav-i ' + (ui.view === v || (v === 'programs' && ui.view === 'program') ? 'on' : '') +
      '" data-act="nav" data-v="' + v + '">' + icon + '<span>' + label + '</span></button>';
    return '<nav class="nav">' + item('home', ICON.home, 'Today') + item('programs', ICON.list, 'Plan') + item('more', ICON.more, 'More') + '</nav>';
  }
  function resumeBanner() {
    const a = state.active;
    const done = a.exercises.reduce((t, e) => t + e.sets.length, 0), total = a.exercises.reduce((t, e) => t + e.planned, 0);
    return '<button class="resume" data-act="resume"><span class="pulse"></span><span><b>Workout in progress</b> · ' + esc(a.dayName) +
      ' · ' + done + '/' + total + ' sets</span><span class="resume-go">Resume ' + ICON.right + '</span></button>';
  }

  // ------------------------------------------------------------ HOME
  function progressOf(run, prog, now) {
    const r = prog.calendar ? Object.assign({}, run, { anchor: state.settings.surgeryDate || run.startedAt }) : run;
    return E.runProgress(r, prog, state.sessions, now || Date.now());
  }
  function phaseForWeek(wk) { return BUILTIN.find(p => p.calendar && wk >= p.fromWeek && wk <= p.toWeek) || null; }
  function estMins(day) {
    const sec = day.slots.reduce((t, s) => { const d = EX[s.exId] || {}; return t + (d.cardio ? s.high * 60 : s.sets * ((d.timed ? s.high : 35) + s.rest)); }, 0);
    return Math.max(5, Math.round(sec / 300) * 5);
  }
  function fmtTarget(slotOrEx, reps) {
    const d = EX[slotOrEx.exId] || {};
    const r = reps != null ? reps : (slotOrEx.low === slotOrEx.high ? slotOrEx.low : slotOrEx.low + '–' + slotOrEx.high);
    const n = slotOrEx.planned != null ? slotOrEx.planned : slotOrEx.sets;
    if (d.cardio) return r + ' min';
    return n + ' × ' + r + (d.timed ? ' s' : '') + (d.side ? ' each side' : '');
  }
  function viewHome() {
    const now = Date.now();
    const f = E.finished(state.sessions);
    const run = activeRun(), prog = run && getProgram(run.programId);
    if (!run || !prog) {
      return '<section class="card hello"><h1>Hi 👋</h1><p class="lead">Choose where to start. Surgery coming up? Start with <b>Prep</b>. Just had it? Start with <b>Rehab 1</b>.</p></section>' +
        programList() + safetyCard(true);
    }
    const pr = progressOf(run, prog, now);
    const sd = state.settings.surgeryDate;
    let h = '<section class="card"><div class="eyebrow">' + esc(prog.group || 'Program') + '</div><h2>' + esc(prog.name) + '</h2><div class="weekline"><b>';
    if (prog.calendar) h += !sd ? 'Add the surgery date in More' : pr.daysSince < 0 ? 'Surgery in ' + (-pr.daysSince) + ' day' + (pr.daysSince === -1 ? '' : 's') : 'Week ' + pr.weekSince + ' after surgery';
    else h += pr.complete ? 'Complete' : 'Week ' + pr.week + ' of ' + prog.weeks;
    h += '</b>' + (pr.deload ? '<span class="chip warn">Lighter week</span>' : '') + '</div><div class="bar1"><i style="width:' + Math.round(pr.pct * 100) + '%"></i></div></section>';

    if (prog.calendar && sd) {
      const right = phaseForWeek(pr.weekSince);
      if (pr.early && right && right.id !== prog.id) h += '<section class="card accent"><p class="lead">This phase starts ' + (prog.fromWeek < 1 ? (-prog.fromWeek + 1) * 7 + ' days before surgery' : 'at week ' + prog.fromWeek) + ', so <b>' + esc(right.name) + '</b> fits better right now.</p><button class="btn" data-act="start-run" data-id="' + right.id + '">Switch to ' + esc(right.name.split(':')[0]) + '</button></section>';
    }
    if (pr.complete && prog.next && getProgram(prog.next)) {
      const nx = getProgram(prog.next);
      h += '<section class="card accent"><div class="eyebrow">Next step</div><p class="lead">' + (prog.calendar ? 'You\'re past week ' + prog.toWeek + '. ' : '') +
        'Ready for <b>' + esc(nx.name) + '</b>' + (nx.calendar ? '' : ' once your surgeon or physio clears you for the gym') + '.</p>' +
        '<button class="btn" data-act="start-run" data-id="' + nx.id + '">Move on to ' + esc(nx.name.split(':')[0]) + '</button></section>';
    } else if (pr.complete && !prog.calendar) {
      h += '<section class="card accent"><div class="eyebrow">Block complete 🎉</div><p class="lead">Nice work. Choose what\'s next in Plan.</p><button class="btn" data-act="nav" data-v="programs">Open Plan</button></section>';
    }
    if (prog.restrictions) h += '<section class="card remember"><div class="eyebrow">Remember</div><ul class="plain">' + prog.restrictions.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></section>';

    const di = ui.homeDay != null && ui.homeDay < prog.days.length ? ui.homeDay : pr.nextDayIdx;
    const day = prog.days[di];
    h += '<section class="card"><div class="row-between"><div class="eyebrow">Today</div>' +
      (prog.days.length > 1 ? '<div class="daychips">' + prog.days.map((d, i) => '<button class="daychip ' + (i === di ? 'on' : '') + '" data-act="home-day" data-i="' + i + '">' + esc(d.id) + '</button>').join('') + '</div>' : '') + '</div>' +
      '<h2>' + esc(day.name) + '</h2><div class="muted">' + day.slots.length + ' exercises · about ' + estMins(day) + ' min</div>' +
      '<ul class="plainlist">' + day.slots.map(s => '<li>' + esc(exName(s.exId)) + '</li>').join('') + '</ul>' +
      (state.active ? '<button class="btn big" data-act="resume">Resume</button>' : '<button class="btn big" data-act="start-session" data-i="' + di + '">Start</button>') + '</section>';
    if (f.length) h += '<p class="muted small center">Last session: ' + fmtDate(f[f.length - 1].finishedAt) + '</p>';
    return h + backupNudge();
  }
  const stat = (v, l, cls) => '<div class="stat ' + (cls || '') + '"><b class="num">' + v + '</b><small>' + l + '</small></div>';
  const deloadSets = n => Math.max(1, Math.round(n * 0.6));

  function programList() {
    const run = activeRun();
    const groups = {};
    allPrograms().forEach(p => { const g = p.group || 'Other'; (groups[g] = groups[g] || []).push(p); });
    return Object.keys(groups).map(g => '<section class="card"><div class="eyebrow">' + esc(g) + '</div>' + groups[g].map(p =>
      '<button class="li" data-act="open-program" data-id="' + p.id + '"><span><b>' + esc(p.name) + '</b><br><small class="muted">' + esc(p.short || '') + '</small></span>' +
      (run && run.programId === p.id ? '<span class="chip go">Current</span>' : '<span class="muted">' + ICON.right + '</span>') + '</button>').join('') + '</section>').join('');
  }

  function programCard(p) {
    const run = activeRun();
    const active = run && run.programId === p.id;
    return '<section class="card prog ' + (active ? 'active' : '') + '"><button class="prog-hit" data-act="open-program" data-id="' + p.id + '">' +
      '<div class="row-between"><h3>' + esc(p.name) + '</h3>' + (active ? '<span class="chip go">Active</span>' : p.builtin ? '' : '<span class="chip">Custom</span>') + '</div>' +
      '<div class="muted">' + esc(p.subtitle || '') + '</div>' +
      '<div class="muted num small">' + p.weeks + ' weeks · ' + p.days.length + ' days/week · ' + p.days.reduce((t, d) => t + d.slots.length, 0) + ' exercises</div></button>' +
      (active ? '' : '<button class="btn" data-act="start-run" data-id="' + p.id + '"' + (run ? ' data-confirm="Tap again to switch programs"' : '') + '>Start this program</button>') + '</section>';
  }
  function insightHtml(i) {
    return '<div class="insight ' + i.tone + '"><b>' + esc(i.title) + '</b><p>' + esc(i.body) + '</p></div>';
  }
  function backupNudge() {
    const f = E.finished(state.sessions);
    if (!f.length) return '';
    const since = state.lastBackupAt ? f.filter(s => s.finishedAt > state.lastBackupAt).length : f.length;
    const days = state.lastBackupAt ? (Date.now() - state.lastBackupAt) / E.DAY : 99;
    if (since < 8 && days < 14) return '';
    return '<section class="card nudge"><div><b>Back up your log</b><p class="muted">' + (state.lastBackupAt ? since + ' sessions since your last backup.' : 'No backup yet.') +
      ' One tap saves a copy to Google Drive.</p></div><button class="btn" data-act="share-backup">Back up</button></section>';
  }

  // ------------------------------------------------------------ WORKOUT
  function makeEx(slot, deload) {
    const d = EX[slot.exId];
    const inc = slot.inc || d.inc;
    const sets = deload ? deloadSets(slot.sets) : slot.sets;
    const t = E.targetFor(state.sessions, slot.exId, { low: slot.low, high: slot.high, inc });
    if (deload) t.reason = 'Deload week: same load, fewer sets. ' + (t.action === 'calibrate' ? t.reason : '');
    if (d.cardio) t.reason = ({
      calibrate: 'Pick a level you could keep up while talking in short sentences, for ' + slot.low + ' minutes.',
      'add-reps': 'Same level, add a minute: aim for ' + t.reps + ' minutes.',
      'load-up': 'You reached ' + slot.high + ' minutes. Go up one level and drop back to ' + slot.low + ' minutes.',
      repeat: 'Same level and time as last time.',
      deload: 'Last time was a struggle. Drop a level and rebuild.',
      recalibrate: 'New time range. Start at ' + slot.low + ' minutes.'
    })[t.action] || t.reason;
    return { uid: uid(), exId: slot.exId, low: slot.low, high: slot.high, rest: slot.rest || d.rest, inc, planned: sets, sets: [], target: t, ss: !!slot.ss };
  }
  const MODES = {
    full: { label: 'Full', desc: 'The planned session.', short: 'The planned session.' },
    lighter: { label: 'Lighter', desc: 'One set fewer per exercise, no weight increases, 30 s more rest, and standing exercises swapped for seated ones.', short: 'Fewer sets, nothing harder than last time, and seated versions of standing exercises.' },
    gentle: { label: 'Gentle', desc: 'Easy cardio plus two supported exercises for one set each. Showing up gently still counts.', short: 'Just a few easy exercises. Showing up gently still counts.' }
  };
  // Pacing rules for the check-in. Conservative on purpose: any single warning sign lightens the session.
  function recommendMode(ci) {
    const why = [];
    if (ci.energy != null && ci.energy <= 2) why.push('low energy');
    if (ci.pain != null && ci.pain >= 6) why.push('pain ' + ci.pain + '/10');
    if (ci.dizzy === 'strong') why.push('strong dizziness');
    if (ci.flare) why.push('a flare');
    if (ci.after === 'worse') why.push('feeling worse after last session');
    if (ci.arm === 'yes') why.push('more arm symptoms');
    let mode = 'full';
    if (why.length) mode = 'lighter';
    if (why.length >= 3 || (ci.pain != null && ci.pain >= 8) || ci.energy === 1) mode = 'gentle';
    return { mode, why };
  }
  // Lighter/gentle days never ask for more than last time: same load AND same reps/minutes.
  function holdTarget(t, d) {
    if (!t.last || ['load-up', 'recalibrate', 'add-reps'].indexOf(t.action) < 0) { t.reason = 'Lighter day. ' + t.reason; return t; }
    const s = E.summarise(t.last.sets);
    t.weight = s.weight; t.reps = s.best; t.action = 'repeat';
    t.reason = d.cardio ? 'Lighter day: same level and time as last time, at an easy pace.' : 'Lighter day: same weight and reps as last time, with no increases today.';
    return t;
  }
  function startSession(dayIdx, ci) {
    if (state.active) return setView('workout');
    const run = activeRun(); const prog = run && getProgram(run.programId);
    if (!prog) return toast('Choose a program first');
    ci = ci || {};
    const rec = recommendMode(ci);
    const mode = ci.mode || rec.mode;
    const pr = progressOf(run, prog);
    const day = prog.days[dayIdx];
    const swapStanding = mode !== 'full' || ci.dizzy === 'mild' || ci.dizzy === 'strong';
    let slots = day.slots.map(s => {
      const d = EX[s.exId];
      if (swapStanding && d.standing && d.seatedAlt && EX[d.seatedAlt]) {
        const alt = EX[d.seatedAlt], same = alt.pattern === d.pattern;
        return Object.assign({}, s, { exId: alt.id, low: same ? s.low : alt.low, high: same ? s.high : alt.high, swappedFrom: s.exId });
      }
      return s;
    });
    if (mode !== 'full') slots = slots.filter(s => !s.skipWhenSore);
    if (mode === 'gentle') {
      const cardio = slots.filter(s => EX[s.exId].cardio).slice(0, 1);
      const easy = slots.filter(s => !EX[s.exId].cardio && !EX[s.exId].standing).slice(0, 2);
      slots = cardio.concat(easy).map(s => Object.assign({}, s, { sets: 1 }));
    }
    const exercises = slots.map(s => {
      const d = EX[s.exId];
      const base = pr.deload ? deloadSets(s.sets) : s.sets;
      const sets = mode === 'lighter' && !d.cardio ? Math.max(1, base - 1) : base;
      const e = makeEx(Object.assign({}, s, { sets, rest: s.rest + (mode === 'lighter' ? 30 : 0) }), false);
      e.planned = sets; e.cardio = !!d.cardio;
      if (mode !== 'full') holdTarget(e.target, d);
      else if (pr.deload) e.target.reason = 'Consolidation week: same load, fewer sets. ' + e.target.reason;
      if (s.swappedFrom) e.target.reason = 'Swapped from ' + exName(s.swappedFrom) + ' (seated today). ' + e.target.reason;
      return e;
    });
    state.active = { id: uid(), programId: prog.id, runId: run.id, dayId: day.id, dayName: day.name, startedAt: Date.now(),
      deload: pr.deload || mode !== 'full', mode, week: pr.week, cursor: 0, draft: {}, rest: null, exercises,
      checkin: { energy: ci.energy == null ? null : ci.energy, pain: ci.pain == null ? null : ci.pain, dizzy: ci.dizzy || null, arm: ci.arm || null, after: ci.after || null,
        flare: !!ci.flare, mode, recommended: rec.mode, at: Date.now() } };
    ui.homeDay = null;
    save(); setView('workout');
  }

  function checkinSheet() {
    const ci = ui.sheet.ci;
    const rec = recommendMode(ci);
    const mode = ci.mode || rec.mode;
    const chip = (k, v, label) => '<button class="cib ' + ((k === 'flare' ? ci.flare : ci[k] === v) ? 'on' : '') + '" data-act="ci" data-k="' + k + '" data-v="' + v + '">' + label + '</button>';
    const hasPrev = E.finished(state.sessions).length > 0;
    const q = (label, chips) => '<div class="ciq"><b>' + label + '</b><div class="cirow">' + chips + '</div></div>';
    return '<h2>How are you today?</h2>' +
      q('Energy', chip('energy', 2, 'Low') + chip('energy', 3, 'OK') + chip('energy', 4, 'Good')) +
      q('Pain', chip('pain', 0, 'None') + chip('pain', 3, 'Mild') + chip('pain', 6, 'Moderate') + chip('pain', 8, 'Severe')) +
      q('Dizzy or racing heart?', chip('dizzy', 'none', 'No') + chip('dizzy', 'mild', 'A little') + chip('dizzy', 'strong', 'A lot')) +
      q('Arm tingling, numbness or heaviness worse than usual?', chip('arm', 'no', 'No') + chip('arm', 'yes', 'Yes')) +
      (hasPrev ? q('After last session you felt…', chip('after', 'better', 'Better') + chip('after', 'same', 'Same') + chip('after', 'worse', 'Worse')) : '') +
      '<div class="ciq"><div class="cirow">' + chip('flare', '1', '🔥 I\'m in a flare') + '</div></div>' +
      '<div class="cirec ' + mode + '"><b>Today: ' + MODES[mode].label.toLowerCase() + ' session</b><p>' + esc(MODES[mode].short) + '</p>' +
      '<div class="cirow small-chips">' + ['full', 'lighter', 'gentle'].map(m => '<button class="cib ' + (mode === m ? 'on' : '') + '" data-act="ci" data-k="mode" data-v="' + m + '">' + MODES[m].label + '</button>').join('') + '</div></div>' +
      '<button class="btn big" data-act="ci-start">Start</button>' +
      '<button class="btn ghost" data-act="ci-rest">Rest today</button>' +
      '<p class="muted small" style="margin-top:10px">Chest pain, fainting, or a racing heart that won\'t settle lying down: stop and get medical help.</p>';
  }
  function symptomCard(f) {
    const ci = f.filter(s => s.checkin && typeof s.checkin.pain === 'number');
    if (ci.length < 2) return '<section class="card"><div class="eyebrow">Symptoms</div><p class="muted">Your pain and energy check-ins will chart here after a couple of sessions, giving you and your clinicians a clear record.</p></section>';
    const pain = ci.map(s => ({ x: s.finishedAt, y: s.checkin.pain, lbl: 'pain ' + s.checkin.pain }));
    const energy = ci.filter(s => typeof s.checkin.energy === 'number').map(s => ({ x: s.finishedAt, y: s.checkin.energy * 2, lbl: 'energy ' + s.checkin.energy + '/5' }));
    const modes = { full: 0, lighter: 0, gentle: 0 };
    f.forEach(s => { if (s.mode && modes[s.mode] != null) modes[s.mode]++; });
    const asked = f.filter(s => s.checkin && s.checkin.after).length;
    const worse = f.filter(s => s.checkin && s.checkin.after === 'worse').length;
    return '<section class="card"><div class="eyebrow">Symptoms at check-in</div>' + dualChart(pain, energy) +
      '<div class="legend small"><span><i class="lp"></i>Pain (0–10)</span><span><i class="le"></i>Energy (1–5, shown out of 10)</span></div>' +
      '<div class="stats3">' + stat(modes.full, 'Full') + stat(modes.lighter, 'Lighter') + stat(modes.gentle, 'Gentle') + '</div>' +
      (asked ? '<p class="muted small" style="margin-top:8px">Felt worse after ' + worse + ' of ' + asked + ' sessions (reported at the next check-in).</p>' : '') + '</section>';
  }
  function dualChart(a, b) {
    const W = 340, H = 150, L = 26, R = 10, T = 10, B = 22;
    const X = (i, len) => L + (W - L - R) * (len <= 1 ? 0.5 : i / (len - 1));
    const Y = v => T + (H - T - B) * (1 - v / 10);
    let g = '';
    [0, 5, 10].forEach(v => { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="grid"/><text x="' + (L - 5) + '" y="' + (Y(v) + 4) + '" class="axis" text-anchor="end">' + v + '</text>'; });
    const line = (pts, cls) => pts.length ? '<path class="' + cls + '" d="' + pts.map((p, i) => (i ? 'L' : 'M') + X(i, pts.length).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ') + '"/>' +
      pts.map((p, i) => '<circle class="' + cls + 'd" cx="' + X(i, pts.length).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3"><title>' + fmtShort(p.x) + ': ' + p.lbl + '</title></circle>').join('') : '';
    const first = a[0] || b[0], last = a[a.length - 1] || b[b.length - 1];
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Pain and energy over time">' + g + line(b, 'le') + line(a, 'lp') +
      '<text x="' + L + '" y="' + (H - 5) + '" class="axis">' + fmtShort(first.x) + '</text><text x="' + (W - R) + '" y="' + (H - 5) + '" class="axis" text-anchor="end">' + fmtShort(last.x) + '</text></svg>';
  }
  function cardioCard(f) {
    const ids = {};
    f.forEach(s => s.exercises.forEach(e => { if (EX[e.exId] && EX[e.exId].cardio) ids[e.exId] = 1; }));
    const rows = Object.keys(ids).map(id => {
      const ex = E.exposures(f, id);
      if (!ex.length) return '';
      const first = ex[0].sets[0], last = ex[ex.length - 1].sets[0];
      return '<div class="li"><span>' + esc(exName(id)) + '<br><small class="muted">' + ex.length + ' sessions</small></span><span class="num small">' + fmtSet(EX[id], first.w, first.r) + ' → <b>' + fmtSet(EX[id], last.w, last.r) + '</b></span></div>';
    }).join('');
    return rows ? '<section class="card"><div class="eyebrow">Cardio · first → latest</div>' + rows + '</section>' : '';
  }
  function safetyCard(first) {
    return '<section class="card safety"><div class="eyebrow">' + (first ? 'Before you start' : 'Training safely') + '</div>' +
      '<p>' + APP_NAME + ' is built for training with POTS, fibromyalgia, endometriosis and joint hypermobility. It is a training log with evidence-informed programs, not medical advice. Show the programs to your doctor or physio before starting.</p>' +
      '<ul class="notes"><li><b>Stop and get help</b> for chest pain, fainting or near-fainting, or a racing heart that doesn\'t settle when you lie down.</li>' +
      '<li><b>Stop the exercise</b> if a joint slips or partly dislocates, or you feel sharp or unusual pain.</li>' +
      '<li><b>Between sets</b>, sit or lie down, and pump your ankles before standing up slowly.</li>' +
      '<li><b>Breathe out</b> on the effort. Avoid holding your breath and straining.</li>' +
      '<li><b>Fluids, salt and compression garments</b> are often part of POTS care. Follow your doctor\'s advice on these.</li></ul></section>';
  }

  const elapsed = a => mmss((Date.now() - a.startedAt) / 1000);
  function nextIncomplete(a, from) {
    const n = a.exercises.length;
    for (let k = 1; k <= n; k++) { const i = (from + k) % n; if (a.exercises[i].sets.length < a.exercises[i].planned) return i; }
    return -1;
  }

  function viewWorkout() {
    const a = state.active;
    if (a.cursor >= a.exercises.length) a.cursor = Math.max(0, a.exercises.length - 1);
    const total = a.exercises.reduce((t, e) => t + e.planned, 0), done = a.exercises.reduce((t, e) => t + e.sets.length, 0);
    const cur = a.exercises[a.cursor];
    const next = a.exercises[a.cursor + 1];
    let h = '<div class="wk">' +
      '<header class="wk-top"><button class="icon-btn" data-act="minimise" aria-label="Minimise workout">' + ICON.down + '</button>' +
      '<div class="wk-title"><b>' + esc(a.dayName) + (a.mode && a.mode !== 'full' ? ' <span class="chip warn">' + MODES[a.mode].label + '</span>' : a.deload ? ' <span class="chip warn">Lighter week</span>' : '') + '</b><span class="num muted" id="elapsed">' + elapsed(a) + '</span></div>' +
      '<button class="btn-sm" data-act="finish"' + (done < total ? ' data-confirm="Finish early?"' : '') + '>Finish</button></header>' +
      '<div class="wk-prog"><div class="bar"><i style="width:' + (total ? Math.round(done / total * 100) : 0) + '%"></i></div></div>';

    if (!cur) {
      h += '<section class="card center"><p class="muted">No exercises left in this workout.</p><button class="btn" data-act="pick" data-mode="add">Add an exercise</button></section>';
    } else {
      h += exerciseCard(a, cur);
    }
    h += '<footer class="wk-next"><button class="icon-btn" data-act="prev" aria-label="Previous exercise"' + (a.cursor <= 0 ? ' disabled' : '') + '>' + ICON.left + '</button>' +
      '<div class="wk-next-txt"><span class="eyebrow">Next</span><b>' + (next ? esc(exName(next.exId)) : cur ? 'Last exercise' : '—') + '</b></div>' +
      '<button class="icon-btn" data-act="next" aria-label="Next exercise"' + (!next ? ' disabled' : '') + '>' + ICON.right + '</button></footer>' +
      '<div class="wk-foot"><button class="link danger" data-act="discard" data-confirm="Tap again to discard this session">Discard session</button></div>';
    h += restHtml();
    return h + '</div>';
  }

  function restHtml() {
    const r = state.active && state.active.rest;
    if (!r) return '';
    return '<div class="rest" id="rest"><div class="rest-in"><div class="rest-time num" id="rest-time">' + mmss((r.endsAt - Date.now()) / 1000) + '</div>' +
      '<div class="rest-label">' + esc(r.label) + '</div>' +
      '<button data-act="rest-add" data-s="-15">−15</button><button data-act="rest-add" data-s="30">+30</button><button data-act="rest-skip">Skip</button></div>' +
      '<div class="rest-bar"><i id="rest-bar"></i></div></div>';
  }

  function editorVals(a, cur) {
    if (ui.editing != null && ui.editVals) return ui.editVals;
    if (!a.draft[cur.uid]) {
      const last = cur.sets[cur.sets.length - 1], t = cur.target || {};
      a.draft[cur.uid] = last ? { w: num(last.w), r: String(last.r), rir: null } : { w: EX[cur.exId].noLoad ? '0' : t.weight == null ? '' : num(t.weight), r: String(t.reps || cur.low), rir: null };
    }
    return a.draft[cur.uid];
  }

  function exerciseCard(a, cur) {
    const d = EX[cur.exId];
    const t = cur.target || {};
    const unit = unitOf(d);
    const target = d.noLoad ? fmtTarget(cur, t.reps) : fmtLoad(d, t.weight) + ' · ' + cur.planned + ' × ' + t.reps + (unit === 'reps' ? '' : ' ' + unit) + (d.side ? ' each side' : '');
    let h = '<section class="card excard"><div class="row-between"><span class="muted small">' + (a.cursor + 1) + ' of ' + a.exercises.length + '</span>' +
      '<button class="link" data-act="info" data-ex="' + cur.exId + '">' + ICON.info + ' How to</button></div>' +
      '<h1 class="exname">' + esc(d.name) + '</h1><div class="target num">' + esc(target) + '</div>' +
      (d.care ? '<div class="care">🛟 ' + esc(d.care) + '</div>' : d.standing ? '<div class="care">🧍 Rise slowly. Sit between sets if light-headed.</div>' : '');
    const allDone = cur.sets.length >= cur.planned;
    if (ui.editing != null || !allDone) {
      const v = editorVals(a, cur);
      const rLabel = d.rLabel || (unit === 'sec' ? 'Seconds' : unit === 'min' ? 'Minutes' : 'Reps') + (d.side ? ' (each side)' : '');
      h += '<div class="editor"><div class="steppers">' + (d.noLoad ? '' : stepper('w', d.wLabel || (d.added ? 'Added kg' : 'Weight kg'), v.w, 'decimal')) +
        stepper('r', rLabel, v.r, 'numeric') + '</div>' +
        '<button class="btn big" data-act="log">' + (ui.editing != null ? 'Save' : d.noLoad ? (cur.planned > 1 ? 'Done: set ' + (cur.sets.length + 1) + ' of ' + cur.planned : 'Done') : 'Log set ' + (cur.sets.length + 1) + ' of ' + cur.planned) + '</button>' +
        (ui.editing != null ? '<button class="btn ghost" data-act="cancel-edit">Cancel</button>' : '') + '</div>';
    } else {
      const ni = nextIncomplete(a, a.cursor);
      h += '<div class="alldone"><b>Done ✓</b>' + (ni > -1 ? '<button class="btn big" data-act="goto" data-i="' + ni + '">Next: ' + esc(exName(a.exercises[ni].exId)) + '</button>' : '<button class="btn big" data-act="finish">Finish session</button>') + '</div>';
    }
    if (cur.sets.length) {
      h += '<div class="sets">' + cur.sets.map((s, i) => '<div class="set logged ' + (ui.editing === i ? 'editing' : '') + '"><button class="set-hit" data-act="edit-set" data-i="' + i + '">' +
        '<span class="set-no">' + (i + 1) + '</span><span class="num set-val">' + fmtSet(d, s.w, s.r) + '</span><span class="set-ok">✓</span></button>' +
        '<button class="set-x" data-act="del-set" data-i="' + i + '" aria-label="Remove set ' + (i + 1) + '">' + ICON.x + '</button></div>').join('') + '</div>';
    }
    h += '<div class="exactions two"><button class="btn-sm ghost" data-act="add-set">' + ICON.plus + ' Add a set</button>' +
      (allDone ? '' : '<button class="btn-sm ghost" data-act="skip-ex">Skip this one</button>') + '</div>';
    return h + '</section>';
  }
  function stepper(f, label, val, mode) {
    return '<div class="stepper"><label for="in-' + f + '">' + label + '</label><div class="st-row">' +
      '<button data-act="step" data-f="' + f + '" data-d="-1" aria-label="Decrease">−</button>' +
      '<input id="in-' + f + '" type="text" inputmode="' + mode + '" autocomplete="off" value="' + esc(val) + '">' +
      '<button data-act="step" data-f="' + f + '" data-d="1" aria-label="Increase">+</button></div></div>';
  }

  function logSet() {
    const a = state.active, cur = a.exercises[a.cursor], d = EX[cur.exId];
    const v = editorVals(a, cur);
    const wRaw = String(v.w).trim().replace(',', '.');
    let w = d.noLoad ? 0 : wRaw === '' ? (d.added ? 0 : NaN) : parseFloat(wRaw);
    const r = parseInt(String(v.r).trim(), 10);
    if (!(r > 0) || r > 999) return toast('Enter your ' + unitOf(d));
    if (isNaN(w) || w < 0 || w > 1000) return toast(d.cardio ? 'Enter the level' : d.added ? 'Enter added weight (0 is fine)' : 'Enter the weight');
    w = E.round2(w);
    const set = { w, r, rir: typeof v.rir === 'number' ? v.rir : null, at: Date.now() };
    // PR check against all history plus other sets this session
    let prior = E.bestScoreBefore(state.sessions, cur.exId);
    a.exercises.forEach(e => { if (e.exId === cur.exId) e.sets.forEach((s, i) => { if (!(e === cur && i === ui.editing)) prior = Math.max(prior, E.score(s.w, s.r)); }); });
    if (!d.cardio && !d.noLoad && prior > 0 && E.score(w, r) > prior + 1e-9) set.pr = true;

    if (ui.editing != null) {
      cur.sets[ui.editing] = set; ui.editing = null; ui.editVals = null;
      toast('Set updated');
    } else {
      cur.sets.push(set);
      if (cur.sets.length > cur.planned) cur.planned = cur.sets.length;
      a.draft[cur.uid] = { w: num(w), r: String(r), rir: null };
      if (cur.sets.length < cur.planned) startRest(cur.rest, 'Rest, then set ' + (cur.sets.length + 1));
      else {
        const ni = nextIncomplete(a, a.cursor);
        if (ni > -1) { a.cursor = ni; startRest(cur.rest, 'Rest, then ' + exName(a.exercises[ni].exId)); }
        else a.rest = null;
      }
      if (set.pr) toast('⭐ New personal best: ' + fmtSet(d, w, r));
    }
    save(); render();
  }
  function startRest(sec, label) { state.active.rest = { endsAt: Date.now() + sec * 1000, total: sec, label, done: false }; }

  function finishSession() {
    const a = state.active;
    const logged = a.exercises.filter(e => e.sets.length);
    if (!logged.length) return toast('Log at least one set, or discard the workout');
    const now = Date.now();
    const before = E.stats(state, allPrograms(), now);
    const sess = { id: a.id, programId: a.programId, runId: a.runId, dayId: a.dayId, dayName: a.dayName, startedAt: a.startedAt,
      finishedAt: now, deload: !!a.deload, week: a.week, mode: a.mode || 'full', checkin: a.checkin || null,
      exercises: logged.map(e => ({ uid: e.uid, cardio: !!(EX[e.exId] && EX[e.exId].cardio), exId: e.exId, low: e.low, high: e.high, rest: e.rest, inc: e.inc, planned: e.planned, sets: e.sets })) };
    state.sessions.push(sess);
    state.active = null;
    const after = E.stats(state, allPrograms(), now);
    const had = E.earnedBadges(before);
    let sets = 0, ton = 0;
    sess.exercises.forEach(e => e.sets.forEach(s => { sets++; ton += s.w * s.r; }));
    ui.summary = { id: sess.id, dayName: sess.dayName, sets, tonnage: Math.round(ton), mins: Math.round((now - sess.startedAt) / 60000),
      prs: E.prList(state.sessions).filter(p => p.sessionId === sess.id), xp: after.xp - before.xp, lvlBefore: before.lvl, lvl: after.lvl,
      badges: E.badgeList().filter(b => E.earnedBadges(after).indexOf(b.id) > -1 && had.indexOf(b.id) === -1) };
    ui.editing = null;
    save().then(() => snap('after session'));
    setView('summary');
  }

  function viewSummary() {
    const s = ui.summary;
    return '<main class="page summary"><section class="card center"><div class="done-tick">✓</div><h1>Session done</h1>' +
      '<p class="muted">' + s.sets + ' sets · ' + s.mins + ' min</p></section>' +
      '<section class="card"><div class="eyebrow">How do you feel right now?</div><div class="cirow">' + ['better', 'same', 'worse'].map(v => '<button class="cib ' + (s.feel === v ? 'on' : '') + '" data-act="feel" data-v="' + v + '">' + v.charAt(0).toUpperCase() + v.slice(1) + '</button>').join('') + '</div></section>' +
      backupNudge() +
      '<button class="btn big" data-act="nav" data-v="home">Done</button></main>';
  }
  function xpBar(L) {
    return '<div class="xp"><div class="row-between small"><span>Level ' + L.level + ' · ' + esc(L.title) + '</span><span class="num muted">' + L.into + ' / ' + L.span + ' XP</span></div>' +
      '<div class="bar"><i style="width:' + Math.round(L.into / L.span * 100) + '%"></i></div></div>';
  }
  const badgeHtml = (b, on) => '<div class="badge ' + (on ? 'on' : '') + '" title="' + esc(b.desc) + '"><span>' + b.icon + '</span><b>' + esc(b.name) + '</b><small>' + esc(b.desc) + '</small></div>';

  // ------------------------------------------------------------ PROGRESS
  function viewProgress() {
    const now = Date.now();
    const f = E.finished(state.sessions);
    if (!f.length) return '<section class="card center"><div class="eyebrow">Progress</div><h2>Nothing here yet</h2><p class="muted">Finish your first session and your charts, records and coaching notes will appear here.</p></section>';
    const st = E.stats(state, allPrograms(), now);
    const run = activeRun(), prog = run && getProgram(run.programId);
    const pr = prog ? E.runProgress(run, prog, f, now) : null;
    const cons = prog ? E.consistency(f, prog.days.length, now, run.startedAt) : null;
    let h = '<section class="card lvl"><div class="lvl-badge num">' + st.lvl.level + '</div><div class="lvl-txt"><div class="eyebrow">Level</div><h2>' + esc(st.lvl.title) + '</h2>' + xpBar(st.lvl) + '</div></section>';
    h += '<section class="stats4 card">' + stat(st.sessions, 'Sessions') + stat(st.prs, 'Bests') + stat((st.tonnage / 1000).toFixed(1) + 't', 'Lifted') + stat(st.streak + 'w', 'Streak', st.streak >= 2 ? 'go' : '') + '</section>';

    const ins = E.insights({ sessions: f, EX, now, progress: pr, run, consistency: cons });
    h += '<section class="card"><div class="eyebrow">Coach review</div>' + (ins.length ? ins.map(insightHtml).join('') : '<p class="muted">Nothing to flag. Keep doing what you are doing.</p>') + '</section>';
    h += symptomCard(f) + cardioCard(f);

    // lift chart
    const counts = {};
    f.forEach(s => s.exercises.forEach(e => { counts[e.exId] = (counts[e.exId] || 0) + 1; }));
    const lifts = Object.keys(counts).filter(id => EX[id] && !EX[id].cardio).sort((a, b) => counts[b] - counts[a] || exName(a).localeCompare(exName(b)));
    if (!lifts.length) return h + '<section class="card"><p class="muted">Log a strength exercise to see progress charts.</p></section>';
    if (!ui.chartEx || lifts.indexOf(ui.chartEx) < 0) ui.chartEx = lifts.find(id => EX[id].kind === 'c') || lifts[0];
    const ser = E.liftSeries(f, ui.chartEx, EX, state.settings.bodyweight);
    const pts = ser.points.map(p => ({ x: p.at, y: ser.metric === 'e1rm' ? p.e1rm : p.r, deload: p.deload, lbl: num(p.w) + '×' + p.r }));
    const first = pts[0], last = pts[pts.length - 1];
    const best = pts.reduce((m, p) => (p.y > m ? p.y : m), 0);
    const ch = first && first.y > 0 ? Math.round((last.y / first.y - 1) * 100) : 0;
    h += '<section class="card"><div class="eyebrow">Lift progress</div>' +
      '<select class="sel" data-act-change="chart-ex" aria-label="Choose lift">' + lifts.map(id => '<option value="' + id + '"' + (id === ui.chartEx ? ' selected' : '') + '>' + esc(exName(id)) + ' (' + counts[id] + ')</option>').join('') + '</select>' +
      '<div class="stats3">' + stat(num(last.y) + (ser.metric === 'e1rm' ? '' : ''), ser.metric === 'e1rm' ? 'Est. 1RM kg' : 'Best reps') + stat(num(best), 'All-time best') +
      stat((ch >= 0 ? '+' : '') + ch + '%', 'Since first', ch > 0 ? 'go' : ch < 0 ? 'warn' : '') + '</div>' +
      lineChart(pts, ser.metric === 'e1rm' ? 'kg' : '') +
      '<div class="muted small">' + (ser.metric === 'e1rm' ? 'Estimated 1RM (Epley) from your best set each session. It tracks strength even when weight and reps both change.' : 'Bodyweight lift: add your bodyweight under More to chart estimated strength.') + ' Hollow points are deload sessions.</div></section>';

    // weekly volume
    const ws = E.weeklySets(f, EX, now, 14);
    const maxV = Math.max(8, ...Object.values(ws));
    h += '<section class="card"><div class="eyebrow">Weekly sets per muscle</div><div class="muted small">Average of the last 2 weeks. When you are starting out, even a few sets a week build strength. The programs raise volume gradually.</div><div class="vol">' +
      Object.keys(MUSCLES).map(m => {
        const v = ws[m] || 0, pct = v / maxV * 100;
        const cls = 'ok';
        return '<div class="vol-row"><span>' + MUSCLES[m] + '</span><div class="vol-track"><i class="' + cls + '" style="width:' + pct + '%"></i></div><b class="num">' + num(v) + '</b></div>';
      }).join('') + '</div></section>';

    h += '<section class="card"><div class="eyebrow">Consistency · last 12 weeks</div>' + heatmap(f, now) + '</section>';

    const earned = E.earnedBadges(st);
    h += '<section class="card"><div class="eyebrow">Badges · ' + earned.length + '/' + E.badgeList().length + '</div><div class="badges">' + E.badgeList().map(b => badgeHtml(b, earned.indexOf(b.id) > -1)).join('') + '</div></section>';

    // history
    const hist = f.slice().reverse();
    h += '<section class="card"><div class="eyebrow">History</div>' + hist.slice(0, ui.histLimit).map(s => {
      let sets = 0, ton = 0; s.exercises.forEach(e => e.sets.forEach(x => { sets++; ton += x.w * x.r; }));
      const n = st.prsBySession[s.id] || 0;
      return '<button class="li hist" data-act="sess" data-id="' + esc(s.id) + '"><span><b>' + esc(s.dayName) + '</b>' + (s.deload ? ' <span class="chip warn">Deload</span>' : '') + '<br><small class="muted">' + fmtDate(s.finishedAt) + '</small></span>' +
        '<span class="num muted small">' + sets + ' sets · ' + (ton / 1000).toFixed(1) + 't' + (n ? ' · 🏆' + n : '') + '</span></button>';
    }).join('') + (hist.length > ui.histLimit ? '<button class="btn ghost" data-act="more-hist">Show more</button>' : '') + '</section>';
    return h;
  }

  function lineChart(pts, unit) {
    if (pts.length < 2) return '<div class="chart-empty muted">Log this lift twice to see a trend line.</div>';
    const W = 340, H = 170, L = 38, R = 12, T = 12, B = 24;
    const ys = pts.map(p => p.y);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const pad = Math.max((hi - lo) * 0.15, hi * 0.03, 1);
    lo = Math.max(0, lo - pad); hi = hi + pad;
    const X = i => L + (W - L - R) * (pts.length === 1 ? 0.5 : i / (pts.length - 1));
    const Y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    let g = '';
    for (let k = 0; k <= 3; k++) {
      const v = lo + (hi - lo) * k / 3, y = Y(v);
      g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" class="axis" text-anchor="end">' + Math.round(v) + '</text>';
    }
    let best = -Infinity;
    const path = pts.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join(' ');
    const dots = pts.map((p, i) => {
      const isPr = p.y > best + 1e-9 && i > 0; if (p.y > best) best = p.y;
      return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (isPr ? 4.5 : 3) + '" class="' + (p.deload ? 'dl' : isPr ? 'pr' : 'pt') + '"><title>' + fmtShort(p.x) + ': ' + p.lbl + '</title></circle>';
    }).join('');
    const lastP = pts[pts.length - 1];
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Trend chart">' + g +
      '<path d="' + path + '" class="line"/>' + dots +
      '<text x="' + L + '" y="' + (H - 6) + '" class="axis">' + fmtShort(pts[0].x) + '</text>' +
      '<text x="' + (W - R) + '" y="' + (H - 6) + '" class="axis" text-anchor="end">' + fmtShort(lastP.x) + '</text>' +
      '<text x="' + Math.min(X(pts.length - 1), W - R) + '" y="' + Math.max(Y(lastP.y) - 9, 10) + '" class="val" text-anchor="end">' + num(lastP.y) + (unit ? ' ' + unit : '') + '</text></svg>';
  }

  function heatmap(f, now) {
    const days = {};
    f.forEach(s => { const k = E.dayStart(s.finishedAt); days[k] = (days[k] || 0) + 1; });
    const ws = E.weekStart(now);
    const cols = 12, size = 22, gap = 4, L = 18;
    let g = '';
    ['M', '', 'W', '', 'F', '', 'S'].forEach((d, r) => { if (d) g += '<text x="0" y="' + (r * (size + gap) + 15) + '" class="axis">' + d + '</text>'; });
    for (let c = 0; c < cols; c++) {
      const start = new Date(ws); start.setDate(start.getDate() - (cols - 1 - c) * 7);
      for (let r = 0; r < 7; r++) {
        const d = new Date(start); d.setDate(d.getDate() + r);
        const k = d.getTime(), future = k > now;
        const n = days[k] || 0;
        g += '<rect x="' + (L + c * (size + gap)) + '" y="' + (r * (size + gap)) + '" width="' + size + '" height="' + size + '" rx="5" class="hm ' + (future ? 'fut' : n ? 'on' : '') + '"><title>' + fmtShort(k) + (n ? ': trained' : '') + '</title></rect>';
      }
    }
    const W = L + cols * (size + gap), H = 7 * (size + gap);
    return '<svg class="heat" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Training days over the last 12 weeks">' + g + '</svg>';
  }

  // ------------------------------------------------------------ PROGRAMS
  function viewPrograms() {
    return '<section class="card"><h2>Plan</h2><p class="muted">The rehab phases follow the weeks after surgery. The gym programs come after, once you\'re cleared.</p></section>' + programList();
  }

  function viewProgram() {
    const p = getProgram(ui.programId);
    if (!p) { ui.view = 'programs'; return viewPrograms(); }
    const run = activeRun(), active = run && run.programId === p.id;
    const needDate = p.calendar && !state.settings.surgeryDate;
    let h = '<button class="back" data-act="nav" data-v="programs">' + ICON.left + ' Plan</button>' +
      '<section class="card"><div class="eyebrow">' + esc(p.group || '') + '</div><h2>' + esc(p.name) + '</h2><div class="muted">' + esc(p.short || '') + '</div>' +
      '<p class="lead">' + esc(p.desc || '') + '</p>' +
      (p.restrictions ? '<div class="remember-in"><b>Remember</b><ul class="plain">' + p.restrictions.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
      (p.notes && p.notes.length ? '<ul class="notes">' + p.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul>' : '') +
      (needDate ? '<label class="fld">Surgery date (the rehab phases count weeks from this)<input type="date" id="set-surgery"></label>' : '') +
      (active ? '<div class="chip go" style="margin-top:12px">Current plan</div>' : '<button class="btn" data-act="start-run" data-id="' + p.id + '">Start ' + esc(p.name.split(':')[0]) + '</button>') + '</section>';
    p.days.forEach(d => {
      h += '<section class="card"><div class="eyebrow">' + (p.days.length > 1 ? 'Day ' + esc(d.id) : 'Each session') + ' · about ' + estMins(d) + ' min</div><h3>' + esc(d.name) + '</h3>' +
        d.slots.map(s => '<button class="li" data-act="info" data-ex="' + s.exId + '"><span>' + esc(exName(s.exId)) + '</span><span class="num muted small">' + fmtTarget(s) + '</span></button>').join('') + '</section>';
    });
    return h;
  }
  function viewBuilder() {
    const b = ui.builder;
    if (!b) { ui.view = 'programs'; return viewPrograms(); }
    let h = '<button class="back" data-act="cancel-builder">' + ICON.left + ' Cancel</button>' +
      '<section class="card"><div class="eyebrow">' + (b.editing ? 'Edit program' : 'New program') + '</div>' +
      '<label class="fld">Name<input data-b="name" value="' + esc(b.name) + '" maxlength="40"></label>' +
      '<label class="fld">Length<select data-b="weeks">' + [4, 5, 6, 7, 8, 10, 12].map(w => '<option' + (w === b.weeks ? ' selected' : '') + '>' + w + '</option>').join('') + '</select></label>' +
      '<label class="chk"><input type="checkbox" data-b="deload"' + (b.deloadFinal ? ' checked' : '') + '> Deload in the final week (recommended)</label>' +
      '<p class="muted small">Aim for each muscle to be trained at least twice a week, with about 10–20 hard sets per muscle per week, and one heavy compound first in each session.</p></section>';
    b.days.forEach((d, di) => {
      h += '<section class="card"><div class="row-between"><div class="eyebrow">Day ' + (di + 1) + '</div>' +
        (b.days.length > 1 ? '<button class="link danger" data-act="b-del-day" data-d="' + di + '" data-confirm="Remove day?">Remove day</button>' : '') + '</div>' +
        '<label class="fld">Day name<input data-b="dayname" data-d="' + di + '" value="' + esc(d.name) + '" maxlength="30"></label>';
      d.slots.forEach((s, si) => {
        h += '<div class="slot"><div class="row-between"><b>' + esc(exName(s.exId)) + '</b><span class="slot-btns">' +
          '<button class="icon-btn sm" data-act="b-move" data-d="' + di + '" data-s="' + si + '" data-dir="-1" aria-label="Move up"' + (si === 0 ? ' disabled' : '') + '>' + ICON.up + '</button>' +
          '<button class="icon-btn sm" data-act="b-move" data-d="' + di + '" data-s="' + si + '" data-dir="1" aria-label="Move down"' + (si === d.slots.length - 1 ? ' disabled' : '') + '>' + ICON.down + '</button>' +
          '<button class="icon-btn sm danger" data-act="b-del" data-d="' + di + '" data-s="' + si + '" aria-label="Remove">' + ICON.x + '</button></span></div>' +
          '<div class="slot-f">' + ['sets', 'low', 'high', 'rest'].map(k => '<label>' + { sets: 'Sets', low: 'Reps min', high: 'Reps max', rest: 'Rest s' }[k] +
            '<input inputmode="numeric" data-b="slot" data-d="' + di + '" data-s="' + si + '" data-k="' + k + '" value="' + s[k] + '"></label>').join('') + '</div></div>';
      });
      h += '<button class="btn ghost" data-act="pick" data-mode="builder" data-d="' + di + '">' + ICON.plus + ' Add exercise</button></section>';
    });
    if (b.days.length < 6) h += '<button class="btn ghost" data-act="b-add-day">' + ICON.plus + ' Add day</button>';
    h += '<button class="btn big" data-act="b-save">Save program</button>';
    return h;
  }
  function openBuilder(src, editing) {
    const p = src ? clone(src) : { name: 'My program', weeks: 6, deloadFinal: true, days: [{ id: 'A', name: 'Day A', slots: [] }] };
    ui.builder = { id: editing ? p.id : null, editing: !!editing, name: editing ? p.name : (src ? p.name + ' (copy)' : p.name), weeks: p.weeks, deloadFinal: p.deloadFinal !== false,
      days: p.days.map(d => ({ id: d.id, name: d.name, slots: d.slots.map(s => ({ exId: s.exId, sets: s.sets, low: s.low, high: s.high, rest: s.rest, ss: !!s.ss })) })) };
    setView('builder');
  }
  function saveBuilder() {
    const b = ui.builder;
    const name = (b.name || '').trim();
    if (!name) return toast('Give the program a name');
    if (!b.days.length || b.days.some(d => !d.slots.length)) return toast('Every day needs at least one exercise');
    for (const d of b.days) for (const s of d.slots) {
      const v = ['sets', 'low', 'high', 'rest'].map(k => parseInt(s[k], 10));
      if (v.some(x => !(x > 0)) || v[0] > 10 || v[1] > v[2] || v[2] > 100 || v[3] > 600) return toast('Check ' + exName(s.exId) + ': sets 1–10, reps min ≤ max');
      s.sets = v[0]; s.low = v[1]; s.high = v[2]; s.rest = v[3];
    }
    const prog = { id: b.id || 'custom-' + uid(), builtin: false, name, subtitle: 'Custom · ' + b.days.length + ' days', weeks: +b.weeks, deloadFinal: !!b.deloadFinal,
      desc: '', notes: [], days: b.days.map((d, i) => ({ id: String.fromCharCode(65 + i), name: (d.name || '').trim() || 'Day ' + String.fromCharCode(65 + i), focus: d.slots.slice(0, 3).map(s => exName(s.exId)).join(' · '), slots: d.slots })) };
    const i = state.customPrograms.findIndex(p => p.id === prog.id);
    if (i > -1) state.customPrograms[i] = prog; else state.customPrograms.push(prog);
    ui.builder = null;
    save(); toast('Program saved');
    setView('program', { programId: prog.id });
  }

  // ------------------------------------------------------------ MORE
  function viewMore() {
    const sd = state.settings.surgeryDate;
    const iso = sd ? new Date(sd).getFullYear() + '-' + String(new Date(sd).getMonth() + 1).padStart(2, '0') + '-' + String(new Date(sd).getDate()).padStart(2, '0') : '';
    let h = '<section class="card"><div class="eyebrow">Surgery</div><label class="fld">Surgery date<input type="date" id="set-surgery" value="' + iso + '"></label>' +
      '<p class="muted small">The rehab phases and their restrictions follow the weeks since this date.</p></section>';
    h += '<section class="card"><div class="eyebrow">Settings</div>' +
      '<label class="chk"><input type="checkbox" data-set="sound"' + (state.settings.sound ? ' checked' : '') + '> Sound and vibration when rest ends</label>' +
      '<label class="chk"><input type="checkbox" data-set="wakeLock"' + (state.settings.wakeLock ? ' checked' : '') + '> Keep screen on during sessions</label></section>';
    h += '<section class="card"><div class="eyebrow">Backup</div>' +
      '<p class="muted">Every check-in and set is saved on this phone, even though the app keeps things simple on screen. A backup file in Google Drive keeps it safe, and you can share it with a physio, or with Claude for a review.</p>' +
      '<div class="li"><span>Last backup</span><b>' + (state.lastBackupAt ? fmtDate(state.lastBackupAt) : 'Never') + '</b></div>' +
      '<button class="btn" data-act="share-backup">Back up / share</button>' +
      '<label class="btn ghost file">Restore from a backup file<input type="file" accept=".json,application/json" data-act-change="import"></label>' +
      '<button class="btn ghost" data-act="snaps">Restore an earlier version</button>' +
      (ui.snaps ? (ui.snaps.length ? ui.snaps.slice(0, 10).map(s => '<div class="li"><span>' + fmtDate(s.at) + '<br><small class="muted">' + s.sessions + ' sessions</small></span>' +
        '<button class="btn-sm ghost" data-act="snap-restore" data-id="' + s.id + '" data-confirm="Restore?">Restore</button></div>').join('') : '<p class="muted small">No earlier versions yet.</p>') : '') + '</section>';
    h += safetyCard(false);
    h += '<section class="card"><div class="li"><span>Version</span><b class="num">' + esc(VERSION) + '</b></div>' +
      '<button class="btn ghost danger" data-act="wipe" data-confirm="Tap again: erase everything on this phone">Erase all data</button></section>';
    return h;
  }
  const health = (label, ok, extra) => '<div class="li"><span>' + label + '</span><span>' + (extra || '') + '<b class="' + (ok ? 'ok' : ok === false ? 'bad' : 'muted') + '">' + (ok ? '✓' : ok === false ? '✕' : '…') + '</b></span></div>';

  // ------------------------------------------------------------ sheets
  function sheetHtml() {
    const s = ui.sheet;
    if (!s) return '';
    let body = '';
    if (s.type === 'info') body = infoSheet(s.exId);
    else if (s.type === 'pick') body = pickSheet();
    else if (s.type === 'sess') body = sessSheet(s.id);
    else if (s.type === 'checkin') body = checkinSheet();
    return '<div class="sheet-wrap"><div class="sheet-bg" data-act="close-sheet"></div><div class="sheet" role="dialog" aria-modal="true">' +
      '<button class="icon-btn sheet-x" data-act="close-sheet" aria-label="Close">' + ICON.x + '</button>' + body + '</div></div>';
  }

  function infoSheet(id) {
    const d = EX[id];
    if (!d) return '<p>Unknown exercise.</p>';
    const yt = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(d.name + (d.pattern === 'rehab' ? ' exercise physiotherapy' : ' exercise technique'));
    return '<div class="eyebrow">How to</div><h2>' + esc(d.name) + '</h2>' +
      (d.care ? '<div class="care">🛟 ' + esc(d.care) + '</div>' : '') +
      (d.standing ? '<div class="care">🧍 Standing: rise slowly. On dizzy days the app swaps in a seated version.</div>' : '') +
      '<ol class="steps">' + d.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
      '<h3>Tips</h3><ul class="cues">' + d.cues.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      '<h3>Avoid</h3><ul class="cues bad">' + d.mistakes.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
      '<a class="btn ghost" href="' + yt + '" target="_blank" rel="noopener">▶ Watch videos</a>';
  }
  function muscleMap(pri, sec) {
    const c = m => (pri.indexOf(m) > -1 ? 'm1' : sec.indexOf(m) > -1 ? 'm2' : 'm0');
    const front = (ox) =>
      '<circle cx="' + ox + '" cy="16" r="11" class="mb"/>' +
      '<ellipse cx="' + (ox - 22) + '" cy="44" rx="10" ry="8" class="' + c('shoulders') + '"/><ellipse cx="' + (ox + 22) + '" cy="44" rx="10" ry="8" class="' + c('shoulders') + '"/>' +
      '<rect x="' + (ox - 17) + '" y="38" width="16" height="22" rx="6" class="' + c('chest') + '"/><rect x="' + (ox + 1) + '" y="38" width="16" height="22" rx="6" class="' + c('chest') + '"/>' +
      '<ellipse cx="' + (ox - 29) + '" cy="68" rx="6" ry="13" class="' + c('biceps') + '"/><ellipse cx="' + (ox + 29) + '" cy="68" rx="6" ry="13" class="' + c('biceps') + '"/>' +
      '<ellipse cx="' + (ox - 32) + '" cy="96" rx="5" ry="12" class="mb"/><ellipse cx="' + (ox + 32) + '" cy="96" rx="5" ry="12" class="mb"/>' +
      '<rect x="' + (ox - 13) + '" y="62" width="26" height="36" rx="7" class="' + c('core') + '"/>' +
      '<ellipse cx="' + (ox - 10) + '" cy="130" rx="9" ry="24" class="' + c('quads') + '"/><ellipse cx="' + (ox + 10) + '" cy="130" rx="9" ry="24" class="' + c('quads') + '"/>' +
      '<ellipse cx="' + (ox - 10) + '" cy="176" rx="6" ry="16" class="mb"/><ellipse cx="' + (ox + 10) + '" cy="176" rx="6" ry="16" class="mb"/>';
    const back = (ox) =>
      '<circle cx="' + ox + '" cy="16" r="11" class="mb"/>' +
      '<ellipse cx="' + (ox - 22) + '" cy="44" rx="10" ry="8" class="' + c('shoulders') + '"/><ellipse cx="' + (ox + 22) + '" cy="44" rx="10" ry="8" class="' + c('shoulders') + '"/>' +
      '<path d="M' + (ox - 17) + ' 36 L' + (ox + 17) + ' 36 L' + (ox + 13) + ' 96 L' + (ox - 13) + ' 96 Z" class="' + c('back') + '"/>' +
      '<ellipse cx="' + (ox - 29) + '" cy="68" rx="6" ry="13" class="' + c('triceps') + '"/><ellipse cx="' + (ox + 29) + '" cy="68" rx="6" ry="13" class="' + c('triceps') + '"/>' +
      '<ellipse cx="' + (ox - 32) + '" cy="96" rx="5" ry="12" class="mb"/><ellipse cx="' + (ox + 32) + '" cy="96" rx="5" ry="12" class="mb"/>' +
      '<ellipse cx="' + (ox - 10) + '" cy="108" rx="10" ry="10" class="' + c('glutes') + '"/><ellipse cx="' + (ox + 10) + '" cy="108" rx="10" ry="10" class="' + c('glutes') + '"/>' +
      '<ellipse cx="' + (ox - 10) + '" cy="138" rx="8" ry="19" class="' + c('hamstrings') + '"/><ellipse cx="' + (ox + 10) + '" cy="138" rx="8" ry="19" class="' + c('hamstrings') + '"/>' +
      '<ellipse cx="' + (ox - 10) + '" cy="176" rx="6.5" ry="15" class="' + c('calves') + '"/><ellipse cx="' + (ox + 10) + '" cy="176" rx="6.5" ry="15" class="' + c('calves') + '"/>';
    return '<svg class="bodymap" viewBox="0 0 220 200" role="img" aria-label="Muscles worked">' + front(55) + back(165) +
      '<text x="55" y="199" class="axis" text-anchor="middle">Front</text><text x="165" y="199" class="axis" text-anchor="middle">Back</text></svg>';
  }

  function pickSheet() {
    const s = ui.sheet;
    const title = s.mode === 'swap' ? 'Swap exercise' : 'Add exercise';
    return '<div class="eyebrow">Exercise library · ' + EXERCISES.length + '</div><h2>' + title + '</h2>' +
      '<input id="pick-q" class="search" type="search" placeholder="Search exercises or muscles" value="' + esc(ui.pickQuery) + '" autocomplete="off">' +
      '<div id="pick-body">' + pickBody() + '</div>';
  }
  function pickBody() {
    const s = ui.sheet;
    const q = ui.pickQuery.trim().toLowerCase();
    const chips = '<div class="chips">' + ['all'].concat(Object.keys(MUSCLES)).map(m => '<button class="chipb ' + ((ui.pickMuscle || 'all') === m ? 'on' : '') + '" data-act="pick-m" data-m="' + m + '">' + (m === 'all' ? 'All' : MUSCLES[m]) + '</button>').join('') + '</div>';
    const match = d => (!q || d.name.toLowerCase().indexOf(q) > -1 || d.pri.concat(d.sec).some(m => MUSCLES[m].toLowerCase().indexOf(q) > -1) || (PATTERNS[d.pattern] || '').toLowerCase().indexOf(q) > -1) &&
      (!ui.pickMuscle || ui.pickMuscle === 'all' || d.pri.indexOf(ui.pickMuscle) > -1);
    const row = d => '<button class="li pick" data-act="pick-ex" data-ex="' + d.id + '"><span><b>' + esc(d.name) + '</b><br><small class="muted">' + d.pri.map(m => MUSCLES[m]).join(', ') + ' · ' + esc(d.equip) + '</small></span><span class="num muted small">' + d.low + '–' + d.high + '</span></button>';
    let html = chips;
    if (s.mode === 'swap' && state.active && state.active.exercises[state.active.cursor]) {
      const curId = state.active.exercises[state.active.cursor].exId, pat = EX[curId].pattern;
      const sim = EXERCISES.filter(d => d.pattern === pat && d.id !== curId && match(d));
      if (sim.length) html += '<div class="eyebrow pad">Same movement</div>' + sim.map(row).join('');
      html += '<div class="eyebrow pad">Everything</div>';
    }
    const list = EXERCISES.filter(match).slice().sort((a, b) => a.name.localeCompare(b.name));
    return html + (list.length ? list.map(row).join('') : '<p class="muted">No matches.</p>');
  }
  function onPick(exId) {
    const s = ui.sheet, d = EX[exId];
    if (s.mode === 'builder') {
      ui.builder.days[s.day].slots.push({ exId, sets: 3, low: d.low, high: d.high, rest: d.rest, ss: false });
      ui.sheet = null; ui.pickQuery = ''; render(); return;
    }
    const a = state.active;
    if (!a) { ui.sheet = null; return render(); }
    ui.undo = clone(a);
    if (s.mode === 'swap' && a.exercises[a.cursor]) {
      const old = a.exercises[a.cursor];
      const same = EX[old.exId].pattern === d.pattern;
      const remaining = Math.max(1, old.planned - old.sets.length);
      const ne = makeEx({ exId, sets: remaining, low: same ? old.low : d.low, high: same ? old.high : d.high, rest: same ? old.rest : d.rest }, false);
      if (a.deload) ne.target.reason = 'Deload week: same load, fewer sets. ' + ne.target.reason;
      if (old.sets.length) { old.planned = old.sets.length; a.exercises.splice(a.cursor + 1, 0, ne); a.cursor += 1; }
      else a.exercises[a.cursor] = ne;
      toast('Swapped to ' + d.name, 'Undo', 'undo');
    } else {
      const ne = makeEx({ exId, sets: a.deload ? 2 : 3, low: d.low, high: d.high, rest: d.rest }, false);
      const at = a.exercises.length ? a.cursor + 1 : 0;
      a.exercises.splice(at, 0, ne); a.cursor = at;
      toast('Added ' + d.name, 'Undo', 'undo');
    }
    ui.sheet = null; ui.pickQuery = ''; ui.editing = null;
    save(); render();
  }

  function sessSheet(id) {
    const s = state.sessions.find(x => x.id === id);
    if (!s) return '<p>Session not found.</p>';
    return '<div class="eyebrow">' + fmtDate(s.finishedAt) + '</div><h2>' + esc(s.dayName) + '</h2>' +
      s.exercises.map(e => '<div class="li"><span>' + esc(exName(e.exId)) + '</span><span class="num small">' + e.sets.map(x => fmtSet(EX[e.exId], x.w, x.r) + (x.pr ? '⭐' : '')).join('  ') + '</span></div>').join('') +
      '<button class="btn ghost danger" data-act="del-sess" data-id="' + esc(id) + '" data-confirm="Tap again to delete this session">Delete session</button>' +
      '<p class="muted small">A snapshot is taken before deleting, so you can restore it from More.</p>';
  }

  // ------------------------------------------------------------ backup
  function backupPayload() {
    return JSON.stringify({ app: APP_NAME, format: 3, version: VERSION, exported: new Date().toISOString(), state }, null, 1);
  }
  function backupName() {
    const d = new Date();
    return APP_NAME.toLowerCase() + '-backup-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
  }
  function markBackedUp() { state.lastBackupAt = Date.now(); save(); render(); }
  function download() {
    const blob = new Blob([backupPayload()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = backupName();
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    markBackedUp(); toast('Backup downloaded');
  }
  function shareBackup() {
    let file = null;
    try { file = new File([backupPayload()], backupName(), { type: 'application/json' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: APP_NAME + ' backup' })
        .then(() => { markBackedUp(); toast('Backup shared'); })
        .catch(err => { if (!err || err.name !== 'AbortError') download(); });
    } else download();
  }
  function importFile(file) {
    const fr = new FileReader();
    fr.onload = () => {
      let o;
      try { o = JSON.parse(fr.result); } catch (e) { return toast('That file is not a valid backup'); }
      let incoming = null;
      if (o && o.app && o.app !== APP_NAME) return toast('That backup is from ' + o.app + ', not ' + APP_NAME);
      if (o && o.state && E.validateState(o.state)) incoming = normalise(o.state);
      else if (o && E.validateState(o)) incoming = normalise(o);
      if (!incoming) return toast('That file is not a valid backup');
      const before = state.sessions.length;
      snap('before restore').then(() => {
        state = normalise(E.mergeState(state, incoming));
        if (!activeRun() && incoming.activeRunId && state.runs.find(r => r.id === incoming.activeRunId && !r.endedAt)) state.activeRunId = incoming.activeRunId;
        save().then(() => { render(); toast('Restored: ' + (state.sessions.length - before) + ' sessions added'); });
      });
    };
    fr.onerror = () => toast('Could not read that file');
    fr.readAsText(file);
  }

  // ------------------------------------------------------------ actions
  function act(name, ds, el) {
    const a = state.active;
    const cur = a && a.exercises[a.cursor];
    switch (name) {
      case 'nav': return setView(ds.v);
      case 'resume': return setView('workout');
      case 'minimise': return setView('home');
      case 'home-day': ui.homeDay = +ds.i; return render();
      case 'start-session':
        if (state.active) return setView('workout');
        ui.sheet = { type: 'checkin', dayIdx: +ds.i, ci: { energy: null, pain: null, dizzy: null, arm: null, after: null, flare: false, mode: null } };
        return render();
      case 'ci': {
        const ci = ui.sheet && ui.sheet.ci; if (!ci) return;
        const k = ds.k; let v = ds.v;
        if (k === 'energy' || k === 'pain') v = +v;
        if (k === 'flare') ci.flare = !ci.flare;
        else ci[k] = ci[k] === v ? null : v;
        if (k !== 'mode') ci.mode = null;
        return render();
      }
      case 'ci-start': { const sh = ui.sheet; ui.sheet = null; return startSession(sh.dayIdx, sh.ci); }
      case 'ci-rest': ui.sheet = null; render(); return toast('Rest days are part of the plan. See you next time 🌿');
      case 'feel': { const s = state.sessions.find(x => x.id === ui.summary.id); if (s) { s.feel = ds.v; ui.summary.feel = ds.v; save(); render(); } return; }
      case 'open-program': return setView('program', { programId: ds.id });
      case 'start-run': {
        const target = getProgram(ds.id);
        if (target && target.calendar && !state.settings.surgeryDate) { ui.programId = ds.id; ui.view = 'program'; render(); return toast('Add the surgery date first'); }
        const now = Date.now();
        const old = activeRun();
        if (old) old.endedAt = now;
        const run = { id: uid(), programId: ds.id, startedAt: now, endedAt: null };
        state.runs.push(run); state.activeRunId = run.id; ui.homeDay = null;
        save(); toast(getProgram(ds.id).name);
        return setView('home');
      }
      case 'end-run': { const r = activeRun(); if (r) r.endedAt = Date.now(); state.activeRunId = null; save(); return setView('home'); }
      case 'dup-program': return openBuilder(getProgram(ds.id), false);
      case 'edit-program': return openBuilder(getProgram(ds.id), true);
      case 'new-program': return openBuilder(null, false);
      case 'del-program': {
        snap('before deleting a program');
        state.customPrograms = state.customPrograms.filter(p => p.id !== ds.id);
        state.deleted.push(ds.id);
        const r = activeRun(); if (r && r.programId === ds.id) { r.endedAt = Date.now(); state.activeRunId = null; }
        save(); toast('Program deleted'); return setView('programs');
      }
      case 'cancel-builder': ui.builder = null; return setView('programs');
      case 'b-add-day': { const n = ui.builder.days.length; ui.builder.days.push({ id: String.fromCharCode(65 + n), name: 'Day ' + String.fromCharCode(65 + n), slots: [] }); return render(); }
      case 'b-del-day': ui.builder.days.splice(+ds.d, 1); return render();
      case 'b-del': ui.builder.days[+ds.d].slots.splice(+ds.s, 1); return render();
      case 'b-move': {
        const sl = ui.builder.days[+ds.d].slots, i = +ds.s, j = i + (+ds.dir);
        if (j >= 0 && j < sl.length) { const t = sl[i]; sl[i] = sl[j]; sl[j] = t; }
        return render();
      }
      case 'b-save': return saveBuilder();
      case 'pick': ui.sheet = { type: 'pick', mode: ds.mode, day: +ds.d || 0 }; ui.pickQuery = ''; ui.pickMuscle = null; return render();
      case 'pick-m': ui.pickMuscle = ds.m; { const b = document.getElementById('pick-body'); if (b) b.innerHTML = pickBody(); } return;
      case 'pick-ex': return onPick(ds.ex);
      case 'info': ui.sheet = { type: 'info', exId: ds.ex }; return render();
      case 'close-sheet': ui.sheet = null; return render();
      case 'sess': ui.sheet = { type: 'sess', id: ds.id }; return render();
      case 'more-hist': ui.histLimit += 20; return render();
      case 'del-sess':
        return snap('before deleting a session').then(() => {
          state.sessions = state.sessions.filter(s => s.id !== ds.id);
          state.deleted.push(ds.id);
          ui.sheet = null; save({ allowShrink: true }); render(); toast('Session deleted');
        });
      // workout
      case 'goto': if (a) { a.cursor = Math.max(0, Math.min(a.exercises.length - 1, +ds.i)); ui.editing = null; save(); render(); } return;
      case 'prev': if (a && a.cursor > 0) { a.cursor--; ui.editing = null; save(); render(); } return;
      case 'next': if (a && a.cursor < a.exercises.length - 1) { a.cursor++; ui.editing = null; save(); render(); } return;
      case 'step': {
        if (!cur) return;
        const v = editorVals(a, cur), f = ds.f, dir = +ds.d;
        if (f === 'w') { let x = parseFloat(String(v.w).replace(',', '.')); if (isNaN(x)) x = (cur.target && cur.target.weight) || 0; v.w = num(Math.max(0, x + dir * cur.inc)); }
        else { let x = parseInt(v.r, 10); if (isNaN(x)) x = cur.low; v.r = String(Math.max(1, x + dir)); }
        const inp = document.getElementById('in-' + f); if (inp) inp.value = v[f];
        return saveSoon();
      }
      case 'rir': {
        if (!cur) return;
        const v = editorVals(a, cur); v.rir = v.rir === +ds.v ? null : +ds.v;
        document.querySelectorAll('.rir-b').forEach(b => b.classList.toggle('on', +b.dataset.v === v.rir));
        return saveSoon();
      }
      case 'log': return logSet();
      case 'edit-set': if (cur && cur.sets[+ds.i]) { ui.editing = +ds.i; const s = cur.sets[+ds.i]; ui.editVals = { w: num(s.w), r: String(s.r), rir: s.rir }; render(); } return;
      case 'cancel-edit': ui.editing = null; ui.editVals = null; return render();
      case 'del-set': {
        if (!cur) return;
        ui.undo = clone(a);
        const i = +ds.i;
        if (i < cur.sets.length) cur.sets.splice(i, 1);
        cur.planned = Math.max(cur.sets.length, cur.planned - 1);
        ui.editing = null; ui.editVals = null;
        save(); render(); return toast('Set removed', 'Undo', 'undo');
      }
      case 'add-set': if (cur) { cur.planned++; save(); render(); } return;
      case 'skip-ex': {
        if (!cur) return;
        ui.undo = clone(a);
        cur.planned = cur.sets.length;
        const ni = nextIncomplete(a, a.cursor);
        if (ni > -1) a.cursor = ni;
        ui.editing = null; save(); render(); return toast('Skipped', 'Undo', 'undo');
      }
      case 'del-ex': {
        if (!cur) return;
        ui.undo = clone(a);
        a.exercises.splice(a.cursor, 1);
        a.cursor = Math.min(a.cursor, Math.max(0, a.exercises.length - 1));
        ui.editing = null; save(); render(); return toast('Exercise removed', 'Undo', 'undo');
      }
      case 'undo': if (ui.undo && state.active) { state.active = ui.undo; ui.undo = null; save(); render(); } return;
      case 'rest-add': if (a && a.rest) { a.rest.endsAt += (+ds.s) * 1000; a.rest.total = Math.max(1, a.rest.total + (+ds.s)); a.rest.done = false; save(); tick(); } return;
      case 'rest-skip': if (a) { a.rest = null; save(); render(); } return;
      case 'finish': return finishSession();
      case 'discard': state.deleted.push(a.id); state.active = null; ui.editing = null; save(); toast('Workout discarded'); return setView('home');
      // more
      case 'export': return download();
      case 'share-backup': return shareBackup();
      case 'persist': return Store.requestPersist().then(p => { render(); toast(p ? 'Storage protected' : 'Chrome declined. Install the app to the home screen and try again'); });
      case 'snaps': return Store.listSnapshots().then(l => { ui.snaps = l; render(); });
      case 'snap-restore':
        return Store.getSnapshot(+ds.id).then(d => {
          if (!d) return toast('Snapshot unreadable');
          return snap('before restoring a snapshot').then(() => { state = normalise(d); save({ allowShrink: true, replace: true }); ui.snaps = null; render(); toast('Snapshot restored'); });
        });
      case 'wipe':
        return snap('before erase').then(() => { state = defaultState(); save({ allowShrink: true, replace: true }); setView('home'); toast('All data erased. A snapshot was kept'); });
    }
  }

  // ------------------------------------------------------------ events
  app.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (!el || !app.contains(el) || el.disabled) return;
    if (el.dataset.confirm && el.dataset.armed !== '1') {
      el.dataset.armed = '1'; el.dataset.orig = el.innerHTML; el.textContent = el.dataset.confirm; el.classList.add('armed');
      setTimeout(() => { if (el.isConnected && el.dataset.armed === '1') { el.dataset.armed = ''; el.innerHTML = el.dataset.orig; el.classList.remove('armed'); } }, 4000);
      return;
    }
    act(el.dataset.act, el.dataset, el);
  });
  app.addEventListener('input', ev => {
    const t = ev.target;
    if (t.id === 'in-w' || t.id === 'in-r') {
      const a = state.active, cur = a && a.exercises[a.cursor];
      if (!cur) return;
      editorVals(a, cur)[t.id === 'in-w' ? 'w' : 'r'] = t.value;
      Store.flushSync(state); saveSoon();
    } else if (t.id === 'pick-q') {
      ui.pickQuery = t.value;
      const b = document.getElementById('pick-body'); if (b) b.innerHTML = pickBody();
    } else if (t.dataset.b && ui.builder) {
      const b = ui.builder;
      if (t.dataset.b === 'name') b.name = t.value;
      else if (t.dataset.b === 'dayname') b.days[+t.dataset.d].name = t.value;
      else if (t.dataset.b === 'slot') b.days[+t.dataset.d].slots[+t.dataset.s][t.dataset.k] = t.value;
    } else if (t.id === 'set-bw') {
      const v = parseFloat(t.value.replace(',', '.'));
      state.settings.bodyweight = v > 20 && v < 400 ? E.round2(v) : null; saveSoon();
    }
  });
  app.addEventListener('change', ev => {
    const t = ev.target;
    if (t.dataset.actChange === 'chart-ex') { ui.chartEx = t.value; render(); }
    else if (t.dataset.actChange === 'import' && t.files && t.files[0]) importFile(t.files[0]);
    else if (t.dataset.b === 'weeks' && ui.builder) ui.builder.weeks = +t.value;
    else if (t.dataset.b === 'deload' && ui.builder) ui.builder.deloadFinal = t.checked;
    else if (t.dataset.set) { state.settings[t.dataset.set] = t.checked; save(); }
    else if (t.id === 'set-surgery') {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t.value);
      state.settings.surgeryDate = m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : null;
      save(); render(); toast(m ? 'Surgery date saved' : 'Surgery date cleared');
    }
  });
  // Enter on the weight/reps keyboard logs the set
  app.addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && (ev.target.id === 'in-w' || ev.target.id === 'in-r')) { ev.preventDefault(); logSet(); }
  });

  // ------------------------------------------------------------ timer, sound, wake lock
  let actx = null;
  function chime() {
    if (!state.settings.sound) return;
    try { if (navigator.vibrate) navigator.vibrate([150, 80, 150]); } catch (e) { /* ignore */ }
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.2].forEach(off => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.frequency.value = 880; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, actx.currentTime + off);
        g.gain.exponentialRampToValueAtTime(0.25, actx.currentTime + off + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + off + 0.18);
        o.connect(g); g.connect(actx.destination); o.start(actx.currentTime + off); o.stop(actx.currentTime + off + 0.2);
      });
    } catch (e) { /* audio unavailable */ }
  }
  function tick() {
    if (!loaded || !state.active) return;
    const a = state.active;
    const el = document.getElementById('elapsed'); if (el) el.textContent = elapsed(a);
    const r = a.rest; if (!r) return;
    const rem = (r.endsAt - Date.now()) / 1000;
    if (rem <= 0 && !r.done) { r.done = true; chime(); save(); }
    const t = document.getElementById('rest-time'), bar = document.getElementById('rest-bar'), box = document.getElementById('rest');
    if (t) t.textContent = rem > 0 ? mmss(rem) : 'Go';
    if (bar) bar.style.width = Math.max(0, Math.min(100, rem / r.total * 100)) + '%';
    if (box) box.classList.toggle('done', rem <= 0);
  }
  setInterval(tick, 500);

  let wl = null;
  function wakeOn() {
    if (!state.settings.wakeLock || wl || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then(l => { wl = l; l.addEventListener('release', () => { wl = null; }); }).catch(() => {});
  }
  function wakeOff() { if (wl) { wl.release().catch(() => {}); wl = null; } }

  const flush = () => { if (loaded) { syncRemote(); Store.flushSync(state); } };
  window.addEventListener('pagehide', flush);
  window.addEventListener('beforeunload', flush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else if (loaded) {
      if (syncRemote()) { if (!state.active && ui.view === 'workout') ui.view = 'home'; render(); }
      if (ui.view === 'workout' && state.active) wakeOn();
      tick();
    }
  });
  // Another copy of the app (another tab or window) saved: pull its changes in straight away.
  window.addEventListener('storage', ev => {
    if (ev.key !== Store.KEY || !loaded) return;
    if (syncRemote()) {
      if (!state.active && ui.view === 'workout') ui.view = 'home';
      const typing = document.activeElement && /^(in-w|in-r|pick-q|set-bw)$/.test(document.activeElement.id);
      if (!typing && ui.view !== 'builder') render();
    }
  });

  // ------------------------------------------------------------ boot
  Store.load().then(res => {
    state = res.state ? normalise(res.state) : defaultState();
    loaded = true;
    if (state.active) ui.view = 'workout';
    const today = E.dayStart(Date.now());
    if (state.sessions.length && state.lastSnapDay !== today) { state.lastSnapDay = today; snap('daily'); save(); }
    render();
    if (res.recovered) toast('Recovered your data from a snapshot');
    Store.requestPersist();
  }).catch(err => {
    // Never write an empty state over storage we failed to read.
    app.innerHTML = '<main class="page"><section class="card"><h2>Could not open storage</h2><p class="muted">' + esc(String(err)) + '</p><p>Your data has not been touched. Close the app fully and reopen it.</p></section></main>';
  });

  window.__app = { get state() { return state; }, ui, act, render, get loaded() { return loaded; } };
})();
