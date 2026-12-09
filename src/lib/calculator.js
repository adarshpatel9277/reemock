function tokenizeExpression(expr) {
  const cleaned = String(expr || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '');

  if (!cleaned) return [];
  if (/[^0-9.+\-*/()%]/.test(cleaned)) {
    throw new Error('Invalid characters');
  }

  const tokens = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === '.') dotCount += 1;
        if (dotCount > 1) throw new Error('Invalid number');
        numStr += cleaned[i];
        i += 1;
      }
      if (numStr === '.') throw new Error('Invalid number');
      tokens.push({ type: 'num', value: parseFloat(numStr) });
      continue;
    }

    if (ch === '%') {
      tokens.push({ type: 'pct' });
      i += 1;
      continue;
    }

    if ('+-*/()'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    throw new Error('Unexpected token');
  }

  return tokens;
}

export function evaluateArithmetic(expr) {
  const tokens = tokenizeExpression(expr);
  if (tokens.length === 0) return 0;

  let pos = 0;
  const peek = () => tokens[pos] ?? null;
  const consume = () => {
    const t = tokens[pos];
    pos += 1;
    return t;
  };

  function parseExpression() {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseFactor();
    while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      const right = parseFactor();
      if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  }

  function parseFactor() {
    const tok = peek();
    if (!tok) throw new Error('Incomplete expression');

    if (tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const val = parseFactor();
      return tok.value === '-' ? -val : val;
    }

    let val;
    if (tok.type === 'op' && tok.value === '(') {
      consume();
      val = parseExpression();
      const close = consume();
      if (!close || close.type !== 'op' || close.value !== ')') {
        throw new Error('Mismatched parenthesis');
      }
    } else if (tok.type === 'num') {
      consume();
      val = tok.value;
    } else {
      throw new Error('Unexpected token');
    }

    while (peek()?.type === 'pct') {
      consume();
      val /= 100;
    }

    return val;
  }

  const result = parseExpression();
  if (pos < tokens.length || !Number.isFinite(result)) {
    throw new Error('Invalid expression');
  }

  return Number(result.toPrecision(12));
}
