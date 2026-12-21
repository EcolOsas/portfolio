import { initI18n, setLang, getLang, t } from './js/i18n.js';
import { initAutoplay } from './js/autoplay.js';

const CAN_HOVER = () =>
  window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const scrollBehavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';

function containFocus(dialog) {
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const controls = dialog.querySelectorAll('button:enabled, a[href]');
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
}

/* 1. BILINGUAL TOGGLE (EN / 繁中) */
function initLangToggle() {
  const btn = document.getElementById('langToggle');
  if (!btn) return;

  const syncToggleUI = () => {
    const lang = getLang();
    btn.querySelectorAll('[data-lang-opt]').forEach((el) => {
      el.classList.toggle('active', el.dataset.langOpt === lang);
    });
  };

  btn.addEventListener('click', () => {
    setLang(getLang() === 'en' ? 'zh' : 'en');
    syncToggleUI();
  });

  window.addEventListener('portfolio:langchange', syncToggleUI);
  syncToggleUI();
}

/* 2. FULLSCREEN SPLIT NAV OVERLAY */
function initNavOverlay() {
  const trigger = document.getElementById('navTrigger');
  const overlay = document.getElementById('navOverlay');
  const closeBtn = document.getElementById('navClose');
  const previewImg = document.getElementById('navPreviewImg');
  if (!trigger || !overlay) return;
  containFocus(overlay);
  const browse = document.getElementById('browseProjects');

  const links = Array.from(overlay.querySelectorAll('.nav-overlay-links a'));
  let lastFocused = null;

  const openNav = () => {
    lastFocused = document.activeElement;
    overlay.inert = false;
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    trigger.setAttribute('aria-expanded', 'true');
    browse?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  };

  const closeNav = (restoreFocus = false) => {
    if (!overlay.classList.contains('open')) return;
    overlay.inert = true;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    trigger.setAttribute('aria-expanded', 'false');
    browse?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restoreFocus && lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  };

  browse?.addEventListener('click', openNav);
  trigger.addEventListener('click', () => {
    if (overlay.classList.contains('open')) closeNav(true);
    else openNav();
  });

  if (closeBtn) closeBtn.addEventListener('click', () => closeNav(true));
  overlay.querySelector('.logo-square')?.addEventListener('click', () => closeNav(false));

  links.forEach((link) => {
    const swapPreview = () => {
      const src = link.dataset.preview;
      if (src && previewImg && previewImg.getAttribute('src') !== src) {
        previewImg.setAttribute('src', src);
      }
    };
    link.addEventListener('mouseenter', swapPreview);
    link.addEventListener('focus', swapPreview);
    link.addEventListener('click', () => closeNav(false));
  });

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeNav(true);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlay.classList.contains('open')) {
      event.preventDefault();
      closeNav(true);
    }
  });
}

/* 3. SCROLL PROGRESS RAIL, EMBER LASER BAR, CHAPTER DOTS & ACTIVE SECTION INDICATOR */
function initScrollChoreography() {
  const header = document.getElementById('siteHeader');
  const indicator = document.getElementById('sectionIndicator');
  const dotsNav = document.getElementById('brDots');
  const hudReel = document.getElementById('hudReel');
  const sections = Array.from(document.querySelectorAll('[data-section-key]'));
  const dotSections = Array.from(document.querySelectorAll('[data-dot]'));
  const dotButtons = [];

  if (dotsNav && dotSections.length) {
    dotsNav.innerHTML = '';
    dotSections.forEach((sec, idx) => {
      const label = sec.dataset.dot || sec.id;
      const link = document.createElement('a');
      link.href = sec.id ? `#${sec.id}` : '#top';
      link.dataset.index = String(idx);
      const span = document.createElement('span');
      span.dataset.i18n = 'strip.' + sec.id;
      span.textContent = t(span.dataset.i18n, label);
      link.appendChild(span);
      link.addEventListener('click', (event) => {
        event.preventDefault();
        sec.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      });
      dotsNav.appendChild(link);
      dotButtons.push(link);
    });
  }

  let activeKey = sections[0]?.dataset.sectionKey || 'sec.s00';
  let currentDotIdx = -1;
  let ticking = false;

  const renderIndicator = () => {
    if (!indicator) return;
    indicator.setAttribute('data-i18n', activeKey);
    const label = t(activeKey);
    if (label && label !== activeKey) {
      indicator.textContent = label;
    }
  };

  const updateScroll = () => {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const pct = Math.max(0, Math.min(100, (scrollY / maxScroll) * 100));

    if (header) header.classList.toggle('scrolled', scrollY > 40);
    dotsNav?.style.setProperty('--read', `${pct.toFixed(2)}%`);

    const anchorY = scrollY >= maxScroll - 1 ? window.innerHeight : window.innerHeight * 0.35;

    if (sections.length) {
      let nextKey = sections[0].dataset.sectionKey;
      for (let i = 0; i < sections.length; i++) {
        const rect = sections[i].getBoundingClientRect();
        if (rect.top <= anchorY) {
          nextKey = sections[i].dataset.sectionKey;
        }
      }
      if (nextKey && nextKey !== activeKey) {
        activeKey = nextKey;
        renderIndicator();
      }
    }

    if (dotSections.length) {
      let activeDotIdx = 0;
      for (let i = 0; i < dotSections.length; i++) {
        const rect = dotSections[i].getBoundingClientRect();
        if (rect.top <= anchorY) {
          activeDotIdx = i;
        }
      }
      if (activeDotIdx !== currentDotIdx) {
        currentDotIdx = activeDotIdx;
        dotButtons.forEach((btn, idx) => {
          const isOn = idx === activeDotIdx;
          btn.classList.toggle('on', isOn);
          btn.setAttribute('aria-current', isOn ? 'true' : 'false');
        });
        if (hudReel) {
          hudReel.textContent = String(activeDotIdx + 1).padStart(2, '0');
        }
      }
    }
  };

  const onScroll = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScroll);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(onScroll).observe(document.body);
  window.addEventListener('portfolio:langchange', renderIndicator);
  updateScroll();
  renderIndicator();
}

