import assert from 'node:assert/strict';
import { scoreTestSubmission } from '../src/lib/scoring.js';

function makePaper({ correct = 0, wrong = 0, blank = 0, cancelled = 0, stringKey = false }) {
  const questions = [];
  const answers = [];
  let idx = 1;

  for (let i = 0; i < correct; i += 1, idx += 1) {
    const id = `q-${idx}`;
    questions.push({ id, correct_option: stringKey ? '1' : 1, options_en: ['A', 'B', 'C', 'D'] });
    answers.push({ question_id: id, selected_option: 1, time_spent_seconds: 12 });
  }
  for (let i = 0; i < wrong; i += 1, idx += 1) {
    const id = `q-${idx}`;
    questions.push({ id, correct_option: 0, options_en: ['A', 'B', 'C', 'D'] });
    answers.push({ question_id: id, selected_option: 2, time_spent_seconds: 8 });
  }
  for (let i = 0; i < blank; i += 1, idx += 1) {
    const id = `q-${idx}`;
    questions.push({ id, correct_option: 3, options_en: ['A', 'B', 'C', 'D'] });
    answers.push({ question_id: id, selected_option: null, time_spent_seconds: 0 });
  }
  for (let i = 0; i < cancelled; i += 1, idx += 1) {
    const id = `q-${idx}`;
    questions.push({ id, correct_option: null, is_cancelled: true, options_en: ['A', 'B', 'C', 'D'] });
    answers.push({ question_id: id, selected_option: 0, time_spent_seconds: 5 });
  }

  return { questions, answers };
}

const cases = [
  {
    name: 'Checklist example (+3 / -1 / 0: 10C, 2W, 3U = 28)',
    scheme: [3, 1],
    counts: { correct: 10, wrong: 2, blank: 3 },
    expectedScore: 28,
    expectedAccuracy: 83.33,
  },
  {
    name: 'SSC CGL/CHSL/CPO (+2 / -0.5: 18C, 4W, 3U = 34)',
    scheme: [2, 0.5],
    counts: { correct: 18, wrong: 4, blank: 3 },
    expectedScore: 34,
    expectedAccuracy: 81.82,
  },
  {
    name: 'UP Police SI (+2.5 / 0: 12C, 5W, 3U = 30)',
    scheme: [2.5, 0],
    counts: { correct: 12, wrong: 5, blank: 3 },
    expectedScore: 30,
    expectedAccuracy: 70.59,
  },
  {
    name: 'RRB NTPC/Group D (+1 / -0.33: 15C, 6W, 4U = 13.02)',
    scheme: [1, 0.33],
    counts: { correct: 15, wrong: 6, blank: 4 },
    expectedScore: 13.02,
    expectedAccuracy: 71.43,
  },
  {
    name: 'JEE/NEET (+4 / -1: 20C, 5W, 0U = 75)',
    scheme: [4, 1],
    counts: { correct: 20, wrong: 5, blank: 0 },
    expectedScore: 75,
    expectedAccuracy: 80,
  },
  {
    name: 'CUET (+5 / -1: 8C, 2W, 2U, 1 cancelled = 38)',
    scheme: [5, 1],
    counts: { correct: 8, wrong: 2, blank: 2, cancelled: 1 },
    expectedScore: 38,
    expectedAccuracy: 80,
  },
  {
    name: 'String correct_option coercion (+2 / -0.5: 5C, 0W, 0U = 10)',
    scheme: [2, 0.5],
    counts: { correct: 5, wrong: 0, blank: 0, stringKey: true },
    expectedScore: 10,
    expectedAccuracy: 100,
  },
  {
    name: 'All blank (+2 / -0.5: 0C, 0W, 5U = 0, accuracy 0)',
    scheme: [2, 0.5],
    counts: { correct: 0, wrong: 0, blank: 5 },
    expectedScore: 0,
    expectedAccuracy: 0,
  },
];

for (const tc of cases) {
  const { questions, answers } = makePaper(tc.counts);
  const res = scoreTestSubmission({
    questions,
    answers,
    positiveMarks: tc.scheme[0],
    negativeMarks: tc.scheme[1],
  });
  assert.equal(res.invalidOption, false, `${tc.name}: unexpected invalidOption`);
  assert.equal(res.score, tc.expectedScore, `${tc.name}: score mismatch`);
  assert.equal(res.accuracy, tc.expectedAccuracy, `${tc.name}: accuracy mismatch`);
  assert.equal(res.correctCount, tc.counts.correct, `${tc.name}: correct mismatch`);
  assert.equal(res.wrongCount, tc.counts.wrong, `${tc.name}: wrong mismatch`);
  assert.equal(
    res.unattemptedCount,
    tc.counts.blank + (tc.counts.cancelled || 0),
    `${tc.name}: unattempted mismatch`
  );
  console.log(`PASS: ${tc.name}`);
}

// Verify out-of-range and unknown question ID handling
const badOpt = scoreTestSubmission({
  questions: [{ id: 'q-1', correct_option: 1, options_en: ['A', 'B', 'C', 'D'] }],
  answers: [{ question_id: 'q-1', selected_option: 9 }],
  positiveMarks: 2,
  negativeMarks: 0.5,
});
assert.equal(badOpt.invalidOption, true, 'Out-of-range option must be rejected');
console.log('PASS: Out-of-range option rejected');

const extraQ = scoreTestSubmission({
  questions: [{ id: 'q-1', correct_option: 1, options_en: ['A', 'B', 'C', 'D'] }],
  answers: [
    { question_id: 'q-1', selected_option: 1 },
    { question_id: 'injected-q', selected_option: 1 },
  ],
  positiveMarks: 2,
  negativeMarks: 0.5,
});
assert.equal(extraQ.score, 2, 'Unassigned injected question_id must be ignored');
console.log('PASS: Unassigned question_id ignored');

console.log('\nAll scoring verification checks passed.');
