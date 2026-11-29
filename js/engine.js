/* Engine: pure functions only (no DOM, no storage). Unit-tested in tests/. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  // Tunables. Block II uses the defaults; other apps (e.g. Pace) call Engine.configure().
  const config = {
    calibrateRir: 2,        // reps in reserve aimed for on a first/recalibrated set
    doubleJump: true,       // allow a 2x load jump when a session was very easy
    stallDeload: 3,         // sessions without progress before a 10% deload
    perWeek: 3,             // planned sessions per week (streaks, badges)
    volumeInsights: true,   // weekly sets-per-muscle coaching
    failureRir: 0,          // sets at or below this RIR count as 'to failure'
    failureWarn: 0.4,       // share of such sets that triggers a warning
    easyWarn: 0.5,          // share of 3+ RIR sets that triggers 'too easy' (null = off)
    gapWarn: 4,             // days since last session before a nudge
    symptoms: false,        // symptom check-in insights
    badges: null,           // custom badge list
    titles: null            // custom level titles
  };
  function configure(o) { Object.assign(config, o || {}); }

  // ------------------------------------------------------------ maths
  const round2 = v => Math.round(v * 100) / 100;
  const roundTo = (v, step) => round2(Math.round(v / (step || 1)) * (step || 1));
  const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  // Epley estimate, capped at 12 reps where it stays reasonable.
  const e1rm = (w, r) => (w > 0 && r > 0 ? w * (1 + Math.min(r, 12) / 30) : 0);
  // Comparable "best set" score: e1RM plus a tiny reps tiebreak, so 0 kg
  // bodyweight sets still register progress when reps go up.
  const score = (w, r) => e1rm(w, r) + (r > 0 ? r * 0.001 : 0);

  function validSets(sets) {
    return (sets || []).filter(s => s && typeof s.w === 'number' && isFinite(s.w) && s.w >= 0 &&
      typeof s.r === 'number' && isFinite(s.r) && s.r > 0);
  }

  function summarise(sets) {
    const v = validSets(sets);
    if (!v.length) return null;
    const top = Math.max(...v.map(s => s.w));
    const reps = v.filter(s => s.w === top).map(s => s.r);
    const rirs = v.map(s => s.rir).filter(r => typeof r === 'number');
    return {
      weight: top, best: Math.max(...reps), worst: Math.min(...reps), avg: mean(reps),
      rir: mean(rirs), bestScore: Math.max(...v.map(s => score(s.w, s.r))),
      bestE1rm: Math.max(...v.map(s => e1rm(s.w, s.r))), n: v.length
    };
  }

  // ------------------------------------------------------------ progression
  // slot: {low, high, inc}. last: {sets, low, high} | null.
  // Rules, in order:
  //  calibrate   no usable history
  //  recalibrate rep range changed since last time: load estimated from e1RM at ~2 RIR
  //  deload      best set fell 2+ reps under the range floor
  //  load-up     top set hit the ceiling and the session average held above mid-range
  //  deload      three sessions without beating the previous best
  //  repeat      no set reached the range floor
  //  add-reps    otherwise: same load, one more rep on the first set
  function suggestTarget(slot, last, stalls) {
    stalls = stalls || 0;
    const inc = slot.inc || 2.5;
    const s = last ? summarise(last.sets) : null;
    if (!s) {
      return { weight: null, reps: slot.low, action: 'calibrate',
        reason: 'First time on this lift. Choose a load you would stop at ' + slot.low + ' reps with about ' + config.calibrateRir + ' left in the tank.' };
    }
    const changed = last.low != null && last.high != null && (last.low !== slot.low || last.high !== slot.high);
    if (changed) {
      if (s.bestE1rm > 0) {
        const w = Math.max(0, roundTo(s.bestE1rm / (1 + Math.min(slot.low + config.calibrateRir, 12) / 30), inc));
        return { weight: w, reps: slot.low, action: 'recalibrate',
          reason: 'New rep range (' + slot.low + '–' + slot.high + '). Load estimated from your best recent set so you finish with about ' + config.calibrateRir + ' reps in reserve.' };
      }
      return { weight: s.weight, reps: slot.low, action: 'recalibrate',
        reason: 'New rep range (' + slot.low + '–' + slot.high + '). Same load; aim for ' + slot.low + '.' };
    }
    const mid = (slot.low + slot.high) / 2;
    const deloadTo = () => {
      if (!(s.weight > 0)) return 0;
      let d = roundTo(s.weight * 0.9, inc);
      if (d >= s.weight) d = round2(s.weight - inc);
      return Math.max(0, d);
    };

    if (s.best <= slot.low - 2) {
      return { weight: deloadTo(), reps: slot.low, action: 'deload',
        reason: s.weight > 0
          ? 'Last time fell well short of ' + slot.low + ' reps. Drop about 10% and rebuild from a load you own.'
          : 'Last time fell well short of ' + slot.low + ' reps. Reset and aim for ' + slot.low + ' clean reps.' };
    }
    if (s.best >= slot.high && s.avg >= mid) {
      const mult = config.doubleJump && s.rir !== null && s.rir >= 3 ? 2 : 1;
      return { weight: round2(s.weight + inc * mult), reps: slot.low, action: 'load-up',
        reason: mult === 2
          ? 'You hit ' + slot.high + ' with 3+ reps still in reserve. That was too easy, so jump ' + round2(inc * 2) + ' kg.'
          : 'Top set reached ' + slot.high + ' and the rest held up. Add ' + inc + ' kg and reset to ' + slot.low + ' reps.' };
    }
    if (stalls >= config.stallDeload) {
      return { weight: deloadTo(), reps: slot.low, action: 'deload',
        reason: 'Several sessions without beating your previous best. Take about 10% off and build back up. Accumulated fatigue is hiding strength you already have.' };
    }
    if (s.best < slot.low) {
      return { weight: s.weight, reps: slot.low, action: 'repeat',
        reason: 'No set reached ' + slot.low + ' reps. Same load again: one session is not a trend.' };
    }
    const goal = Math.min(s.best + 1, slot.high);
    return { weight: s.weight, reps: goal, action: 'add-reps',
      reason: 'Same load. Get ' + goal + ' on your first set and hold as close as you can after. Reps first, then weight.' };
  }

  function isStall(prev, now) {
    const p = summarise(prev), n = summarise(now);
    if (!p || !n) return false;
    return n.bestScore <= p.bestScore + 1e-9;
  }

  // Changing the load or the range resets the counter: the dip that follows is expected.
  function nextStallCount(action, stalled, current) {
    if (['deload', 'calibrate', 'recalibrate', 'load-up'].indexOf(action) > -1) return 0;
    return stalled ? (current || 0) + 1 : 0;
  }

  // Strength exercises only (cardio is logged as level x minutes and isn't a lift).
  const liftEx = sess => (sess.exercises || []).filter(e => !e.cardio);

  function finished(sessions) {
    return (sessions || []).filter(s => s && s.finishedAt).slice().sort((a, b) => a.finishedAt - b.finishedAt);
  }

  // Every past appearance of an exercise, oldest first.
  function exposures(sessions, exId) {
    const out = [];
    finished(sessions).forEach(sess => {
      const exs = (sess.exercises || []).filter(e => e.exId === exId);
      if (!exs.length) return;
      const sets = [].concat(...exs.map(e => validSets(e.sets)));
      if (!sets.length) return;
      out.push({ sets, low: exs[0].low, high: exs[0].high, inc: exs[0].inc, deload: !!sess.deload, at: sess.finishedAt, sessionId: sess.id });
    });
    return out;
  }

  function stallsFrom(exps) {
    let stalls = 0;
    for (let i = 1; i < exps.length; i++) {
      const slot = { low: exps[i].low, high: exps[i].high, inc: exps[i].inc || 2.5 };
      const act = suggestTarget(slot, exps[i - 1], stalls).action;
      stalls = nextStallCount(act, isStall(exps[i - 1].sets, exps[i].sets), stalls);
    }
    return stalls;
  }

  // Deload sessions are excluded: they are lighter on purpose.
  function targetFor(sessions, exId, slot) {
    const exps = exposures(sessions, exId).filter(e => !e.deload);
    const last = exps.length ? exps[exps.length - 1] : null;
    const stalls = stallsFrom(exps);
    const t = suggestTarget(slot, last, stalls);
    t.stalls = stalls;
    t.last = last ? { sets: last.sets, at: last.at } : null;
    return t;
  }

  // ------------------------------------------------------------ time
  function dayStart(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function weekStart(ts) {
    const d = new Date(dayStart(ts));
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
    return d.getTime();
  }
  const prevWeek = ws => weekStart(ws - 3 * DAY);

  function daysSince(sessions, now) {
    const f = finished(sessions);
    if (!f.length) return null;
    return Math.round((dayStart(now) - dayStart(f[f.length - 1].finishedAt)) / DAY);
  }

  function sessionsInWeek(sessions, ws) {
    const we = weekStart(ws + 8 * DAY);
    return finished(sessions).filter(s => s.finishedAt >= ws && s.finishedAt < we).length;
  }

  // Share of planned sessions done over the last 4 weeks (or since the program started).
  function consistency(sessions, perWeek, now, since) {
    const start = Math.max(now - 28 * DAY, since || 0);
    const count = finished(sessions).filter(s => s.finishedAt >= start && s.finishedAt <= now).length;
    if (now - start < 2 * DAY && count === 0) return null;
    const days = Math.max(7, (now - start) / DAY);
    return Math.min(1, count / (perWeek * days / 7));
  }

  // Consecutive weeks hitting the weekly target. The current week counts only once it's met.
  function weekStreak(sessions, perWeek, now) {
    let ws = weekStart(now), streak = 0;
    if (sessionsInWeek(sessions, ws) >= perWeek) streak = 1;
    ws = prevWeek(ws);
    for (let i = 0; i < 520; i++) {
      if (sessionsInWeek(sessions, ws) >= perWeek) { streak++; ws = prevWeek(ws); } else break;
    }
    return streak;
  }

  function bestWeekStreak(sessions, perWeek, now) {
    const f = finished(sessions);
    if (!f.length) return 0;
    let ws = weekStart(f[0].finishedAt), end = weekStart(now), best = 0, cur = 0;
    for (let i = 0; i < 520 && ws <= end; i++) {
      if (sessionsInWeek(f, ws) >= perWeek) { cur++; best = Math.max(best, cur); } else if (ws !== end) cur = 0;
      ws = weekStart(ws + 8 * DAY);
    }
    return best;
  }

  // Calendar programs (post-surgery rehab) advance with time since an anchor date (the surgery),
  // because healing restrictions are time-based, not session-based.
  function calendarProgress(run, program, sessions, now) {
    const anchor = dayStart(run.anchor || run.startedAt);
    // Round, not floor: a day that crosses a daylight-saving change is 23 or 25 hours long.
    const since = Math.round((dayStart(now) - anchor) / DAY);
    const weekSince = Math.floor(since / 7) + 1;
    const span = program.toWeek - program.fromWeek + 1;
    const phaseStart = anchor + (program.fromWeek - 1) * 7 * DAY;
    const pct = Math.max(0, Math.min(1, (dayStart(now) - phaseStart) / (span * 7 * DAY)));
    const done = finished(sessions).filter(s => s.runId === run.id).length;
    const perWeek = program.perWeek || program.days.length;
    return { calendar: true, weekSince, daysSince: since, week: Math.max(1, Math.min(span, weekSince - program.fromWeek + 1)), weeks: span,
      done, total: span * perWeek, complete: weekSince > program.toWeek, early: weekSince < program.fromWeek, pct, deload: false,
      nextDayIdx: 0, perWeek, thisWeek: sessionsInWeek(sessions, weekStart(now)) };
  }

  function runProgress(run, program, sessions, now) {
    if (program.calendar) return calendarProgress(run, program, sessions, now);
    const days = program.days.length;
    const total = program.weeks * (program.perWeek || days);
    const rs = finished(sessions).filter(s => s.runId === run.id);
    const done = rs.length;
    const complete = done >= total;
    const week = Math.min(program.weeks, Math.floor(done / (program.perWeek || days)) + 1);
    let nextDayIdx = 0;
    if (rs.length) {
      const li = program.days.findIndex(d => d.id === rs[rs.length - 1].dayId);
      nextDayIdx = li > -1 ? (li + 1) % days : done % days;
    }
    return {
      done, total, week, weeks: program.weeks, complete, pct: Math.min(1, done / total),
      deload: !!program.deloadFinal && !complete && week === program.weeks,
      nextDayIdx, perWeek: program.perWeek || days, thisWeek: sessionsInWeek(sessions, weekStart(now))
    };
  }

  // ------------------------------------------------------------ volume
  // Weekly hard sets per muscle: primary = 1, secondary = 0.5.
  function weeklySets(sessions, EX, now, days) {
    days = days || 7;
    const cut = now - days * DAY;
    const out = {};
    finished(sessions).filter(s => s.finishedAt > cut).forEach(sess => {
      liftEx(sess).forEach(e => {
        const d = EX[e.exId]; if (!d) return;
        const n = validSets(e.sets).length;
        d.pri.forEach(m => { out[m] = (out[m] || 0) + n; });
        d.sec.forEach(m => { out[m] = (out[m] || 0) + n / 2; });
      });
    });
    Object.keys(out).forEach(k => { out[k] = round2(out[k] * 7 / days); });
    return out;
  }

  function tonnage(sessions) {
    let t = 0;
    finished(sessions).forEach(s => liftEx(s).forEach(e => validSets(e.sets).forEach(x => { t += x.w * x.r; })));
    return Math.round(t);
  }

  // ------------------------------------------------------------ progress series & PRs
  function liftSeries(sessions, exId, EX, bw) {
    const d = EX[exId] || {};
    const pts = exposures(sessions, exId).map(x => {
      let best = null;
      x.sets.forEach(s => {
        const w = d.added && bw > 0 ? s.w + bw : s.w;
        const v = e1rm(w, s.r);
        if (!best || v > best.v || (v === best.v && s.r > best.r)) best = { v, w: s.w, r: s.r };
      });
      return { at: x.at, e1rm: round2(best.v), w: best.w, r: best.r, deload: x.deload };
    });
    const metric = pts.some(p => p.e1rm > 0) ? 'e1rm' : 'reps';
    return { metric, points: pts };
  }

  // A PR is a set that beats every previous set of that exercise. The first
  // session on an exercise sets the baseline and doesn't count.
  function prList(sessions) {
    const best = {}, firstSession = {}, out = [];
    finished(sessions).forEach(sess => {
      liftEx(sess).forEach(e => {
        validSets(e.sets).forEach(s => {
          const sc = score(s.w, s.r);
          if (!(e.exId in best)) { best[e.exId] = sc; firstSession[e.exId] = sess.id; return; }
          if (sc > best[e.exId] + 1e-9) {
            best[e.exId] = sc;
            if (firstSession[e.exId] !== sess.id) out.push({ exId: e.exId, sessionId: sess.id, at: sess.finishedAt, w: s.w, r: s.r, e1rm: round2(e1rm(s.w, s.r)) });
          }
        });
      });
    });
    return out;
  }

  function bestScoreBefore(sessions, exId) {
    let b = 0;
    finished(sessions).forEach(sess => (sess.exercises || []).forEach(e => {
      if (e.exId === exId) validSets(e.sets).forEach(s => { b = Math.max(b, score(s.w, s.r)); });
    }));
    return b;
  }

  // ------------------------------------------------------------ gamification
  const TITLES = ['Rookie', 'Novice', 'Apprentice', 'Lifter', 'Grinder', 'Iron', 'Steel', 'Titanium', 'Machine', 'Beast', 'Titan', 'Legend'];
  const levelFloor = L => 100 * L * (L - 1);
  function level(xp) {
    const L = Math.max(1, Math.floor((1 + Math.sqrt(1 + xp / 25)) / 2));
    const lo = levelFloor(L), hi = levelFloor(L + 1);
    return { level: L, title: (config.titles || TITLES)[Math.min(L - 1, (config.titles || TITLES).length - 1)], xp, into: xp - lo, span: hi - lo, next: hi };
  }

  function stats(state, programs, now) {
    const sessions = finished(state.sessions);
    const prs = prList(sessions);
    const byId = {};
    (programs || []).forEach(p => { byId[p.id] = p; });
    let runsComplete = 0;
    (state.runs || []).forEach(r => {
      const p = byId[r.programId]; if (!p) return;
      if (!p.calendar && sessions.filter(s => s.runId === r.id).length >= p.weeks * (p.perWeek || p.days.length)) runsComplete++;
    });
    let sets = 0, maxE1rm = 0;
    sessions.forEach(s => (s.exercises || []).forEach(e => validSets(e.sets).forEach(x => { sets++; if (!e.cardio) maxE1rm = Math.max(maxE1rm, e1rm(x.w, x.r)); })));
    const prsBySession = {};
    prs.forEach(p => { prsBySession[p.sessionId] = (prsBySession[p.sessionId] || 0) + 1; });
    const xp = sessions.length * 50 + sets * 10 + prs.length * 25 + runsComplete * 150;
    const perWeek = config.perWeek;
    const light = sessions.filter(s => s.mode && s.mode !== 'full').length;
    const checkins = sessions.filter(s => s.checkin).length;
    return {
      sessions: sessions.length, sets, prs: prs.length, prsBySession, tonnage: tonnage(sessions),
      runsComplete, maxE1rm: round2(maxE1rm), deloadSessions: sessions.filter(s => s.deload).length,
      streak: weekStreak(sessions, perWeek, now), bestStreak: bestWeekStreak(sessions, perWeek, now), light, checkins,
      xp, lvl: level(xp)
    };
  }

  const BADGES = [
    { id: 'first', icon: '🏁', name: 'First Rep', desc: 'Finish your first session', test: s => s.sessions >= 1 },
    { id: 's10', icon: '📅', name: 'Regular', desc: 'Finish 10 sessions', test: s => s.sessions >= 10 },
    { id: 's25', icon: '🔁', name: 'Committed', desc: 'Finish 25 sessions', test: s => s.sessions >= 25 },
    { id: 's50', icon: '⚙️', name: 'Iron Habit', desc: 'Finish 50 sessions', test: s => s.sessions >= 50 },
    { id: 's100', icon: '💯', name: 'Centurion', desc: 'Finish 100 sessions', test: s => s.sessions >= 100 },
    { id: 'pr1', icon: '🏆', name: 'PR Hunter', desc: 'Set your first personal record', test: s => s.prs >= 1 },
    { id: 'pr10', icon: '🥇', name: 'Record Breaker', desc: 'Set 10 personal records', test: s => s.prs >= 10 },
    { id: 'pr25', icon: '🚀', name: 'Unstoppable', desc: 'Set 25 personal records', test: s => s.prs >= 25 },
    { id: 'st4', icon: '🔥', name: 'Month Strong', desc: 'Hit 3 sessions a week, 4 weeks running', test: s => s.bestStreak >= 4 },
    { id: 'st8', icon: '☄️', name: 'Two Months Deep', desc: 'Hit 3 sessions a week, 8 weeks running', test: s => s.bestStreak >= 8 },
    { id: 't10', icon: '🧱', name: '10 Tonnes', desc: 'Lift 10,000 kg in total', test: s => s.tonnage >= 10000 },
    { id: 't100', icon: '🏗️', name: '100 Tonnes', desc: 'Lift 100,000 kg in total', test: s => s.tonnage >= 100000 },
    { id: 'c100', icon: '💪', name: 'Triple Digits', desc: 'Any lift with an est. 1RM of 100 kg+', test: s => s.maxE1rm >= 100 },
    { id: 'd1', icon: '🧘', name: 'Smart Recovery', desc: 'Complete a deload week', test: s => s.deloadSessions >= 3 },
    { id: 'run1', icon: '🎓', name: 'Block Complete', desc: 'Finish a full program', test: s => s.runsComplete >= 1 },
    { id: 'run3', icon: '📈', name: 'Periodised', desc: 'Finish 3 programs', test: s => s.runsComplete >= 3 }
  ];
  const PACE_BADGES = [
    { id: 'first', icon: '🌱', name: 'First Step', desc: 'Finish your first session', test: s => s.sessions >= 1 },
    { id: 's5', icon: '🌿', name: 'Finding Rhythm', desc: 'Finish 5 sessions', test: s => s.sessions >= 5 },
    { id: 's10', icon: '🪴', name: 'Regular', desc: 'Finish 10 sessions', test: s => s.sessions >= 10 },
    { id: 's25', icon: '🌳', name: 'Rooted', desc: 'Finish 25 sessions', test: s => s.sessions >= 25 },
    { id: 's50', icon: '🏔️', name: 'Long Game', desc: 'Finish 50 sessions', test: s => s.sessions >= 50 },
    { id: 'listen', icon: '🫶', name: 'Listened to Your Body', desc: 'Swap to a lighter or gentle session when you needed it', test: s => s.light >= 1 },
    { id: 'c10', icon: '📝', name: 'Self-Aware', desc: 'Complete 10 check-ins', test: s => s.checkins >= 10 },
    { id: 'pr1', icon: '⭐', name: 'Stronger', desc: 'Set your first personal best', test: s => s.prs >= 1 },
    { id: 'pr10', icon: '🌟', name: 'Steady Gains', desc: 'Set 10 personal bests', test: s => s.prs >= 10 },
    { id: 'st4', icon: '📅', name: 'Steady Month', desc: 'Hit your weekly sessions 4 weeks running', test: s => s.bestStreak >= 4 },
    { id: 'st8', icon: '🗓️', name: 'Two Steady Months', desc: 'Hit your weekly sessions 8 weeks running', test: s => s.bestStreak >= 8 },
    { id: 't5', icon: '🧱', name: '5 Tonnes', desc: 'Lift 5,000 kg in total', test: s => s.tonnage >= 5000 },
    { id: 'run1', icon: '🎓', name: 'Block Complete', desc: 'Finish a full program', test: s => s.runsComplete >= 1 },
    { id: 'run2', icon: '🧭', name: 'Next Level', desc: 'Finish 2 programs', test: s => s.runsComplete >= 2 }
  ];
  const badgeList = () => config.badges || BADGES;
  const earnedBadges = st => badgeList().filter(b => b.test(st)).map(b => b.id);

  // ------------------------------------------------------------ coaching insights
  const MAIN = ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps'];
  const PUSH = ['h_push', 'v_push'], PULL = ['h_pull', 'v_pull'];

  function insights(ctx) {
    const { sessions, EX, now, progress, run } = ctx;
    const f = finished(sessions);
    const out = [];
    if (!f.length) return out;
    const name = id => (EX[id] ? EX[id].name : id);
    const ds = daysSince(f, now);

    const gw = config.gapWarn;
    if (ds >= gw + 6) out.push({ tone: 'bad', p: 10, title: ds + ' days since your last session',
      body: 'After a break, come back at about the same loads but do one fewer set per exercise for the first session. Strength returns quickly; skipping the comeback is what costs you.' });
    else if (ds >= gw) out.push({ tone: 'warn', p: 8, title: ds + ' days since your last session',
      body: config.symptoms
        ? 'Regular, smaller doses are what build tolerance. If symptoms have kept you away, a gentle session still counts and keeps the habit going.'
        : 'On a 3-day plan, try to keep gaps to 2–3 days. The growth signal from a session fades within about 48 hours.' });

    if (progress && progress.complete) out.push({ tone: 'good', p: 9, title: 'Program complete',
      body: config.symptoms
        ? 'Nice work finishing the block. Move on to the next program when check-ins have mostly been green, or repeat this one if flares have been frequent. There is no rush.'
        : 'Six weeks is a good point to rotate. Switch to a new program to vary the stimulus, or repeat this one with your new starting loads.' });
    else if (progress && progress.deload && config.symptoms) out.push({ tone: 'info', p: 9, title: 'Consolidation week',
      body: 'Same loads, fewer sets. A lighter final week lets your body absorb the block before you move on.' });
    else if (progress && progress.deload) out.push({ tone: 'info', p: 9, title: 'Deload week',
      body: 'Same loads, about 40% fewer sets. Regular deloads (every 4–8 weeks) are standard practice for shedding fatigue (Bell et al., 2023). Don\'t chase PRs this week.' });

    if (progress && ctx.consistency != null) {
      const c = Math.round(ctx.consistency * 100);
      if (c < 67) out.push({ tone: 'warn', p: 7, title: 'Consistency ' + c + '%',
        body: config.symptoms
          ? 'Fewer sessions than planned. That is normal with fluctuating symptoms. On harder days, choose a gentle session instead of skipping: a little often beats a lot occasionally.'
          : 'You are completing fewer sessions than planned. Showing up matters more than anything else. If 3 days is too many, a 2-day program done consistently will beat a 3-day one done half the time.' });
      else if (c >= 90 && f.length >= 4) out.push({ tone: 'good', p: 3, title: 'Consistency ' + c + '%',
        body: 'You are hitting your planned sessions. That is the biggest single driver of long-term results.' });
    }

    // Volume: only once a full rotation has been logged in the last 2 weeks
    const recent = f.filter(s => s.finishedAt > now - 14 * DAY);
    if (recent.length >= 3 && config.volumeInsights) {
      const ws = weeklySets(f, EX, now, 14);
      const low = MAIN.filter(m => (ws[m] || 0) < 8);
      const high = MAIN.filter(m => (ws[m] || 0) > 24);
      if (low.length) out.push({ tone: 'warn', p: 6, title: 'Low volume: ' + low.map(m => cap(m)).join(', '),
        body: 'About ' + low.map(m => cap(m) + ' ' + (ws[m] || 0)).join(', ') + ' sets a week. Most lifters grow best at about 10–20 hard sets per muscle per week (Schoenfeld et al., 2017). Add 2–4 sets, or check you are logging every set.' });
      if (high.length) out.push({ tone: 'info', p: 4, title: 'High volume: ' + high.map(cap).join(', '),
        body: 'Over about 24 sets a week, extra sets bring smaller gains and more fatigue. Fine for a short push; trim it if joints feel beaten up.' });
      if (!(ws.calves > 0)) out.push({ tone: 'info', p: 1, title: 'No direct calf work',
        body: 'Calves get almost no stimulus from squats and deadlifts. If you want them to grow, add 2–3 sets of calf raises to two sessions a week.' });
    }

    // Stalls and fast progress
    const recentEx = {};
    recent.forEach(s => (s.exercises || []).forEach(e => { recentEx[e.exId] = e; }));
    const stalled = [], climbing = [];
    Object.keys(recentEx).forEach(id => {
      const e = recentEx[id];
      const exps = exposures(f, id).filter(x => !x.deload);
      if (exps.length < 2) return;
      const st = stallsFrom(exps);
      if (st >= 2) stalled.push(id);
      if (exps.length >= 3) {
        const a = summarise(exps[exps.length - 3].sets).bestScore, b = summarise(exps[exps.length - 1].sets).bestScore;
        if (a > 0 && b / a >= 1.05) climbing.push([id, Math.round((b / a - 1) * 100)]);
      }
      void e;
    });
    if (stalled.length) out.push({ tone: 'warn', p: 7, title: 'Stalling: ' + stalled.map(name).join(', '),
      body: 'No improvement for 2 sessions. One more and the app will deload it by about 10%. Before then, check your sleep (7–9 h), your protein (about 1.6–2.2 g per kg of bodyweight a day) and whether you are resting the full time between sets.' });
    if (climbing.length) {
      climbing.sort((a, b) => b[1] - a[1]);
      out.push({ tone: 'good', p: 5, title: 'Climbing: ' + climbing.slice(0, 3).map(c => name(c[0]) + ' +' + c[1] + '%').join(', '),
        body: 'Estimated strength up over your last three sessions on these lifts. Keep the same approach: don\'t add extra work just because it\'s going well.' });
    }

    // Effort (RIR)
    const sets28 = [];
    f.filter(s => s.finishedAt > now - 28 * DAY).forEach(s => liftEx(s).forEach(e => validSets(e.sets).forEach(x => sets28.push(x))));
    const withRir = sets28.filter(x => typeof x.rir === 'number');
    if (sets28.length >= 20 && withRir.length / sets28.length < 0.3) {
      out.push({ tone: 'info', p: 2, title: 'Log reps in reserve',
        body: 'Tap 0 / 1 / 2 / 3+ after each set. The app uses it to tell an easy session (bigger jump) from a grind, and to spot when you are under- or over-reaching.' });
    } else if (withRir.length >= 15) {
      const zero = withRir.filter(x => x.rir <= config.failureRir).length / withRir.length;
      const easy = withRir.filter(x => x.rir >= 3).length / withRir.length;
      if (zero >= config.failureWarn && config.symptoms) out.push({ tone: 'warn', p: 6, title: 'Working close to failure often (' + Math.round(zero * 100) + '% of sets)',
        body: 'Sets ending with 0–1 reps left raise the risk of flares and of joints drifting to end range as you tire. Aim to finish most sets with 2–3 reps in reserve. You will still get stronger.' });
      else if (zero >= config.failureWarn) out.push({ tone: 'warn', p: 6, title: 'Grinding to failure often (' + Math.round(zero * 100) + '% of sets)',
        body: 'Taking most sets to failure adds fatigue without clearly adding growth (Refalo et al., 2023). Stop most sets with 1–2 reps in reserve; save true failure for the last set of isolation exercises.' });
      else if (config.easyWarn != null && easy >= config.easyWarn) out.push({ tone: 'warn', p: 6, title: 'Leaving too much in the tank (' + Math.round(easy * 100) + '% of sets at 3+ RIR)',
        body: 'Sets with 3 or more reps left provide less stimulus. Push closer: 1–2 reps in reserve on compounds, 0–1 on isolation work.' });
    }

    // Push / pull balance
    let push = 0, pull = 0;
    f.filter(s => s.finishedAt > now - 28 * DAY).forEach(s => (s.exercises || []).forEach(e => {
      const d = EX[e.exId]; if (!d) return;
      const n = validSets(e.sets).length;
      if (PUSH.indexOf(d.pattern) > -1) push += n;
      if (PULL.indexOf(d.pattern) > -1) pull += n;
    }));
    if (push >= 12 && push > pull * 1.5) out.push({ tone: 'info', p: 3, title: 'Pressing outweighs pulling',
      body: push + ' pressing sets vs ' + pull + ' pulling sets in 4 weeks. Bring rows and pulldowns closer to 1:1 for shoulder health and upper-back growth.' });

    if (config.symptoms) symptomInsights(f).forEach(x => out.push(x));
    void run;
    const rank = { bad: 0, warn: 1, good: 2, info: 3 };
    out.sort((a, b) => rank[a.tone] - rank[b.tone] || b.p - a.p);
    return out;
  }
  // Check-in based coaching for symptom-guided training.
  function symptomInsights(f) {
    const out = [];
    const ci = f.filter(s => s.checkin).slice(-6);
    if (ci.length >= 3) {
      const worse = ci.filter(s => s.checkin.after === 'worse').length;
      if (worse >= 2) out.push({ tone: 'warn', p: 9, title: 'Felt worse after ' + worse + ' of your last ' + ci.length + ' sessions',
        body: 'That suggests the current dose is a bit more than your body can recover from right now. Keep the same weights but drop a set per exercise for a week or two, or use lighter sessions more often. Worth raising with your physio or doctor if it continues.' });
      const p = ci.map(s => s.checkin.pain).filter(x => typeof x === 'number');
      if (p.length >= 4) {
        const a = mean(p.slice(0, Math.floor(p.length / 2))), b = mean(p.slice(Math.floor(p.length / 2)));
        if (b - a >= 1.5) out.push({ tone: 'warn', p: 8, title: 'Pain trending up (' + a.toFixed(1) + ' → ' + b.toFixed(1) + ' out of 10)',
          body: 'Hold the loads where they are until it settles. Pain can rise for many reasons (cycle, sleep, stress), so look at the whole picture rather than just training.' });
        else if (a - b >= 1.5) out.push({ tone: 'good', p: 5, title: 'Pain trending down (' + a.toFixed(1) + ' → ' + b.toFixed(1) + ' out of 10)',
          body: 'Regular, moderate strength training is one of the better-supported ways to reduce fibromyalgia pain. This trend fits that.' });
      }
      const dizzy = ci.filter(s => s.checkin.dizzy === 'strong').length;
      if (dizzy >= 2) out.push({ tone: 'info', p: 6, title: 'Frequent strong dizziness at check-in',
        body: 'Stick to lying and seated exercises on those days and stand up slowly between sets. Ask your doctor about fluids, salt and compression, which are commonly part of POTS management.' });
      const green = ci.filter(s => s.mode === 'full').length;
      if (green === ci.length && ci.length >= 4) out.push({ tone: 'good', p: 4, title: 'All recent sessions at full dose',
        body: 'Your tolerance is building. When the block finishes, you are a good candidate to move on to the next program.' });
    }
    return out;
  }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ------------------------------------------------------------ data integrity
  function validateState(s) {
    return !!(s && typeof s === 'object' && typeof s.schema === 'number' && Array.isArray(s.sessions) && Array.isArray(s.runs));
  }

  // Merge two states without losing anything: union by id, base wins ties.
  function mergeState(base, inc) {
    const union = (a, b) => {
      const seen = {}, out = [];
      (a || []).concat(b || []).forEach(x => { if (x && x.id != null && !seen[x.id]) { seen[x.id] = 1; out.push(x); } });
      return out;
    };
    const m = JSON.parse(JSON.stringify(base));
    // Tombstones: anything deleted on either side stays deleted.
    const dead = {};
    (base.deleted || []).concat(inc.deleted || []).forEach(id => { dead[id] = 1; });
    m.deleted = Object.keys(dead);
    const alive = x => !dead[x.id];
    m.sessions = union(base.sessions, inc.sessions).filter(alive).sort((a, b) => (a.finishedAt || a.startedAt || 0) - (b.finishedAt || b.startedAt || 0));
    m.runs = union(base.runs, inc.runs);
    m.customPrograms = union(base.customPrograms, inc.customPrograms).filter(alive);
    if (!m.activeRunId && inc.activeRunId) m.activeRunId = inc.activeRunId;
    if (!m.active && inc.active) m.active = inc.active;
    // A workout already finished (in either copy) can't also be in progress.
    if (m.active && m.sessions.some(s => s.id === m.active.id)) m.active = null;
    if (m.active && dead[m.active.id]) m.active = null;
    (inc.runs || []).forEach(r => { const mine = m.runs.find(x => x.id === r.id); if (mine && !mine.endedAt && r.endedAt) mine.endedAt = r.endedAt; });
    if (m.activeRunId && m.runs.some(r => r.id === m.activeRunId && r.endedAt)) m.activeRunId = null;
    if (!m.activeRunId) { const open = m.runs.filter(r => !r.endedAt).sort((a, b) => b.startedAt - a.startedAt)[0]; if (open) m.activeRunId = open.id; }
    if (m.settings && inc.settings && m.settings.bodyweight == null && inc.settings.bodyweight != null) m.settings.bodyweight = inc.settings.bodyweight;
    if ((inc.lastBackupAt || 0) > (m.lastBackupAt || 0)) m.lastBackupAt = inc.lastBackupAt;
    return m;
  }

  // Convert a Block II app (v2) backup into v3 sessions under Block II.
  const V2_MAP = { a1: 0, a2: 1, a3: 2, a4: 3, a5: 4, a6: 5, b1: 0, b2: 1, b3: 2, b4: 3, b5: 4, b6: 5, c1: 0, c2: 1, c3: 2, c4: 3, c5: 4, c6: 5 };
  function migrateV2(old, block2) {
    const st = old && old.state ? old.state : old;
    if (!st || !Array.isArray(st.history)) return null;
    const hist = st.history.filter(h => h && h.date && h.entries);
    if (!hist.length) return { runs: [], sessions: [] };
    const start = Math.min(...hist.map(h => h.date));
    const run = { id: 'run-v2-' + start, programId: block2.id, startedAt: start, endedAt: null };
    const sessions = hist.map((h, i) => {
      const day = block2.days.find(d => d.id === h.sessionId) || block2.days[0];
      const exercises = Object.keys(h.entries).filter(k => k in V2_MAP && k.charAt(0).toUpperCase() === day.id).map(k => {
        const slot = day.slots[V2_MAP[k]];
        const sets = (h.entries[k] || []).filter(Boolean).map(x => ({ w: Number(x.weight) || 0, r: Number(x.reps) || 0, rir: typeof x.rir === 'number' ? x.rir : null, at: h.date }));
        return { uid: 'v2-' + h.date + '-' + k, exId: slot.exId, low: slot.low, high: slot.high, rest: slot.rest, inc: null, planned: sets.length, sets };
      }).filter(e => e.sets.length);
      return { id: 'v2-' + h.date + '-' + i, programId: block2.id, runId: run.id, dayId: day.id, dayName: day.name,
        startedAt: h.date, finishedAt: h.date + 1, deload: false, week: null, exercises };
    }).filter(s => s.exercises.length);
    return { runs: [run], sessions };
  }

  const Engine = {
    DAY, round2, roundTo, mean, e1rm, score, validSets, summarise, suggestTarget, isStall, nextStallCount,
    finished, exposures, stallsFrom, targetFor, dayStart, weekStart, daysSince, sessionsInWeek, consistency,
    weekStreak, bestWeekStreak, runProgress, weeklySets, tonnage, liftSeries, prList, bestScoreBefore,
    level, stats, BADGES, PACE_BADGES, badgeList, earnedBadges, config, configure, symptomInsights, insights, validateState, mergeState, migrateV2, TITLES
  };
  root.Engine = Engine;
  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