/* 4. GENERIC WORKBENCH TAB SWITCHER */
function initWorkbenches() {
  document.querySelectorAll('.workbench[data-workbench]').forEach((wb) => {
    const wbName = wb.dataset.workbench;
    const tabs = Array.from(wb.querySelectorAll('.wb-tab[data-tab]'));
    const panels = Array.from(wb.querySelectorAll('.wb-panel[data-panel]'));
    if (!tabs.length || !panels.length) return;

    const activateTab = (tabName) => {
      tabs.forEach((btn) => {
        const active = btn.dataset.tab === tabName;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });

      panels.forEach((panel) => {
        const active = panel.dataset.panel === tabName;
        panel.classList.toggle('active', active);
        panel.setAttribute('aria-hidden', String(!active));
      });

      window.dispatchEvent(
        new CustomEvent('workbench:tabchange', {
          detail: { workbench: wbName, tab: tabName },
        })
      );
    };

    tabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.tab));
      btn.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? 1 : -1;
        const nextBtn = tabs[(idx + delta + tabs.length) % tabs.length];
        nextBtn.focus();
        activateTab(nextBtn.dataset.tab);
      });
    });
  });
}

/* 5. HOVER-TO-SWAP FILMSTRIP SHOWCASE */
function initFilmstrips() {
  document.querySelectorAll('.filmstrip-showcase').forEach((showcase) => {
    const slides = Array.from(showcase.querySelectorAll('.fs-slide[data-slide]'));
    const thumbs = Array.from(showcase.querySelectorAll('.fs-thumb[data-target]'));
    if (!slides.length || !thumbs.length) return;

    let currentIdx = slides.findIndex((s) => s.classList.contains('active'));
    if (currentIdx < 0) currentIdx = 0;

    const activateSlide = (targetId, fromClick) => {
      const nextIdx = slides.findIndex((s) => s.dataset.slide === String(targetId));
      if (nextIdx < 0) return;

      const changed = nextIdx !== currentIdx;
      currentIdx = nextIdx;

      slides.forEach((slide, idx) => {
        const isActive = idx === nextIdx;
        slide.classList.toggle('active', isActive);
        slide.inert = !isActive;
        // Playback is owned by js/autoplay.js; it re-syncs on the class mutation.
      });

      if (changed || fromClick) {
        window.dispatchEvent(new CustomEvent('portfolio:slidechange'));
      }

      thumbs.forEach((btn) => {
        const isActive = btn.dataset.target === String(targetId);
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
    };

    activateSlide(slides[currentIdx].dataset.slide, false);
    thumbs.forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        if (CAN_HOVER()) activateSlide(btn.dataset.target, false);
      });
      btn.addEventListener('click', () => {
        activateSlide(btn.dataset.target, true);
      });
    });
  });
}

