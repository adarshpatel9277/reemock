import assert from 'node:assert/strict';
import {
  getIntervalLabel,
  getNextRescueState,
} from '../src/lib/memoryRescueRules.js';

const fixedNow = new Date('2026-12-15T12:00:00.000Z');

// 1st correct review on Day 1 -> advances to Day 3, not mastered yet
const step1 = getNextRescueState({
  consecutiveCorrect: 0,
  intervalStage: 1,
  isCorrect: true,
  now: fixedNow,
});
assert.equal(step1.consecutive_correct, 1);
assert.equal(step1.interval_stage, 3);
assert.equal(step1.is_mastered, false);
assert.equal(step1.next_review_at, '2026-12-18T12:00:00.000Z');

// 2nd consecutive correct review -> advances to Day 7 and marks Mastered
const step2 = getNextRescueState({
  consecutiveCorrect: step1.consecutive_correct,
  intervalStage: step1.interval_stage,
  isCorrect: true,
  now: fixedNow,
});
assert.equal(step2.consecutive_correct, 2);
assert.equal(step2.interval_stage, 7);
assert.equal(step2.is_mastered, true);

// Subsequent correct caps cleanly at Day 21
const step3 = getNextRescueState({
  consecutiveCorrect: 2,
  intervalStage: 7,
  isCorrect: true,
  now: fixedNow,
});
assert.equal(step3.interval_stage, 21);
const step4 = getNextRescueState({
  consecutiveCorrect: 3,
  intervalStage: 21,
  isCorrect: true,
  now: fixedNow,
});
assert.equal(step4.interval_stage, 21);

// Wrong review resets streak & stage back to Day 1 (+1 day)
const reset = getNextRescueState({
  consecutiveCorrect: 2,
  intervalStage: 7,
  isCorrect: false,
  now: fixedNow,
});
assert.equal(reset.consecutive_correct, 0);
assert.equal(reset.interval_stage, 1);
assert.equal(reset.is_mastered, false);
assert.equal(reset.next_review_at, '2026-12-16T12:00:00.000Z');

assert.equal(getIntervalLabel(1), 'Day 1');
assert.equal(getIntervalLabel(3), 'Day 3');
assert.equal(getIntervalLabel(7), 'Day 7');
assert.equal(getIntervalLabel(21), 'Day 21');

console.log('[ok] Spaced-repetition rules assertions passed.');
