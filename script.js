import { initRk60Workbench } from './js/rk60-twin.js';
import { initTelLab } from './js/tel-lab.js';

/* 1. HEADER SCROLL & MOBILE NAVIGATION */
function initNavigation() {
  const header = document.getElementById('siteHeader');
  const menuToggle = document.getElementById('menuToggle');
  const nav = document.querySelector('.nav');

  if (header) {
    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (menuToggle && nav) {
    const closeMenu = () => {
      nav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    };

    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }
}

/* 2. SCROLL REVEAL OBSERVER */
function initRevealAnimations() {
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

/* 3. GENERIC WORKBENCH TAB SWITCHER */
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

/* 4. RK-60 HARDWARE HOTSPOT PINS */
function initHardwareHotspots() {
  const pins = Array.from(document.querySelectorAll('.hotspot-pin'));
  const card = document.getElementById('rk60HotspotCard');
  if (!pins.length || !card) return;

  const indexEl = document.getElementById('rk60HotspotIndex');
  const titleEl = document.getElementById('rk60HotspotTitle');
  const detailEl = document.getElementById('rk60HotspotDetail');

  const selectPin = (activePin) => {
    pins.forEach((pin) => {
      const isMatch = pin === activePin;
      pin.classList.toggle('active', isMatch);
      pin.setAttribute('aria-pressed', String(isMatch));
    });

    const num = activePin.dataset.pin || activePin.textContent.trim();
    const title = activePin.dataset.title || '';
    const detail = activePin.dataset.detail || '';

    if (indexEl) indexEl.textContent = `SUBSYSTEM 0${num} / 0${pins.length}`;
    if (titleEl) titleEl.textContent = title;
    if (detailEl) detailEl.textContent = detail;
  };

  pins.forEach((pin) => {
    pin.addEventListener('click', () => selectPin(pin));
  });
}

/* 5. FRC 6998 TIMELINE SWITCHER */
function initFrcTimeline() {
  const eraButtons = Array.from(document.querySelectorAll('.frc-era-btn[data-era]'));
  const eraCards = Array.from(document.querySelectorAll('.frc-era-card[data-era-card]'));
  if (!eraButtons.length || !eraCards.length) return;

  const selectEra = (era) => {
    eraButtons.forEach((btn) => {
      const active = btn.dataset.era === era;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    eraCards.forEach((card) => {
      const active = card.dataset.eraCard === era;
      card.classList.toggle('active', active);
      card.setAttribute('aria-hidden', String(!active));
    });
  };

  eraButtons.forEach((btn) => {
    btn.addEventListener('click', () => selectEra(btn.dataset.era));
  });
}

/* 6. STACK CATEGORY FILTER PILLS */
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

/* 7. AUTO-PAUSE OFF-SCREEN VIDEOS */
function initVideoAutoPause() {
  const videos = document.querySelectorAll('video');
  if (!videos.length || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target;
        if (!entry.isIntersecting && !video.paused) {
          video.pause();
        }
      });
    },
    { threshold: 0.15 }
  );

  videos.forEach((video) => observer.observe(video));
}

/* 8. GLOBAL KEYBOARD-ACCESSIBLE LIGHTBOX */
function initLightbox() {
  const modal = document.getElementById('mediaLightbox');
  const closeBtn = document.getElementById('lightboxClose');
  const prevBtn = document.getElementById('lightboxPrev');
  const nextBtn = document.getElementById('lightboxNext');
  const imgEl = document.getElementById('lightboxImg');
  const captionEl = document.getElementById('lightboxCaption');

  if (!modal || !closeBtn || !prevBtn || !nextBtn || !imgEl || !captionEl) return;

  const items = Array.from(document.querySelectorAll('[data-lightbox]'));
  if (!items.length) return;

  let currentIndex = 0;
  let lastFocused = null;

  const renderItem = (index) => {
    currentIndex = (index + items.length) % items.length;
    const sourceEl = items[currentIndex];
    const src = sourceEl.getAttribute('src') || sourceEl.dataset.src || '';
    const alt = sourceEl.getAttribute('alt') || '';
    const caption = sourceEl.dataset.caption || alt;

    imgEl.src = src;
    imgEl.alt = alt;
    captionEl.textContent = caption;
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

  // Wire dedicated zoom buttons (e.g., inside the RK-60 hotspot card)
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

/* 9. INITIALIZE INTERACTIVE 3D & BENCHMARK LABS SAFELY */
async function initLabs() {
  try {
    await Promise.resolve(initRk60Workbench());
  } catch (error) {
    console.error('[RK-60 Workbench] Failed to initialize:', error);
  }

  try {
    await Promise.resolve(initTelLab());
  } catch (error) {
    console.error('[TEL Lab] Failed to initialize:', error);
  }
}

function bootstrap() {
  initNavigation();
  initRevealAnimations();
  initWorkbenches();
  initHardwareHotspots();
  initFrcTimeline();
  initStackFilters();
  initVideoAutoPause();
  initLightbox();
  initLabs();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
