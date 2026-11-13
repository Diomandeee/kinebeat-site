// Dancemaxing home: one screen. The tab bar (and keys 1-5, arrows, a sideways swipe on phones) swaps what sits
// beside the phone; the phone glides from its old spot to its new one, so the take never stops. The ring, the
// sound bars and the button dot land on the take's own beat, read from the film's clock. Nothing is stored.
(function () {
  var root = document.documentElement;
  root.classList.remove("nojs");
  root.classList.add("js");

  var app = document.getElementById("app");
  var device = document.getElementById("device");
  var film = document.getElementById("film");
  var cap = document.getElementById("cap");
  var soundBtn = document.getElementById("sound");
  var soundWord = document.getElementById("sound-word");
  var world = document.getElementById("world");
  var worldFilm = document.getElementById("world-film");
  var TABS = ["home", "moves", "setup", "yours", "join"];
  var ALIAS = { how: "moves", moves: "moves", setup: "setup", yours: "yours", join: "join", waitlist: "join", early: "join" };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var current = "home";

  // ---- tabs ----
  function go(tab, fromHash) {
    if (TABS.indexOf(tab) < 0 || tab === current) return;
    var before = device.getBoundingClientRect();
    app.setAttribute("data-dir", TABS.indexOf(tab) < TABS.indexOf(current) ? "back" : "fwd");
    app.setAttribute("data-tab", tab);
    current = tab;
    document.querySelectorAll(".tabs button").forEach(function (b) {
      if (b.getAttribute("data-go") === tab) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-panel]").forEach(function (p) {
      if (p.getAttribute("data-panel") === tab) p.removeAttribute("inert"); else p.setAttribute("inert", "");
    });
    if (!fromHash) history.replaceState(null, "", tab === "home" ? location.pathname + location.search : "#" + tab);
    setCap(null);
    if (tab === "join") {
      var email = document.getElementById("join-email");
      // focus the field on a computer; on a phone it would pop the keyboard over the page
      if (email && window.matchMedia("(min-width: 768px) and (hover: hover)").matches) setTimeout(function () { email.focus({ preventScroll: true }); }, 450);
    }
    // FLIP: the phone jumps to its new spot and size, then glides there from where it was. The room behind
    // it moves to the new spot by a CSS transition of the same length, and flares once like a scene change.
    var after = device.getBoundingClientRect();
    placeWorld(after);
    if (world && !reduce) { world.classList.remove("flare"); void world.offsetWidth; world.classList.add("flare"); }
    if (reduce || !device.animate || before.width < 1 || after.width < 1) return;
    var dx = before.left + before.width / 2 - (after.left + after.width / 2);
    var dy = before.top + before.height / 2 - (after.top + after.height / 2);
    var k = before.width / after.width;
    var rotNow = getComputedStyle(device).transform;
    device.animate(
      [{ transform: "translate(" + dx + "px, " + dy + "px) scale(" + k + ")" }, { transform: rotNow === "none" ? "none" : rotNow }],
      { duration: 900, easing: "cubic-bezier(.65,0,.2,1)" }
    );
  }

  function placeWorld(r) {
    r = r || device.getBoundingClientRect();
    root.style.setProperty("--wx", (r.left + r.width / 2) + "px");
    root.style.setProperty("--wy", (r.top + r.height / 2) + "px");
  }
  placeWorld();
  window.addEventListener("resize", function () { placeWorld(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeWorld(); });

  document.querySelectorAll("[data-go]").forEach(function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); go(el.getAttribute("data-go")); });
  });
  function fromHash() { var t = ALIAS[location.hash.slice(1)]; go(t || "home", true); }
  window.addEventListener("hashchange", fromHash);
  document.querySelectorAll("[data-panel]").forEach(function (p) { if (p.getAttribute("data-panel") !== "home") p.setAttribute("inert", ""); });
  document.querySelector('.tabs [data-go="home"]').setAttribute("aria-current", "true");
  if (location.hash) fromHash();

  function step(d) { go(TABS[Math.max(0, Math.min(TABS.length - 1, TABS.indexOf(current) + d))]); }
  window.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
    var i = Number(e.key) - 1;
    if (i >= 0 && i < TABS.length) { go(TABS[i]); return; }
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
  });

  // a sideways swipe on the stage moves one part over; a mostly vertical drag is left alone
  var sx = 0, sy = 0, st = 0;
  var stage = document.getElementById("stage");
  stage.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1 || e.target.closest("input, textarea, .join-roles")) { st = 0; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (!st) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Date.now() - st < 700 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
    st = 0;
  }, { passive: true });

  // ---- the moves light the caption on the phone ----
  var capDefault = cap ? cap.textContent : "";
  var capTimer = 0;
  function setCap(text) {
    if (!cap) return;
    var next = text || capDefault;
    if (cap.textContent === next) return;
    cap.classList.add("swap");
    clearTimeout(capTimer);
    capTimer = setTimeout(function () { cap.textContent = next; cap.classList.remove("swap"); }, 160);
  }
  document.querySelectorAll(".moves li").forEach(function (li) {
    var on = function () {
      document.querySelectorAll(".moves li.on").forEach(function (x) { x.classList.remove("on"); });
      li.classList.add("on");
      setCap(li.getAttribute("data-cap").replace(/&middot;/g, "·"));
    };
    li.addEventListener("mouseenter", on);
    li.addEventListener("focus", on);
    li.addEventListener("click", on);
  });

  // ---- the take: plays muted, sound on a tap ----
  if (film) film.addEventListener("error", function () { film.remove(); film = null; }, true);
  if (worldFilm) worldFilm.addEventListener("error", function () { world.remove(); worldFilm = null; }, true);
  [film, worldFilm].forEach(function (v) { if (v && reduce) { v.removeAttribute("autoplay"); v.pause(); } });
  document.addEventListener("visibilitychange", function () {
    if (reduce) return;
    [film, worldFilm].forEach(function (v) {
      if (!v) return;
      if (document.hidden) v.pause(); else { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    });
  });
  soundBtn.addEventListener("click", function () {
    if (!film) return;
    var on = soundBtn.getAttribute("aria-pressed") !== "true";
    film.muted = !on;
    if (on) { var p = film.play(); if (p && p.catch) p.catch(function () {}); }
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundWord.textContent = on ? "Sound off" : "Sound on";
  });

  // ---- the beat: 124 a minute, first beat 0.435 s into the take; a quick rise and a slower fall ----
  if (reduce) return;
  var BPM = 124, FIRST = 0.435, SPB = 60 / BPM;
  var t0 = performance.now();
  function frame(now) {
    var t = film && film.readyState >= 2 ? film.currentTime : (now - t0) / 1000;
    var ph = ((t - FIRST) / SPB) % 1; if (ph < 0) ph += 1;
    var bar = Math.floor((t - FIRST) / SPB) % 4 === 0;      // the one of each bar lands a little harder
    var b = Math.exp(-ph * 5.5) * (bar ? 1 : 0.7);
    root.style.setProperty("--b", b.toFixed(3));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