/* 6. RK-60 COLLAPSIBLE BENCHMARKS DRAWER */
function initBenchDrawer() {
  const toggleBtn = document.getElementById('rk60BenchToggle');
  const drawer = document.getElementById('rk60BenchDrawer');
  if (!toggleBtn || !drawer) return;

  const syncButtonLabel = () => {
    const isOpen = drawer.classList.contains('open');
    const key = isOpen ? 'rk60.benchHide' : 'rk60.benchBtn';
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    drawer.setAttribute('aria-hidden', String(!isOpen));
    toggleBtn.setAttribute('data-i18n', key);
    const label = t(key);
    if (label && label !== key) {
      toggleBtn.textContent = label;
    } else {
      toggleBtn.textContent = isOpen ? 'Hide Benchmarks ↑' : 'Benchmarks & OOD Data ↓';
    }
  };

  toggleBtn.addEventListener('click', () => {
    drawer.classList.toggle('open');
    syncButtonLabel();
  });

  window.addEventListener('portfolio:langchange', syncButtonLabel);
  syncButtonLabel();
}

/* 7. RK-60 HARDWARE HOTSPOT PINS */
/* 8. NEUROSTIM MINI SHOWCASE */
function initMiniShowcases() {
  document.querySelectorAll('.mini-showcase').forEach((box) => {
    const slides = Array.from(box.querySelectorAll('.mini-slide[data-mini-slide]'));
    const thumbs = Array.from(box.querySelectorAll('.mini-thumb[data-mini-target]'));
    if (!slides.length || !thumbs.length) return;

    const activate = (target) => {
      const targetStr = String(target);
      slides.forEach((s) => {
        s.inert = s.dataset.miniSlide !== targetStr;
        s.classList.toggle('active', !s.inert);
      });
      thumbs.forEach((b) => {
        const on = b.dataset.miniTarget === targetStr;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
    };

    activate((slides.find((s) => s.classList.contains('active')) || slides[0]).dataset.miniSlide);
    thumbs.forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        if (CAN_HOVER()) activate(btn.dataset.miniTarget);
      });
      btn.addEventListener('click', () => activate(btn.dataset.miniTarget));
    });
  });
}

/* 9. HORIZONTAL GALLERY (ARROWS + POINTER DRAG) */
function initHorizontalGalleries() {
  document.querySelectorAll('.h-gallery-wrap').forEach((wrap) => {
    const track = wrap.querySelector('.h-gallery');
    const prevBtn = wrap.querySelector('.h-gallery-prev');
    const nextBtn = wrap.querySelector('.h-gallery-next');
    if (!track) return;

    const stepSize = () => Math.max(280, Math.round(track.clientWidth * 0.65));

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        track.scrollBy({ left: -stepSize(), behavior: scrollBehavior() });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        track.scrollBy({ left: stepSize(), behavior: scrollBehavior() });
      });
    }

    let isDown = false;
    let startX = 0;
    let startLeft = 0;
    let dragged = false;

    track.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') return;
      isDown = true;
      dragged = false;
      startX = event.clientX;
      startLeft = track.scrollLeft;
      track.classList.add('dragging');
    });

    track.addEventListener('pointermove', (event) => {
      if (!isDown) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      track.scrollLeft = startLeft - dx;
    });

    const endDrag = () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove('dragging');
    };

    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('pointerleave', endDrag);

    // Suppress accidental lightbox open right after drag-scrolling
    track.addEventListener(
      'click',
      (event) => {
        if (dragged) {
          event.preventDefault();
          event.stopPropagation();
          dragged = false;
        }
      },
      true
    );
  });
}

/* 10. STACK CATEGORY FILTER PILLS */
function initStackFilters() {
  const filters = Array.from(document.querySelectorAll('.stack-filter[data-filter]'));
  const tags = Array.from(document.querySelectorAll('.stack-tag[data-cat]'));
  if (!filters.length || !tags.length) return;

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.filter;
      filters.forEach((f) => {
        const active = f === btn;
        f.classList.toggle('active', active);
        f.setAttribute('aria-pressed', String(active));
      });
      tags.forEach((tag) => {
        const matches = selected === 'all' || tag.dataset.cat === selected;
        tag.classList.toggle('dimmed', !matches);
      });
    });
  });
}

/* 11. SMART VIDEO AUTOPLAY (delegated to js/autoplay.js) */

