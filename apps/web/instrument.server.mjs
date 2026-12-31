import * as Sentry from '@sentry/tanstackstart-react'

const sentryDsn = import.meta.env?.VITE_SENTRY_DSN ?? process.env.VITE_SENTRY_DSN

if (!sentryDsn) {
  console.warn('VITE_SENTRY_DSN is not defined. Sentry is not running.')
} else {
  // Server errors only, with nothing about the visitor: there is no consent to rely on here.
  // See docs/architecture/adr/019-telemetry-consent.md.
  Sentry.init({
    dsn: sentryDsn,
    // Sentry collects all of these by default.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
    // Share, embed and collaboration URLs are bearer links, so no URL leaves the server.
    beforeBreadcrumb: () => null,
    beforeSend(event) {
      delete event.request
      delete event.user
      delete event.transaction
      return event
    },
  })
}
