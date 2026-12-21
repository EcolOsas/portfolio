// Filmstrip posters can render immediately. Only expose the MP4 URL to the
// browser once the visitor reaches the selected slide.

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

function pauseVideo(s, v) {
  if (v.paused) return;
  s.pendingPauses++;
  v.pause();
}

export function initAutoplay() {
  const videos = Array.from(document.querySelectorAll('video[data-autoplay]'));
  if (!videos.length) return;

  const state = new Map();
  videos.forEach((v) => {
    v.muted = true; // required for autoplay without a gesture
    const s = {
      source: v.querySelector('source[data-src]'),
      inView: false,
      userPaused: false,
      pendingPauses: 0,
    };
    state.set(v, s);

    // Native play/pause events arrive asynchronously. Count our own pauses
    // so a fast slide change cannot be mistaken for a visitor's pause.
    v.addEventListener('pause', () => {
      if (s.pendingPauses) s.pendingPauses--;
      else s.userPaused = true;
    });
    v.addEventListener('play', () => {
      s.userPaused = false;
    });

    if (v.dataset.autoplay === 'hero') {
      v.addEventListener('playing', () => v.classList.add('is-ready'));
      v.addEventListener('error', () => v.classList.remove('is-ready'));
    }
  });

  const useObserver = typeof IntersectionObserver === 'function';
  function sync() {
    const visible = !document.hidden && !document.documentElement.classList.contains('reel-capture');
    const autoplay = motionAllowed();
    state.forEach((s, v) => {
      if (!useObserver) {
        const rect = v.getBoundingClientRect();
        s.inView = rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
      }
      if (!visible || !s.inView || !slideIsActive(v)) return pauseVideo(s, v);

      if (s.source) {
        // Assign to the media element so preload="none" and native play still
        // work without an explicit load() that can force a network request.
        v.src = s.source.dataset.src;
        s.source = null;
      }
      if (autoplay && !s.userPaused && v.paused) {
        v.play()?.catch((error) => {
          // An interrupted play is expected when switching slides. If autoplay
          // is blocked, wait for an explicit play through native controls.
          if (error.name !== 'AbortError' && v.paused) s.userPaused = true;
        });
      }
    });
  }

  if (useObserver) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) state.get(entry.target).inView = entry.isIntersecting;
      sync();
    });
    videos.forEach((v) => io.observe(v));
  } else {
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    window.addEventListener('portfolio:langchange', sync);
    window.addEventListener('workbench:tabchange', sync);
  }

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('portfolio:capturechange', sync);
  window.addEventListener('portfolio:slidechange', sync);
  function onPreferenceChange() {
    // Pause once when the preference changes. Visitors can still press play.
    if (!motionAllowed()) state.forEach(pauseVideo);
    sync();
  }
  REDUCE_QUERY?.addEventListener?.('change', onPreferenceChange);
  navigator.connection?.addEventListener?.('change', onPreferenceChange);

  sync();
}
