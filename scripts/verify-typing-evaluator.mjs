import assert from 'node:assert/strict';
import { TYPING_PASSAGES } from '../src/data/typingPassages.js';
import {
  evaluateLiveTyping,
  evaluateSscTypingSubmission,
} from '../src/lib/typingEvaluator.js';

// 1. Verify passage bank count & 350-450 word lengths
const enPassages = TYPING_PASSAGES.filter((p) => p.language === 'en');
const hiPassages = TYPING_PASSAGES.filter((p) => p.language === 'hi');
assert.ok(enPassages.length >= 12, `Expected >=12 EN, got ${enPassages.length}`);
assert.ok(hiPassages.length >= 8, `Expected >=8 HI, got ${hiPassages.length}`);

for (const p of TYPING_PASSAGES) {
  const wc = p.text.trim().split(/\s+/).length;
  assert.ok(
    wc >= 350 && wc <= 450,
    `Passage ${p.id} word count ${wc} outside 350-450`
  );
}

// 2. Verify live evaluator & DP alignment on exact, omitted, case, punct, and spacing mistakes
const sampleRef =
  'The Central Government issued clear guidelines today. Citizens track applications online.';

const live = evaluateLiveTyping(
  sampleRef,
  'The Central Government issued ',
  30
);
assert.equal(live.completedStates.length, 4);
assert.equal(live.liveAccuracyPct, 100);
assert.equal(live.activeWordIndex, 4);

// Omitted "clear", wrong case "government", extra punct error "today", spacing merge "applicationonline." -> no cascade!
const evalRes = evaluateSscTypingSubmission({
  referenceText: sampleRef,
  typedText:
    'The Central government issued guidelines today Citizens track applications online.',
  elapsedSeconds: 60,
  preset: { id: 'quick_practice', targetWpm: 30, maxErrorPct: 20 },
});
assert.equal(evalRes.breakdown.caseMistakes, 1); // government vs Government
assert.equal(evalRes.breakdown.omittedWords, 1); // clear
assert.equal(evalRes.breakdown.punctuationMistakes, 1); // today vs today.
assert.equal(evalRes.fullMistakes, 1);
assert.equal(evalRes.halfMistakes, 2);
assert.equal(evalRes.totalMistakes, 2);

// Merged words -> 0.5 spacing half mistake
const mergeRes = evaluateSscTypingSubmission({
  referenceText: 'quick brown fox',
  typedText: 'quickbrown fox',
  elapsedSeconds: 60,
  preset: { id: 'quick_practice', targetWpm: 1, maxErrorPct: 50 },
});
assert.equal(mergeRes.breakdown.spacingMistakes, 1);
assert.equal(mergeRes.fullMistakes, 0);
assert.equal(mergeRes.halfMistakes, 1);

// Hindi Unicode exact evaluation
const hiEval = evaluateSscTypingSubmission({
  referenceText: 'भारत में डिजिटल व्यवस्था सरल बनी है।',
  typedText: 'भारत में डिजिटल व्यवस्था सरल बनी है।',
  elapsedSeconds: 60,
  preset: { id: 'quick_practice', targetWpm: 1, maxErrorPct: 10 },
});
assert.equal(hiEval.fullMistakes, 0);
assert.equal(hiEval.halfMistakes, 0);
assert.equal(hiEval.accuracyPct, 100);

console.log('[ok] Typing passage bank & SSC evaluator assertions passed.');
