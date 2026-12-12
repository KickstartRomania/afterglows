/*
 * Afterglows site settings. Edit this file only to swap the demo or signup.
 *
 * DEMO
 *   video:  URL of the cleared City footage (MP4/WebM). Leave "" to show the still.
 *   poster: Image shown before playback, and the still used when there is no video.
 *
 * SIGNUP
 *   signupApi:  Where the forms talk to the Worker (src/worker.js). "/api" by default.
 *               The page asks /api/status which forms have storage ready, and shows only
 *               those: before the D1 database is bound, the pilot section says signup is
 *               being set up and the newsletter box stays hidden. Thanks shows only after
 *               a successful save. Set "" to turn both forms off.
 *   signupUrl:  Optional external signup page (e.g. a Google Form). When set, "Join the
 *               pilot" buttons open it in a new tab instead of the pilot form.
 *
 * CONTACT (optional)
 *   contactEmail / privacyUrl: shown in the footer when set.
 */
window.AFTERGLOWS_CONFIG = {
  demo: {
    video: "",
    poster: "/assets/city-concept.jpg",
  },
  signupApi: "/api",
  signupUrl: "",
  contactEmail: "hi@kickstartromania.com",
  privacyUrl: "/privacy",
};
