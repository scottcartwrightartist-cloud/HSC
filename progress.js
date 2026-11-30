'use strict';

const CareProgress = (() => {
  const keyFor = module => `carequest.v1.module.${module.id}`;
  const initial = module => ({
    version: 1, moduleId: module.id, started: false, tutorial: 0,
    steps: Object.fromEntries(module.hazards.map(hazard => [hazard.id, -1])),
    mistakes: 0, finished: false, position: {...module.start}
  });

  function totals(module, state) {
    const completed = module.hazards.filter(hazard => state.steps[hazard.id] === hazard.steps.length);
    const safeActions = state.tutorial + module.hazards.reduce((sum, hazard) => {
      return sum + hazard.steps.slice(0, Math.max(0, state.steps[hazard.id])).filter(step => step.xp > 0).length;
    }, 0);
    const xp = module.tutorial.slice(0, state.tutorial).reduce((sum, step) => sum + step.xp, 0) +
      module.hazards.reduce((sum, hazard) => {
        return sum + hazard.steps.slice(0, Math.max(0, state.steps[hazard.id])).reduce((subtotal, step) => subtotal + step.xp, 0);
      }, 0);
    const badges = module.badges.filter(badge => state.tutorial === module.tutorial.length && completed.length >= badge.count);
    return {completed, safeActions, xp, badges};
  }

  function load(module, storage) {
    const state = initial(module);
    try {
      const saved = JSON.parse(storage.getItem(keyFor(module)));
      if (saved?.version !== state.version || saved.moduleId !== module.id || saved.started !== true) return state;
      state.started = true;
      if (Number.isInteger(saved.tutorial)) state.tutorial = Math.min(module.tutorial.length, Math.max(0, saved.tutorial));
      for (const hazard of module.hazards) {
        const step = saved.steps?.[hazard.id];
        if (Number.isInteger(step) && state.tutorial === module.tutorial.length) {
          state.steps[hazard.id] = Math.min(hazard.steps.length, Math.max(-1, step));
        }
      }
      state.mistakes = Number.isSafeInteger(saved.mistakes) && saved.mistakes > 0 ? saved.mistakes : 0;
      state.finished = saved.finished === true && totals(module, state).completed.length === module.hazards.length;
      if (Object.keys(module.start).every(key => Number.isFinite(saved.position?.[key]))) {
        state.position = Object.fromEntries(Object.keys(module.start).map(key => [key, saved.position[key]]));
      }
    } catch {}
    return state;
  }

  function save(module, state, storage) {
    try {
      storage.setItem(keyFor(module), JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function inspect(module, state, hazard) {
    if (state.finished || state.tutorial !== module.tutorial.length || state.steps[hazard.id] !== -1) return false;
    state.steps[hazard.id] = 0;
    return true;
  }

  function complete(state, hazard, expectedStep, correct = true) {
    if (state.finished || state.steps[hazard.id] !== expectedStep || !hazard.steps[expectedStep]) return false;
    if (!correct) {
      state.mistakes++;
      return false;
    }
    state.steps[hazard.id]++;
    return true;
  }

  function finish(module, state) {
    if (state.finished || totals(module, state).completed.length !== module.hazards.length) return false;
    state.finished = true;
    return true;
  }

  return {initial, totals, load, save, inspect, complete, finish};
})();
