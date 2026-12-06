// Smart video autoplay: play when actually visible, pause the moment it isn't.
//
// Naive `autoplay` on all five filmstrip videos would download ~5 MB and decode
// in the background for slides the visitor cannot even see. This controller
// plays a video only when:
//   - it (or its slide) is inside the viewport,
//   - the browser tab is visible,
//   - the slide is the active one,
//   - the visitor has not manually paused it,
//   - motion is allowed (reduced-motion / save-data respect).

const REDUCE_QUERY =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

function motionAllowed() {
  if (REDUCE_QUERY && REDUCE_QUERY.matches) return false;
  const conn = typeof navigator !== 'undefined' ? navigator.connection : null;
  if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ''))) return false;
  return true;
}

function slideIsActive(video) {
  const slide = video.closest('.fs-slide');
  if (!slide) return true; // hero video has no slide
  return slide.classList.contains('active');
}

export function initAutoplay() {
  const videos = Array.from(document.querySelectorAll('video[data-autoplay]'));
  if (!videos.length) return;

  const state = new Map();
  videos.forEach((v) => {
    v.muted = true; // required for autoplay without a gesture
    state.set(v, { inView: false, userPaused: false });

    // Fade the hero footage in only once real pixels are available.
    if (v.dataset.autoplay === 'hero') {
      const reveal = () => v.classList.add('is-ready');
      if (v.readyState >= 2) reveal();
      else v.addEventListener('loadeddata', reveal, { once: true });
      v.addEventListener('error', () => v.classList.remove('is-ready'), { once: true });
    }
  });

  function playable(v) {
    const s = state.get(v);
    return (
      !!s &&
      s.inView &&
      slideIsActive(v) &&
      !document.hidden &&
      !s.userPaused &&
      motionAllowed()
    );
  }

  function sync() {
    videos.forEach((v) => {
      if (playable(v)) {
        if (v.paused) {
          const promise = v.play();
          if (promise && typeof promise.catch === 'function') promise.catch(() => {});
        }
      } else if (!v.paused) {
        v.pause();
      }
    });
  }

  // A pause caused by the visitor (native controls) must not be undone by us.
  videos.forEach((v) => {
    v.addEventListener('pause', () => {
      const s = state.get(v);
      if (s && s.inView && slideIsActive(v) && !document.hidden && motionAllowed()) {
        s.userPaused = true;
      }
    });
    v.addEventListener('play', () => {
      const s = state.get(v);
      if (s) s.userPaused = false;
    });
  });

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const s = state.get(entry.target);
        if (s) s.inView = entry.isIntersecting;
      }
      sync();
    },
    { threshold: 0.2 }
  );

  // Observe the video element itself so entry.target maps directly to state.
  // Slides that are merely opacity:0 still intersect, but playable() rejects
  // them via slideIsActive(). Under reduced-motion the hero video is
  // display:none, which correctly reports as not intersecting.
  videos.forEach((v) => io.observe(v));

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('workbench:tabchange', () => requestAnimationFrame(sync));
  window.addEventListener('portfolio:slidechange', sync);
  window.addEventListener('resize', () => requestAnimationFrame(sync));
  if (REDUCE_QUERY && typeof REDUCE_QUERY.addEventListener === 'function') {
    REDUCE_QUERY.addEventListener('change', sync);
  }

  // Filmstrip hover/click swaps slides; re-evaluate right after the DOM updates.
  const observer = new MutationObserver(() => sync());
  document.querySelectorAll('.fs-stage').forEach((stage) => {
    observer.observe(stage, { attributes: true, subtree: true, attributeFilter: ['class'] });
  });

  sync();
}
