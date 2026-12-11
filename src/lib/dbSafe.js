/**
 * Extracts a column name from Postgres / PostgREST schema mismatch error messages.
 */
export function extractMissingColumnName(message) {
  const text = String(message || '');
  const match =
    text.match(/column ["']?([a-zA-Z0-9_]+)["']? of relation/i) ||
    text.match(/column ["']?([a-zA-Z0-9_]+)["']? does not exist/i) ||
    text.match(/Could not find the ['"]([a-zA-Z0-9_]+)['"] column/i);
  return match?.[1] || null;
}

/**
 * Executes an insert/update query and automatically drops missing optional columns on retry.
 */
export async function runWithColumnFallback(
  initialPayload,
  executor,
  maxRetries = 10
) {
  const payload = { ...(initialPayload || {}) };
  let result = { data: null, error: null };

  for (let attempt = 0; attempt < maxRetries; attempt += 1) {
    result = await executor({ ...payload });
    if (!result?.error) {
      return result;
    }

    const badColumn = extractMissingColumnName(result.error.message);
    if (
      badColumn &&
      Object.prototype.hasOwnProperty.call(payload, badColumn)
    ) {
      delete payload[badColumn];
      continue;
    }
    break;
  }

  return result;
}
