/**
 * JSN Renewable Main Application Controller
 * Handles Navigation, Quote Modal Wizard, Command Palette, and Interactive Components.
 * (Photon canvas & audio FX removed per user specification for a clean, ultra-aesthetic look)
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initQuoteWizard();
  initCommandPalette();
  initPortfolioTabs();
  initFaqAccordion();
  initContactForm();
  initInstantLeadForm();
  document.querySelectorAll('[data-calc-preset]').forEach((el) => {
    el.addEventListener('click', () => {
      const sel = document.getElementById('calcPropertyType');
      if (sel && el.dataset.calcPreset) {
        sel.value = el.dataset.calcPreset;
        sel.dispatchEvent(new Event('change'));
      }
    });
  });
  document.querySelectorAll('[data-print-brochure="true"]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });
});

/* ---------------- 1. NAVBAR & MOBILE DRAWER ---------------- */
function initNavbar() {
  const navbar = document.getElementById('mainNavbar');
  const mobileToggle = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');

  const floatingCtas = document.getElementById('floatingQuickCtas');
  const cookieBanner = document.getElementById('cookieBanner');
  const hasHero = Boolean(document.getElementById('hero'));
  const syncFloatingCtas = () => {
    if (!floatingCtas) return;
    // On mobile/tablet at top of hero, Call/WhatsApp are already visible above the form — avoid overlapping inputs
    const hideAtMobileTop = hasHero && window.innerWidth < 1024 && window.scrollY < 260;
    const cookieVisibleCompact =
      window.innerWidth < 1200 && cookieBanner && !cookieBanner.classList.contains('hidden');
    floatingCtas.classList.toggle('opacity-0', hideAtMobileTop);
    floatingCtas.classList.toggle('pointer-events-none', hideAtMobileTop);
    floatingCtas.style.bottom = cookieVisibleCompact ? `${cookieBanner.offsetHeight + 22}px` : '';
  };
  syncFloatingCtas();
  window.addEventListener('resize', syncFloatingCtas, { passive: true });
  document.getElementById('acceptCookiesBtn')?.addEventListener('click', () => setTimeout(syncFloatingCtas, 0));
  document.getElementById('rejectCookiesBtn')?.addEventListener('click', () => setTimeout(syncFloatingCtas, 0));
  document.getElementById('modalAcceptCookiesBtn')?.addEventListener('click', () => setTimeout(syncFloatingCtas, 0));
  document.getElementById('modalRejectCookiesBtn')?.addEventListener('click', () => setTimeout(syncFloatingCtas, 0));

  let lastScrolled = null;
  window.addEventListener(
    'scroll',
    () => {
      syncFloatingCtas();
      if (!navbar) return;
      const scrolled = window.scrollY > 20;
      if (scrolled === lastScrolled) return;
      lastScrolled = scrolled;
      navbar.classList.toggle('shadow-md', scrolled);
    },
    { passive: true }
  );

  const getDrawerFocusables = () => {
    if (!mobileDrawer) return [];
    return Array.from(
      mobileDrawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  };

  const openDrawer = () => {
    if (!mobileDrawer || !mobileToggle) return;
    mobileDrawer.classList.remove('translate-x-full');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    mobileToggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    closeDrawerBtn?.focus();
  };

  const closeDrawer = (restoreFocus = true) => {
    if (!mobileDrawer || !mobileToggle) return;
    mobileDrawer.classList.add('translate-x-full');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    mobileToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (restoreFocus) mobileToggle.focus();
  };

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = mobileToggle.getAttribute('aria-expanded') === 'true';
      if (isOpen) closeDrawer(true);
      else openDrawer();
    });
  }

  if (closeDrawerBtn && mobileDrawer) {
    closeDrawerBtn.addEventListener('click', () => closeDrawer(true));
  }

  document.addEventListener('keydown', (e) => {
    if (!mobileDrawer || mobileDrawer.classList.contains('translate-x-full')) return;
    if (e.key === 'Escape') {
      closeDrawer(true);
      return;
    }
    if (e.key === 'Tab') {
      const items = getDrawerFocusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Close drawer on clicking links
  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => closeDrawer(false));
  });
}

