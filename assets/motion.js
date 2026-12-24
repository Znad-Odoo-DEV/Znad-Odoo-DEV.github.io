/* Movement on the home pages and "How I work" (motion.css). Runs only when the visitor has not asked for
   reduced motion; without it every section is simply there. */
(function () {
  "use strict";
  var root = document.documentElement;
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { return; }
  var ar = root.lang === "ar", rtl = root.dir === "rtl", hover = matchMedia("(hover: hover)").matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var all = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- headings, word by word; Latin runs stay whole so their order holds in Arabic ---------- */
  all(".work-title, .field-head h2, .about h2, .contact h2, .how .section h2").forEach(function (h) {
    var n = 0;
    Array.prototype.slice.call(h.childNodes).forEach(function (t) {
      if (t.nodeType !== 3) { return; }
      var f = document.createDocumentFragment();
      t.data.split(rtl ? /([A-Za-z0-9][\w.,+&-]*(?:\s+[A-Za-z0-9][\w.,+&-]*)*|\s+)/ : /(\s+)/).forEach(function (p) {
        if (!p) { return; }
        if (!p.trim()) { f.appendChild(document.createTextNode(" ")); return; }
        p.split(rtl && !/[A-Za-z0-9]/.test(p) ? /(\s+)/ : /(?!)/).forEach(function (q) {
          if (!q.trim()) { if (q) { f.appendChild(document.createTextNode(" ")); } return; }
          var s = document.createElement("span"); s.className = "w"; s.style.setProperty("--w", n++); s.textContent = q; f.appendChild(s);
        });
      });
      h.replaceChild(f, t);
    });
    h.classList.add("split");
  });
  all(".jobs, .certs, .how .section").forEach(function (g) {
    all(".job, .cert, .step, .card", g).forEach(function (x, i) { x.style.setProperty("--i", g.matches(".section") ? i % 4 : i); });
  });

  /* ---------- small things only the movement needs ---------- */
  var add = function (box, cls, html) { if (box) { var d = document.createElement("div"); d.className = cls; d.setAttribute("aria-hidden", "true"); d.innerHTML = html; box.appendChild(d); } };
  add($("#nudge .frame"), "ptr", '<svg viewBox="0 0 24 24"><path d="M3 2l17 8.5-7.4 2.2L9 20z" fill="#f2d9a0" stroke="#06323a" stroke-width="1.6" stroke-linejoin="round"/></svg>');
  add($("#upgrade .frame"), "ver", "<span>18</span><span>19</span>");
  root.classList.add("mo");

  /* ---------- figures count up to the value written in the page ---------- */
  var count = function (b) {
    var end = b.textContent, m = end.match(/^([\d,]+)(\.\d+)?$/);
    var to = m && parseFloat(end.replace(/,/g, ""));
    if (!to || to < 10 || b.dataset.done) { return; }
    b.dataset.done = 1; b.style.display = "inline-block"; b.style.minWidth = b.offsetWidth + "px";
    var dec = m[2] ? m[2].length - 1 : 0, t0 = performance.now(), ms = 1300, over = false;
    var finish = function () { over = true; b.textContent = end; };
    var step = function (t) {
      if (over) { return; }
      var k = Math.min(1, (t - t0) / ms);
      if (k === 1) { finish(); return; }
      b.textContent = (to * (1 - Math.pow(1 - k, 4))).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step); setTimeout(finish, ms + 300);
  };

  /* ---------- a section starts when it comes into view ---------- */
  var play = function (x) {
    x.classList.add("in"); see.unobserve(x);
    all(".proof b", x).forEach(function (b) { if (b.offsetParent) { count(b); } });
  };
  var see = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { play(e.target); } });
  }, { rootMargin: "0px 0px -20% 0px" });
  var acts = all(".split, .field, .certs, .how .section");
  acts.forEach(function (x) { see.observe(x); });
  addEventListener("beforeprint", function () { acts.forEach(function (x) { x.classList.add("in"); }); });

  /* ---------- pointer: light on the first screen, tilt, and a word over each project ---------- */
  if (hover) {
    var track = function (area, el, x, y) {
      area.addEventListener("pointermove", function (e) {
        var r = area.getBoundingClientRect();
        el.style.setProperty(x, ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2));
        el.style.setProperty(y, ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
      });
      if (area !== hero) { area.addEventListener("pointerleave", function () { el.style.setProperty(x, 0); el.style.setProperty(y, 0); }); }
    };
    var hero = $(".hero");
    if (hero) { track(hero, hero, "--hx", "--hy"); }
    all(".cert-img, .contact .btn, .contact .mail").forEach(function (x) { track(x, x, "--tx", "--ty"); });
    if ($(".job")) {
      var peek = document.createElement("div"); peek.className = "peek"; peek.setAttribute("aria-hidden", "true"); peek.textContent = ar ? "افتح المشروع" : "Open project";
      document.body.appendChild(peek);
      document.addEventListener("pointermove", function (e) {
        var j = e.target.closest && e.target.closest(".job"), f = j && $(".frame", j).getBoundingClientRect();
        var on = !!f && e.clientY < f.bottom && e.clientY > f.top;
        peek.classList.toggle("on", on);
        if (on) { peek.style.translate = "calc(" + e.clientX + "px - 50%) calc(" + e.clientY + "px + 22px)"; }
      }, { passive: true });
      addEventListener("scroll", function () { peek.classList.remove("on"); }, { passive: true });
    }
  }

  /* ---------- the question box types its own examples once, until the visitor steps in ---------- */
  var q = $("#ask-q");
  if (q) {
    var idle = q.placeholder, lines = all(".ask-chips button").map(function (b) { return b.textContent; }), timer;
    var stop = function () { clearTimeout(timer); q.placeholder = idle; };
    var type = function (n, k) {
      if (n === lines.length) { stop(); return; }
      q.placeholder = lines[n].slice(0, k);
      timer = setTimeout(function () { if (k < lines[n].length) { type(n, k + 1); } else { type(n + 1, 0); } }, k < lines[n].length ? 45 : 1300);
    };
    timer = setTimeout(function () { type(0, 0); }, 1800);
    ["focus", "pointerdown"].forEach(function (ev) { q.addEventListener(ev, stop, { once: true }); });
    $("#ask-znad").addEventListener("submit", stop, true);
  }

  /* ---------- the bar of fields: the marker, and Znad's button offers the field on screen ---------- */
  var bar = $(".jump .wrap");
  if (bar) {
    var pill = document.createElement("i"); pill.className = "pill"; pill.setAttribute("aria-hidden", "true"); bar.insertBefore(pill, bar.firstChild);
    var inWork = false;
    var move = function () {
      var a = $("a[aria-current]", bar); pill.classList.toggle("on", !!a);
      var label = $(".zn-fab-label");
      if (label && !label.dataset.idle) { label.dataset.idle = label.textContent; }
      if (!a || !inWork) { window.ZnadTopic = ""; if (label) { label.textContent = label.dataset.idle; } }
      if (!a) { return; }
      pill.style.width = a.offsetWidth + "px"; pill.style.height = a.offsetHeight + "px"; pill.style.translate = a.offsetLeft + "px " + a.offsetTop + "px";
      if (!inWork) { return; }
      var name = a.textContent;
      window.ZnadTopic = ar ? "ما الذي أنجزه في مجال " + name + "؟" : "What has he built in " + name + "?";
      if (label) { label.textContent = ar ? "اسألني عن " + name : "Ask me about " + name; }
    };
    new MutationObserver(move).observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    addEventListener("resize", move);
    new MutationObserver(move).observe(document.body, { childList: true });  /* the assistant's button arrives late */
    new IntersectionObserver(function (e) { inWork = e[0].isIntersecting; move(); }, { rootMargin: "-45% 0px -45% 0px" }).observe($("#work"));
  }

  /* ---------- construction: scrolling walks through the four parts ---------- */
  var suite = $("#suite"), tabs = all(".parts [role='tab']"), run, pinned = false;
  if (suite && tabs.length) {
    run = document.createElement("div"); run.className = "run"; suite.parentNode.insertBefore(run, suite); run.appendChild(suite);
    var nTabs = tabs.length, topAt = function () { return parseFloat(getComputedStyle(suite).top) || 0; };
    var span = function () { return run.offsetHeight - suite.offsetHeight; };
    var goTo = function (n, how) { scrollTo({ top: run.getBoundingClientRect().top + scrollY - topAt() + span() * (n + .4) / nTabs, behavior: how || "smooth" }); };
    var fit = function () {
      run.classList.add("pin"); run.style.height = "";
      pinned = innerWidth > 860 && topAt() + suite.offsetHeight <= innerHeight;
      run.classList.toggle("pin", pinned);
      if (pinned) { run.style.height = suite.offsetHeight + innerHeight * .5 * nTabs + "px"; }
      else { tabs.forEach(function (t) { t.style.removeProperty("--p"); }); }
    };
    var walk = function () {
      if (!pinned) { return; }
      var k = (topAt() - run.getBoundingClientRect().top) / span() * nTabs, n = Math.max(0, Math.min(nTabs - 1, Math.floor(k)));
      if (k < -.6 || k > nTabs + .6) { return; }
      tabs.forEach(function (t, i) { t.style.setProperty("--p", Math.max(0, Math.min(1, k - i)).toFixed(3)); });
      if (tabs[n].getAttribute("aria-selected") !== "true" && !root.classList.contains("zn-open")) { tabs[n].click(); }
    };
    var chosen = function () { return tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; }); };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function (e) { if (e.isTrusted && pinned) { goTo(i, "instant"); } count($("#" + t.getAttribute("aria-controls") + " .proof b") || document.createElement("b")); });
      t.addEventListener("keydown", function (e) { if (pinned && /^(Arrow|Home|End)/.test(e.key)) { setTimeout(function () { goTo(chosen(), "instant"); }); } });
    });
    all('a[href="#suite"]').forEach(function (a) { a.addEventListener("click", function (e) { if (pinned) { e.preventDefault(); history.pushState(null, "", "#suite"); goTo(0); } }); });
    var hash = function () { var n = tabs.findIndex(function (t) { return "#" + t.getAttribute("aria-controls") === location.hash; }); if (pinned && (n >= 0 || location.hash === "#suite")) { goTo(Math.max(0, n), "instant"); } };
    fit(); addEventListener("resize", fit); addEventListener("load", function () { fit(); hash(); }); addEventListener("hashchange", hash);
    if (document.fonts) { document.fonts.ready.then(fit); }
  }

  /* ---------- milestones: the line follows the scroll ---------- */
  var miles = $(".miles"), steps = all(".miles li");
  var draw = function () {
    if (!miles) { return; }
    var r = miles.getBoundingClientRect(), p = Math.max(0, Math.min(1, (innerHeight * .72 - r.top) / r.height));
    miles.style.setProperty("--p", p.toFixed(3));
    steps.forEach(function (li) { li.classList.toggle("on", li.offsetTop <= p * r.height); });
  };
  var due = false, onScroll = function () {
    if (due) { return; } due = true;
    requestAnimationFrame(function () { due = false; draw(); if (run) { walk(); } });
  };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); onScroll();
})();
