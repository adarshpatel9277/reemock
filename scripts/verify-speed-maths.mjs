import assert from 'node:assert/strict';
import {
  generateSpeedMathsBatch,
  generateSpeedMathsQuestion,
  SPEED_MATHS_DIFFICULTIES,
  SPEED_MATHS_MODES,
} from '../src/lib/speedMathsEngine.js';

assert.equal(SPEED_MATHS_MODES.length, 6);
assert.equal(SPEED_MATHS_DIFFICULTIES.length, 3);

for (const mode of SPEED_MATHS_MODES) {
  for (const diff of SPEED_MATHS_DIFFICULTIES) {
    const batch = generateSpeedMathsBatch({
      mode: mode.id,
      difficulty: diff.id,
      count: 25,
    });
    assert.equal(batch.length, 25);

    for (const q of batch) {
      assert.ok(q.id && q.category && q.prompt && q.shortcutHint);
      assert.ok(Number.isInteger(q.answer), `Non-integer answer on ${q.prompt}: ${q.answer}`);
      assert.equal(q.options.length, 4);
      assert.equal(
        new Set(q.options).size,
        4,
        `Duplicate options on ${q.prompt}: ${q.options}`
      );
      assert.ok(
        q.options.includes(q.answer),
        `Answer ${q.answer} missing from options ${q.options}`
      );
    }
  }
}

// Verify mixed rotation cycles all 5 core generators
const rot = [0, 1, 2, 3, 4].map((index) =>
  generateSpeedMathsQuestion({ mode: 'mixed', difficulty: 'exam', index }).category
);
assert.deepEqual(rot, [
  'squares_cubes',
  'percentages',
  'tables_mult',
  'bodmas',
  'approximation',
]);

console.log('[ok] Speed Maths procedural engine assertions passed (450+ generated items verified).');