/* ---------------- 2. AI SOLAR QUOTE WIZARD MODAL ---------------- */
function initQuoteWizard() {
  const modal = document.getElementById('quoteModal');
  const openBtns = document.querySelectorAll('.open-quote-modal');
  const closeBtn = document.getElementById('closeQuoteModal');

  if (!modal) return;

  openBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    });
  }

  // Backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  });

  // Wizard Step Switching
  let currentStep = 1;
  const stepCount = 4;
  const nextBtn = document.getElementById('quoteNextBtn');
  const prevBtn = document.getElementById('quotePrevBtn');
  const submitBtn = document.getElementById('quoteSubmitBtn');
  const progressBar = document.getElementById('quoteProgressBar');
  const stepLabel = document.getElementById('quoteStepLabel');

  const updateWizardStep = () => {
    for (let i = 1; i <= stepCount; i++) {
      const stepEl = document.getElementById(`quoteStep${i}`);
      if (stepEl) {
        stepEl.classList.toggle('hidden', i !== currentStep);
      }
    }

    if (progressBar) {
      progressBar.style.width = `${(currentStep / stepCount) * 100}%`;
    }
    if (stepLabel) {
      stepLabel.textContent = `Step ${currentStep} of ${stepCount}`;
    }

    if (prevBtn) prevBtn.classList.toggle('hidden', currentStep === 1);
    if (nextBtn) nextBtn.classList.toggle('hidden', currentStep === stepCount);
    if (submitBtn) submitBtn.classList.toggle('hidden', currentStep !== stepCount);
  };

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (currentStep < stepCount) {
        currentStep++;
        updateWizardStep();
      }
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentStep > 1) {
        currentStep--;
        updateWizardStep();
      }
    });
  }

  if (submitBtn) {
    submitBtn.addEventListener('click', (e) => {
      e.preventDefault();
      // Show proposal generated view
      const resultBox = document.getElementById('quoteResultBox');
      const wizardBody = document.getElementById('quoteWizardBody');
      if (resultBox && wizardBody) {
        wizardBody.classList.add('hidden');
        resultBox.classList.remove('hidden');

        // Confetti celebration if library is available
        if (typeof confetti === 'function') {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#ff7600', '#00d2ff', '#10b981', '#ffaa00']
          });
        }
      }
    });
  }

  const restartBtn = document.getElementById('quoteRestartBtn');
  if (restartBtn) {
    restartBtn.addEventListener('click', () => {
      currentStep = 1;
      const resultBox = document.getElementById('quoteResultBox');
      const wizardBody = document.getElementById('quoteWizardBody');
      if (resultBox && wizardBody) {
        resultBox.classList.add('hidden');
        wizardBody.classList.remove('hidden');
        updateWizardStep();
      }
    });
  }
}

