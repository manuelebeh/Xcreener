import * as Sentry from '@sentry/react';
import posthog from 'posthog-js';

let initialized = false;

export function isAnalyticsActive(analyticsEnabled: boolean): boolean {
  const hasPostHogKey = Boolean(import.meta.env.VITE_POSTHOG_KEY);
  const hasSentryDsn = Boolean(import.meta.env.VITE_SENTRY_DSN);

  if (!hasPostHogKey && !hasSentryDsn) {
    return false;
  }

  return analyticsEnabled;
}

export function initObservability(analyticsEnabled: boolean): void {
  if (initialized || typeof window === 'undefined') {
    return;
  }

  if (!isAnalyticsActive(analyticsEnabled)) {
    return;
  }

  const posthogKey = import.meta.env.VITE_POSTHOG_KEY;
  const posthogHost = import.meta.env.VITE_POSTHOG_HOST || 'https://eu.i.posthog.com';
  const sentryDsn = import.meta.env.VITE_SENTRY_DSN;

  if (posthogKey && !posthog.__loaded) {
    posthog.init(posthogKey, {
      api_host: posthogHost,
      person_profiles: 'identified_only',
      capture_pageview: false,
      autocapture: false,
    });
  }

  if (sentryDsn) {
    Sentry.init({
      dsn: sentryDsn,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0,
      // Sentry collects all of these by default. Requests carry captures and tokens.
      dataCollection: {
        userInfo: false,
        cookies: false,
        httpHeaders: false,
        httpBodies: [],
        urlQueryParams: false,
      },
    });
  }

  initialized = true;
}

/** Applies the analytics toggle right away: opting out stops Sentry and PostHog without a restart. */
export async function setObservabilityEnabled(analyticsEnabled: boolean): Promise<void> {
  if (analyticsEnabled) {
    if (posthog.__loaded) {
      posthog.opt_in_capturing();
    }
    initObservability(true);
    return;
  }

  if (posthog.__loaded) {
    posthog.opt_out_capturing();
  }
  if (initialized) {
    await Sentry.close();
    initialized = false;
  }
}

export function resetObservabilityForTests(): void {
  initialized = false;
}
