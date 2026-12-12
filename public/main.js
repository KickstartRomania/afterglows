(function () {
  "use strict";

  var cfg = window.AFTERGLOWS_CONFIG || {};
  var demo = cfg.demo || {};
  var body = document.body;
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  function isHttpUrl(value) {
    try { var u = new URL(value, location.href); return u.protocol === "https:" || u.protocol === "http:"; }
    catch (e) { return false; }
  }

  /* ---------- Demo media ---------- */
  var frame = $(".media-frame");
  var still = $(".media-still");
  var demoCta = $("#demo-cta");
  var demoSection = $("#demo");

  if (demo.poster && still && still.getAttribute("src") !== demo.poster) {
    still.removeAttribute("srcset");
    still.src = demo.poster;
  }

  if (demo.video && isHttpUrl(demo.video) && frame) {
    body.setAttribute("data-demo", "video");
    demoCta.querySelector("span").textContent = "Watch the demo";

    var video = document.createElement("video");
    video.preload = "none";
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.poster = demo.poster || (still && still.currentSrc) || "";
    video.setAttribute("aria-label", "Afterglows City scene demo");
    video.src = demo.video;

    var start = document.createElement("button");
    start.type = "button";
    start.className = "video-start";
    start.setAttribute("aria-label", "Play the City scene demo");
    start.innerHTML = '<span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5v13L14 8z"/></svg></span>';

    if (still) still.replaceWith(video); else frame.prepend(video);
    frame.appendChild(start);

    var play = function () {
      video.controls = true;
      start.hidden = true;
      var p = video.play();
      if (p && p.catch) p.catch(function () { /* autoplay blocked: controls are visible */ });
      video.focus();
    };
    start.addEventListener("click", play);
    demoCta.addEventListener("click", function (e) {
      e.preventDefault();
      demoSection.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      play();
    });
  }

  /* ---------- Signup ---------- */
  var joinLinks = $$("[data-join]");
  var pilot = $("#pilot");
  var form = $("#pilot-form");
  var linkBox = $(".pilot-link");
  var success = $("#form-success");
  var errorBox = $("#form-error");
  var pendingNote = $("#pending-note");

  if (cfg.signupUrl && isHttpUrl(cfg.signupUrl)) {
    body.setAttribute("data-signup", "link");
    joinLinks.forEach(function (a) {
      a.href = cfg.signupUrl;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "Join the pilot (opens the signup form in a new tab)");
    });
  } else if (cfg.signupEndpoint && isHttpUrl(cfg.signupEndpoint)) {
    body.setAttribute("data-signup", "form");
    linkBox.hidden = true;
    form.hidden = false;

    if (cfg.turnstileSiteKey) {
      var ts = document.createElement("div");
      ts.className = "cf-turnstile";
      ts.setAttribute("data-sitekey", cfg.turnstileSiteKey);
      ts.setAttribute("data-theme", "dark");
      form.insertBefore(ts, errorBox);
      var tsScript = document.createElement("script");
      tsScript.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
      tsScript.async = true;
      tsScript.defer = true;
      document.head.appendChild(tsScript);
    }
    joinLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        pilot.scrollIntoView({ behavior: "smooth" });
        setTimeout(function () { $("#f-name").focus({ preventScroll: true }); }, 400);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      errorBox.hidden = true;

      var invalid = null;
      $$("#pilot-form [required]").forEach(function (el) {
        var ok = el.type === "radio" ? !!form.querySelector('[name="' + el.name + '"]:checked') : el.value.trim() !== "";
        if (el.type !== "radio") el.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !invalid) invalid = el;
      });
      if (invalid) {
        errorBox.textContent = "Please fill in the required fields.";
        errorBox.hidden = false;
        invalid.focus();
        return;
      }
      if (form._gotcha && form._gotcha.value) return;

      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = "Sending…";

      fetch(cfg.signupEndpoint, {
        method: "POST",
        headers: { "Accept": "application/json" },
        body: new FormData(form),
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.hidden = true;
        success.hidden = false;
        success.focus();
      }).catch(function () {
        errorBox.textContent = "Something went wrong and your details were not sent. Please try again.";
        errorBox.hidden = false;
        btn.disabled = false;
        btn.textContent = "Join the pilot";
        if (window.turnstile && cfg.turnstileSiteKey) window.turnstile.reset();
      });
    });
  } else {
    // Preview mode: no destination configured yet.
    body.setAttribute("data-signup", "pending");
    if (window.console) console.warn("[Afterglows] Signup is not configured. Set signupUrl or signupEndpoint in config.js before launch.");
    joinLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        pilot.scrollIntoView({ behavior: "smooth" });
        pendingNote.setAttribute("tabindex", "-1");
        setTimeout(function () { pendingNote.focus({ preventScroll: true }); }, 400);
      });
    });
  }

  /* ---------- Footer links ---------- */
  var footerLinks = $("#footer-links");
  if (cfg.contactEmail) {
    var m = document.createElement("a");
    m.href = "mailto:" + cfg.contactEmail;
    m.textContent = cfg.contactEmail;
    footerLinks.appendChild(m);
  }
  if (cfg.privacyUrl && isHttpUrl(cfg.privacyUrl)) {
    var pv = document.createElement("a");
    pv.href = cfg.privacyUrl;
    pv.textContent = "Privacy";
    footerLinks.appendChild(pv);
  }
})();