/* ---------------- 3. COMMAND PALETTE (CTRL+K / SEARCH) ---------------- */
function initCommandPalette() {
  const palette = document.getElementById('commandPaletteModal');
  const searchInput = document.getElementById('commandSearchInput');
  const searchBtns = document.querySelectorAll('.open-search-palette');
  const closeBtn = document.getElementById('closePaletteBtn');
  const resultsList = document.getElementById('paletteResultsList');

  if (!palette || !searchInput) return;

  const openPalette = () => {
    palette.classList.remove('hidden');
    searchInput.value = '';
    searchInput.focus();
    renderFilteredItems('');
    document.body.style.overflow = 'hidden';
  };

  const closePalette = () => {
    palette.classList.add('hidden');
    document.body.style.overflow = '';
  };

  searchBtns.forEach(btn => btn.addEventListener('click', openPalette));
  if (closeBtn) closeBtn.addEventListener('click', closePalette);

  palette.addEventListener('click', (e) => {
    if (e.target === palette) closePalette();
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      if (palette.classList.contains('hidden')) {
        openPalette();
      } else {
        closePalette();
      }
    }
    if (e.key === 'Escape' && !palette.classList.contains('hidden')) {
      closePalette();
    }
  });

  const searchableIndex = [
    { title: 'Solar ROI & Savings Calculator', cat: 'Interactive Tool', desc: 'Estimate savings, PM Surya Ghar CFA & payback period', link: '/#calculator' },
    { title: 'Rooftop Solar Solutions', cat: 'Services', desc: 'High-efficiency residential, RWA & commercial rooftop solar', link: '/services#rooftop' },
    { title: 'Industrial Solar EPC', cat: 'Services', desc: 'Turnkey MW-scale solar engineering, procurement & build', link: '/services#industrial' },
    { title: 'Engineering & DISCOM Liaison', cat: 'Services', desc: 'PVSyst 3D simulation, CEIG clearance & HT net-metering', link: '/services#engineering' },
    { title: 'Commissioned Projects & Case Studies', cat: 'Portfolio', desc: 'Explore commissioned solar plants across Haryana, UP, Rajasthan & Maharashtra', link: '/projects' },
    { title: 'About JSN Renewable Energy', cat: 'Company', desc: 'Leadership (Nishar Alam & Vipin Kashyap), Ghaziabad HQ & 25-year warranty', link: '/about' },
    { title: 'Download Solar Brochure', cat: 'Action', desc: 'Ready-to-view solar EPC profile & brochure', link: '/brochure' },
    { title: 'Contact Us & Head Office', cat: 'Contact', desc: 'Meerut Road Ghaziabad HQ • +91 73517 88686 • info@jsnrenewable.com', link: '/contact' }
  ];

  function renderFilteredItems(query) {
    if (!resultsList) return;
    const q = query.toLowerCase().trim();
    const matches = searchableIndex.filter(item => 
      item.title.toLowerCase().includes(q) || 
      item.desc.toLowerCase().includes(q) || 
      item.cat.toLowerCase().includes(q)
    );

    if (matches.length === 0) {
      resultsList.textContent = '';
      const wrap = document.createElement('div');
      wrap.className = 'p-8 text-center text-slate-400';
      const icon = document.createElement('i');
      icon.className = 'fa-solid fa-magnifying-glass text-2xl mb-2 text-slate-500';
      const msg = document.createElement('p');
      msg.textContent = `No results found for "${query}"`;
      wrap.appendChild(icon);
      wrap.appendChild(msg);
      resultsList.appendChild(wrap);
      return;
    }

    const esc = (s) =>
      String(s || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

    resultsList.innerHTML = matches.map((item) => `
      <a href="${esc(item.link)}" data-action="${esc(item.action || '')}" class="palette-item flex items-center justify-between p-3.5 rounded-xl hover:bg-[#EAF6FC] hover:border-[#009FE3]/30 border border-transparent transition-all group">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-[#EAF6FC] flex items-center justify-center text-[#009FE3] group-hover:bg-[#009FE3]/15">
            <i class="fa-solid ${getCategoryIcon(item.cat)} text-xs"></i>
          </div>
          <div>
            <div class="text-sm font-semibold text-[#10213F] group-hover:text-[#06265C]">${esc(item.title)}</div>
            <div class="text-xs text-[#64748B]">${esc(item.desc)}</div>
          </div>
        </div>
        <span class="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-[#F4F6F9] text-[#64748B] border border-[#E2E8F0]">${esc(item.cat)}</span>
      </a>
    `).join('');

    resultsList.querySelectorAll('.palette-item').forEach(el => {
      el.addEventListener('click', (e) => {
        closePalette();
        if (el.dataset.action === 'openQuote') {
          e.preventDefault();
          const qModal = document.getElementById('quoteModal');
          if (qModal) qModal.classList.remove('hidden');
        }
      });
    });
  }

  function getCategoryIcon(cat) {
    switch (cat) {
      case 'Tool':
      case 'Interactive Tool': return 'fa-calculator';
      case 'Services': return 'fa-solar-panel';
      case 'Products': return 'fa-boxes-stacked';
      case 'Portfolio': return 'fa-building';
      case 'Industries': return 'fa-industry';
      case 'Company': return 'fa-circle-info';
      case 'Contact': return 'fa-phone';
      case 'Action': return 'fa-bolt';
      default: return 'fa-arrow-right';
    }
  }

  searchInput.addEventListener('input', (e) => {
    renderFilteredItems(e.target.value);
  });
}

