export const checkResponses = [
  'I check the agent’s work before deciding',
  'I usually accept it and move on',
  'It depends on the task',
];

export function migrateOtherChoices(answers) {
  const next = {...answers};
  if (typeof next.tasks === 'string' && next.tasks.trim()) next.tasks = [next.tasks.trim()];
  for (const [key, detail] of [
    ['agents', 'otherAgent'],
    ['tasks', 'taskOther'],
    ['reflection1', 'reflectionOther1'],
    ['reflection2', 'reflectionOther2'],
  ]) {
    if (!Array.isArray(next[key]) || !next[key].includes('Other')) continue;
    const custom = String(next[detail] || '').trim();
    next[key] = next[key].filter(value => value !== 'Other');
    if (custom && !next[key].includes(custom)) next[key].push(custom);
  }
  if (next.mostUsefulTask === 'Other') next.mostUsefulTask = [];
  if (next.check && !checkResponses.includes(next.check)) next.check = '';
  delete next.checkCustomOptions;
  return next;
}
