/**
 * Lightweight, zero-migration Feature Flags for instant rollbacks.
 * Override via env (e.g. FF_DARK_MODE=false) or WebsiteContent.calcConfig.featureFlags.
 */
const DEFAULT_FLAGS = {
  darkModeToggle: true,
  toastNotifications: true,
  inlineValidation: true,
  faqAssistant: true,
  solarCalculator: true,
  leadWebhookAlerts: true,
  siteGuard: false
};

function parseBoolEnv(val, fallback) {
  if (val === undefined || val === null || val === '') return fallback;
  const s = String(val).trim().toLowerCase();
  if (['0', 'false', 'off', 'no'].includes(s)) return false;
  if (['1', 'true', 'on', 'yes'].includes(s)) return true;
  return fallback;
}

function getFeatureFlags(dbOverrides = {}) {
  const overrides = dbOverrides && typeof dbOverrides === 'object' ? dbOverrides : {};
  const isProdRuntime = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  return {
    darkModeToggle: parseBoolEnv(process.env.FF_DARK_MODE, overrides.darkModeToggle ?? DEFAULT_FLAGS.darkModeToggle),
    toastNotifications: parseBoolEnv(process.env.FF_TOASTS, overrides.toastNotifications ?? DEFAULT_FLAGS.toastNotifications),
    inlineValidation: parseBoolEnv(process.env.FF_INLINE_VALIDATION, overrides.inlineValidation ?? DEFAULT_FLAGS.inlineValidation),
    faqAssistant: parseBoolEnv(process.env.FF_FAQ_ASSISTANT, overrides.faqAssistant ?? DEFAULT_FLAGS.faqAssistant),
    solarCalculator: parseBoolEnv(process.env.FF_SOLAR_CALCULATOR, overrides.solarCalculator ?? DEFAULT_FLAGS.solarCalculator),
    leadWebhookAlerts: parseBoolEnv(process.env.FF_LEAD_WEBHOOK_ALERTS, overrides.leadWebhookAlerts ?? DEFAULT_FLAGS.leadWebhookAlerts),
    // Part 2 frontend deterrents: ON in production/Vercel by default, OFF in local dev for smooth debugging
    siteGuard: parseBoolEnv(process.env.FF_SITE_GUARD, overrides.siteGuard ?? isProdRuntime)
  };
}

module.exports = { DEFAULT_FLAGS, getFeatureFlags };
