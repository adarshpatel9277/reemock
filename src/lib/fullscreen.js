export function isFullscreenActive() {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
  );
}

export async function exitFullscreenSafely() {
  if (typeof document === 'undefined' || !isFullscreenActive()) return false;
  try {
    const exitFn =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.mozCancelFullScreen ||
      document.msExitFullscreen;
    if (typeof exitFn !== 'function') return false;
    const maybePromise = exitFn.call(document);
    if (maybePromise && typeof maybePromise.catch === 'function') {
      await maybePromise.catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export async function requestFullscreenSafely(el) {
  if (typeof document === 'undefined' || isFullscreenActive()) return false;
  try {
    const target = el || document.documentElement;
    if (!target) return false;
    const requestFn =
      target.requestFullscreen ||
      target.webkitRequestFullscreen ||
      target.mozRequestFullScreen ||
      target.msRequestFullscreen;
    if (typeof requestFn !== 'function') return false;
    const maybePromise = requestFn.call(target);
    if (maybePromise && typeof maybePromise.catch === 'function') {
      await maybePromise.catch(() => {});
    }
    return isFullscreenActive();
  } catch {
    return false;
  }
}
