// Shared, CPU-conscious animation gate for every 3D canvas.
//
// The canvases used to call requestAnimationFrame unconditionally: even when
// scrolled offscreen the loop kept spinning (it only skipped the draw). This
// module stops the loop entirely when the canvas is out of view or the browser
// tab is hidden, and resumes it when either becomes active again.

const reduceQuery =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

export function prefersReducedMotion() {
  return !!(reduceQuery && reduceQuery.matches);
}

/**
 * @param {object} opts
 * @param {Element} opts.target element observed for viewport visibility
 * @param {(visible: boolean) => void} opts.onVisibility syncs the caller's isVisible flag
 * @param {() => void} [opts.onWake] called when the loop resumes (resize / redraw hooks)
 * @param {number} [opts.fpsCap] optional frame-rate cap for small screens
 */
export function createRenderGate({ target, onVisibility, onWake, fpsCap = 0 }) {
  let inView = false;
  let pageVisible = typeof document === 'undefined' ? true : !document.hidden;
  let rafId = 0;
  let pending = null;
  let stopped = false;
  let lastFrameTs = 0;
  const minFrameMs = fpsCap > 0 ? 1000 / fpsCap : 0;

  function canRun() {
    return !stopped && inView && pageVisible;
  }

  function pause() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function resume() {
    if (!canRun() || !pending || rafId) return;
    lastFrameTs = 0; // avoid a huge dt jump after being idle
    rafId = requestAnimationFrame(run);
    if (onWake) onWake();
  }

  function run(ts) {
    rafId = 0;
    if (!canRun()) return;

    // Optional fps cap: skip this frame but keep the loop alive.
    if (minFrameMs && lastFrameTs && ts - lastFrameTs < minFrameMs) {
      rafId = requestAnimationFrame(run);
      return;
    }
    const elapsed = lastFrameTs ? ts - lastFrameTs : 16.7;
    lastFrameTs = ts;

    const fn = pending;
    if (fn) fn(ts, elapsed);
  }

  function setInView(visible) {
    if (inView === visible) return;
    inView = visible;
    if (onVisibility) onVisibility(visible);
    if (visible) resume();
    else pause();
  }

  const io =
    typeof window !== 'undefined' && 'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) setInView(entry.isIntersecting);
          },
          { threshold: 0.05 }
        )
      : null;

  if (io && target) io.observe(target);
  else setInView(true); // graceful fallback for very old browsers

  function onDocVisibility() {
    pageVisible = !document.hidden;
    if (pageVisible) resume();
    else pause();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onDocVisibility);
  }

  return {
    /** Register the frame callback and start the loop when visible. */
    start(frameFn) {
      pending = frameFn;
      resume();
    },
    /** Called from inside the frame callback to schedule the next frame. */
    schedule(frameFn) {
      pending = frameFn;
      if (canRun() && !rafId) rafId = requestAnimationFrame(run);
    },
    /** Force a redraw opportunity after tab changes, language switches, etc. */
    wake() {
      resume();
    },
    isInView() {
      return inView;
    },
    isPageVisible() {
      return pageVisible;
    },
    isStatic() {
      return prefersReducedMotion();
    },
    destroy() {
      stopped = true;
      pause();
      if (io) io.disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onDocVisibility);
      }
    },
  };
}
