'use strict';

(() => {
  const module = HazardHunter;
  const ward = HospitalWard;
  const engine = CareEngine;
  const progress = CareProgress;
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  const canvas = byId('world');
  const dialog = byId('dialog');
  const settingsKey = 'carequest.v1.settings';
  const defaults = {text: 1, sensitivity: 1, read: false, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches};
  let storage;
  try { storage = window.localStorage; } catch {}
  let settings = {...defaults};
  try {
    const saved = JSON.parse(storage?.getItem(settingsKey));
    if ([1, 1.15, 1.3].includes(saved?.text)) settings.text = saved.text;
    if (Number.isFinite(saved?.sensitivity)) settings.sensitivity = engine.clamp(saved.sensitivity, .5, 1.8);
    if (typeof saved?.read === 'boolean') settings.read = saved.read;
    if (typeof saved?.reduced === 'boolean') settings.reduced = saved.reduced;
  } catch {}
  let state = progress.load(module, storage);
  let player = {...state.position};
  let colliders = ward.colliders(state);
  if (!engine.clearAt(player.x, player.z, colliders)) player = {...module.start};
  let thirdPerson = false;
  let activeHazard = null;
  let target = null;
  let candidates = [];
  let goal = null;
  let warning = null;
  let renderer;
  let redraw = true;
  let feedbackTimer;
  let warningTimer;
  let last = performance.now();
  let stride = 0;
  let drag = null;
  let nextSave = 0;
  let moving = false;
  const keys = new Set();
  const touchKeys = new Set();
  const markers = [];
  const introCamera = {x: -8.3, y: 3.53, z: 8.2, yaw: .55, pitch: -.18, field: 1.04};
  const supportsSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function action(label, run, style = 'primary') {
    const button = element('button', label, style);
    button.type = 'button';
    button.addEventListener('click', run);
    return button;
  }
  function save() {
    state.position = {...player};
    byId('save-status').textContent = progress.save(module, state, storage) ?
      'Progress saved on this device' : 'Device storage unavailable';
  }
  function applySettings() {
    document.documentElement.style.setProperty('--type-scale', settings.text);
    try { storage?.setItem(settingsKey, JSON.stringify(settings)); } catch {}
  }
  function speak(text, force = false) {
    if (!supportsSpeech || (!settings.read && !force)) return;
    speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(text);
    line.lang = 'en-GB';
    line.rate = .88;
    speechSynthesis.speak(line);
  }
  function updateFeedback(message, isWarning = false) {
    const feedback = byId('feedback');
    feedback.classList.toggle('warning', isWarning);
    feedback.textContent = message;
    feedback.hidden = false;
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => { feedback.hidden = true; }, isWarning ? 15000 : 12000);
    speak(message);
  }
  function openDialog(kicker, title, content, actions, spoken = '') {
    keys.clear();
    touchKeys.clear();
    drag = null;
    byId('dialog-kicker').textContent = kicker;
    byId('dialog-title').textContent = title;
    byId('dialog-body').replaceChildren(...content);
    byId('dialog-actions').replaceChildren(...actions);
    const narration = [title, spoken || content.map(node => node.textContent).join(' ')].join('. ');
    if (supportsSpeech) byId('dialog-actions').append(action('Read aloud', () => speak(narration, true), 'secondary'));
    if (!dialog.open) dialog.showModal();
    const first = byId('dialog-actions').querySelector('button') || byId('close-dialog');
    first.focus();
    speak(narration);
  }
  function closeDialog() {
    if (dialog.open) dialog.close();
    if (supportsSpeech) speechSynthesis.cancel();
  }
  function term(text) {
    const paragraph = element('p');
    paragraph.append(element('strong', text));
    return paragraph;
  }

  function tutorial(index) {
    if (index === 0) {
      openDialog('FIRST SHIFT', 'Meet Morgan', [
        element('p', 'Welcome. I’m Morgan, your supervisor. A hazard is something that could cause harm. Today we’ll make the ward safer.'),
        element('p', 'First, go to the handwashing sink and practise cleaning your hands. The green marker will guide you.')
      ], [action('Find the sink', () => finishTutorial(index))]);
      return;
    }
    openDialog('HAND HYGIENE', 'Wash your hands', [
      element('p', 'Wet your hands and apply soap. Rub your palms, backs of hands, between fingers and around your thumbs.')
    ], [action('Wet, soap and rub', () => {
      openDialog('HAND HYGIENE', 'Rinse and dry', [
        element('p', 'Rub all surfaces for about 20 seconds in real life. Rinse the soap off and dry your hands well.')
      ], [action('Rinse and dry hands', () => finishTutorial(index))]);
    })]);
  }
  function finishTutorial(index) {
    if (state.tutorial !== index) return;
    state.tutorial++;
    afterAction();
    updateFeedback(index === 0 ? 'Induction started. Follow the green marker to the sink. +15 XP' :
      'Hands clean. Look for hazards across the ward. +35 XP · First steps badge earned');
  }

  function inspectHazard(hazard) {
    if (!progress.inspect(module, state, hazard)) return;
    activeHazard = hazard.id;
    save();
    updateInterface();
    openDialog('HAZARD SPOTTED', hazard.name, [element('p', hazard.why), term(hazard.term)],
      [action('Make it safe', closeDialog)]);
  }

  function actOnHazard(hazard, index, step) {
    activeHazard = hazard.id;
    if (!step.options) {
      resolveStep(hazard, index, step);
      return;
    }
    const choices = element('div', '', 'choices');
    const consequence = element('p', '', 'choice-feedback');
    consequence.setAttribute('role', 'status');
    consequence.hidden = true;
    for (const [label, correct, result] of step.options) {
      choices.append(action(label, () => {
        if (correct) {
          resolveStep(hazard, index, step);
          return;
        }
        progress.complete(state, hazard, index, false);
        save();
        consequence.textContent = result;
        consequence.hidden = false;
        speak(result);
        warning = hazard.id;
        rebuildProps();
        clearTimeout(warningTimer);
        warningTimer = setTimeout(() => {
          warning = null;
          rebuildProps();
        }, 5000);
      }, 'secondary choice'));
    }
    openDialog('MAKE IT SAFE', step.action, [element('p', step.prompt), choices, consequence], [],
      [step.prompt, ...step.options.map(([label]) => label)].join('. '));
    choices.firstElementChild.focus();
  }

  function resolveStep(hazard, index, step) {
    const before = progress.totals(module, state).badges.length;
    if (!progress.complete(state, hazard, index)) return;
    warning = null;
    clearTimeout(warningTimer);
    if (step.standClear && !engine.clearAt(player.x, player.z, ward.colliders(state))) {
      Object.assign(player, step.standClear);
    }
    const completed = state.steps[hazard.id] === hazard.steps.length;
    if (completed) activeHazard = null;
    afterAction();
    const earned = progress.totals(module, state).badges.slice(before);
    const reward = step.xp ? ` +${step.xp} XP` : '';
    const badge = earned.map(item => ` · ${item.name} badge earned`).join('');
    updateFeedback(step.feedback + reward + badge);
  }

  function afterAction() {
    closeDialog();
    save();
    updateInterface();
    rebuildProps();
  }

  function rebuildProps() {
    colliders = ward.colliders(state);
    renderer?.build(renderer.props, mesh => ward.props(mesh, state, player, warning));
    redraw = true;
  }

  function settingsPanel() {
    const fields = element('div', '', 'settings-list');
    const addField = (label, control) => {
      const row = element('label');
      row.append(element('span', label), control);
      fields.append(row);
    };
    const textSize = element('select');
    for (const [value, name] of [[1, 'Standard'], [1.15, 'Large'], [1.3, 'Extra large']]) {
      const option = element('option', name);
      option.value = value;
      textSize.append(option);
    }
    textSize.value = settings.text;
    textSize.addEventListener('change', () => { settings.text = Number(textSize.value); applySettings(); });
    addField('Text size', textSize);

    const sensitivity = element('input');
    Object.assign(sensitivity, {type: 'range', min: .5, max: 1.8, step: .1, value: settings.sensitivity});
    sensitivity.addEventListener('input', () => { settings.sensitivity = Number(sensitivity.value); applySettings(); });
    addField('Camera sensitivity', sensitivity);

    function option(label, key, enabled = true) {
      const input = element('input');
      Object.assign(input, {type: 'checkbox', checked: settings[key] && enabled, disabled: !enabled});
      input.addEventListener('change', () => {
        settings[key] = input.checked;
        applySettings();
        if (key === 'read') {
          if (settings.read) speak('Read aloud is on.');
          else speechSynthesis.cancel();
        }
      });
      addField(label, input);
    }
    option('Reduced motion', 'reduced');
    option(supportsSpeech ? 'Read dialogue aloud' : 'Read aloud unavailable', 'read', supportsSpeech);
    openDialog('GAME OPTIONS', 'Settings', [fields], [action('Done', closeDialog)], 'Adjust text size, camera sensitivity, reduced motion, and read aloud.');
    textSize.focus();
  }

  function report() {
    const summary = progress.totals(module, state);
    const stats = element('dl', '', 'report-stats');
    for (const [label, value] of [['Hazards resolved', `${summary.completed.length} / ${module.hazards.length}`], ['Safe actions', summary.safeActions], ['XP earned', summary.xp]]) {
      const cell = element('div');
      cell.append(element('dt', label), element('dd', String(value)));
      stats.append(cell);
    }
    const list = element('ul', '', 'report-list');
    for (const hazard of summary.completed) list.append(element('li', hazard.recap));
    const mistakeText = state.mistakes === 0 ? 'You made safe choices on the first try.' :
      `You tried ${state.mistakes} unsafe ${state.mistakes === 1 ? 'choice' : 'choices'} and completed all safety tasks.`;
    openDialog('END OF SHIFT', 'Shift report', [
      element('p', 'Morgan has signed off your ward safety check.'),
      stats, element('p', mistakeText),
      term('Safe practice to take into your next shift'), list,
      element('p', `Badges earned · ${summary.badges.map(badge => badge.name).join(', ')}`)
    ], [action('Back to ward', closeDialog), action('New shift', confirmRestart, 'secondary')]);
  }

  function confirmRestart() {
    openDialog('NEW SHIFT', 'Start a new shift?', [
      element('p', 'This replaces the anonymous Hazard Hunter progress saved on this device.')
    ], [action('Start new shift', () => {
      state = progress.initial(module);
      player = {...state.position};
      activeHazard = null;
      thirdPerson = false;
      byId('camera-label').textContent = 'First person';
      start();
    }), action('Keep this shift', report, 'secondary')]);
  }

  function at(point, actionLabel, run, kind = 'task') {
    return {...module.points[point], point, action: actionLabel, run, kind};
  }

  function updateTargets() {
    goal = null;
    candidates = [];
    target = null;
    byId('interaction').hidden = true;
    const objectiveText = byId('objective-text');
    byId('objective-label').textContent = 'CURRENT OBJECTIVE';
    if (!state.started || state.finished) return;

    const intro = module.tutorial[state.tutorial];
    if (intro) {
      goal = at(intro.point, intro.action, () => tutorial(state.tutorial));
      candidates.push(goal);
      objectiveText.textContent = intro.objective;
      return;
    }
    if (progress.totals(module, state).completed.length === module.hazards.length) {
      goal = at('supervisor', 'Finish your shift with Morgan', () => {
        if (progress.finish(module, state)) {
          afterAction();
          report();
        }
      });
      candidates.push(goal);
      objectiveText.textContent = 'Return to Morgan to finish your shift.';
      return;
    }
    objectiveText.textContent = 'Explore the ward and look for hazards.';
    // Complete the current hands-on task before handling other training props.
    const lock = state.steps['fire-exit'] === 1 ? 'fire-exit' :
      state.steps['contaminated-surface'] > 0 && state.steps['contaminated-surface'] < 5 ? 'contaminated-surface' : null;

    for (const hazard of module.hazards) {
      const index = state.steps[hazard.id];
      if (lock && lock !== hazard.id) continue;
      if (index === -1) {
        const item = at(hazard.point, 'Inspect this area', () => inspectHazard(hazard), 'hazard');
        candidates.push(item);
        if (hazard.id === activeHazard) {
          goal = item;
          objectiveText.textContent = `Look for a hazard near the ${hazard.zone.toLowerCase()}.`;
        }
      } else if (hazard.steps[index]) {
        const step = hazard.steps[index];
        const item = at(step.point, step.action, () => actOnHazard(hazard, index, step));
        item.selected = hazard.id === activeHazard || hazard.id === lock;
        candidates.push(item);
        if (item.selected) {
          goal = item;
          objectiveText.textContent = step.objective;
        }
      }
    }
    // Several tasks use the sink or bins. The selected task gets the shared interaction point.
    candidates.sort((a, b) => Number(Boolean(b.selected)) - Number(Boolean(a.selected)) || Number(b === goal) - Number(a === goal));
    candidates = candidates.filter((item, index, all) => all.findIndex(other => other.point === item.point) === index);
  }

  function updateInterface() {
    stage.classList.toggle('intro', !state.started);
    stage.classList.toggle('playing', state.started && !state.finished);
    byId('welcome').hidden = state.started;
    byId('camera').hidden = !state.started || state.finished;
    byId('reticle').hidden = !state.started || state.finished || thirdPerson;
    byId('objective').hidden = !state.started || state.finished;
    byId('touch-controls').hidden = !state.started || state.finished;
    byId('report-button').hidden = !state.finished;

    const summary = progress.totals(module, state);
    byId('hazard-count').textContent = summary.completed.length;
    byId('hazard-progress').value = summary.completed.length;
    byId('xp').textContent = summary.xp;
    byId('badge-count').textContent = `${summary.badges.length} / ${module.badges.length}`;
    byId('mission-status').textContent = state.finished ? 'Ward safety check complete.' :
      !state.started ? 'Start your shift to meet your supervisor.' :
      state.tutorial < module.tutorial.length ? 'First-shift induction in progress.' :
      summary.completed.length === module.hazards.length ? 'Ready for supervisor sign-off.' :
      'Choose a ward area to find your next task.';
    const list = byId('mission-list');
    list.replaceChildren();
    for (const hazard of module.hazards) {
      const index = state.steps[hazard.id];
      const done = index === hazard.steps.length;
      const enabled = state.started && state.tutorial === module.tutorial.length && !state.finished && !done;
      const row = element(enabled ? 'button' : 'div', '', 'mission-row');
      row.classList.toggle('done', done);
      row.classList.toggle('current', !done && hazard.id === activeHazard);
      if (enabled) {
        row.type = 'button';
        row.setAttribute('aria-pressed', String(hazard.id === activeHazard));
        row.addEventListener('click', () => {
          activeHazard = hazard.id === activeHazard ? null : hazard.id;
          updateInterface();
          [...list.querySelectorAll('button')].find(button => button.dataset.hazard === hazard.id)?.focus();
        });
        row.dataset.hazard = hazard.id;
      }
      const icon = element('span', done ? '✓' : hazard.icon, 'mission-symbol');
      icon.setAttribute('aria-hidden', 'true');
      const name = element('span', index < 0 ? hazard.zone : hazard.name);
      const status = element('span', done ? '✓' : index < 0 ? '○' : '◐', 'mission-state');
      status.setAttribute('aria-label', done ? 'Resolved' : index < 0 ? 'To investigate' : 'In progress');
      row.append(icon, name, status);
      const li = element('li');
      li.append(row);
      list.append(li);
    }
    const badgeList = byId('badges');
    badgeList.replaceChildren();
    for (const badge of module.badges) {
      const earned = summary.badges.includes(badge);
      const li = element('li', '', earned ? 'earned' : '');
      const icon = element('span', badge.symbol, 'badge-symbol');
      icon.setAttribute('aria-hidden', 'true');
      li.title = badge.description;
      li.setAttribute('aria-label', `${badge.name}, ${earned ? 'earned' : 'locked'}. ${badge.description}`);
      li.append(icon, element('span', badge.name));
      badgeList.append(li);
    }
    updateTargets();
    redraw = true;
  }

  function start() {
    state.started = true;
    keys.clear();
    afterAction();
    canvas.focus();
  }

  function toggleCamera() {
    if (!state.started || state.finished) return;
    thirdPerson = !thirdPerson;
    byId('camera-label').textContent = thirdPerson ? 'Third person' : 'First person';
    byId('reticle').hidden = thirdPerson;
    redraw = true;
    speak(thirdPerson ? 'Third person camera' : 'First person camera');
  }

  function interact() {
    if (target && !dialog.open) target.run();
  }

  function updateMarkers() {
    let used = 0;
    const nearby = [];
    for (const item of candidates) {
      const range = engine.distance(player, item);
      if (range > (item === goal ? 24 : 8) || range < .32) continue;
      const projection = renderer.project(item.x, item.height, item.z);
      if (!projection) continue;
      if (nearby.some(([x, y]) => Math.hypot(x - projection[0], y - projection[1]) < 2.7)) continue;
      nearby.push(projection);
      if (!markers[used]) {
        markers[used] = element('span', '', 'marker');
        byId('markers').append(markers[used]);
      }
      const marker = markers[used++];
      marker.hidden = false;
      marker.className = `marker ${item.kind === 'hazard' ? 'hazard' : ''} ${item === target || item === goal ? 'near' : ''}`;
      marker.textContent = item.kind === 'hazard' ? '?' : '◆';
      marker.style.left = `${projection[0]}%`;
      marker.style.top = `${projection[1]}%`;
    }
    for (let i = used; i < markers.length; i++) markers[i].hidden = true;
    if (!goal) return;
    const x = goal.x - player.x, z = goal.z - player.z;
    const range = Math.hypot(x, z);
    const relative = Math.atan2(x * Math.cos(player.yaw) + z * Math.sin(player.yaw),
      x * Math.sin(player.yaw) - z * Math.cos(player.yaw));
    const bearing = range < 1.5 ? 'NEARBY' :
      Math.abs(relative) < .45 ? 'AHEAD' :
      Math.abs(relative) > 2.5 ? 'BEHIND YOU' : relative < 0 ? 'TO YOUR LEFT' : 'TO YOUR RIGHT';
    byId('objective-label').textContent = `CURRENT OBJECTIVE · ${bearing}`;
  }

  const pressed = key => keys.has(key) || touchKeys.has(key);
  function run(now) {
    const dt = Math.min(.045, (now - last) / 1000);
    last = now;
    if (state.started && !state.finished && !dialog.open) {
      const forward = Number(pressed('w') || pressed('arrowup')) - Number(pressed('s') || pressed('arrowdown'));
      const strafe = Number(pressed('d')) - Number(pressed('a'));
      const turn = Number(pressed('arrowright')) - Number(pressed('arrowleft'));
      if (turn) {
        player.yaw += turn * dt * 1.6 * settings.sensitivity;
        redraw = true;
      }
      if (forward || strafe) {
        const carrying = state.steps['fire-exit'] === 1;
        engine.move(player, forward, strafe, dt, colliders, carrying ? 2.35 : 3.42);
        stride += dt * 11;
        moving = true;
        redraw = true;
      } else if (moving) {
        stride = 0;
        moving = false;
        redraw = true;
      }
      if (redraw && (moving || turn || drag) && now > nextSave) {
        save();
        nextSave = now + 1500;
      }
      const current = engine.targetFor(player, candidates, colliders);
      if (target !== current) {
        target = current;
        byId('interaction').hidden = !target;
        if (target) byId('interaction-label').textContent = target.action;
        redraw = true;
      }
    }
    if (redraw) {
      renderer.build(renderer.actors, mesh => {
        ward.actors(mesh, state, player, state.started && thirdPerson, settings.reduced ? 0 : Math.sin(stride) * .12);
      }, true);
      const camera = state.started ? engine.cameraFor(player, thirdPerson, colliders) : introCamera;
      renderer.draw(camera);
      updateMarkers();
      redraw = false;
    }
    requestAnimationFrame(run);
  }

  function hookControls() {
    canvas.tabIndex = -1;
    byId('start').addEventListener('click', start);
    byId('settings').addEventListener('click', settingsPanel);
    byId('camera').addEventListener('click', toggleCamera);
    byId('interact').addEventListener('click', interact);
    byId('report-button').addEventListener('click', report);
    byId('close-dialog').addEventListener('click', closeDialog);
    dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
    window.addEventListener('keydown', event => {
      const key = event.key.toLowerCase();
      if (!state.started || state.finished || dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'e', 'c'].includes(key)) {
        event.preventDefault();
        if (key === 'e' && !event.repeat) interact();
        else if (key === 'c' && !event.repeat) toggleCamera();
        else keys.add(key);
      }
    });
    window.addEventListener('keyup', event => { keys.delete(event.key.toLowerCase()); });
    window.addEventListener('blur', () => { keys.clear(); touchKeys.clear(); drag = null; });
    window.addEventListener('resize', () => { redraw = true; });
    window.addEventListener('pagehide', () => { if (state.started) save(); });
    canvas.addEventListener('pointerdown', event => {
      if (!state.started || state.finished || event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
      canvas.focus();
    });
    canvas.addEventListener('pointermove', event => {
      if (drag?.id !== event.pointerId) return;
      const sensitivity = .0048 * settings.sensitivity;
      player.yaw += (event.clientX - drag.x) * sensitivity;
      player.pitch = engine.clamp(player.pitch - (event.clientY - drag.y) * sensitivity, -.80, .43);
      drag.x = event.clientX;
      drag.y = event.clientY;
      redraw = true;
    });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(name, event => { if (drag?.id === event.pointerId) drag = null; });
    }
    for (const button of document.querySelectorAll('.dpad button')) {
      const key = button.dataset.key;
      button.addEventListener('pointerdown', event => {
        button.setPointerCapture(event.pointerId);
        touchKeys.add(key);
      });
      for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(name, () => touchKeys.delete(key));
      }
    }
  }

  applySettings();
  try {
    renderer = new engine.Renderer(canvas, ward.labels);
    renderer.build(renderer.static, ward.base);
    rebuildProps();
  } catch (error) {
    console.error(error);
    const message = byId('graphics-error');
    message.textContent = 'The 3D ward needs WebGL. Try opening this game in a current browser with graphics acceleration enabled.';
    message.hidden = false;
    byId('start').disabled = true;
    return;
  }
  hookControls();
  updateInterface();
  if (state.started) save();
  requestAnimationFrame(run);
})();
