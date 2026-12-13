/**
 * JSN Renewable Energy — Unified UTM Capture & Marketing Event Tracking
 * Supports GTM (dataLayer), GA4 (gtag), Google Ads Conversions, and Meta Pixel (fbq).
 */
(function () {
  const UTM_STORAGE_KEY = 'jsn_utm_attribution';
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];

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
      if (hasNew) {
        const merged = {
          ...existing,
          ...found,
          landingPage: existing.landingPage || (window.location.pathname + window.location.search).slice(0, 255),
          capturedAt: new Date().toISOString()
        };
        sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged));
        document.cookie = `jsn_utm=${encodeURIComponent(JSON.stringify(merged))}; path=/; max-age=2592000; SameSite=Lax`;
      } else if (!existing.landingPage) {
        const initial = {
          landingPage: (window.location.pathname + window.location.search).slice(0, 255),
          capturedAt: new Date().toISOString()
        };
        sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(initial));
      }
    } catch (_) {}
  }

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
    window.jsnTrackEvent('page_view', {
      page_path: window.location.pathname,
      page_title: document.title
    });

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
