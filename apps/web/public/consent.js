(() => {
  'use strict';

  const measurementId = document.body.dataset.ga4MeasurementId?.trim();
  const eventNames = new Set([
    'quote_open',
    'quote_submit',
    'quote_price_shown',
    'quote_without_price',
    'quote_whatsapp_click',
  ]);
  const consentKey = 'petway_analytics_consent_v1';
  const banner = document.querySelector('#analytics-consent');
  const heading = document.querySelector('#analytics-consent-title');
  const preferencesButton = document.querySelector('[data-analytics-preferences]');
  const acceptButton = document.querySelector('[data-analytics-accept]');
  const rejectButton = document.querySelector('[data-analytics-reject]');
  let consent;
  let started = false;
  let focusPreferencesOnClose = false;

  window.petwayAnalytics = {
    track(name) {
      if (consent === 'accepted' && started && eventNames.has(name)) {
        window.gtag('event', name);
      }
    },
  };

  // A raw index.html preview retains the placeholder; treat it as disabled.
  if (!/^G-[A-Z0-9]+$/.test(measurementId || '') || !banner || !preferencesButton) return;

  try {
    const saved = window.localStorage.getItem(consentKey);
    if (saved === 'accepted' || saved === 'rejected') consent = saved;
  } catch {
    // Browsers that block storage can still use the choice for this page.
  }

  function saveConsent(value) {
    consent = value;
    try {
      window.localStorage.setItem(consentKey, value);
    } catch {
      // The current page keeps the visitor's choice in memory.
    }
  }

  function showBanner(moveFocus = false) {
    banner.hidden = false;
    preferencesButton.setAttribute('aria-expanded', 'true');
    if (moveFocus) heading.focus();
  }

  function hideBanner() {
    banner.hidden = true;
    preferencesButton.setAttribute('aria-expanded', 'false');
    if (focusPreferencesOnClose) preferencesButton.focus();
    focusPreferencesOnClose = false;
  }

  function startAnalytics() {
    if (started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', measurementId);

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(script);
  }

  function removeAnalyticsCookies() {
    const names = document.cookie.split(';').map((part) => part.trim().split('=')[0]);
    const labels = window.location.hostname.split('.');
    const domains = [undefined];
    for (let index = 0; index <= labels.length - 3; index += 1) {
      domains.push(labels.slice(index).join('.'));
    }
    for (const name of names) {
      if (!/^_ga(?:_|$)/.test(name) && name !== '_gid') continue;
      for (const domain of domains) {
        document.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ''}`;
      }
    }
  }

  preferencesButton.hidden = false;
  preferencesButton.addEventListener('click', () => {
    focusPreferencesOnClose = true;
    showBanner(true);
  });
  acceptButton.addEventListener('click', () => {
    saveConsent('accepted');
    startAnalytics();
    hideBanner();
  });
  rejectButton.addEventListener('click', () => {
    const wasRunning = started;
    saveConsent('rejected');
    hideBanner();
    if (wasRunning) {
      window.gtag('consent', 'update', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      removeAnalyticsCookies();
      window.location.reload();
    }
  });

  if (consent === 'accepted') startAnalytics();
  if (!consent || window.location.hash === '#preferencias-de-analitica') showBanner();
})();
