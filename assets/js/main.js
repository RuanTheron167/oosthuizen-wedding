(function () {
  "use strict";

  var C = window.WEDDING_CONFIG;
  var T = window.I18N;
  var LANG_KEY = "cb-lang";
  var RSVP_KEY = "cb-rsvp";

  var qs = function (sel, root) { return (root || document).querySelector(sel); };
  var qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // localStorage can throw (private mode, blocked storage) — never let that break the page.
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function remove(key) { try { localStorage.removeItem(key); } catch (e) {} }

  /* ---------------- Language ---------------- */
  var lang = (function () {
    var stored = load(LANG_KEY);
    return stored && T[stored] ? stored : (C.defaultLang || "af");
  })();

  function t(key, vars) {
    var str = (T[lang] && T[lang][key]) || T.af[key] || "";
    var all = Object.assign({ deadline: C.rsvpDeadline[lang] }, vars || {});
    return str.replace(/\{(\w+)\}/g, function (m, k) { return k in all ? all[k] : m; });
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t("meta.title");
    qsa("[data-i18n]").forEach(function (el) { el.textContent = t(el.dataset.i18n); });
    qsa("[data-i18n-placeholder]").forEach(function (el) { el.placeholder = t(el.dataset.i18nPlaceholder); });
    qsa("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    qsa("[data-i18n-alt]").forEach(function (el) { el.alt = t(el.dataset.i18nAlt); });
    qsa(".lang-toggle button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
    });
    if (lastResult && !doneEl.hidden) renderDone(lastResult);
    refreshErrors();
  }

  qsa(".lang-toggle button").forEach(function (b) {
    b.addEventListener("click", function () {
      lang = b.dataset.lang;
      save(LANG_KEY, lang);
      applyLang();
    });
  });

  /* ---------------- Header & navigation ---------------- */
  var header = qs(".site-header");
  var nav = qs("#site-nav");
  var menuBtn = qs(".menu-toggle");

  function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    menuBtn.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  }
  menuBtn.addEventListener("click", function () { setMenu(menuBtn.getAttribute("aria-expanded") !== "true"); });
  qsa("a", nav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  if (C.showStory) {
    qs("#story").hidden = false;
    qsa('[data-feature="story"]').forEach(function (el) { el.hidden = false; });
  }
  qsa("#maps-link, [data-maps-link]").forEach(function (a) { a.href = C.mapsUrl; });

  /* ---------------- Countdown ---------------- */
  var target = new Date(C.weddingDate).getTime();
  var cd = {};
  qsa("[data-cd]").forEach(function (el) { cd[el.dataset.cd] = el; });

  function tick() {
    var diff = target - Date.now();
    if (diff <= 0) {
      qs(".countdown").hidden = true;
      qs(".countdown-done").hidden = false;
      return false;
    }
    var s = Math.floor(diff / 1000);
    cd.days.textContent = Math.floor(s / 86400);
    cd.hours.textContent = String(Math.floor(s % 86400 / 3600)).padStart(2, "0");
    cd.minutes.textContent = String(Math.floor(s % 3600 / 60)).padStart(2, "0");
    cd.seconds.textContent = String(s % 60).padStart(2, "0");
    return true;
  }
  if (tick()) {
    var timer = setInterval(function () { if (!tick()) clearInterval(timer); }, 1000);
  }

  /* ---------------- RSVP ---------------- */
  var form = qs("#rsvp-form");
  var yesFields = qs("#rsvp-yes");
  var doneEl = qs("#rsvp-done");
  var statusEl = qs(".form-status", form);
  var submitBtn = qs('button[type="submit"]', form);
  var errors = {};      // field -> i18n key
  var lastResult = null;

  function syncAttending() {
    var yes = form.elements.attending.value === "yes";
    yesFields.hidden = !yes;
    yesFields.disabled = !yes;
  }
  qsa('input[name="attending"]', form).forEach(function (r) { r.addEventListener("change", syncAttending); });

  // Follow-ups per stay: guesthouse gets the WhatsApp group, glamping picks a tent.
  var tentField = qs("#rsvp-tent");
  var waInvite = qs("#rsvp-wa");
  function syncStay() {
    var link = C.guesthouseWhatsapp;
    var a = qs('[data-wa="link"]', waInvite);
    waInvite.hidden = form.elements.accommodation.value !== "guesthouse";
    a.hidden = !link;
    if (link) a.href = link;
    qs('[data-wa="soon"]', waInvite).hidden = !!link;
    tentField.hidden = form.elements.accommodation.value !== "glamping";
  }
  qsa('input[name="accommodation"]', form).forEach(function (r) { r.addEventListener("change", syncStay); });

  function setError(field, key) {
    if (key) errors[field] = key; else delete errors[field];
    refreshErrors();
  }
  function refreshErrors() {
    qsa("[data-error]", form).forEach(function (el) {
      var key = errors[el.dataset.error];
      el.hidden = !key;
      el.textContent = key ? t(key) : "";
      el.closest(".field").classList.toggle("has-error", !!key);
    });
  }

  form.elements.name.addEventListener("input", function () { if (errors.name) setError("name", null); });
  form.addEventListener("change", function (e) {
    if (e.target.name === "attending") setError("attending", null);
    if (e.target.name === "accommodation") { setError("accommodation", null); setError("tent", null); }
    if (e.target.name === "tent") setError("tent", null);
    if (e.target.name === "friday") setError("friday", null);
    if (e.target.name === "sunday") setError("sunday", null);
  });

  function validate() {
    var f = form.elements;
    errors = {};
    if (!f.name.value.trim()) errors.name = "err.name";
    if (!f.attending.value) errors.attending = "err.attending";
    else if (f.attending.value === "yes") {
      if (!f.accommodation.value) errors.accommodation = "err.stay";
      else if (f.accommodation.value === "glamping" && !f.tent.value) errors.tent = "err.tent";
      if (!f.friday.value) errors.friday = "err.friday";
      if (!f.sunday.value) errors.sunday = "err.sunday";
    }
    refreshErrors();
    var first = Object.keys(errors)[0];
    if (first) {
      var el = first === "name" ? f.name : qs('input[name="' + first + '"]', form);
      el.focus();
      return false;
    }
    return true;
  }

  function payload() {
    var f = form.elements;
    var yes = f.attending.value === "yes";
    return {
      name: f.name.value.trim(),
      attending: f.attending.value,
      adults: yes ? f.adults.value : "",
      guestNames: yes ? f.guestNames.value.trim() : "",
      dietary: yes ? f.dietary.value.trim() : "",
      song: yes ? f.song.value.trim() : "",
      accommodation: yes ? f.accommodation.value : "",
      tent: yes && f.accommodation.value === "glamping" ? f.tent.value : "",
      friday: yes ? f.friday.value : "",
      sunday: yes ? f.sunday.value : "",
      lang: lang,
      website: f.website.value
    };
  }

  function send(data) {
    if (!C.rsvpEndpoint) {
      console.info("[RSVP demo mode] Not saved:", data);
      return new Promise(function (res) { setTimeout(function () { res({ demo: true }); }, 700); });
    }
    // text/plain keeps this a "simple" CORS request, which Apps Script accepts without a preflight.
    return fetch(C.rsvpEndpoint, { method: "POST", body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (json) {
        if (!json.ok) throw new Error(json.error || "rejected");
        return { demo: false };
      });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    statusEl.hidden = true;
    if (!validate()) return;

    var data = payload();
    submitBtn.disabled = true;
    submitBtn.textContent = t("f.sending");

    send(data)
      .then(function (res) {
        var result = { name: data.name, attending: data.attending, accommodation: data.accommodation, demo: res.demo };
        save(RSVP_KEY, JSON.stringify(result));
        showDone(result);
      })
      .catch(function (err) {
        console.error("RSVP failed", err);
        statusEl.textContent = t("err.send");
        statusEl.hidden = false;
      })
      .then(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = t("f.submit");
      });
  });

  function firstName(name) { return name.split(/\s+/)[0]; }

  function renderDone(r) {
    var yes = r.attending === "yes";
    var name = firstName(r.name);
    qs('[data-done="title"]', doneEl).textContent = t(yes ? "done.yes.t" : "done.no.t", { name: name });

    var guesthouse = yes && r.accommodation === "guesthouse";
    var link = guesthouse ? C.guesthouseWhatsapp : "";
    qs('[data-done="desc"]', doneEl).textContent = t(!yes ? "done.no.d" : link ? "done.yes.wa" : "done.yes.d");

    var wa = qs('[data-done="wa"]', doneEl);
    var soon = qs('[data-done="waSoon"]', doneEl);
    wa.hidden = !link;
    if (link) {
      wa.href = link;
      qs("span", wa).textContent = t("f.wa.join");
    }
    soon.hidden = !guesthouse || !!link;
    soon.textContent = t("done.waSoon");
    qs('[data-done="demo"]', doneEl).hidden = !r.demo;
  }

  function showDone(r, silent) {
    lastResult = r;
    renderDone(r);
    form.hidden = true;
    doneEl.hidden = false;
    if (!silent) doneEl.focus();
  }

  qs('[data-done="again"]', doneEl).addEventListener("click", function () {
    remove(RSVP_KEY);
    lastResult = null;
    form.reset();
    syncAttending();
    syncStay();
    errors = {};
    refreshErrors();
    doneEl.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });

  // Returning guests see their confirmation (and WhatsApp link, once it exists).
  var saved = load(RSVP_KEY);
  if (saved) {
    try { showDone(JSON.parse(saved), true); } catch (e) { remove(RSVP_KEY); }
  }

  /* ---------------- Scroll reveal ---------------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduce) {
    document.documentElement.classList.add("js-reveal");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    qsa(".reveal").forEach(function (el) { io.observe(el); });
  }

  syncAttending();
  applyLang();
})();
