/**
 * Races any promise or thenable (such as a Supabase query builder) against a timeout.
 * Always resolves safely to `fallbackValue` on timeout or rejection.
 */
export async function withTimeout(promiseLike, ms = 8000, fallbackValue = null) {
  let timerId;
  const timeoutPromise = new Promise((resolve) => {
    timerId = setTimeout(() => resolve(fallbackValue), ms);
  });

  try {
    return await Promise.race([Promise.resolve(promiseLike), timeoutPromise]);
  } catch {
    return fallbackValue;
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}
