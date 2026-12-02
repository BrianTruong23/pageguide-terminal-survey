// One understanding check at the end of each scenario.
// Existing answer keys are retained so historical spreadsheet columns stay compatible.
export const understandingChecks = [
  {
    answerKey: 'understanding_0_2_choice',
    question: 'What did the agent change?',
    choices: [
      { id: 'all', text: 'Changed every visitor’s name to “friend”.', reference: 'greeting() · app.py lines 6–9' },
      { id: 'fallback', text: 'Added a check that changes an empty name to “friend”.', reference: 'greeting() · app.py lines 6–9' },
      { id: 'link', text: 'Put the greeting text in the homepage links.', reference: 'Homepage links · guide.html lines 12–13' },
      { id: 'unsure', text: 'I’m not sure.' },
    ], correct: 'fallback',
  },
  {
    answerKey: 'understanding_1_0_choice',
    question: 'Why does a $55 order incorrectly get free shipping?',
    choices: [
      { id: 'threshold', text: 'The free-shipping threshold should be $55, not $50.', reference: 'shipping_fee() · checkout.py lines 9–11' },
      { id: 'raw', text: 'Shipping uses the original $55 subtotal instead of the discounted $45, so it returns $0 instead of $5.', reference: 'quote_shipping() · checkout.py lines 14–17' },
      { id: 'discount', text: 'The discount should be added to the subtotal before calculating shipping.', reference: 'discounted_subtotal() · checkout.py lines 4–6' },
      { id: 'unsure', text: 'I’m not sure.' },
    ], correct: 'raw',
  },
  {
    answerKey: 'understanding_2_0_choice',
    question: 'Which code could be removed without changing order_total’s behavior?',
    choices: [
      { id: 'calculation', text: 'Remove the total calculation; the return statement calculates it automatically.', reference: 'Total calculation · order.py lines 10–11' },
      { id: 'last-return', text: 'Remove the final return total, keeping only the quantity == 1 branch.', reference: 'Return paths · order.py lines 13–15' },
      { id: 'branch', text: 'Remove the quantity == 1 branch and keep one return total, because both paths return the same value.', reference: 'Return paths · order.py lines 13–15' },
      { id: 'unsure', text: 'I’m not sure.' },
    ], correct: 'branch',
  },
];

export function understandingScores(answers, required = [0, 1, 2]) {
  const scores = {};
  let total = 0, answered = 0;
  understandingChecks.forEach((check, index) => {
    const selected = answers[check.answerKey];
    const choice = check.choices.find(option => option.id === selected);
    const prefix = `understanding_scenario_${index + 1}`;
    if (!required.includes(index)) {
      scores[`${prefix}_question`] = 'Not assigned';
      scores[`${prefix}_answer`] = 'Not assigned';
      scores[`${prefix}_result`] = 'Not assigned';
      return;
    }
    scores[`${prefix}_question`] = answers[`${prefix}_question`] || check.question;
    scores[`${prefix}_answer`] = choice ? (answers[`${prefix}_answer`] || choice.text + (choice.reference ? ` (${choice.reference})` : '')) : 'Not answered';
    scores[`${prefix}_result`] = !choice ? 'Not answered' : selected === 'unsure' ? 'Unsure' : selected === check.correct ? 'Correct' : 'Incorrect';
    // Do not score legacy answers that do not match the current choices.
    if (!choice) return;
    const correct = selected === check.correct ? 1 : 0;
    scores[check.answerKey.replace('_choice', '_correct')] = correct;
    total += correct;
    answered++;
  });
  scores.understanding_total_correct = total;
  scores.understanding_total_answered = answered;
  scores.understanding_total_possible = required.length;
  return scores;
}
