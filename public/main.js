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

  /* ---------- Ambient loops (muted, decorative) ---------- */
  var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  var saveData = navigator.connection && navigator.connection.saveData;
  var ambients = $$("video[data-ambient]");

  function loadAmbient(v) {
    if (v.dataset.loaded) return;
    v.dataset.loaded = "1";
    Array.prototype.forEach.call(v.querySelectorAll("source[data-src]"), function (s) { s.src = s.dataset.src; });
    v.load();
  }
  function playAmbient(v) {
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    loadAmbient(v);
    var p = v.play();
    if (p && p.catch) p.catch(function () {
      /* Not ready yet or refused: try again once data arrives; if still refused, the poster stays */
      v.addEventListener("canplay", function () { if (v.dataset.visible === "1") { var q = v.play(); if (q && q.catch) q.catch(function () {}); } }, { once: true });
    });
  }

  if (ambients.length && !reduceMotion.matches && !saveData) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          e.target.dataset.visible = e.isIntersecting ? "1" : "0";
          if (e.isIntersecting) playAmbient(e.target); else if (!e.target.paused) e.target.pause();
        });
      }, { threshold: 0.25 });
      ambients.forEach(function (v) { io.observe(v); });
    } else {
      ambients.forEach(playAmbient);
    }
  }

  /* ---------- Full demo (60 s with sound) in a dialog ---------- */
  var demoCta = $("#demo-cta");
  var player = $("#demo-player");
  var playerVideo = player && player.querySelector("video");
  var demoOpeners = $$("[data-demo-open]");
  var smoothScroll = function () { return reduceMotion.matches ? "auto" : "smooth"; };

  if (demo.video && isHttpUrl(demo.video) && player && player.showModal) {
    body.setAttribute("data-demo", "video");
    if (demoCta) demoOpeners.push(demoCta);

    var openDemo = function (e) {
      if (e) e.preventDefault();
      if (!playerVideo.getAttribute("src")) {
        if (demo.poster) playerVideo.poster = demo.poster;
        playerVideo.src = demo.video;
      }
      ambients.forEach(function (v) { v.pause(); });
      player.showModal();
      var p = playerVideo.play();
      if (p && p.catch) p.catch(function () { /* blocked: controls are visible */ });
    };
    demoOpeners.forEach(function (el) { el.addEventListener("click", openDemo); });

    player.addEventListener("close", function () {
      playerVideo.pause();
      if (reduceMotion.matches || saveData) return;
      ambients.forEach(function (v) {
        var r = v.getBoundingClientRect();
        if (v.dataset.loaded && r.bottom > 0 && r.top < innerHeight) playAmbient(v);
      });
    });
    player.addEventListener("click", function (e) { if (e.target === player) player.close(); });
  } else {
    demoOpeners.forEach(function (el) { el.hidden = true; });
    if (demoCta) demoCta.addEventListener("click", function (e) {
      e.preventDefault();
      var target = $("#demo");
      if (target) target.scrollIntoView({ behavior: smoothScroll(), block: "center" });
    });
  }

  /* ---------- Signup ---------- */
  var joinLinks = $$("[data-join]");
  var pilot = $("#pilot");
  var pilotForm = $("#pilot-form");
  var linkBox = $(".pilot-link");
  var pendingNote = $("#pending-note");
  var updates = $("#updates");
  var api = (cfg.signupApi || "").replace(/\/$/, "");
  var smooth = function () { return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; };

  function setJoinTarget(focusEl) {
    joinLinks.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        pilot.scrollIntoView({ behavior: smooth() });
        setTimeout(function () { focusEl.focus({ preventScroll: true }); }, 400);
      });
    });
  }

  function showPending() {
    body.setAttribute("data-signup", "pending");
    pendingNote.setAttribute("tabindex", "-1");
    setJoinTarget(pendingNote);
  }

  // Wires one form: client-side checks, then POST. Thanks shows only after a 2xx reply.
  function wireForm(form, endpoint, successEl, idleLabel) {
    var errorBox = form.querySelector(".form-error");
    var btn = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      errorBox.hidden = true;

      var invalid = null;
      Array.prototype.forEach.call(form.querySelectorAll("[required]"), function (el) {
        var ok;
        if (el.type === "radio") ok = !!form.querySelector('[name="' + el.name + '"]:checked');
        else if (el.type === "checkbox") ok = el.checked;
        else ok = el.value.trim() !== "";
        if (el.type !== "radio") el.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !invalid) invalid = el;
      });
      // At least one of a group (e.g. email or social link) must be filled.
      var groups = {};
      Array.prototype.forEach.call(form.querySelectorAll("[data-one-of]"), function (el) {
        (groups[el.getAttribute("data-one-of")] = groups[el.getAttribute("data-one-of")] || []).push(el);
      });
      Object.keys(groups).forEach(function (k) {
        var filled = groups[k].some(function (el) { return el.value.trim() !== ""; });
        groups[k].forEach(function (el) { el.setAttribute("aria-invalid", filled ? "false" : "true"); });
        if (!filled && !invalid) invalid = groups[k][0];
      });
      // A checkbox group where at least one box must be ticked.
      Array.prototype.forEach.call(form.querySelectorAll("fieldset[data-group-required]"), function (fs) {
        var ok = !!fs.querySelector("input:checked");
        fs.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok && !invalid) invalid = fs.querySelector("input");
      });
      // Any filled email field must look like an email.
      Array.prototype.forEach.call(form.querySelectorAll('input[type="email"]'), function (el) {
        var v = el.value.trim();
        if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
          el.setAttribute("aria-invalid", "true");
          if (!invalid) invalid = el;
        }
      });

      if (invalid) {
        errorBox.textContent = invalid.type === "email" && invalid.value.trim()
          ? "Please check the email address."
          : invalid.hasAttribute("data-one-of")
            ? "Please give us an email or a social link."
            : "Please fill in the required fields.";
        errorBox.hidden = false;
        invalid.focus();
        return;
      }

      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      btn.textContent = "Sending…";

      fetch(endpoint, {
        method: "POST",
        headers: { "Accept": "application/json" },
        body: new FormData(form),
      }).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.hidden = true;
        successEl.hidden = false;
        successEl.focus();
      }).catch(function () {
        errorBox.textContent = "Something went wrong and your details were not sent. Please try again.";
        errorBox.hidden = false;
        btn.disabled = false;
        btn.removeAttribute("aria-busy");
        btn.textContent = idleLabel;
      });
    });
  }

  if (cfg.signupUrl && isHttpUrl(cfg.signupUrl)) {
    body.setAttribute("data-signup", "link");
    joinLinks.forEach(function (a) {
      a.href = cfg.signupUrl;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "Get free access (opens the signup form in a new tab)");
    });
  } else if (!api) {
    showPending();
  }

  if (api) {
    // Ask the Worker which forms have storage ready. Until D1 is bound, both stay hidden.
    fetch(api + "/status", { headers: { "Accept": "application/json" } })
      .then(function (res) { return res.ok ? res.json() : {}; })
      .catch(function () { return {}; })
      .then(function (ready) {
        if (!(cfg.signupUrl && isHttpUrl(cfg.signupUrl))) {
          if (ready.pilot) {
            body.setAttribute("data-signup", "form");
            linkBox.hidden = true;
            pilotForm.hidden = false;
            setJoinTarget(pilotForm.querySelector("input, select, textarea"));
            wireForm(pilotForm, api + "/pilot", $("#form-success"), "Get free access");
          } else {
            showPending();
          }
        }
        if (ready.newsletter && updates) {
          updates.hidden = false;
          wireForm($("#updates-form"), api + "/newsletter", $("#updates-success"), "Subscribe");
        }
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
