export const finalQuestions = [
  {
    key: 'preferredEnvironment',
    title: 'Where would you prefer to use PageGuide Terminal?',
    hint: 'Select all the environments that would work for you.',
    exclusive: ['No preference'],
    options: [
      { value: 'IDE / coding tool', detail: 'Inside VS Code, Cursor, or a JetBrains IDE' },
      { value: 'Web interface', detail: 'In a browser' },
      { value: 'Standalone terminal', detail: 'In a separate terminal window' },
      { value: 'No preference', detail: 'Any of these would work for me' },
    ],
  },
  {
    key: 'mostUsefulTask',
    customKey: 'mostUsefulTaskOther',
    title: 'Which tasks, if any, did you find PageGuide useful for?',
    hint: 'Select all that apply. You can add more than one of your own tasks.',
    exclusive: ['None of these', 'I’m not sure'],
    options: [
      { value: 'Understanding and verifying a change' },
      { value: 'Finding a logic bug' },
      { value: 'Spotting unnecessary code' },
      { value: 'None of these' },
      { value: 'I’m not sure' },
    ],
  },
];

export function selectedFinalOptions(answers, question) {
  const value = answers[question.key];
  return Array.isArray(value) ? value : value ? [value] : [];
}

export function customFinalTasks(answers, question) {
  const value = answers[question.customKey];
  return Array.isArray(value) ? value : typeof value === 'string' && value.trim() ? [value.trim()] : [];
}

export function toggleFinalOption(answers, question, option) {
  const selected = selectedFinalOptions(answers, question).filter(value => value !== 'Other');
  if (selected.includes(option)) return selected.filter(value => value !== option);
  return question.exclusive.includes(option) ? [option] : [...selected.filter(value => !question.exclusive.includes(value)), option];
}

export function missingFinalQuestions(answers) {
  return finalQuestions.filter(question => {
    const selected = selectedFinalOptions(answers, question);
    const custom = question.customKey ? customFinalTasks(answers, question) : [];
    const hasChoice = selected.some(value => question.options.some(option => option.value === value));
    const exclusive = selected.some(value => question.exclusive.includes(value));
    if (exclusive && (selected.length > 1 || custom.length)) return true;
    return !hasChoice && !custom.length;
  });
}

export function finalQuestionsComplete(answers) {
  return missingFinalQuestions(answers).length === 0;
}
