export const finalQuestions = [
  {
    key: 'preferredEnvironment',
    title: 'Where would you prefer to use PageGuide Terminal?',
    hint: 'Choose the environment that would work best for you.',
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
    title: 'Which task, if any, did you find PageGuide most useful for?',
    hint: 'Choose the one task where it helped you most.',
    options: [
      { value: 'Understanding and verifying a change' },
      { value: 'Finding a logic bug' },
      { value: 'Spotting unnecessary code' },
      { value: 'None of these' },
      { value: 'I’m not sure' },
      { value: 'Other', detail: 'Write your own task below' },
    ],
  },
];

export function missingFinalQuestions(answers) {
  return finalQuestions.filter(question => {
    if (!question.options.some(option => option.value === answers[question.key])) return true;
    return Boolean(question.customKey && answers[question.key] === 'Other' && !String(answers[question.customKey] || '').trim());
  });
}

export function finalQuestionsComplete(answers) {
  return missingFinalQuestions(answers).length === 0;
}
