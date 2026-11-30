export const understandingChecks = [
  [
    {
      question: 'Where is “Hello, Sam!” actually created?',
      choices: [
        { id: 'homepage', text: 'The homepage link already contains the full greeting.' },
        { id: 'greeting', text: 'The greeting(name) function inserts Sam into the greeting string.' },
        { id: 'query', text: 'Reading the name from the URL creates the full greeting by itself.' },
        { id: 'unsure', text: 'I’m not sure.' },
      ], correct: 'greeting',
    },
    {
      question: 'Which change makes an unnamed visit say “Hello, friend!” while keeping Sam’s greeting?',
      choices: [
        { id: 'all', text: 'Always pass "friend" to greeting(), regardless of the URL.' },
        { id: 'rename', text: 'Change the Visit as Sam link to send name=friend.' },
        { id: 'fallback', text: 'Pass name or "friend" to greeting(), so only a blank name uses the fallback.' },
        { id: 'unsure', text: 'I’m not sure.' },
      ], correct: 'fallback',
    },
    {
      question: 'Which check best verifies that the requested change works?',
      choices: [
        { id: 'both', text: 'Open both homepage links: the unnamed visit should show Hello, friend! and Sam should still see Hello, Sam!.' },
        { id: 'homepage', text: 'Confirm that the homepage loads, without opening either link.' },
        { id: 'sam', text: 'Open only Visit as Sam; its greeting confirms the unnamed visit too.' },
        { id: 'unsure', text: 'I’m not sure.' },
      ], correct: 'both',
    },
  ],
  [
    {
      question: 'Why does a $55 order incorrectly get free shipping?',
      choices: [
        { id: 'threshold', text: 'The free-shipping threshold should be $55, not $50.' },
        { id: 'raw', text: 'Shipping uses the original $55 subtotal instead of the discounted $45, so it returns $0 instead of $5.' },
        { id: 'discount', text: 'The discount should be added to the subtotal before calculating shipping.' },
        { id: 'unsure', text: 'I’m not sure.' },
      ], correct: 'raw',
    },
  ],
  [
    {
      question: 'Which code could be removed without changing order_total’s behavior?',
      choices: [
        { id: 'calculation', text: 'Remove the total calculation; the return statement calculates it automatically.' },
        { id: 'last-return', text: 'Remove the final return total, keeping only the quantity == 1 branch.' },
        { id: 'branch', text: 'Remove the quantity == 1 branch and keep one return total, because both paths return the same value.' },
        { id: 'unsure', text: 'I’m not sure.' },
      ], correct: 'branch',
    },
  ],
];

export function understandingScores(answers) {
  const scores = {};
  let total = 0;
  understandingChecks.forEach((checks, scenario) => checks.forEach((check, step) => {
    const selected = answers[`understanding_${scenario}_${step}_choice`];
    // Legacy free-text answers have no choice ID: do not incorrectly mark them as wrong.
    if (!check.choices.some(choice => choice.id === selected)) return;
    const correct = selected === check.correct ? 1 : 0;
    scores[`understanding_${scenario}_${step}_correct`] = correct;
    total += correct;
  }));
  scores.understanding_total_correct = total;
  scores.understanding_total_answered = Object.keys(scores).filter(key => /^understanding_\d_\d_correct$/.test(key)).length;
  return scores;
}
