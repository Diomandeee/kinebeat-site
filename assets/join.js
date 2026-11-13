// The waitlist form on the landing page. Posts to /api/waitlist and shows the confirmation in place.
// Nothing is kept in the browser: no cookies, no storage.
(function () {
  var form = document.getElementById("join");
  if (!form) return;
  var opened = Date.now();
  var email = document.getElementById("join-email");
  var handle = document.getElementById("join-handle");
  var trap = document.getElementById("join-url2");
  var go = document.getElementById("join-go");
  var err = document.getElementById("join-error");
  var done = document.getElementById("joined");

  // Which post brought them: ?ref=tt, ?ref=ig, or utm_source.
  var q = new URLSearchParams(location.search);
  var source = (q.get("ref") || q.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40);

  var MESSAGES = {
    email: "That email doesn't look right.",
    handle: "That handle doesn't look right. Letters, numbers, dots and underscores.",
    role: "Pick one of the options, or leave it blank.",
    rate_limited: "Too many tries from here. Give it an hour.",
    busy: "Lots of people signing up right now. Try again in a few minutes.",
    network: "Couldn't reach us. Check your connection and try again.",
    other: "Something broke on our side. Try again in a minute."
  };

  function show(kind) {
    err.textContent = MESSAGES[kind] || MESSAGES.other;
    err.hidden = false;
    if (kind === "handle") handle.setAttribute("aria-invalid", "true");
    else if (kind === "email") email.setAttribute("aria-invalid", "true");
  }

  function clear() {
    err.hidden = true;
    email.removeAttribute("aria-invalid");
    handle.removeAttribute("aria-invalid");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clear();
    var value = email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) { show("email"); email.focus(); return; }
    go.disabled = true;
    form.classList.add("busy");
    fetch("/api/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: value,
        handle: handle.value.trim(),
        role: (form.querySelector('input[name="role"]:checked') || {}).value || "",
        make: (document.getElementById("join-make") || {}).value ? document.getElementById("join-make").value.trim().slice(0, 280) : "",
        source: source,
        contact_url_2: trap ? trap.value : "",
        elapsed: Date.now() - opened
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) { return { status: r.status, body: b }; });
    }).then(function (res) {
      if (res.status === 200 && res.body.ok) {
        form.hidden = true;
        done.hidden = false;
        done.focus();
        return;
      }
      if (res.status === 429) show("rate_limited");
      else if (res.status === 503 && res.body.error === "busy") show("busy");
      else if (res.status === 400 && res.body.field) show(res.body.field);
      else show("other");
    }).catch(function () {
      show("network");
    }).then(function () {
      go.disabled = false;
      form.classList.remove("busy");
    });
  });

  // The hero film: pause it when it is off screen, and never autoplay for reduced motion.
  var film = document.querySelector(".stage video.film");
  if (film) {
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { film.removeAttribute("autoplay"); film.pause(); }
    film.addEventListener("loadeddata", function () { film.classList.add("ready"); });
    film.addEventListener("error", function () { film.remove(); }, true);
    if (!reduce && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { var p = film.play(); if (p && p.catch) p.catch(function () {}); }
          else film.pause();
        });
      }).observe(film);
    }
  }
})();
