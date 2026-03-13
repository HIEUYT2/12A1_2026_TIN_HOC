(() => {
  const STAGGER_DELAY = 80;

  const progressBar = document.querySelector('.scroll-progress__bar');
  const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
  const sections = Array.from(document.querySelectorAll('main section[id]'));

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let progressTarget = 0;
  let progressCurrent = 0;
  let progressRaf = 0;

  function computeProgress() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    return Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
  }

  function renderProgress(value) {
    if (!progressBar) {
      return;
    }

    progressBar.style.width = `${(value * 100).toFixed(3)}%`;
  }

  function progressTick() {
    progressCurrent += (progressTarget - progressCurrent) * 0.14;

    if (Math.abs(progressTarget - progressCurrent) < 0.001) {
      progressCurrent = progressTarget;
    }

    renderProgress(progressCurrent);

    if (Math.abs(progressTarget - progressCurrent) >= 0.001) {
      progressRaf = window.requestAnimationFrame(progressTick);
      return;
    }

    progressRaf = 0;
  }

  function queueProgressUpdate() {
    progressTarget = computeProgress();

    if (!progressRaf) {
      progressRaf = window.requestAnimationFrame(progressTick);
    }
  }

  function updateActiveNav() {
    if (!sections.length || !navLinks.length) {
      return;
    }

    const probe = window.scrollY + window.innerHeight * 0.28;
    let activeId = sections[0].id;

    for (const section of sections) {
      if (probe >= section.offsetTop) {
        activeId = section.id;
      }
    }

    for (const link of navLinks) {
      const isActive = link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('is-active', isActive);
    }
  }

  const staggerQueue = [];
  let staggerRaf = 0;

  function runStaggerQueue(now) {
    for (let i = staggerQueue.length - 1; i >= 0; i -= 1) {
      const item = staggerQueue[i];

      if (now < item.readyAt) {
        continue;
      }

      item.element.classList.add('is-visible');
      staggerQueue.splice(i, 1);
    }

    if (staggerQueue.length) {
      staggerRaf = window.requestAnimationFrame(runStaggerQueue);
      return;
    }

    staggerRaf = 0;
  }

  function enqueueReveal(element, delay = 0) {
    if (!element || element.classList.contains('is-visible')) {
      return;
    }

    staggerQueue.push({
      element,
      readyAt: performance.now() + delay,
    });

    if (!staggerRaf) {
      staggerRaf = window.requestAnimationFrame(runStaggerQueue);
    }
  }

  function setupReveal() {
    const revealGroups = Array.from(document.querySelectorAll('[data-reveal-group]'));
    const groupedElements = new WeakSet();

    for (const group of revealGroups) {
      group.querySelectorAll('.reveal').forEach((element) => groupedElements.add(element));
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          const target = entry.target;

          if (target.hasAttribute('data-reveal-group')) {
            const groupItems = Array.from(target.querySelectorAll('.reveal'));

            groupItems.forEach((element, index) => {
              enqueueReveal(element, index * STAGGER_DELAY);
            });
          } else {
            enqueueReveal(target, 0);
          }

          observer.unobserve(target);
        }
      },
      {
        threshold: 0.14,
        rootMargin: '0px 0px -8% 0px',
      }
    );

    for (const group of revealGroups) {
      revealObserver.observe(group);
    }

    const standalones = Array.from(document.querySelectorAll('.reveal')).filter(
      (element) => !groupedElements.has(element)
    );

    for (const element of standalones) {
      revealObserver.observe(element);
    }
  }

  function animateCount(element) {
    if (!element || element.dataset.counted === 'true') {
      return;
    }

    const target = Number(element.dataset.countTo);

    if (!Number.isFinite(target)) {
      return;
    }

    const duration = Number(element.dataset.countDuration) || 1200;
    const suffix = element.dataset.countSuffix || '';
    element.dataset.counted = 'true';

    const formatter = new Intl.NumberFormat('vi-VN');
    const startValue = Number(element.textContent.replace(/[^\d.-]/g, '')) || 0;

    let startTime = 0;

    const tick = (now) => {
      if (!startTime) {
        startTime = now;
      }

      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(startValue + (target - startValue) * eased);

      element.textContent = `${formatter.format(value)}${suffix}`;

      if (progress < 1) {
        window.requestAnimationFrame(tick);
      }
    };

    window.requestAnimationFrame(tick);
  }

  function setupCountUp() {
    const counters = Array.from(document.querySelectorAll('[data-count-to]'));

    if (!counters.length) {
      return;
    }

    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }

          animateCount(entry.target);
          observer.unobserve(entry.target);
        }
      },
      {
        threshold: 0.35,
      }
    );

    counters.forEach((counter) => counterObserver.observe(counter));
  }

  function setupHeroCanvas() {
    if (prefersReducedMotion) {
      return;
    }

    const canvas = document.getElementById('hero-blob-canvas');

    if (!canvas) {
      return;
    }

    const context = canvas.getContext('2d', { alpha: true });

    if (!context) {
      return;
    }

    const blobs = [
      {
        radius: 240,
        centerX: 0.22,
        centerY: 0.26,
        ampX: 0.06,
        ampY: 0.04,
        speed: 0.55,
        phase: 0,
        color: 'rgba(21, 101, 192, 0.34)',
      },
      {
        radius: 280,
        centerX: 0.74,
        centerY: 0.38,
        ampX: 0.05,
        ampY: 0.06,
        speed: 0.48,
        phase: 1.6,
        color: 'rgba(0, 137, 123, 0.28)',
      },
      {
        radius: 205,
        centerX: 0.55,
        centerY: 0.1,
        ampX: 0.05,
        ampY: 0.03,
        speed: 0.62,
        phase: 2.8,
        color: 'rgba(10, 22, 40, 0.16)',
      },
    ];

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    const drawBlob = (x, y, radius, color) => {
      const gradient = context.createRadialGradient(x, y, radius * 0.15, x, y, radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');

      context.fillStyle = gradient;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    };

    const render = (time) => {
      const t = time * 0.001;

      context.clearRect(0, 0, width, height);

      for (const blob of blobs) {
        const x =
          (blob.centerX + Math.sin(t * blob.speed + blob.phase) * blob.ampX) * width;
        const y =
          (blob.centerY + Math.cos(t * (blob.speed * 0.78) + blob.phase) * blob.ampY) * height;

        drawBlob(x, y, blob.radius, blob.color);
      }

      window.requestAnimationFrame(render);
    };

    window.requestAnimationFrame(render);
  }

  function boot() {
    queueProgressUpdate();
    updateActiveNav();
    setupReveal();
    setupCountUp();
    setupHeroCanvas();

    window.addEventListener(
      'scroll',
      () => {
        queueProgressUpdate();
        updateActiveNav();
      },
      { passive: true }
    );

    window.addEventListener(
      'resize',
      () => {
        queueProgressUpdate();
        updateActiveNav();
      },
      { passive: true }
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
