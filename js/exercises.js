/* Exercise bank.
   Each entry: id, name, pattern, equip, kind (c = compound, i = isolation),
   pri/sec muscles, default rep range, rest (s), load increment (kg),
   flags: side = log one side, added = log ADDED load on a bodyweight lift,
   timed = "reps" are seconds. */
(function (root) {
  'use strict';

  var MUSCLES = {
    chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps',
    quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', core: 'Core'
  };

  var PATTERNS = {
    squat: 'Squat', lunge: 'Single-leg', hinge: 'Hinge', glute: 'Glute', knee_ext: 'Knee extension',
    knee_flex: 'Knee flexion', calf: 'Calf', h_push: 'Horizontal push', v_push: 'Vertical push',
    fly: 'Chest fly', lateral: 'Lateral raise', rear_delt: 'Rear delt', h_pull: 'Horizontal pull',
    v_pull: 'Vertical pull', biceps: 'Biceps', triceps: 'Triceps', core: 'Core', shrug: 'Traps'
  };

  var LIST = [];
  function x(id, name, pattern, equip, kind, pri, sec, low, high, rest, inc, flags, steps, cues, mistakes, note) {
    flags = flags || '';
    LIST.push({
      id: id, name: name, pattern: pattern, equip: equip, kind: kind,
      pri: pri, sec: sec, low: low, high: high, rest: rest, inc: inc,
      side: flags.indexOf('side') > -1, added: flags.indexOf('added') > -1, timed: flags.indexOf('timed') > -1,
      steps: steps, cues: cues, mistakes: mistakes, note: note || ''
    });
  }

  // ---------------------------------------------------------------- squat
  x('back_squat', 'Barbell Back Squat', 'squat', 'barbell', 'c', ['quads', 'glutes'], ['core', 'back'], 4, 6, 180, 5, '',
    ['Bar across your upper traps, feet about shoulder-width, toes turned out slightly.',
     'Big breath, brace, then bend hips and knees together and sit down between your heels.',
     'Reach at least parallel (hip crease level with the knee), then drive up through mid-foot.'],
    ['Brace before every rep, not just the first.', 'Knees travel in line with your toes.', 'Keep the bar over mid-foot the whole way.'],
    ['Knees caving inward on the way up.', 'Hips shooting up first so it turns into a good morning.']);
  x('front_squat', 'Front Squat', 'squat', 'barbell', 'c', ['quads'], ['glutes', 'core', 'back'], 5, 7, 180, 5, '',
    ['Rest the bar on your front delts, fingertips under it, elbows pointing forward and high.',
     'Sit straight down, keeping your torso upright.',
     'Drive up leading with the elbows.'],
    ['Elbows high: if they drop, the bar rolls forward.', 'Stay tall. This variation is quad-dominant on purpose.', 'Use a cross-arm grip or straps if wrist mobility limits you.'],
    ['Elbows dropping out of the bottom.', 'Cutting depth to stay upright.']);
  x('pause_squat', 'Pause Back Squat', 'squat', 'barbell', 'c', ['quads', 'glutes'], ['core', 'back'], 4, 6, 180, 5, '',
    ['Set up as for a back squat.', 'Descend under control and hold two full seconds at the bottom while staying braced.', 'Drive up hard out of the pause.'],
    ['Stay tight in the hole: no relaxing or bouncing.', 'Count the pause out loud in your head.', 'Expect about 10–15% less load than your normal squat.'],
    ['A pause that turns into a bounce.', 'Losing the brace mid-pause.']);
  x('goblet_squat', 'Goblet Squat', 'squat', 'dumbbell', 'c', ['quads'], ['glutes', 'core'], 10, 15, 90, 2, '',
    ['Hold a dumbbell vertically against your chest.', 'Sit down between your heels with elbows inside your knees.', 'Stand up without letting your chest fall.'],
    ['Use your elbows to push your knees out at the bottom.', 'Go as deep as you can while keeping a neutral spine.'],
    ['Letting the weight pull your torso forward.', 'Heels lifting.']);
  x('hack_squat', 'Hack Squat', 'squat', 'machine', 'c', ['quads'], ['glutes'], 8, 12, 120, 5, '',
    ['Back flat on the pad, feet mid-platform at about shoulder width.', 'Release the safeties and lower until your knees are deeply bent.', 'Press back up without locking your knees hard.'],
    ['Deep range of motion is where the quad growth is.', 'Control the lowering: about two seconds.'],
    ['Half reps with heavy weight.', 'Hips peeling off the pad at the bottom.']);
  x('leg_press', 'Leg Press', 'squat', 'machine', 'c', ['quads'], ['glutes'], 10, 12, 90, 5, '',
    ['Sit with your back and hips flat on the pad, feet shoulder-width on the platform.', 'Lower until your knees are well past 90°, as long as your pelvis stays down.', 'Press through your whole foot.'],
    ['Feet lower on the platform means more quad; higher means more glute and hamstring.', 'Stop the descent before your lower back rounds.'],
    ['Lower back lifting off the pad.', 'Locking your knees out explosively at the top.']);
  x('bulgarian_split_squat', 'Bulgarian Split Squat', 'lunge', 'dumbbell', 'c', ['quads', 'glutes'], [], 8, 10, 90, 2, 'side',
    ['Rest your rear foot on a bench, front foot about a stride ahead.', 'Lower straight down until your back knee nearly touches the floor.', 'Drive up through your front heel. Do every rep on one side, then switch.'],
    ['A slight forward lean biases the glutes; upright biases the quads.', 'Log your weaker leg and match the other side to it.'],
    ['A stance so short your knee jams forward.', 'Pushing off the back leg.']);
  x('walking_lunge', 'Walking Lunge', 'lunge', 'dumbbell', 'c', ['quads', 'glutes'], ['hamstrings'], 10, 12, 90, 2, 'side',
    ['Hold the dumbbells at your sides and step forward into a long stride.', 'Lower your back knee towards the floor.', 'Drive through the front foot and step straight into the next rep.'],
    ['Count reps per leg.', 'Keep your torso tall and your steps the same length.'],
    ['Steps too short, which overloads the knee.', 'Rushing so it turns into a stumble.']);
  x('reverse_lunge', 'Reverse Lunge', 'lunge', 'dumbbell', 'c', ['quads', 'glutes'], [], 8, 12, 90, 2, 'side',
    ['Stand tall holding the dumbbells.', 'Step one foot back and lower until both knees are around 90°.', 'Drive through the front heel to return.'],
    ['Easier on the knees than a forward lunge.', 'Most of your weight stays on the front leg.'],
    ['Letting the front knee cave in.', 'Bouncing the back knee off the floor.']);
  x('step_up', 'Dumbbell Step-Up', 'lunge', 'dumbbell', 'c', ['quads', 'glutes'], [], 8, 12, 90, 2, 'side',
    ['Put one whole foot on a knee-height box.', 'Stand up using that leg only.', 'Lower under control.'],
    ['Minimise push-off from the trailing leg.', 'A higher box means more glute.'],
    ['Springing off the floor foot.', 'Using a box so high your hips can\'t stay square.']);
  x('leg_extension', 'Leg Extension', 'knee_ext', 'machine', 'i', ['quads'], [], 12, 15, 75, 2.5, '',
    ['Line your knee up with the machine\'s pivot point, pad just above your ankle.', 'Extend fully and squeeze for a moment.', 'Lower slowly into a deep bend.'],
    ['Leaning back slightly puts more stretch on the rectus femoris.', 'Control the lowering: that is where the stimulus is.'],
    ['Swinging the weight up.', 'Short range at the bottom.']);

  // ---------------------------------------------------------------- hinge / posterior
  x('deadlift', 'Conventional Deadlift', 'hinge', 'barbell', 'c', ['glutes', 'hamstrings', 'back'], ['quads', 'core'], 3, 5, 180, 5, '',
    ['Bar over mid-foot, shins about 2 cm away, hands just outside your legs.', 'Hinge down, bend your knees to the bar, chest up, pull the slack out of the bar.', 'Push the floor away and stand tall. Lower with control and reset each rep.'],
    ['Pull the slack out of the bar before it leaves the floor.', 'Keep the bar dragging up your legs.', 'Lock out with your glutes, not by leaning back.'],
    ['Rounding the lower back off the floor.', 'Jerking the bar off the floor.']);
  x('trap_bar_deadlift', 'Trap Bar Deadlift', 'hinge', 'trapbar', 'c', ['glutes', 'quads', 'hamstrings'], ['back', 'core'], 4, 6, 180, 5, '',
    ['Stand in the centre of the bar and grip the handles.', 'Hips down, chest up, brace, pull the slack out.', 'Drive the floor away until you are standing tall.'],
    ['Reset fully on the floor every rep.', 'More quad and less spinal stress than a conventional deadlift.'],
    ['Squatting it so low the hips never hinge.', 'Grinding reps. Stop with about 2 reps in reserve.']);
  x('rdl', 'Romanian Deadlift', 'hinge', 'barbell', 'c', ['hamstrings', 'glutes'], ['back'], 8, 10, 120, 5, '',
    ['Start standing with the bar at your hips, knees soft.', 'Push your hips back with the bar close to your thighs until you feel a strong hamstring stretch.', 'Drive your hips forward to return.'],
    ['Stop at the stretch, not at the floor.', 'Keep your shins almost vertical.', 'Spine neutral the whole time.'],
    ['Turning it into a squat by bending the knees.', 'Letting the bar drift away from your legs.']);
  x('db_rdl', 'Dumbbell Romanian Deadlift', 'hinge', 'dumbbell', 'c', ['hamstrings', 'glutes'], ['back'], 8, 12, 120, 2, '',
    ['Hold the dumbbells in front of your thighs.', 'Push your hips back and slide the dumbbells down your legs to the stretch.', 'Drive your hips forward to stand.'],
    ['Same pattern as the barbell RDL.', 'Kinder to the grip at higher reps.'],
    ['Rounding the upper back to get lower.', 'Locking the knees straight.']);
  x('single_leg_rdl', 'Single-Leg RDL', 'hinge', 'dumbbell', 'c', ['hamstrings', 'glutes'], ['core'], 8, 12, 75, 2, 'side',
    ['Hold a dumbbell in the hand opposite your standing leg.', 'Hinge forward as your free leg extends behind you.', 'Return by driving your standing hip forward.'],
    ['Keep your hips square to the floor.', 'Hold onto something light for balance if you need to: it\'s about the hamstring, not balance.'],
    ['Hips rotating open.', 'Rushing the reps.']);
  x('good_morning', 'Good Morning', 'hinge', 'barbell', 'c', ['hamstrings', 'back'], ['glutes'], 8, 10, 120, 2.5, '',
    ['Bar on your upper back as for a squat.', 'Soften your knees and push your hips back as your torso leans forward.', 'Stop at the hamstring stretch and drive your hips forward.'],
    ['Start light: this loads the lower back hard.', 'Brace as for a squat.'],
    ['Rounding your spine.', 'Going too heavy too early.']);
  x('hip_thrust', 'Barbell Hip Thrust', 'glute', 'barbell', 'c', ['glutes'], ['hamstrings'], 8, 12, 120, 5, '',
    ['Shoulder blades on a bench, bar padded across your hips, feet flat.', 'Drive your hips up until your torso is parallel to the floor.', 'Squeeze your glutes for a beat, then lower.'],
    ['Tuck your chin and ribs down: no arching through the lower back.', 'Your shins should be vertical at the top.'],
    ['Hyperextending the lower back at the top.', 'Feet too far out, which shifts it to the hamstrings.']);
  x('back_extension_45', '45° Back Extension', 'hinge', 'bodyweight', 'c', ['glutes', 'hamstrings', 'back'], [], 12, 15, 75, 2.5, 'added',
    ['Set the pad just below your hip crease.', 'Lower your torso under control.', 'Rise by squeezing your glutes until your body forms a straight line.'],
    ['Round your upper back slightly to bias the glutes.', 'Log the ADDED weight you hold (0 is fine).'],
    ['Hyperextending at the top.', 'Using momentum.']);
  x('seated_leg_curl', 'Seated Leg Curl', 'knee_flex', 'machine', 'i', ['hamstrings'], [], 10, 15, 75, 2.5, '',
    ['Back of your knee at the seat edge, pad above your heels, thigh pad snug.', 'Curl fully under.', 'Return slowly to a full stretch.'],
    ['Lean your torso forward a little for even more stretch.', 'Seated beat lying leg curls for hamstring growth in a 12-week study (Maeo et al., 2021).'],
    ['A loose thigh pad, so your hips lift.', 'A partial range at the stretched end.'], 'Lengthened-position bias');
  x('lying_leg_curl', 'Lying Leg Curl', 'knee_flex', 'machine', 'i', ['hamstrings'], [], 10, 15, 75, 2.5, '',
    ['Lie face down, knees just off the pad edge.', 'Curl your heels towards your glutes.', 'Lower under control to almost straight.'],
    ['Keep your hips pressed into the pad.', 'Point your toes towards your shins.'],
    ['Hips lifting to cheat the weight up.', 'Dropping the weight.']);
  x('nordic_curl', 'Nordic Hamstring Curl', 'knee_flex', 'bodyweight', 'i', ['hamstrings'], [], 5, 8, 120, 2.5, 'added',
    ['Kneel with your ankles anchored.', 'Lower your body forward as slowly as you can with your hips extended.', 'Catch yourself with your hands, then push back up lightly.'],
    ['The slow lowering is the exercise.', 'Strong evidence for hamstring injury prevention.'],
    ['Bending at the hips.', 'Dropping fast.']);
  x('hip_abduction', 'Hip Abduction Machine', 'glute', 'machine', 'i', ['glutes'], [], 12, 20, 60, 2.5, '',
    ['Sit with the pads on the outside of your knees.', 'Push your knees apart as far as possible.', 'Return slowly.'],
    ['Leaning forward biases the upper glute.', 'Hold the end position for a moment.'],
    ['Bouncing the stack.', 'Short reps.']);
  x('standing_calf_raise', 'Standing Calf Raise', 'calf', 'machine', 'i', ['calves'], [], 8, 12, 60, 2.5, '',
    ['Balls of your feet on the edge, knees straight but not locked.', 'Drop into a deep stretch and pause for two seconds.', 'Rise as high as possible.'],
    ['The paused stretch at the bottom matters most.', 'Straight knees bias the gastrocnemius.'],
    ['Bouncing out of the bottom.', 'Bending the knees to cheat.']);
  x('seated_calf_raise', 'Seated Calf Raise', 'calf', 'machine', 'i', ['calves'], [], 12, 15, 60, 2.5, '',
    ['Pad on your lower thighs, balls of your feet on the platform.', 'Lower into a full stretch and pause.', 'Press up as high as possible.'],
    ['Bent knees bias the soleus.', 'Full range beats heavy weight here.'],
    ['Half reps.', 'Bouncing.']);
  x('leg_press_calf', 'Leg Press Calf Raise', 'calf', 'machine', 'i', ['calves'], [], 10, 15, 60, 5, '',
    ['Balls of your feet on the bottom edge of the platform, legs straight.', 'Let the platform push your toes back into a stretch.', 'Press through your big toe.'],
    ['Keep the safety catches in reach.', 'Pause at the stretch.'],
    ['Bending your knees.', 'A tiny range of motion.']);

  // ---------------------------------------------------------------- horizontal push / chest
  x('bench_press', 'Barbell Bench Press', 'h_push', 'barbell', 'c', ['chest'], ['triceps', 'shoulders'], 4, 6, 180, 2.5, '',
    ['Eyes under the bar, shoulder blades squeezed back and down, feet planted.', 'Lower to your mid-chest with elbows about 45–70° from your body.', 'Press up and slightly back towards your face.'],
    ['Keep your shoulder blades pinned the whole set.', 'Use leg drive: push the floor away.', 'Touch your chest every rep.'],
    ['Flaring your elbows to 90°.', 'Bouncing the bar off your chest.']);
  x('paused_bench', 'Paused Bench Press', 'h_push', 'barbell', 'c', ['chest'], ['triceps', 'shoulders'], 6, 8, 150, 2.5, '',
    ['Set up as for a bench press.', 'Lower to your chest and hold it motionless for a full second.', 'Press explosively.'],
    ['The pause removes the stretch reflex and builds the bottom of the lift.', 'Stay tight during the pause.'],
    ['Sinking the bar into your chest.', 'A "pause" that is really a touch-and-go.']);
  x('close_grip_bench', 'Close-Grip Bench Press', 'h_push', 'barbell', 'c', ['triceps', 'chest'], ['shoulders'], 8, 10, 120, 2.5, '',
    ['Grip the bar about shoulder-width.', 'Lower to your lower chest with elbows tucked.', 'Press to lockout.'],
    ['Not too close: shoulder-width is plenty.', 'Keep your forearms vertical.'],
    ['A grip so narrow your wrists bend back.', 'Flaring your elbows.']);
  x('incline_bench', 'Incline Barbell Press', 'h_push', 'barbell', 'c', ['chest', 'shoulders'], ['triceps'], 6, 10, 150, 2.5, '',
    ['Set the bench to 30–45°, with your shoulder blades retracted.', 'Lower to your upper chest.', 'Press up over your shoulders.'],
    ['A 30° incline keeps the focus on the upper chest.', 'Keep your hips on the bench.'],
    ['An incline so steep it becomes a shoulder press.', 'Bouncing.']);
  x('db_bench', 'Dumbbell Bench Press', 'h_push', 'dumbbell', 'c', ['chest'], ['triceps', 'shoulders'], 8, 12, 120, 2, '',
    ['Kick the dumbbells up off your knees and set your shoulder blades.', 'Lower deep until you feel a stretch across your chest.', 'Press up and slightly in.'],
    ['Dumbbells allow a deeper stretch than a barbell.', 'Log the weight of one dumbbell.'],
    ['Cutting the range short.', 'Clanging the dumbbells together.']);
  x('incline_db_press', 'Incline Dumbbell Press', 'h_push', 'dumbbell', 'c', ['chest', 'shoulders'], ['triceps'], 8, 12, 120, 2, '',
    ['Bench at 30–45°, dumbbells at your shoulders.', 'Lower until the dumbbells are below chest level.', 'Press up over your upper chest.'],
    ['The deep stretch at the bottom is the stimulus.', 'Log the weight of one dumbbell.'],
    ['A short range at the bottom.', 'Arching your lower back off the bench.']);
  x('machine_chest_press', 'Machine Chest Press', 'h_push', 'machine', 'c', ['chest'], ['triceps', 'shoulders'], 8, 12, 90, 2.5, '',
    ['Set the seat so the handles are at mid-chest.', 'Press out without locking your elbows hard.', 'Return to a full chest stretch.'],
    ['Stable, so you can push close to failure safely.', 'Keep your shoulder blades back.'],
    ['Shoulders rolling forward.', 'Partial reps.']);
  x('push_up', 'Push-Up', 'h_push', 'bodyweight', 'c', ['chest'], ['triceps', 'shoulders', 'core'], 8, 20, 90, 2.5, 'added',
    ['Hands slightly wider than your shoulders, body in a straight line.', 'Lower until your chest nearly touches the floor.', 'Press up as one rigid unit.'],
    ['Log ADDED weight (a plate or a vest). 0 is fine.', 'Elevate your feet to make it harder.'],
    ['Hips sagging.', 'A half range.']);
  x('dip', 'Weighted Dip', 'h_push', 'bodyweight', 'c', ['chest', 'triceps'], ['shoulders'], 6, 10, 120, 2.5, 'added',
    ['Support yourself on the bars with your arms locked.', 'Lower until your shoulders are just below your elbows.', 'Press back to lockout.'],
    ['Lean forward for chest, stay upright for triceps.', 'Log ADDED weight only.'],
    ['Dropping too deep with tight shoulders.', 'Swinging.']);
  x('cable_fly', 'Cable Fly', 'fly', 'cable', 'i', ['chest'], ['shoulders'], 12, 15, 75, 2.5, '',
    ['Pulleys at about shoulder height, step forward, slight bend in the elbows.', 'Open your arms wide into a chest stretch.', 'Bring your hands together in front of your chest.'],
    ['Keep the elbow angle fixed: it is a hug, not a press.', 'The stretch is the important part.'],
    ['Turning it into a press.', 'Letting your shoulders roll forward.']);
  x('pec_deck', 'Pec Deck', 'fly', 'machine', 'i', ['chest'], [], 12, 15, 75, 2.5, '',
    ['Handles at chest height, back flat on the pad.', 'Let your arms open into a deep stretch.', 'Squeeze the handles together.'],
    ['Control the stretch.', 'A simple, safe exercise to push close to failure.'],
    ['Shoulders lifting off the pad.', 'A short range.']);

  // ---------------------------------------------------------------- vertical push / delts
  x('ohp', 'Standing Overhead Press', 'v_push', 'barbell', 'c', ['shoulders'], ['triceps', 'core'], 5, 8, 150, 2.5, '',
    ['Bar on your front delts, grip just outside your shoulders, glutes and abs tight.', 'Press straight up, moving your head back out of the bar\'s path.', 'Push your head through at lockout so the bar finishes over mid-foot.'],
    ['Strict: no leg drive.', 'Squeeze your glutes to stop your lower back arching.', 'Progress is slow here, in 2.5 kg steps.'],
    ['Leaning back into an incline press.', 'Pressing the bar out in front.']);
  x('seated_db_press', 'Seated Dumbbell Shoulder Press', 'v_push', 'dumbbell', 'c', ['shoulders'], ['triceps'], 8, 12, 120, 2, '',
    ['Bench upright, dumbbells at shoulder height.', 'Press up until your arms are nearly straight.', 'Lower to about ear level.'],
    ['Elbows slightly in front of your body.', 'Log one dumbbell.'],
    ['Arching hard off the backrest.', 'Partial reps.']);
  x('machine_shoulder_press', 'Machine Shoulder Press', 'v_push', 'machine', 'c', ['shoulders'], ['triceps'], 8, 12, 90, 2.5, '',
    ['Set the seat so the handles start at shoulder height.', 'Press up.', 'Return under control.'],
    ['Good for pushing close to failure safely.', 'Keep your back against the pad.'],
    ['Seat set too high.', 'Bouncing.']);
  x('db_lateral_raise', 'Dumbbell Lateral Raise', 'lateral', 'dumbbell', 'i', ['shoulders'], [], 12, 20, 60, 1, '',
    ['Stand with a slight forward lean, dumbbells at your sides.', 'Raise out to the side until your arms are about parallel to the floor.', 'Lower slowly.'],
    ['Lead with your elbows.', 'Light weight and strict form win here.'],
    ['Shrugging the weight up.', 'Swinging your torso.']);
  x('cable_lateral_raise', 'Cable Lateral Raise', 'lateral', 'cable', 'i', ['shoulders'], [], 12, 20, 60, 1, 'side',
    ['Low pulley with the cable running behind your body.', 'Raise out to the side to shoulder height.', 'Lower slowly into the stretch across your body.'],
    ['Constant tension, including at the bottom where dumbbells go slack.', 'Count reps per arm.'],
    ['Shrugging.', 'Bending your elbow more as you tire.']);
  x('face_pull', 'Face Pull', 'rear_delt', 'cable', 'i', ['shoulders'], ['back'], 15, 20, 60, 1, '',
    ['Rope at upper-chest to face height, thumbs pointing back.', 'Pull towards your forehead, elbows high.', 'Rotate outward at the end so your fists finish beside your ears.'],
    ['Pause for a second at the back.', 'Good insurance for shoulders that do a lot of pressing.'],
    ['Leaning back and rowing it.', 'Going too heavy.']);
  x('reverse_pec_deck', 'Reverse Pec Deck', 'rear_delt', 'machine', 'i', ['shoulders'], ['back'], 12, 20, 60, 2.5, '',
    ['Face the pad, arms out at shoulder height.', 'Sweep your arms back in a wide arc.', 'Return under control.'],
    ['Think "push the handles wide", not "squeeze your shoulder blades".', 'Keep your elbows slightly bent and fixed.'],
    ['Using momentum.', 'Shrugging.']);
  x('rear_delt_fly', 'Bent-Over Rear Delt Fly', 'rear_delt', 'dumbbell', 'i', ['shoulders'], ['back'], 12, 20, 60, 1, '',
    ['Hinge until your torso is nearly parallel to the floor.', 'Raise the dumbbells out to the side.', 'Lower slowly.'],
    ['Pinkies slightly higher than thumbs.', 'Keep your neck neutral.'],
    ['Standing up as you lift.', 'Pulling with your back instead.']);

  // ---------------------------------------------------------------- pulls / back
  x('barbell_row', 'Barbell Bent-Over Row', 'h_pull', 'barbell', 'c', ['back'], ['biceps', 'shoulders'], 6, 8, 120, 2.5, '',
    ['Hinge to about 45° with the bar hanging at arm\'s length.', 'Row to your lower ribs.', 'Lower to a full stretch.'],
    ['Keep your torso angle fixed.', 'Lead with your elbows.'],
    ['Standing more upright every rep.', 'Jerking the weight with your hips.']);
  x('db_row', 'One-Arm Dumbbell Row', 'h_pull', 'dumbbell', 'c', ['back'], ['biceps'], 8, 12, 90, 2, 'side',
    ['One hand and knee on a bench, back flat.', 'Row the dumbbell towards your hip.', 'Lower to a full stretch.'],
    ['Pull towards your hip to hit the lats.', 'Count reps per arm.'],
    ['Twisting your torso open.', 'A short range at the bottom.']);
  x('chest_supported_row', 'Chest-Supported Row', 'h_pull', 'machine', 'c', ['back'], ['biceps', 'shoulders'], 8, 10, 120, 2.5, '',
    ['Chest on the pad, arms reaching forward.', 'Row until your elbows are behind your torso.', 'Pause for a second, then lower to a full stretch.'],
    ['The pad removes cheating, so every rep counts.', 'Let your shoulder blades reach forward at the bottom.'],
    ['Chest lifting off the pad.', 'A short range.']);
  x('seated_cable_row', 'Seated Cable Row', 'h_pull', 'cable', 'c', ['back'], ['biceps'], 10, 12, 90, 2.5, '',
    ['Sit tall with your knees soft.', 'Row the handle to your stomach.', 'Return to a full forward stretch.'],
    ['A slight forward lean at the stretch is fine.', 'Don\'t rock back to finish the rep.'],
    ['Rocking for momentum.', 'Shrugging.']);
  x('tbar_row', 'T-Bar Row', 'h_pull', 'barbell', 'c', ['back'], ['biceps'], 8, 10, 120, 2.5, '',
    ['Straddle the bar and hinge forward.', 'Row the handle to your chest.', 'Lower under control.'],
    ['Keep your chest up and back flat.', 'Use a chest pad if one is available.'],
    ['Heaving with your lower back.', 'A half range.']);
  x('pull_up', 'Pull-Up', 'v_pull', 'bodyweight', 'c', ['back'], ['biceps'], 6, 10, 120, 2.5, 'added',
    ['Overhand grip slightly wider than your shoulders, dead hang.', 'Pull until your chin clears the bar.', 'Lower all the way to a dead hang.'],
    ['Log ADDED weight. 0 means bodyweight.', 'Think "elbows to back pockets".'],
    ['Kipping.', 'Half reps from the top.']);
  x('weighted_chin_up', 'Chin-Up', 'v_pull', 'bodyweight', 'c', ['back', 'biceps'], [], 6, 8, 120, 2.5, 'added',
    ['Underhand grip at shoulder width, dead hang.', 'Pull your chest towards the bar.', 'Lower all the way down.'],
    ['Log ADDED weight. 0 means bodyweight.', 'More biceps than a pull-up.'],
    ['Skipping the dead hang.', 'Swinging.']);
  x('lat_pulldown', 'Lat Pulldown', 'v_pull', 'cable', 'c', ['back'], ['biceps'], 8, 12, 90, 2.5, '',
    ['Thighs locked under the pads, grip a little wider than your shoulders.', 'Pull the bar to your upper chest, driving your elbows down.', 'Let your arms go fully overhead at the top.'],
    ['The full overhead stretch matters.', 'A small lean back is fine; a big swing isn\'t.'],
    ['Pulling behind your neck.', 'Leaning back to row it.']);
  x('neutral_pulldown', 'Neutral-Grip Pulldown', 'v_pull', 'cable', 'c', ['back'], ['biceps'], 8, 12, 90, 2.5, '',
    ['Use a close or medium neutral-grip handle.', 'Pull to your upper chest.', 'Return to a full stretch.'],
    ['Usually the easiest grip on the elbows.', 'Drive your elbows towards your hips.'],
    ['Using momentum.', 'A short range at the top.']);
  x('single_arm_pulldown', 'Single-Arm Cable Pulldown', 'v_pull', 'cable', 'c', ['back'], [], 10, 15, 75, 2.5, 'side',
    ['High pulley, kneel or sit side-on.', 'Pull your elbow down to your hip.', 'Let your arm reach high into the stretch.'],
    ['Great lat stretch.', 'Count reps per arm.'],
    ['Twisting your torso to cheat.', 'Short reps.']);
  x('straight_arm_pulldown', 'Straight-Arm Pulldown', 'v_pull', 'cable', 'i', ['back'], [], 12, 15, 60, 2.5, '',
    ['High pulley, arms straight, slight hip hinge.', 'Sweep the bar down to your thighs.', 'Return overhead into the stretch.'],
    ['Lat isolation with no biceps involvement.', 'Keep your elbows soft and fixed.'],
    ['Bending your elbows into a pressdown.', 'Rocking your torso.']);
  x('db_shrug', 'Dumbbell Shrug', 'shrug', 'dumbbell', 'i', ['back'], [], 10, 15, 60, 2, '',
    ['Stand tall with heavy dumbbells at your sides.', 'Shrug straight up towards your ears.', 'Hold, then lower fully.'],
    ['Straight up and down: no rolling.', 'Use straps if your grip gives out first.'],
    ['Rolling your shoulders.', 'Tiny reps.']);

  // ---------------------------------------------------------------- arms
  x('db_curl', 'Dumbbell Curl', 'biceps', 'dumbbell', 'i', ['biceps'], [], 10, 12, 60, 2, '',
    ['Stand with the dumbbells at your sides, palms forward.', 'Curl up without your elbows moving forward.', 'Lower fully.'],
    ['A full lowering every rep.', 'Log one dumbbell.'],
    ['Swinging your torso.', 'Elbows drifting forward.']);
  x('incline_db_curl', 'Incline Dumbbell Curl', 'biceps', 'dumbbell', 'i', ['biceps'], [], 10, 12, 60, 2, '',
    ['Bench at 45–60°, arms hanging straight down behind your torso.', 'Curl without your elbows moving forward.', 'Lower all the way into the stretch.'],
    ['The stretched position loads the long head.', 'Go lighter than you would for standing curls.'],
    ['Elbows swinging forward.', 'Cutting the stretch.'], 'Lengthened-position bias');
  x('barbell_curl', 'Barbell / EZ-Bar Curl', 'biceps', 'barbell', 'i', ['biceps'], [], 8, 12, 60, 2.5, '',
    ['Shoulder-width grip, elbows at your sides.', 'Curl to your upper chest.', 'Lower under control.'],
    ['An EZ bar is easier on the wrists.', 'Stay tall.'],
    ['Hip-thrusting the bar up.', 'Half reps.']);
  x('hammer_curl', 'Hammer Curl', 'biceps', 'dumbbell', 'i', ['biceps'], [], 10, 12, 60, 2, '',
    ['Neutral grip, thumbs up.', 'Curl up.', 'Lower fully.'],
    ['Also trains the brachialis and forearms.', 'Alternate arms or curl both together.'],
    ['Swinging.', 'Short reps.']);
  x('bayesian_curl', 'Bayesian Cable Curl', 'biceps', 'cable', 'i', ['biceps'], [], 10, 15, 60, 2.5, 'side',
    ['Low pulley behind you, facing away, arm trailing behind your body.', 'Curl forward and up.', 'Return slowly into the stretch.'],
    ['Constant tension through the stretched position.', 'Count reps per arm.'],
    ['Your arm drifting forward.', 'Rushing.'], 'Lengthened-position bias');
  x('preacher_curl', 'Preacher Curl', 'biceps', 'machine', 'i', ['biceps'], [], 10, 12, 60, 2.5, '',
    ['Armpits snug over the pad.', 'Curl up.', 'Lower to almost straight.'],
    ['Control the bottom: the muscle is under the most tension there.', 'No bouncing at the bottom.'],
    ['Lifting your hips.', 'Dropping into lockout.']);
  x('tricep_pushdown', 'Triceps Pushdown', 'triceps', 'cable', 'i', ['triceps'], [], 12, 15, 60, 2.5, '',
    ['Elbows pinned at your sides.', 'Push down until your arms are fully straight.', 'Return until your forearms are just past parallel.'],
    ['Spread the rope apart at the bottom.', 'Your upper arms stay still.'],
    ['Elbows flaring out.', 'Leaning over the weight.']);
  x('overhead_cable_ext', 'Overhead Cable Triceps Extension', 'triceps', 'cable', 'i', ['triceps'], [], 12, 15, 75, 2.5, '',
    ['Face away from the pulley with the rope behind your head.', 'Extend your arms forward and up.', 'Return deep behind your head.'],
    ['Grew the triceps more than pushdowns in a 12-week study (Maeo et al., 2023).', 'Keep your elbows pointing forward.'],
    ['Flaring your elbows.', 'A short stretch.'], 'Lengthened-position bias');
  x('skullcrusher', 'EZ-Bar Skullcrusher', 'triceps', 'barbell', 'i', ['triceps'], [], 10, 12, 75, 2.5, '',
    ['Lie on a bench holding the EZ bar over your forehead.', 'Lower it behind your head, bending only at the elbows.', 'Extend back up.'],
    ['Taking the bar behind your head lengthens the long head.', 'Stay controlled near your face.'],
    ['Elbows flaring wide.', 'Turning it into a press.']);
  x('db_overhead_ext', 'Dumbbell Overhead Triceps Extension', 'triceps', 'dumbbell', 'i', ['triceps'], [], 10, 15, 75, 2, '',
    ['Hold one dumbbell overhead with both hands.', 'Lower it behind your head.', 'Extend back up.'],
    ['A long-head stretch, like the cable version.', 'Seated with back support is more stable.'],
    ['Arching your lower back.', 'Elbows splaying out.']);

  // ---------------------------------------------------------------- core
  x('ab_wheel', 'Ab Wheel Rollout', 'core', 'bodyweight', 'i', ['core'], [], 8, 12, 60, 2.5, 'added',
    ['Kneel holding the wheel under your shoulders.', 'Roll out as far as you can without your lower back sagging.', 'Pull back using your abs.'],
    ['Posteriorly tilt your pelvis: tuck your tailbone.', 'Extend the range as you get stronger.'],
    ['Lower back sagging.', 'Hips leading the return.']);
  x('plank', 'Plank', 'core', 'bodyweight', 'i', ['core'], [], 30, 60, 60, 2.5, 'added timed',
    ['Forearms under your shoulders, body straight.', 'Squeeze your glutes and brace.', 'Hold for the target seconds.'],
    ['Log seconds as reps.', 'Squeeze everything: a hard 30 seconds beats a sloppy two minutes.'],
    ['Hips sagging or piking.', 'Holding your breath.']);
  x('hanging_leg_raise', 'Hanging Leg Raise', 'core', 'bodyweight', 'i', ['core'], [], 8, 15, 60, 2.5, 'added',
    ['Dead hang from a bar.', 'Raise your legs by curling your pelvis up.', 'Lower without swinging.'],
    ['Think about rolling your pelvis up, not just lifting your legs.', 'Bend your knees to make it easier.'],
    ['Swinging.', 'Only hip flexors: legs up but pelvis still.']);
  x('cable_crunch', 'Cable Crunch', 'core', 'cable', 'i', ['core'], [], 10, 15, 60, 2.5, '',
    ['Kneel facing a high pulley, rope beside your head.', 'Crunch down by flexing your spine.', 'Return to a stretch.'],
    ['Your hips stay still: it\'s your spine that moves.', 'Exhale hard as you crunch.'],
    ['Sitting back to pull with your hips.', 'Pulling with your arms.']);
  x('pallof_press', 'Pallof Press', 'core', 'cable', 'i', ['core'], [], 10, 12, 60, 2.5, 'side',
    ['Stand side-on to a chest-height cable, handle at your chest.', 'Press straight out and resist the rotation.', 'Bring it back slowly.'],
    ['Anti-rotation work: don\'t let the cable turn you.', 'Count reps per side.'],
    ['Twisting.', 'Standing too close.']);


  // ---------------------------------------------------------------- Pace additions: cardio, floor, supported
  x('recumbent_bike', 'Recumbent Bike', 'cardio', 'machine', 'i', ['quads'], ['glutes', 'hamstrings'], 10, 20, 60, 1, 'timed',
    ['Sit back in the seat and set it so your knee keeps a slight bend at the furthest point of the pedal.', 'Pedal at a pace where you can talk in short sentences.', 'Ease off for the last 2 minutes before you get up.'],
    ['Log the resistance level as Level and the time as Minutes.', 'Lying back keeps blood from pooling in your legs, which is why POTS programs start here.', 'Stand up slowly when you finish: sit for a moment and pump your ankles first.'],
    ['Starting too hard: it should feel steady, not breathless.', 'Getting straight up and walking off.'], 'POTS-friendly cardio');
  x('rowing_machine', 'Rowing Machine', 'cardio', 'machine', 'i', ['back', 'quads'], ['hamstrings', 'glutes', 'biceps'], 10, 20, 60, 1, 'timed',
    ['Strap your feet in, sit tall, arms straight.', 'Drive with your legs, then lean back slightly, then pull the handle to your lower ribs.', 'Return in reverse: arms, body, then knees.'],
    ['Log the damper or resistance setting as Level and the time as Minutes.', 'Seated and horizontal, so it is a POTS-friendly option.', 'Keep the stroke smooth: no yanking or overarching.'],
    ['Pulling with your arms first.', 'Overextending your knees or elbows at the end of each stroke.'], 'POTS-friendly cardio');
  x('glute_bridge', 'Glute Bridge', 'glute', 'bodyweight', 'c', ['glutes'], ['hamstrings'], 10, 15, 75, 2, 'added',
    ['Lie on your back, knees bent, feet flat and hip-width apart.', 'Breathe out and push through your heels to lift your hips into a straight line from knees to shoulders.', 'Pause, then lower slowly.'],
    ['Log ADDED weight (a dumbbell on your hips). 0 is fine.', 'Squeeze your glutes. Don\'t push your lower back into an arch.', 'Roll onto your side and sit up slowly when finished.'],
    ['Arching through the lower back at the top.', 'Pushing through your toes instead of your heels.']);
  x('clamshell', 'Side-Lying Clamshell', 'glute', 'bodyweight', 'i', ['glutes'], [], 12, 20, 45, 1, 'side added',
    ['Lie on your side, hips and knees bent, feet together.', 'Keeping your feet touching, lift your top knee without rolling your hips back.', 'Lower slowly.'],
    ['Use a band above your knees and log its level as Added kg (0, 1, 2…).', 'Small, controlled range: hip stability matters more than height.'],
    ['Rolling your pelvis back to get more height.', 'Rushing the reps.']);
  x('dead_bug', 'Dead Bug', 'core', 'bodyweight', 'i', ['core'], [], 6, 10, 60, 1, 'side added',
    ['Lie on your back with your arms pointing at the ceiling and your knees bent at 90° above your hips.', 'Breathe out and slowly lower one arm and the opposite leg towards the floor while keeping your lower back gently down.', 'Return and swap sides.'],
    ['Count reps per side.', 'Only go as low as you can keep your back still.', 'Exhale through the effort: don\'t hold your breath.'],
    ['Lower back arching off the floor.', 'Moving fast.']);
  x('bird_dog', 'Bird Dog', 'core', 'bodyweight', 'i', ['core'], ['glutes', 'back'], 6, 10, 60, 1, 'side added',
    ['On hands and knees, with hands under your shoulders and knees under your hips.', 'Slowly reach one arm forward and the opposite leg back until each is level with your body.', 'Hold a breath\'s length, return, swap.'],
    ['Keep elbows and knees soft, not locked.', 'Imagine a glass of water balanced on your lower back.'],
    ['Overarching your back to lift the leg higher.', 'Locking out your elbow.']);
  x('side_plank_knee', 'Side Plank (from knees)', 'core', 'bodyweight', 'i', ['core'], ['glutes', 'shoulders'], 15, 40, 60, 1, 'side added timed',
    ['Lie on your side propped on your forearm, elbow under your shoulder, knees bent.', 'Lift your hips so your body forms a line from knees to head.', 'Hold, breathing normally.'],
    ['Log seconds per side as reps.', 'Push the floor away so you don\'t sink into your shoulder.'],
    ['Sagging hips.', 'Holding your breath.']);
  x('box_squat', 'Box Squat to Bench', 'squat', 'dumbbell', 'c', ['quads', 'glutes'], ['core'], 8, 12, 120, 2, 'added',
    ['Stand in front of a bench, feet shoulder-width, holding a dumbbell at your chest (or nothing).', 'Sit back under control until you lightly touch the bench.', 'Breathe out and stand up, finishing with soft knees.'],
    ['Log ADDED weight (0 = bodyweight).', 'Touch the bench, don\'t flop onto it.', 'The bench sets a safe depth for hypermobile knees and hips.'],
    ['Snapping your knees straight at the top.', 'Collapsing onto the bench.']);
  x('incline_push_up', 'Incline Push-Up', 'h_push', 'bodyweight', 'c', ['chest'], ['triceps', 'shoulders', 'core'], 8, 15, 90, 1, 'added',
    ['Hands on a bench or bar slightly wider than your shoulders, body in a straight line.', 'Lower your chest towards the bench under control.', 'Press back up, stopping just short of locking your elbows.'],
    ['The higher the surface, the easier it is. Lower it over the weeks to progress.', 'Log ADDED weight (normally 0).'],
    ['Hips sagging.', 'Elbows snapping into lockout.']);
  x('db_floor_press', 'Dumbbell Floor Press', 'h_push', 'dumbbell', 'c', ['chest', 'triceps'], ['shoulders'], 10, 15, 90, 1, '',
    ['Lie on the floor, knees bent, a dumbbell in each hand above your chest.', 'Lower until your upper arms rest lightly on the floor.', 'Press back up without fully locking your elbows.'],
    ['The floor limits shoulder range, a safe choice for hypermobile shoulders.', 'Log the weight of one dumbbell.', 'Roll to your side and sit up slowly afterwards.'],
    ['Bouncing your elbows off the floor.', 'Flaring your elbows out to 90°.']);
  x('seated_db_curl', 'Seated Dumbbell Curl', 'biceps', 'dumbbell', 'i', ['biceps'], [], 10, 15, 60, 1, '',
    ['Sit tall on a bench with back support, dumbbells at your sides.', 'Curl up without your elbows moving forward.', 'Lower slowly, stopping just short of a locked elbow.'],
    ['Log one dumbbell.', 'Seated keeps it POTS-friendly.'],
    ['Swinging.', 'Hyperextending your elbows at the bottom.']);
  // ---------------------------------------------------------------- At-home rehab (thoracic outlet / rib resection)
  // noLoad: nothing to lift, so the app only asks for reps or seconds. inc 0 + fixed rep targets.
  function r(id, name, pri, flags, steps, cues, avoid, care) {
    x(id, name, 'rehab', 'home', 'i', pri, [], 1, 2, 30, 0, flags, steps, cues, avoid);
    var e = LIST[LIST.length - 1]; e.noLoad = true; e.care = care || '';
  }
  r('breathing', 'Belly Breathing', ['core'], '',
    ['Lie on your back or sit supported, one hand on your belly.', 'Breathe in slowly through your nose so your belly (not your chest or shoulders) rises.', 'Breathe out slowly. Count one breath per rep.'],
    ['Keep your shoulders and neck relaxed. Breathing with the neck muscles adds pressure around the thoracic outlet.'],
    ['Lifting your shoulders as you breathe in.'], 'Good for POTS symptoms too. Slow breathing can calm a racing heart.');
  r('chin_tuck', 'Chin Tuck', ['back'], '',
    ['Sit or lie with your head supported.', 'Gently slide your chin straight back, as if making a double chin.', 'Hold 3 seconds, relax.'],
    ['Small movement. You should feel a gentle stretch at the base of your skull.'],
    ['Nodding down instead of sliding back.', 'Forcing it.']);
  r('neck_rotation', 'Gentle Neck Turns', ['back'], 'side',
    ['Sit tall.', 'Slowly turn your head to look over one shoulder, only as far as comfortable.', 'Return to centre. Count reps per side.'],
    ['Stay well inside a comfortable range.'],
    ['Pushing into pain or pulling at the scar.'], 'Hypermobility: stay mid-range and don\'t chase end range.');
  r('shoulder_blade_squeeze', 'Shoulder Blade Squeeze', ['back'], '',
    ['Sit tall with your arms resting by your sides.', 'Gently draw your shoulder blades back and slightly down.', 'Hold 3 seconds, relax.'],
    ['About 30% effort. It\'s a gentle set, not a hard squeeze.'],
    ['Shrugging up towards your ears.']);
  r('shoulder_roll', 'Shoulder Rolls', ['shoulders'], '',
    ['Sit tall, arms relaxed.', 'Slowly roll your shoulders up, back and down in a small circle.', 'Keep it smooth and pain-free.'],
    ['Small circles to begin with.'],
    ['Big forceful circles in the first weeks.']);
  r('table_slide', 'Table Slide', ['shoulders'], '',
    ['Sit beside a table with your forearm resting on a towel on it.', 'Slide your arm forward along the table, leaning your body slightly, then slide it back.', 'Weeks 1–2: keep your hand below shoulder height. Later, go further as comfortable.'],
    ['The table takes the weight of your arm, so your shoulder moves without lifting.', 'Do both arms.'],
    ['Lifting your arm off the table.', 'Going above shoulder height in weeks 1–2.'], 'Only the range your physio has shown you in the first two weeks.');
  r('hand_wrist', 'Hand & Wrist Pumps', ['biceps'], '',
    ['Rest your forearm on a pillow.', 'Make a gentle fist, then spread your fingers wide. Then bend your wrist up and down.', 'Bend and straighten your elbow slowly.'],
    ['Keeps circulation moving in the arm and hand.'],
    ['Squeezing hard.']);
  r('ankle_pumps', 'Ankle Pumps', ['calves'], '',
    ['Sit or lie down.', 'Point your toes away, then pull them back towards you.', 'Keep a steady rhythm.'],
    ['Your calf muscles pump blood back up from your legs. Do these before standing up if you have POTS.'],
    ['Rushing.']);
  r('walk', 'Gentle Walk', ['quads'], 'timed',
    ['Walk at an easy pace on a flat route, indoors or out.', 'Let your arms swing naturally. Don\'t carry bags.', 'Stop and sit if you feel light-headed.'],
    ['Easy pace: you should be able to chat.', 'Log the minutes walked.'],
    ['Carrying a bag or shopping on your arm.', 'Walking in the heat of the day (POTS).']);
  r('seated_march', 'Seated Marching', ['quads'], 'timed',
    ['Sit on a firm chair.', 'Lift one knee then the other in a steady march.', 'Keep your arms resting in your lap.'],
    ['The seated swap for walking on dizzy days. Log minutes.'],
    ['Leaning back.']);
  r('upper_trap_stretch', 'Upper Trap Stretch', ['back'], 'side timed',
    ['Sit tall, holding the side of the chair seat with one hand.', 'Gently tilt your ear towards the opposite shoulder.', 'Hold for the target seconds, breathing slowly.'],
    ['A gentle stretch only, with no tingling into the arm. Log seconds per side.'],
    ['Pulling your head with your hand.', 'Stretching into pins and needles.'], 'If tingling or numbness goes down your arm, ease off straight away.');
  r('neck_side_stretch', 'Front-of-Neck Side Stretch', ['back'], 'side timed',
    ['Sit tall with your shoulders relaxed.', 'Tilt your head slightly away and look a little upward.', 'Hold gently, breathing slowly.'],
    ['Targets the muscles at the front and side of the neck. Very gentle.', 'Log seconds per side.'],
    ['Forcing range.', 'Holding through arm symptoms.'], 'Your surgeon may have removed some of these muscles. Only do this if your physio has OK\'d it.');
  r('towel_chest_opener', 'Towel Roll Chest Opener', ['chest'], 'timed',
    ['Lie on your back on a bed with a rolled towel along your spine.', 'Rest your arms by your sides, palms up, and let your chest open.', 'Breathe slowly and relax for the target time.'],
    ['Keep your arms low, by your sides. Avoid big out-to-the-side stretches before week 8.', 'Log seconds.'],
    ['Taking your arms wide and overhead.'], 'Get up by rolling onto your side, and avoid pushing up hard through your arms.');
  r('stick_flexion', 'Assisted Arm Raise (lying)', ['shoulders'], '',
    ['Lie on your back holding a broom handle or towel in both hands.', 'Use both arms together to slowly raise it up and back, only as far as comfortable.', 'Lower slowly.'],
    ['Both arms share the load, so the shoulder moves with little effort.', 'Increase the range gradually over the weeks.'],
    ['Forcing past comfort.', 'Arching your back.']);
  r('nerve_glide', 'Nerve Glide (slider)', ['biceps'], 'side',
    ['Sit tall with your arm out to the side and below shoulder height, elbow bent.', 'Straighten your elbow while you tilt your head towards that arm. Then bend your elbow as you tilt your head away.', 'Smooth and gentle. Count reps per side.'],
    ['A "slider" moves the nerve without stretching it. You should feel little or nothing.'],
    ['Holding the stretched position.', 'Doing it if it brings on tingling that lingers.'], 'Only if your physio has shown you. Skip it on days your arm symptoms are up.');
  r('sit_to_stand', 'Sit to Stand (no hands)', ['quads', 'glutes'], '',
    ['Sit on a firm chair, arms crossed over your chest.', 'Lean forward and stand up without using your hands.', 'Sit back down slowly.'],
    ['No pushing through the arms. That is protected for 12 weeks after surgery.', 'Pause sitting before you stand if you feel light-headed.'],
    ['Pushing off the chair with your hands.', 'Standing up fast.']);
  r('band_row', 'Light Band Row', ['back'], '',
    ['Loop a light resistance band around a door handle at waist height. Sit or stand facing it.', 'Pull your elbows back by your sides, squeezing your shoulder blades gently.', 'Return slowly.'],
    ['Lightest band only. Elbows stay below shoulder height.', 'Stop if it brings on arm symptoms.'],
    ['Shrugging.', 'Using a heavy band.'], 'Weeks 6–8, if your surgeon and physio agree.');
  r('band_er', 'Light Band External Rotation', ['shoulders'], 'side',
    ['Stand or sit side-on to a door with a light band, a towel roll between your elbow and side.', 'Keep your elbow at your side and rotate your forearm outward a short way.', 'Return slowly. Count reps per side.'],
    ['Small range: no reaching back. Extreme outward rotation stays protected for at least 8 weeks.'],
    ['Letting your elbow drift away from your side.', 'Rotating to the end of range.'], 'Weeks 6–8, if your surgeon and physio agree.');
  r('heel_raise_home', 'Heel Raises (fingertip support)', ['calves'], '',
    ['Stand facing a kitchen bench, fingertips resting on it for balance only.', 'Rise up onto your toes, pause, lower slowly.', 'Keep your knees soft.'],
    ['Good calf muscle pump for POTS.', 'Fingertips only: no leaning weight through your arms.'],
    ['Leaning on the bench.']);
  r('heel_tap', 'Heel Taps (lying)', ['core'], 'side',
    ['Lie on your back, knees bent, arms resting by your sides.', 'Keeping your lower back gently down, slowly lower one foot to tap the bed, then return.', 'Alternate sides. Count reps per side.'],
    ['A dead bug with the arms resting, so no shoulder load.'],
    ['Lower back arching.', 'Holding your breath.']);
  r('bed_exit', 'Getting Out of Bed (practice)', ['core'], '',
    ['Lie on your back, bend your knees, and roll onto your side as one piece.', 'Let your legs drop off the edge of the bed as you push up with your lower arm only lightly, using your legs as a counterweight.', 'Sit for a few breaths before standing.'],
    ['Practise now so it is automatic after surgery, when pushing hard through the arms is off-limits.', 'Sitting for a moment before standing helps with POTS.'],
    ['Sitting straight up using your stomach muscles and both arms.', 'Standing up quickly.'], 'Your physio may show you a slightly different technique. Use theirs.');

  // Upright exercises (relevant for orthostatic intolerance / POTS).
  ['back_squat', 'front_squat', 'pause_squat', 'goblet_squat', 'walking_lunge', 'reverse_lunge', 'step_up', 'bulgarian_split_squat', 'deadlift',
   'trap_bar_deadlift', 'rdl', 'db_rdl', 'single_leg_rdl', 'good_morning', 'standing_calf_raise', 'ohp', 'db_lateral_raise', 'cable_lateral_raise',
   'face_pull', 'rear_delt_fly', 'barbell_row', 'tbar_row', 'db_shrug', 'db_curl', 'barbell_curl', 'hammer_curl', 'bayesian_curl', 'tricep_pushdown',
   'overhead_cable_ext', 'pallof_press', 'cable_fly', 'straight_arm_pulldown', 'box_squat', 'walk', 'heel_raise_home', 'sit_to_stand'].forEach(function (id) { var e = LIST.find(function (z) { return z.id === id; }); if (e) e.standing = true; });
  // Seated or lying swap used on dizzy days.
  var SEATED_ALT = { box_squat: 'leg_press', step_up: 'leg_press', standing_calf_raise: 'seated_calf_raise', pallof_press: 'dead_bug', goblet_squat: 'leg_press',
    db_curl: 'seated_db_curl', walk: 'seated_march', heel_raise_home: 'ankle_pumps', sit_to_stand: 'glute_bridge', face_pull: 'reverse_pec_deck', tricep_pushdown: 'overhead_cable_ext', reverse_lunge: 'leg_press', db_rdl: 'seated_leg_curl', rdl: 'seated_leg_curl' };
  Object.keys(SEATED_ALT).forEach(function (k) { var e = LIST.find(function (z) { return z.id === k; }); if (e) e.seatedAlt = SEATED_ALT[k]; });
  // Cardio machines log Level x Minutes.
  LIST.forEach(function (e) { if (e.pattern === 'cardio') { e.cardio = true; e.wLabel = 'Level'; e.rLabel = 'Minutes'; } });
  // Walking/marching: minutes only, nothing to set.
  ['walk', 'seated_march'].forEach(function (id) { var e = LIST.find(function (z) { return z.id === id; }); e.cardio = true; e.timed = false; e.rLabel = 'Minutes'; });
  // Joint-care notes for hypermobility, shown on the exercise card and in form tips.
  var CARE = {
    leg_press: 'Stop just short of locking your knees at the top. Keep a soft bend.',
    leg_extension: 'Control the top: no snapping the knee straight. Pause just short of lockout.',
    seated_leg_curl: 'Smooth and controlled. Avoid jerking out of the stretched position.',
    lat_pulldown: 'Stop the top stretch before your shoulders feel loose or "hanging".',
    machine_shoulder_press: 'Use a range that feels stable: stop the bottom at ear level and the top short of lockout.',
    hip_abduction: 'Mid-range only. Do not force the widest position.',
    seated_calf_raise: 'Your calf muscles pump blood back up from your legs: a useful exercise for POTS.',
    standing_calf_raise: 'Calf raises help the calf muscle pump. Hold a rail and keep your knees soft.',
    step_up: 'Use a low box and hold a rail. Stand up slowly, and sit between sets if you get light-headed.',
    pallof_press: 'Keep sets short; sit between sets if you get light-headed.',
    box_squat: 'Stand up slowly and sit between sets if you get light-headed. Hold no weight until your physio clears arm loading.',
    seated_cable_row: 'Light weight, elbows below shoulder height. Stop if it brings on arm tingling.',
    chest_supported_row: 'Light weight, elbows below shoulder height. Stop if it brings on arm tingling.',
    recumbent_bike: 'Rest your hands lightly on the grips. Don\'t brace or pull with your arms.'
  };
  Object.keys(CARE).forEach(function (k) { var e = LIST.find(function (z) { return z.id === k; }); if (e) e.care = CARE[k]; });

  var MAP = {};
  LIST.forEach(function (e) { MAP[e.id] = e; });

  root.MUSCLES = MUSCLES;
  root.PATTERNS = PATTERNS;
  root.EXERCISES = LIST;
  root.EX = MAP;
  if (typeof module !== 'undefined' && module.exports) module.exports = { MUSCLES: MUSCLES, PATTERNS: PATTERNS, EXERCISES: LIST, EX: MAP };
})(typeof window !== 'undefined' ? window : globalThis);
