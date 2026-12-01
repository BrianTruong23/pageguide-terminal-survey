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
    title: 'Which PageGuide workflows would you use?',
    hint: 'Select all that interest you. The pictured workflows are examples, not activities you tried in this study.',
    exclusive: ['None of these', 'I’m not sure'],
    options: [
      { value: 'Understanding and verifying a change' },
      { value: 'Finding a logic bug' },
      { value: 'Spotting unnecessary code' },
      { value: 'PDF & papers', detail: 'Check a highlighted passage on the original PDF page.', image: 'workflow-pdf.png', imageAlt: 'PageGuide terminal showing a quoted PDF passage and its highlighted location on the original page.' },
      { value: 'Git diff', detail: 'Follow a source-linked summary of changes as you save.', image: 'workflow-git-diff.png', imageAlt: 'PageGuide diff watcher summarizing changes to two files with cited line ranges.' },
      { value: 'Track agents', detail: 'Review evidence from multiple coding agents in one dashboard.', image: 'workflow-track-agents.png', imageAlt: 'PageGuide dashboard listing work from Pi, Codex and Claude with their tasks and repositories.' },
      { value: 'Big arrow on screen', detail: 'See the next control to click, one step at a time.', image: 'workflow-big-arrow.png', imageAlt: 'Saved Stickies screenshot with a large orange PageGuide arrow pointing to the note collapse control.' },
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
