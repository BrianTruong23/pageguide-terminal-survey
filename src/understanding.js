// One understanding check at the end of each scenario.
// Existing answer keys are retained so historical spreadsheet columns stay compatible.
export const understandingChecks = [
  {
    answerKey: 'understanding_0_2_choice',
    question: 'Why does the updated greeting show “Hello, friend!” for an unnamed visit while still showing “Hello, Sam!” for Sam?',
    choices: [
      { id: 'all', text: 'The greeting function replaces every visitor’s name with "friend".' },
      { id: 'fallback', text: 'Inside greeting(), if not name assigns "friend" only for an empty name. Sam skips that branch, then the function returns the greeting.' },
      { id: 'link', text: 'The homepage links create the greeting text without using greeting().' },
      { id: 'unsure', text: 'I’m not sure.' },
    ], correct: 'fallback',
  },
  {
    answerKey: 'understanding_1_0_choice',
    question: 'Why does a $55 order incorrectly get free shipping?',
    choices: [
      { id: 'threshold', text: 'The free-shipping threshold should be $55, not $50.' },
      { id: 'raw', text: 'Shipping uses the original $55 subtotal instead of the discounted $45, so it returns $0 instead of $5.' },
      { id: 'discount', text: 'The discount should be added to the subtotal before calculating shipping.' },
      { id: 'unsure', text: 'I’m not sure.' },
    ], correct: 'raw',
  },
  {
    answerKey: 'understanding_2_0_choice',
    question: 'Which code could be removed without changing order_total’s behavior?',
    choices: [
      { id: 'calculation', text: 'Remove the total calculation; the return statement calculates it automatically.' },
      { id: 'last-return', text: 'Remove the final return total, keeping only the quantity == 1 branch.' },
      { id: 'branch', text: 'Remove the quantity == 1 branch and keep one return total, because both paths return the same value.' },
      { id: 'unsure', text: 'I’m not sure.' },
    ], correct: 'branch',
  },
];

export function understandingScores(answers) {
  const scores = {};
  let total = 0, answered = 0;
  understandingChecks.forEach(check => {
    const selected = answers[check.answerKey];
    // Do not score legacy answers that do not match the current choices.
    if (!check.choices.some(choice => choice.id === selected)) return;
    const correct = selected === check.correct ? 1 : 0;
    scores[check.answerKey.replace('_choice', '_correct')] = correct;
    total += correct;
    answered++;
  });
  scores.understanding_total_correct = total;
  scores.understanding_total_answered = answered;
  return scores;
}
