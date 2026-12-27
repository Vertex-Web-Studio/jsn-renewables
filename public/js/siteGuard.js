/**
 * Reusable Frontend Deterrent Guard (Part 2 — Casual Inspection Only)
 * Controlled by window.__JSN_SITE_GUARD__.enabled (ON in production, OFF in local dev).
 *
 * - Disables contextmenu globally except forms & essential copyable contact details
 * - Blocks common inspect/view-source/save shortcuts (Win/Linux & Mac)
 * - Disables drag/select on images while keeping text, forms, phone, email & address usable
 * - Zero aggressive traps: no freeze loops, no redirects, no SEO bot interference
 */
(function () {
  const cfg = window.__JSN_SITE_GUARD__ || {};
  const enabled = Boolean(cfg.enabled);
  if (!enabled) return;

  const EDITABLE_OR_ALLOWED =
    'input, textarea, select, [contenteditable=""], [contenteditable="true"], a[href^="tel:"], a[href^="mailto:"], .select-all, [data-allow-copy="true"], [data-allow-context="true"]';

  // 1. Context menu protection (preserved for forms & copyable contact info)
  document.addEventListener('contextmenu', (e) => {
    const target = e.target;
    if (target && typeof target.closest === 'function' && target.closest(EDITABLE_OR_ALLOWED)) {
      return;
    }
    e.preventDefault();
  });

  // 2. Common view-source, DevTools & save shortcuts (Windows/Linux & Mac)
  document.addEventListener('keydown', (e) => {
    const key = String(e.key || '').toLowerCase();
    const mod = e.ctrlKey || e.metaKey;

    // F12
    if (e.key === 'F12' || e.keyCode === 123) {
      e.preventDefault();
      return;
    }

    // Ctrl+Shift+I/J/C (Win/Linux) or Cmd+Option+I/J/C (Mac)
    if (
      (e.ctrlKey && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
      (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c'))
    ) {
      e.preventDefault();
      return;
    }

    // Ctrl/Cmd+U (View Source) or Ctrl/Cmd+S (Save Page)
    if (mod && !e.shiftKey && !e.altKey && (key === 'u' || key === 's')) {
      e.preventDefault();
    }
  });

  // 3. Prevent dragging/saving images cleanly without breaking forms or contact text
  document.addEventListener('dragstart', (e) => {
    const target = e.target;
    if (target && target.tagName === 'IMG') {
      e.preventDefault();
    }
  });

  const markImages = () => {
    document.querySelectorAll('img').forEach((img) => {
      img.setAttribute('draggable', 'false');
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', markImages, { once: true });
  } else {
    markImages();
  }
})();
