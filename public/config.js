/*
 * Afterglows site settings. Edit this file only to swap the demo or signup.
 *
 * DEMO
 *   video:  URL of the cleared City footage (MP4/WebM). Leave "" to show the still.
 *   poster: Image shown before playback, and the still used when there is no video.
 *
 * SIGNUP (first match wins)
 *   signupUrl:      An existing signup page, e.g. a Google Form link.
 *                   "Join the pilot" buttons open it in a new tab.
 *   signupEndpoint: Where the short form POSTs. "/api/signup" is the Pages Function in
 *                   functions/api/signup.js, which stores rows in Cloudflare D1.
 *                   The page only says thanks after a 2xx reply.
 *   turnstileSiteKey: Cloudflare Turnstile site key. When set, the form shows the
 *                   Turnstile check (also set TURNSTILE_SECRET on the Pages project).
 *   Both "":        Preview mode. The page shows that signup setup is pending.
 *
 * CONTACT (optional)
 *   contactEmail / privacyUrl: shown in the footer when set.
 */
window.AFTERGLOWS_CONFIG = {
  demo: {
    video: "",
    poster: "/assets/city-concept.jpg",
  },
  signupUrl: "",
  signupEndpoint: "", // "/api/signup" turns on the D1 form once the DB binding exists
  turnstileSiteKey: "",
  contactEmail: "",
  privacyUrl: "",
};
