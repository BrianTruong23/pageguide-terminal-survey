export const caseLetters = ['A', 'B', 'C'];
export const fullStudy = { mode: 'full', assignedScenario: null, assignmentId: null };

export function validStudy(study) {
  return study?.mode === 'full' || (study?.mode === 'round-robin' && Number.isInteger(study.assignedScenario) && study.assignedScenario >= 0 && study.assignedScenario < 3 && typeof study.assignmentId === 'string' && study.assignmentId.length > 0);
}
export function requiredScenarios(study) {
  return study?.mode === 'round-robin' ? [study.assignedScenario] : [0, 1, 2];
}
export function firstScenarioStage(study) { return requiredScenarios(study)[0] * 2 + 1; }
export function canVisitStage(stage, study) {
  return stage === 0 || stage >= 7 || requiredScenarios(study).includes(Math.floor((stage - 1) / 2));
}
export function nextStudyStage(stage, study) {
  if (stage === 0) return firstScenarioStage(study);
  if (stage > 0 && stage < 7 && stage % 2 === 0 && study?.mode === 'round-robin') return 7;
  return stage + 1;
}
export function previousStudyStage(stage, study) {
  if (stage === 7) return requiredScenarios(study).at(-1) * 2 + 2;
  if (study?.mode === 'round-robin' && stage === firstScenarioStage(study)) return 0;
  return Math.max(0, stage - 1);
}
export function requiredCasesComplete(completed, study) {
  return requiredScenarios(study).every(index => completed[index]);
}
export function studyMetadata(study, completed) {
  const short = study?.mode === 'round-robin';
  return {
    survey_mode: short ? 'Round Robin' : 'Full',
    assigned_use_case: short ? caseLetters[study.assignedScenario] : '',
    completed_use_cases: requiredScenarios(study).filter(index => completed[index]).map(index => caseLetters[index]),
    required_use_cases: short ? 1 : 3,
    round_robin_assignment_id: short ? study.assignmentId : '',
  };
}
