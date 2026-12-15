import assert from 'node:assert/strict';
import {
  BATTLE_ALPHABET,
  formatBattleTime,
  generateRoomCode,
  getBattleMarkingScheme,
  gradeBattleAnswers,
  normalizeRoomCode,
  sortBattleParticipants,
} from '../src/lib/battleRules.js';

// Room codes exclude ambiguous 0/O/1/I
for (let i = 0; i < 40; i += 1) {
  const c = generateRoomCode(6);
  assert.equal(c.length, 6);
  assert.ok(!/[0O1I]/.test(c), `Ambiguous character in room code ${c}`);
  for (const ch of c) {
    assert.ok(BATTLE_ALPHABET.includes(ch));
  }
}

assert.equal(normalizeRoomCode(' ab-12c '), 'AB12C');
assert.deepEqual(getBattleMarkingScheme('ssc-cgl'), {
  positive: 2,
  negative: 0.5,
  label: '+2 / -0.5',
});
assert.deepEqual(getBattleMarkingScheme('university:bca'), {
  positive: 1,
  negative: 0,
  label: '+1 / 0',
});

const graded = gradeBattleAnswers({
  questions: [
    { id: 'q1', correct_option: 0 },
    { id: 'q2', correct_option: 2 },
    { id: 'q3', correct_option: 1 },
    { id: 'q4', correct_option: 3 },
  ],
  answersMap: { q1: 0, q2: 1, q3: 1 },
  positive: 2,
  negative: 0.5,
});
assert.equal(graded.answeredCount, 3);
assert.equal(graded.correctCount, 2);
assert.equal(graded.wrongCount, 1);
assert.equal(graded.unattemptedCount, 1);
assert.equal(graded.score, 3.5);
assert.equal(graded.accuracy, 66.7);

// Sorting: score DESC -> accuracy DESC -> time_taken_seconds ASC
const ranked = sortBattleParticipants([
  { id: 'p3', score: 10, accuracy: 80, time_taken_seconds: 210, is_finished: true },
  { id: 'p1', score: 14, accuracy: 70, time_taken_seconds: 190, is_finished: true },
  { id: 'p2', score: 10, accuracy: 80, time_taken_seconds: 150, is_finished: true },
]);
assert.deepEqual(
  ranked.map((p) => p.id),
  ['p1', 'p2', 'p3']
);
assert.equal(formatBattleTime(125), '02:05');

console.log('[ok] Battle Room rules & grading assertions passed.');
