/*
 * Afterglows site settings. Edit this file only to swap the demo or signup.
 *
 * DEMO
 *   video:  The full 60 s Nibiru demo with sound, opened by "See the Nibiru scene" in a player.
 *           A same-site path (/media/...) or a full URL (e.g. an R2 bucket). Leave "" to hide the player.
 *   poster: Image shown in the player before playback.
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
    video: "/media/nibiru-demo-1080p.mp4",
    poster: "/media/nibiru-demo-poster.jpg",
  },
  signupApi: "/api",
  signupUrl: "",
  contactEmail: "hi@kickstartromania.com",
  privacyUrl: "/privacy",
};