/* ---------------- 4. PORTFOLIO TABS ---------------- */
function initPortfolioTabs() {
  const tabs = document.querySelectorAll('.project-tab-btn');
  const projectCards = document.querySelectorAll('.project-card');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('bg-[#06265C]', 'text-white', 'border-[#06265C]'));
      tabs.forEach(t => t.classList.add('bg-white', 'text-[#64748B]', 'border-[#E2E8F0]'));

      tab.classList.remove('bg-white', 'text-[#64748B]', 'border-[#E2E8F0]');
      tab.classList.add('bg-[#06265C]', 'text-white', 'border-[#06265C]');

      const filter = tab.dataset.filter;
      projectCards.forEach(card => {
        if (filter === 'all' || card.dataset.category === filter) {
          card.style.display = 'block';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });
}

/* ---------------- 5. FAQ ACCORDION ---------------- */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-accordion-item');

  faqItems.forEach(item => {
    const trigger = item.querySelector('.faq-trigger');
    const content = item.querySelector('.faq-content');
    const icon = item.querySelector('.faq-icon');

    if (trigger && content) {
      trigger.addEventListener('click', () => {
        const isOpen = !content.classList.contains('hidden');

        // Close all
        faqItems.forEach(other => {
          other.querySelector('.faq-content')?.classList.add('hidden');
          other.querySelector('.faq-icon')?.classList.remove('rotate-180');
        });

        if (!isOpen) {
          content.classList.remove('hidden');
          if (icon) icon.classList.add('rotate-180');
        }
      });
    }
  });
}

/* ---------------- 6. INDIAN +91 PHONE & CONTACT FORM ---------------- */
window.normalizeInPhoneDigits = function normalizeInPhoneDigits(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  while (digits.length > 10 && (digits.startsWith('91') || digits.startsWith('0'))) {
    if (digits.startsWith('91')) digits = digits.slice(2);
    else if (digits.startsWith('0')) digits = digits.slice(1);
  }
  return digits.slice(0, 10);
};

function initIndianPhoneInputs() {
  document.querySelectorAll('input[data-in-phone="true"]').forEach((input) => {
    input.addEventListener('input', () => {
      const clean = window.normalizeInPhoneDigits(input.value);
      if (input.value !== clean) input.value = clean;
    });
  });
}

