/**
 * JSN Production-Readiness UI Utilities:
 * 1. Accessible Toast Notifications (with optional Undo action button)
 * 2. Live Inline Form Validation (Indian +91 mobile, email, required fields)
 * 3. Opt-in Dark Mode Toggle (persisted via localStorage)
 */
(function () {
  function getToastContainer() {
    let el = document.getElementById('jsnToastContainer');
    if (!el) {
      el = document.createElement('div');
      el.id = 'jsnToastContainer';
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  window.jsnToast = function jsnToast(message, opts = {}) {
    const type = opts.type || 'info';
    const duration = Number.isFinite(opts.duration) ? opts.duration : (opts.actionLabel ? 6500 : 3800);
    const container = getToastContainer();

    const toast = document.createElement('div');
    toast.className = `jsn-toast jsn-toast-${type}`;
    toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

    const text = document.createElement('span');
    text.textContent = String(message || '');
    toast.appendChild(text);

    const dismiss = () => {
      if (!toast.parentNode) return;
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-6px)';
      toast.style.transition = 'opacity 0.16s ease, transform 0.16s ease';
      setTimeout(() => toast.remove(), 170);
    };

    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'jsn-toast-action';
      actionBtn.textContent = opts.actionLabel;
      actionBtn.addEventListener('click', () => {
        dismiss();
        opts.onAction();
      });
      toast.appendChild(actionBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'jsn-toast-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', dismiss);
    toast.appendChild(closeBtn);

    container.appendChild(toast);
    if (duration > 0) setTimeout(dismiss, duration);
    return { dismiss };
  };

  function setFieldError(input, msg) {
    const host = input.closest('.flex') && input.dataset.inPhone === 'true' ? input.closest('.flex') : input;
    const parent = host.parentElement;
    if (!parent) return;
    let err = parent.querySelector('.jsn-field-error[data-for="' + (input.name || input.id || 'field') + '"]');
    if (!msg) {
      host.classList.remove('jsn-input-invalid');
      input.removeAttribute('aria-invalid');
      if (err) err.remove();
      return;
    }
    host.classList.add('jsn-input-invalid');
    input.setAttribute('aria-invalid', 'true');
    if (!err) {
      err = document.createElement('span');
      err.className = 'jsn-field-error';
      err.dataset.for = input.name || input.id || 'field';
      host.insertAdjacentElement('afterend', err);
    }
    err.textContent = msg;
  }

  function validateField(input) {
    const val = String(input.value || '').trim();
    if (input.dataset.inPhone === 'true' && (input.required || val)) {
      const digits = val.replace(/\D/g, '').slice(-10);
      if (!/^[6-9]\d{9}$/.test(digits)) {
        return 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
      }
      return '';
    }
    if (input.type === 'email' && (input.required || val)) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) {
        return 'Enter a valid email address.';
      }
      return '';
    }
    if (input.required && !val) {
      return 'This field is required.';
    }
    return '';
  }

  function initInlineValidation() {
    const forms = document.querySelectorAll('#instantLeadForm, #mainContactForm, #calcLeadForm');
    forms.forEach((form) => {
      const fields = form.querySelectorAll('input[required], input[type="email"], input[data-in-phone="true"]');
      fields.forEach((field) => {
        field.addEventListener('blur', () => {
          if (field.value.trim() || field.dataset.touched === 'true') {
            setFieldError(field, validateField(field));
          }
        });
        field.addEventListener('input', () => {
          field.dataset.touched = 'true';
          if (field.getAttribute('aria-invalid') === 'true') {
            setFieldError(field, validateField(field));
          }
        });
      });
    });
  }

  function initDarkMode() {
    const root = document.documentElement;
    const syncButtons = () => {
      const isDark = root.classList.contains('jsn-dark');
      document.querySelectorAll('[data-theme-toggle="true"]').forEach((btn) => {
        btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        const icon = btn.querySelector('i');
        if (icon) {
          icon.className = isDark ? 'fa-solid fa-sun text-amber-400 text-xs' : 'fa-solid fa-moon text-[#06265C] text-xs';
        }
      });
    };

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-theme-toggle="true"]');
      if (!btn) return;
      const nextDark = !root.classList.contains('jsn-dark');
      root.classList.toggle('jsn-dark', nextDark);
      try {
        localStorage.setItem('jsn_theme', nextDark ? 'dark' : 'light');
      } catch (_) {}
      syncButtons();
      window.jsnToast(nextDark ? 'Dark mode enabled' : 'Light mode enabled', { type: 'info', duration: 2200 });
    });

    // Automatically follow device light/dark preference when user has not set a manual override
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const applySystemIfAuto = (e) => {
        let saved = null;
        try { saved = localStorage.getItem('jsn_theme'); } catch (_) {}
        if (!saved) {
          root.classList.toggle('jsn-dark', Boolean(e.matches));
          syncButtons();
        }
      };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', applySystemIfAuto);
      else if (typeof mq.addListener === 'function') mq.addListener(applySystemIfAuto);
    }

    syncButtons();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initInlineValidation();
    initDarkMode();
  });
})();