/* 12. GLOBAL KEYBOARD-ACCESSIBLE LIGHTBOX */
function initLightbox() {
  const modal = document.getElementById('mediaLightbox');
  const closeBtn = document.getElementById('lightboxClose');
  const prevBtn = document.getElementById('lightboxPrev');
  const nextBtn = document.getElementById('lightboxNext');
  const imgEl = document.getElementById('lightboxImg');
  const captionEl = document.getElementById('lightboxCaption');

  if (!modal || !closeBtn || !prevBtn || !nextBtn || !imgEl || !captionEl) return;
  containFocus(modal);

  const items = Array.from(document.querySelectorAll('[data-lightbox]'));
  if (!items.length) return;

  let currentIndex = 0;
  let lastFocused = null;

  const resolveCaption = (el) => {
    const key = el.dataset.i18nCaption;
    if (key) {
      const translated = t(key);
      if (translated && translated !== key) return translated;
    }
    return el.dataset.caption || el.getAttribute('alt') || '';
  };

  const renderItem = (index) => {
    currentIndex = (index + items.length) % items.length;
    const sourceEl = items[currentIndex];
    const src = sourceEl.getAttribute('src') || sourceEl.dataset.src || '';
    const alt = sourceEl.getAttribute('alt') || '';

    imgEl.src = src;
    imgEl.alt = alt;
    captionEl.textContent = resolveCaption(sourceEl);
  };

  const openAt = (index, triggerEl) => {
    lastFocused = triggerEl || document.activeElement;
    renderItem(index);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  };

  const closeModal = () => {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  };

  items.forEach((el, index) => {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.addEventListener('click', () => openAt(index, el));
    el.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openAt(index, el);
      }
    });
  });

  // Wire dedicated zoom buttons (e.g., RK-60 hotspot card)
  document.querySelectorAll('.hotspot-zoom-btn[data-zoom-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetSrc = btn.dataset.zoomSrc;
      const matchIdx = items.findIndex((el) => el.getAttribute('src') === targetSrc);
      if (matchIdx >= 0) {
        openAt(matchIdx, btn);
      } else {
        lastFocused = btn;
        imgEl.src = targetSrc;
        imgEl.alt = btn.dataset.zoomCaption || '';
        captionEl.textContent = btn.dataset.zoomCaption || '';
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        closeBtn.focus();
      }
    });
  });

  closeBtn.addEventListener('click', closeModal);
  prevBtn.addEventListener('click', () => renderItem(currentIndex - 1));
  nextBtn.addEventListener('click', () => renderItem(currentIndex + 1));

  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });

  window.addEventListener('portfolio:langchange', () => {
    if (modal.classList.contains('open')) renderItem(currentIndex);
  });

  window.addEventListener('keydown', (event) => {
    if (!modal.classList.contains('open')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderItem(currentIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderItem(currentIndex + 1);
    }
  });
}

/* 12B. RADIAL MOUSE SPOTLIGHT ON CARDS & LAB SHELLS */
function initMouseSpotlights() {
  if (!CAN_HOVER()) return;
  const cards = document.querySelectorAll(
    '.atelier-panel, .frc-era-card, .frc-era-tile, .stage-shell'
  );
  if (!cards.length) return;

  cards.forEach((el) => {
    el.addEventListener(
      'pointermove',
      (event) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const mx = ((event.clientX - rect.left) / rect.width) * 100;
        const my = ((event.clientY - rect.top) / rect.height) * 100;
        el.style.setProperty('--mx', `${mx.toFixed(1)}%`);
        el.style.setProperty('--my', `${my.toFixed(1)}%`);
      },
      { passive: true }
    );
  });
}

/* 13. INITIALIZE ATMOSPHERE & 3D LABS SAFELY */
function initLabs() {
  // Isolate optional downloads as well as exceptions during initialization.
  async function start(module, entry, fallback) {
    try {
      const lab = await module;
      await lab[entry]();
    } catch (error) {
      console.warn(`[${entry}] unavailable`, error);
      fallback?.();
    }
  }
  start(import('./js/atmo-fx.js'), 'initBladeRunnerAtmosphere');
  start(import('./js/rk60-explode.js'), 'initRk60Explode', () => {
    document.getElementById('rk60-explode').classList.add('is-static');
  });
  start(import('./js/rk60-twin.js'), 'initRk60Workbench');
  start(import('./js/tel-lab.js'), 'initTelLab');
  start(import('./js/chapter-studies.js'), 'initChapterStudies');
  start(import('./js/portfolio-arcade.js'), 'initArcade', () => {
    document.querySelectorAll('.arcade-card, #puttToggle, a[href="#ring-court"]').forEach((el) => el.hidden = true);
  });
}

function bootstrap() {
  try {
    initI18n();
  } catch (error) {
    console.error('[i18n] Failed to initialize:', error);
  }

  initLangToggle();
  initNavOverlay();
  initScrollChoreography();
  initWorkbenches();
  initFilmstrips();
  initBenchDrawer();
  initMiniShowcases();
  initHorizontalGalleries();
  initStackFilters();
  initAutoplay();
  initLightbox();
  initMouseSpotlights();
  initLabs();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
