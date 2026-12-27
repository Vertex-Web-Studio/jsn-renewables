/**
 * JSN Renewable Energy — Lightweight Scroll-Triggered Reveal & Parallax Engine
 * Zero external dependencies; respects prefers-reduced-motion.
 */
(function () {
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealEls = document.querySelectorAll('.reveal-up, [data-reveal]');
  const countEls = document.querySelectorAll('[data-count-target]');

  const formatCountValue = (el, val) => {
    const decimals = Math.max(0, parseInt(el.dataset.countDecimals || '0', 10));
    return val.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  if (prefersReduced) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    countEls.forEach((el) => {
      const target = parseFloat(el.dataset.countTarget || '0') || 0;
      el.textContent = formatCountValue(el, target);
      el.dataset.counted = 'true';
    });
    return;
  }

  // Smooth scroll-triggered count-up animation for DB-backed project capacity counters
  const animateCount = (el) => {
    if (el.dataset.counted === 'true') return;
    el.dataset.counted = 'true';
    const target = parseFloat(el.dataset.countTarget || '0') || 0;
    if (target <= 0) {
      el.textContent = formatCountValue(el, 0);
      return;
    }
    const duration = 1100;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = formatCountValue(el, target * eased);
      if (t < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = formatCountValue(el, target);
      }
    };
    window.requestAnimationFrame(step);
  };

  if (countEls.length) {
    if ('IntersectionObserver' in window) {
      const countObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCount(entry.target);
              countObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.25 }
      );
      countEls.forEach((el) => countObserver.observe(el));
    } else {
      countEls.forEach((el) => {
        const target = parseFloat(el.dataset.countTarget || '0') || 0;
        el.textContent = formatCountValue(el, target);
      });
    }
  }

  // Subtle stagger children inside .reveal-stagger containers (snappy editorial cadence)
  document.querySelectorAll('.reveal-stagger').forEach((group) => {
    const items = group.querySelectorAll('.reveal-up');
    items.forEach((item, idx) => {
      item.style.setProperty('--reveal-delay', `${Math.min(idx * 35, 140)}ms`);
    });
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Smooth RAF-throttled scroll parallax for hero heading, background & foreground layers
  const parallaxEls = Array.from(document.querySelectorAll('[data-parallax]'));
  const headingEl = document.querySelector('[data-parallax-heading]');
  if (!parallaxEls.length && !headingEl) return;

  let ticking = false;
  const updateParallax = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const isMobile = window.innerWidth < 768;
    const scaleFactor = isMobile ? 0.5 : 1;

    if (headingEl) {
      const progress = Math.max(0, Math.min(1, scrollY / 420));
      const yOffset = Math.min(72, scrollY * 0.22 * scaleFactor);
      const scaleVal = 1 - progress * 0.06;
      const opacityVal = 1 - progress * 0.55;
      headingEl.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0) scale(${scaleVal.toFixed(3)})`;
      headingEl.style.opacity = opacityVal.toFixed(3);
    }

    parallaxEls.forEach((el) => {
      const speed = parseFloat(el.dataset.parallax || '0');
      const rect = el.getBoundingClientRect();
      // Only animate elements near or within viewport
      if (rect.bottom > -200 && rect.top < window.innerHeight + 200) {
        const offset = Math.max(-90, Math.min(90, scrollY * speed * scaleFactor));
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      }
    });
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateParallax);
        ticking = true;
      }
    },
    { passive: true }
  );
  updateParallax();
})();
