/**
 * JSN Renewable Energy — Consent-Gated UTM Attribution & Marketing Event Tracking
 * Loads GTM, GA4, Google Ads Conversions, and Meta Pixel ONLY after user consent (`jsn_consent=accepted`).
 */
(function () {
  const UTM_STORAGE_KEY = 'jsn_utm_attribution';
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
  let analyticsLoaded = false;

  function getConsentStatus() {
    try {
      const pair = document.cookie.split('; ').find((r) => r.startsWith('jsn_consent='));
      return pair ? pair.split('=')[1] : '';
    } catch (_) {
      return '';
    }
  }

  function hasAnalyticsConsent() {
    return getConsentStatus() === 'accepted';
  }

  function captureUtmParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const found = {};
      let hasNew = false;
      UTM_KEYS.forEach((k) => {
        const val = params.get(k);
        if (val && val.trim()) {
          found[k] = val.trim().slice(0, 160);
          hasNew = true;
        }
      });

      const existingRaw = sessionStorage.getItem(UTM_STORAGE_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      const merged = hasNew
        ? {
            ...existing,
            ...found,
            landingPage: existing.landingPage || (window.location.pathname + window.location.search).slice(0, 255),
            capturedAt: new Date().toISOString()
          }
        : !existing.landingPage
          ? {
              landingPage: (window.location.pathname + window.location.search).slice(0, 255),
              capturedAt: new Date().toISOString()
            }
          : existing;

      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
      if (hasNew && hasAnalyticsConsent()) {
        const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `jsn_utm=${encodeURIComponent(JSON.stringify(merged))}; path=/; max-age=2592000; SameSite=Lax${secureFlag}`;
      }
    } catch (_) {}
  }

  function loadConsentedAnalytics() {
    if (analyticsLoaded || !hasAnalyticsConsent()) return;
    analyticsLoaded = true;
    const cfg = window.__JSN_TRACKING__ || {};
    const nonce = window.__JSN_CSP_NONCE__ || '';

    if (cfg.gtmId && /^[A-Z0-9-]+$/i.test(cfg.gtmId)) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      const gtm = document.createElement('script');
      gtm.async = true;
      gtm.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(cfg.gtmId)}`;
      if (nonce) gtm.nonce = nonce;
      document.head.appendChild(gtm);
    }

    const gtagMain = cfg.ga4Id || cfg.googleAdsId;
    if (gtagMain && /^[A-Z0-9-]+$/i.test(gtagMain)) {
      const gs = document.createElement('script');
      gs.async = true;
      gs.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagMain)}`;
      if (nonce) gs.nonce = nonce;
      document.head.appendChild(gs);
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      if (cfg.ga4Id) window.gtag('config', cfg.ga4Id);
      if (cfg.googleAdsId) window.gtag('config', cfg.googleAdsId);
    }

    if (cfg.metaPixelId && /^\d+$/.test(cfg.metaPixelId)) {
      if (!window.fbq) {
        const n = (window.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        });
        if (!window._fbq) window._fbq = n;
        n.push = n;
        n.loaded = true;
        n.version = '2.0';
        n.queue = [];
        const fb = document.createElement('script');
        fb.async = true;
        fb.src = 'https://connect.facebook.net/en_US/fbevents.js';
        if (nonce) fb.nonce = nonce;
        document.head.appendChild(fb);
      }
      window.fbq('init', cfg.metaPixelId);
      window.fbq('track', 'PageView');
    }

    window.jsnTrackEvent('page_view', {
      page_path: window.location.pathname,
      page_title: document.title
    });
  }

  window.jsnEnableConsentAnalytics = function () {
    captureUtmParams();
    loadConsentedAnalytics();
  };

  window.jsnGetUtmPayload = function () {
    try {
      const raw = sessionStorage.getItem(UTM_STORAGE_KEY);
      const d = raw ? JSON.parse(raw) : {};
      return {
        utmSource: d.utm_source || '',
        utmMedium: d.utm_medium || '',
        utmCampaign: d.utm_campaign || '',
        utmTerm: d.utm_term || '',
        utmContent: d.utm_content || '',
        gclid: d.gclid || '',
        fbclid: d.fbclid || '',
        landingPage: d.landingPage || (window.location.pathname + window.location.search).slice(0, 255)
      };
    } catch (_) {
      return { landingPage: window.location.pathname };
    }
  };

  window.jsnTrackEvent = function (eventName, params = {}) {
    if (!hasAnalyticsConsent()) return;

    const utm = window.jsnGetUtmPayload();
    const payload = {
      ...params,
      ...(utm.utmSource ? { utm_source: utm.utmSource } : {}),
      ...(utm.utmMedium ? { utm_medium: utm.utmMedium } : {}),
      ...(utm.utmCampaign ? { utm_campaign: utm.utmCampaign } : {})
    };

    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: eventName, ...payload });
    } catch (_) {}

    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, payload);
        if (eventName === 'generate_lead') {
          const cfg = window.__JSN_TRACKING__ || {};
          if (cfg.googleAdsId && cfg.googleAdsConversionLabel) {
            window.gtag('event', 'conversion', {
              send_to: `${cfg.googleAdsId}/${cfg.googleAdsConversionLabel}`,
              value: params.value || 1.0,
              currency: 'INR'
            });
          }
        }
      }
    } catch (_) {}

    try {
      if (typeof window.fbq === 'function') {
        if (eventName === 'generate_lead') {
          window.fbq('track', 'Lead', payload);
        } else if (eventName === 'phone_click' || eventName === 'whatsapp_click') {
          window.fbq('track', 'Contact', payload);
        } else {
          window.fbq('trackCustom', eventName, payload);
        }
      }
    } catch (_) {}
  };

  captureUtmParams();

  document.addEventListener('DOMContentLoaded', () => {
    if (hasAnalyticsConsent()) {
      loadConsentedAnalytics();
    }

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a, button');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (href.startsWith('tel:')) {
        window.jsnTrackEvent('phone_click', { phone: href.replace('tel:', ''), location: window.location.pathname });
      } else if (href.includes('wa.me/')) {
        window.jsnTrackEvent('whatsapp_click', { location: window.location.pathname, label: link.textContent.trim().slice(0, 40) });
      } else if (link.dataset.trackBrochure === 'true' || href === '/brochure' || href.includes('/uploads/brochures/')) {
        window.jsnTrackEvent('brochure_download', { brochure_url: href, location: window.location.pathname });
      }
    });
  });
})();