function initContactForm() {
  initIndianPhoneInputs();
  const form = document.getElementById('mainContactForm');
  const toast = document.getElementById('contactSuccessToast');
  const errToast = document.getElementById('contactErrorToast');
  const waBtn = document.getElementById('contactWhatsAppBtn');

  if (!form) return;

  const params = new URLSearchParams(window.location.search);
  const billParam = params.get('bill');
  const catParam = params.get('category');
  const billInput = document.getElementById('contactMonthlyBill');
  const reqSelect = document.getElementById('contactRequirementSelect');
  if (billInput && billParam) billInput.value = billParam;
  if (reqSelect && catParam) {
    const opt = Array.from(reqSelect.options).find((o) => o.dataset.key === catParam);
    if (opt) reqSelect.value = opt.value;
  }

  const syncWhatsAppLink = () => {
    if (!waBtn) return;
    const waDigits = window.__JSN_CONTACT__?.waDigits || '917351788686';
    const name = form.elements['name']?.value?.trim() || 'Customer';
    const clean10 = window.normalizeInPhoneDigits(form.elements['phone']?.value || '');
    const cityState = form.elements['cityState']?.value?.trim() || 'India';
    const reqText = form.elements['requirement']?.value || 'Solar Consultation';
    const msg = `Hello JSN Renewable Energy,\nName: ${name}\nMobile: ${clean10 ? '+91' + clean10 : 'Not provided'}\nLocation: ${cityState}\nCategory: ${reqText}`;
    waBtn.href = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
  };
  form.addEventListener('input', syncWhatsAppLink);
  form.addEventListener('change', syncWhatsAppLink);
  syncWhatsAppLink();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    if (toast) toast.classList.add('hidden');
    if (errToast) errToast.classList.add('hidden');

    const clean10 = window.normalizeInPhoneDigits(form.elements['phone']?.value || '');
    if (!/^[6-9]\d{9}$/.test(clean10)) {
      if (errToast) {
        errToast.textContent = 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).';
        errToast.classList.remove('hidden');
      }
      return;
    }

    submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Submitting Request...';
    submitBtn.disabled = true;

    const utm = typeof window.jsnGetUtmPayload === 'function' ? window.jsnGetUtmPayload() : {};
    const payload = {
      name: form.elements['name']?.value || '',
      phone: `+91${clean10}`,
      email: form.elements['email']?.value || '',
      cityState: form.elements['cityState']?.value || '',
      requirement: form.elements['requirement']?.value || 'Solar Consultation',
      monthlyBill: form.elements['monthlyBill']?.value || '',
      website: form.elements['website']?.value || '',
      turnstileToken: form.querySelector('[name="cf-turnstile-response"]')?.value || '',
      source: billParam ? 'calculator' : 'contact',
      ...utm
    };

    if (typeof window.jsnTrackEvent === 'function') {
      window.jsnTrackEvent('form_submit', { form_name: 'contact_form', category: payload.requirement });
    }

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const lid = data.lead?.id || '';
        window.location.href = `/thank-you?source=${encodeURIComponent(payload.source)}&leadId=${encodeURIComponent(lid)}&category=${encodeURIComponent(payload.requirement)}`;
        return;
      } else if (errToast) {
        errToast.textContent = data.error || 'Could not submit your request. Please check your details.';
        errToast.classList.remove('hidden');
      }
    } catch (_) {
      if (errToast) {
        errToast.textContent = 'Network error while submitting request. Please try again.';
        errToast.classList.remove('hidden');
      }
    } finally {
      submitBtn.innerHTML = originalText;
      submitBtn.disabled = false;
    }
  });
}

/* ---------------- 7. HERO INSTANT QUOTE / CALLBACK FORM ---------------- */
function initInstantLeadForm() {
  const form = document.getElementById('instantLeadForm');
  const errBox = document.getElementById('instantLeadError');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errBox) errBox.classList.add('hidden');

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalHtml = submitBtn.innerHTML;
    const clean10 = window.normalizeInPhoneDigits(form.elements['phone']?.value || '');

    if (!/^[6-9]\d{9}$/.test(clean10)) {
      if (errBox) {
        errBox.textContent = 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).';
        errBox.classList.remove('hidden');
      }
      return;
    }

    submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Submitting...';
    submitBtn.disabled = true;

    const utm = typeof window.jsnGetUtmPayload === 'function' ? window.jsnGetUtmPayload() : {};
    const payload = {
      name: form.elements['name']?.value || '',
      phone: `+91${clean10}`,
      email: form.elements['email']?.value || '',
      cityState: form.elements['cityState']?.value || '',
      requirement: form.elements['requirement']?.value || 'Solar Consultation',
      monthlyBill: form.elements['monthlyBill']?.value || '',
      website: form.elements['website']?.value || '',
      turnstileToken: form.querySelector('[name="cf-turnstile-response"]')?.value || '',
      source: 'hero_instant',
      ...utm
    };

    if (typeof window.jsnTrackEvent === 'function') {
      window.jsnTrackEvent('form_submit', { form_name: 'hero_instant_form', category: payload.requirement });
    }

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const lid = data.lead?.id || '';
        window.location.href = `/thank-you?source=hero_instant&leadId=${encodeURIComponent(lid)}&category=${encodeURIComponent(payload.requirement)}`;
        return;
      }
      if (errBox) {
        errBox.textContent = data.error || 'Could not submit request. Please check your details.';
        errBox.classList.remove('hidden');
      }
    } catch (_) {
      if (errBox) {
        errBox.textContent = 'Network error. Please try again.';
        errBox.classList.remove('hidden');
      }
    } finally {
      submitBtn.innerHTML = originalHtml;
      submitBtn.disabled = false;
    }
  });
}
