// Elapsed wall-clock time: includes idle/background time and survives refreshes.
// Completion freezes the original study timing, including while answers are reviewed.
export function startTiming(stage = 0, now = Date.now()) {
  return { activeStage: stage, checkpointAt: now, stageMs: {}, completed: stage >= 8 };
}

export function transitionTiming(timing, nextStage, now = Date.now()) {
  if (timing.completed) return timing;
  const stageMs = { ...timing.stageMs };
  if (timing.activeStage >= 0 && timing.activeStage < 8) {
    stageMs[timing.activeStage] = (stageMs[timing.activeStage] || 0) + Math.max(0, now - timing.checkpointAt);
  }
  return { ...timing, activeStage: nextStage, checkpointAt: now, stageMs, completed: nextStage >= 8 };
}

export function timingAnswers(timing, now = Date.now()) {
  const snapshot = transitionTiming(timing, timing.activeStage, now);
  const ms = snapshot.stageMs;
  const seconds = stages => Math.floor(stages.reduce((sum, stage) => sum + (ms[stage] || 0), 0) / 1000);
  return {
    timing_total_seconds: seconds([0, 1, 2, 3, 4, 5, 6, 7]),
    timing_A_seconds: seconds([0]),
    timing_B_seconds: seconds([1, 2, 3, 4, 5, 6]),
    timing_C_seconds: seconds([7]),
    timing_scenario_1_seconds: seconds([1, 2]),
    timing_scenario_2_seconds: seconds([3, 4]),
    timing_scenario_3_seconds: seconds([5, 6]),
  };
}

export function formatElapsed(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor(s / 60) % 60;
  const pad = value => String(value).padStart(2, '0');
  return `${hours ? pad(hours) + ':' : ''}${pad(minutes)}:${pad(s % 60)}`;
}
