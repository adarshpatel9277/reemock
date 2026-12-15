const PUNCT_EDGE_OR_ALL_RE = /^[\s.,!?;:'"()[\]{}\-—।]+|[\s.,!?;:'"()[\]{}\-—।]+$/g;
const STRIP_ALL_PUNCT_RE = /[.,!?;:'"()[\]{}\-—।]/g;
const SPACE_BEFORE_PUNCT_RE = /\s+[.,!?;:।]/g;
const MULTI_SPACE_RE = / {2,}/g;

function normalizeSpacesAndTokens(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return [];
  return trimmed.split(/\s+/);
}

function stripPunctuation(word) {
  return String(word || '')
    .replace(PUNCT_EDGE_OR_ALL_RE, '')
    .replace(STRIP_ALL_PUNCT_RE, '');
}

function classifyWordPair(expected, typed) {
  if (expected === typed) {
    return { kind: 'exact', cost: 0 };
  }

  if (expected.toLowerCase() === typed.toLowerCase()) {
    return { kind: 'half_case', cost: 0.5 };
  }

  const expCore = stripPunctuation(expected);
  const typCore = stripPunctuation(typed);
  if (expCore && expCore.toLowerCase() === typCore.toLowerCase()) {
    return { kind: 'half_punctuation', cost: 0.5 };
  }

  return { kind: 'full_wrong', cost: 1 };
}

/**
 * Fast O(N) live metrics for real-time HUD & highlighting with zero typing lag.
 */
export function evaluateLiveTyping(referenceText, typedText, elapsedSeconds = 0) {
  const refWords = normalizeSpacesAndTokens(referenceText);
  const rawTyped = String(typedText || '');
  const trimmed = rawTyped.trim();
  const hasTrailingSpace = /\s$/.test(rawTyped);
  const typedWords = trimmed ? trimmed.split(/\s+/) : [];

  const completedCount = hasTrailingSpace
    ? typedWords.length
    : Math.max(0, typedWords.length - 1);

  let exactMatches = 0;
  const completedStates = new Array(completedCount);

  for (let i = 0; i < completedCount; i += 1) {
    const exp = refWords[i];
    const typ = typedWords[i];
    if (exp !== undefined && exp === typ) {
      completedStates[i] = 'correct';
      exactMatches += 1;
    } else {
      completedStates[i] = 'wrong';
    }
  }

  const keyDepressions = rawTyped.length;
  const elapsedMin = elapsedSeconds > 0 ? elapsedSeconds / 60 : 0;
  const grossWpm =
    elapsedMin > 0 && keyDepressions > 0
      ? Math.round(keyDepressions / 5 / Math.max(elapsedMin, 1 / 60))
      : 0;
  const liveAccuracyPct =
    completedCount > 0 ? Math.round((exactMatches / completedCount) * 100) : 100;

  return {
    keyDepressions,
    grossWpm,
    liveAccuracyPct,
    activeWordIndex: Math.min(completedCount, Math.max(0, refWords.length - 1)),
    completedStates,
    typedWordCount: typedWords.length,
    totalReferenceWords: refWords.length,
  };
}

/**
 * Official SSC / High Court word-level evaluation distinguishing
 * Full Mistakes (omitted, substituted/wrong, extra = 1.0)
 * and Half Mistakes (case, punctuation, spacing = 0.5).
 */
export function evaluateSscTypingSubmission({
  referenceText,
  typedText,
  elapsedSeconds,
  preset,
}) {
  const refWordsAll = normalizeSpacesAndTokens(referenceText);
  const rawTyped = String(typedText || '');
  const typedWords = normalizeSpacesAndTokens(rawTyped);

  const spacingMatchesMulti = (rawTyped.match(MULTI_SPACE_RE) || []).length;
  const spacingMatchesPunct = (rawTyped.match(SPACE_BEFORE_PUNCT_RE) || []).length;
  const leadingSpaceErr = /^\s/.test(rawTyped) ? 1 : 0;
  const rawSpacingMistakes =
    spacingMatchesMulti + spacingMatchesPunct + leadingSpaceErr;

  const M = typedWords.length;
  const maxRefConsider =
    M === 0
      ? 0
      : Math.min(
          refWordsAll.length,
          M + Math.max(25, Math.ceil(M * 0.25))
        );
  const refWords = refWordsAll.slice(0, maxRefConsider);
  const N = refWords.length;

  const alignment = [];
  let alignedSpacingHalf = 0;

  if (M > 0 && N > 0) {
    const stride = M + 1;
    const dp = new Float32Array((N + 1) * stride);
    // Operation code: 0=init, 1=diag, 2=omit(i+1), 3=extra(j+1), 4=merge2to1(i+2,j+1), 5=split1to2(i+1,j+2)
    const op = new Uint8Array((N + 1) * stride);

    dp.fill(1e9);
    dp[0] = 0;

    for (let i = 0; i <= N; i += 1) {
      for (let j = 0; j <= M; j += 1) {
        const cur = dp[i * stride + j];
        if (cur >= 1e8) continue;

        if (i < N && j < M) {
          const { cost } = classifyWordPair(refWords[i], typedWords[j]);
          const nxt = cur + cost;
          const idx = (i + 1) * stride + (j + 1);
          if (nxt < dp[idx]) {
            dp[idx] = nxt;
            op[idx] = 1;
          }
        }

        if (i < N) {
          const nxt = cur + 1;
          const idx = (i + 1) * stride + j;
          if (nxt < dp[idx]) {
            dp[idx] = nxt;
            op[idx] = 2;
          }
        }

        if (j < M) {
          const nxt = cur + 1;
          const idx = i * stride + (j + 1);
          if (nxt < dp[idx]) {
            dp[idx] = nxt;
            op[idx] = 3;
          }
        }

        // Two adjacent reference words merged without space -> 0.5 spacing error
        if (
          i + 1 < N &&
          j < M &&
          `${refWords[i]}${refWords[i + 1]}`.toLowerCase() ===
            typedWords[j].toLowerCase()
        ) {
          const nxt = cur + 0.5;
          const idx = (i + 2) * stride + (j + 1);
          if (nxt < dp[idx]) {
            dp[idx] = nxt;
            op[idx] = 4;
          }
        }

        // One reference word split by accidental space -> 0.5 spacing error
        if (
          i < N &&
          j + 1 < M &&
          refWords[i].toLowerCase() ===
            `${typedWords[j]}${typedWords[j + 1]}`.toLowerCase()
        ) {
          const nxt = cur + 0.5;
          const idx = (i + 1) * stride + (j + 2);
          if (nxt < dp[idx]) {
            dp[idx] = nxt;
            op[idx] = 5;
          }
        }
      }
    }

    // Best ending row after all typed words are aligned (untyped suffix is not penalized)
    let bestI = 0;
    let bestCost = Infinity;
    for (let i = 0; i <= N; i += 1) {
      const c = dp[i * stride + M];
      if (c < bestCost) {
        bestCost = c;
        bestI = i;
      }
    }

    let ci = bestI;
    let cj = M;
    while (ci > 0 || cj > 0) {
      const code = op[ci * stride + cj];
      if (code === 1) {
        const res = classifyWordPair(refWords[ci - 1], typedWords[cj - 1]);
        alignment.push({
          kind: res.kind,
          expected: refWords[ci - 1],
          typed: typedWords[cj - 1],
        });
        ci -= 1;
        cj -= 1;
      } else if (code === 2) {
        alignment.push({
          kind: 'full_omitted',
          expected: refWords[ci - 1],
          typed: '',
        });
        ci -= 1;
      } else if (code === 3) {
        alignment.push({
          kind: 'full_extra',
          expected: '',
          typed: typedWords[cj - 1],
        });
        cj -= 1;
      } else if (code === 4) {
        alignedSpacingHalf += 1;
        alignment.push({
          kind: 'half_spacing',
          expected: `${refWords[ci - 2]} ${refWords[ci - 1]}`,
          typed: typedWords[cj - 1],
        });
        ci -= 2;
        cj -= 1;
      } else if (code === 5) {
        alignedSpacingHalf += 1;
        alignment.push({
          kind: 'half_spacing',
          expected: refWords[ci - 1],
          typed: `${typedWords[cj - 2]} ${typedWords[cj - 1]}`,
        });
        ci -= 1;
        cj -= 2;
      } else {
        break;
      }
    }
    alignment.reverse();
  }

  let omittedWords = 0;
  let wrongWords = 0;
  let extraWords = 0;
  let caseMistakes = 0;
  let punctuationMistakes = 0;
  let exactWords = 0;

  for (const item of alignment) {
    if (item.kind === 'exact') exactWords += 1;
    else if (item.kind === 'full_omitted') omittedWords += 1;
    else if (item.kind === 'full_wrong') wrongWords += 1;
    else if (item.kind === 'full_extra') extraWords += 1;
    else if (item.kind === 'half_case') caseMistakes += 1;
    else if (item.kind === 'half_punctuation') punctuationMistakes += 1;
  }

  const spacingMistakes = alignedSpacingHalf + rawSpacingMistakes;
  const fullMistakes = omittedWords + wrongWords + extraWords;
  const halfMistakes = caseMistakes + punctuationMistakes + spacingMistakes;
  const totalMistakes = Number((fullMistakes + 0.5 * halfMistakes).toFixed(2));

  const totalWordsTyped = M;
  const keyDepressions = rawTyped.length;
  const safeElapsedSeconds = Math.max(1, Number(elapsedSeconds) || 0);
  const elapsedMinutes = safeElapsedSeconds / 60;

  const grossWpm =
    keyDepressions > 0
      ? Number((keyDepressions / 5 / elapsedMinutes).toFixed(1))
      : 0;
  const netWpm = Number(
    Math.max(0, grossWpm - totalMistakes / elapsedMinutes).toFixed(1)
  );
  const errorPct =
    totalWordsTyped > 0
      ? Number(Math.min(100, (totalMistakes / totalWordsTyped) * 100).toFixed(2))
      : 0;
  const accuracyPct =
    totalWordsTyped > 0
      ? Number(Math.max(0, 100 - errorPct).toFixed(1))
      : 0;

  const targetWpm = Number(preset?.targetWpm ?? 30);
  const maxErrorPct = Number(preset?.maxErrorPct ?? 10);
  const targetKd = preset?.targetKd ? Number(preset.targetKd) : null;

  const minWordsThreshold = Math.min(20, targetWpm);
  const qualified =
    totalWordsTyped >= minWordsThreshold &&
    errorPct <= maxErrorPct &&
    netWpm >= targetWpm &&
    (preset?.id === 'ssc_cgl_dest' && targetKd
      ? keyDepressions >= targetKd
      : true);

  return {
    grossWpm,
    netWpm,
    keyDepressions,
    totalWordsTyped,
    exactWords,
    accuracyPct,
    errorPct,
    fullMistakes,
    halfMistakes,
    totalMistakes,
    breakdown: {
      omittedWords,
      wrongWords,
      extraWords,
      caseMistakes,
      punctuationMistakes,
      spacingMistakes,
    },
    qualified,
    elapsedSeconds: safeElapsedSeconds,
    alignment,
  };
}
