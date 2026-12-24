/* Shared behaviour for index.html, how-i-work.html, projects/*.html and the Arabic pages under ar/. Everything here is an
   enhancement: the pages read in full without it. */
(function () {
  "use strict";
  var root = document.documentElement;
  var here = document.currentScript && document.currentScript.src;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* ---------- the words the page speaks, by its language ---------- */
  var T = root.lang === "ar" ? {
    menuOpen: "فتح القائمة", menuClose: "إغلاق القائمة",
    copied: "تم النسخ", linkCopied: "تم نسخ الرابط",
    pressCopy: "اضغط Ctrl+C لنسخ النص المحدد", toCopy: "الرابط للنسخ"
  } : {
    menuOpen: "Open menu", menuClose: "Close menu",
    copied: "Copied", linkCopied: "Link copied",
    pressCopy: "Press Ctrl+C to copy the selected text", toCopy: "Link to copy"
  };

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById("theme");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var set = root.getAttribute("data-theme");
      var dark = set ? set === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
      var next = dark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  /* ---------- sticky nav state ---------- */
  var nav = document.getElementById("nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("scrolled", window.scrollY > 12); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- mobile sheet ---------- */
  var burger = document.getElementById("burger");
  var sheet = document.getElementById("sheet");
  if (burger && sheet) {
    var setMenu = function (open) {
      sheet.classList.toggle("open", open);
      sheet.setAttribute("aria-hidden", open ? "false" : "true");
      if (open) { sheet.removeAttribute("inert"); } else { sheet.setAttribute("inert", ""); }
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? T.menuClose : T.menuOpen);
      document.body.classList.toggle("nav-open", open);
    };
    setMenu(false);
    burger.addEventListener("click", function () {
      var open = !sheet.classList.contains("open");
      setMenu(open);
      if (open) { var first = sheet.querySelector("a"); if (first) { first.focus(); } }
    });
    sheet.addEventListener("click", function (e) { if (e.target.closest("a")) { setMenu(false); } });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheet.classList.contains("open")) { setMenu(false); burger.focus(); }
    });
  }

  /* ---------- active section in the nav ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll("#links a[href^='#']"));
  if (links.length && "IntersectionObserver" in window) {
    var sections = links.map(function (a) { return document.querySelector(a.getAttribute("href")); });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        links.forEach(function (a, i) {
          if (sections[i] === entry.target) { a.setAttribute("aria-current", "location"); } else { a.removeAttribute("aria-current"); }
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { if (s) { spy.observe(s); } });
  }

  /* ---------- home: the bar of fields follows the page ---------- */
  var jump = document.querySelector(".jump .wrap");
  if (jump && "IntersectionObserver" in window) {
    var stops = jump.querySelectorAll("a");
    var follow = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        each(stops, function (a) {
          if (a.hash !== "#" + entry.target.id) { a.removeAttribute("aria-current"); return; }
          a.setAttribute("aria-current", "true");
          var r = a.getBoundingClientRect(), b = jump.getBoundingClientRect();
          if (r.left < b.left || r.right > b.right) { jump.scrollBy({ left: r.left - b.left - (b.width - r.width) / 2 }); }
        });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    each(document.querySelectorAll(".field"), function (f) { follow.observe(f); });
  }

  /* ---------- home: one project in parts, as tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".parts [role='tab']"));
  if (tabs.length) {
    var panes = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    var show = function (n) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === n ? "true" : "false"); t.tabIndex = k === n ? 0 : -1; panes[k].hidden = k !== n; });
    };
    tabs.forEach(function (t, n) {
      t.addEventListener("click", function () { show(n); });
      t.addEventListener("keydown", function (e) {
        var fwd = root.dir === "rtl" ? "ArrowLeft" : "ArrowRight", back = root.dir === "rtl" ? "ArrowRight" : "ArrowLeft";
        var to = e.key === fwd ? n + 1 : e.key === back ? n - 1 : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : null;
        if (to === null) { return; }
        e.preventDefault(); to = (to + tabs.length) % tabs.length; show(to); tabs[to].focus();
      });
    });
    var byHash = function () {
      var n = panes.findIndex(function (p) { return "#" + p.id === location.hash; });
      show(n < 0 ? Math.max(0, tabs.findIndex(function (t) { return t.tabIndex === 0; })) : n);
      if (n >= 0) { panes[n].scrollIntoView(); }
    };
    byHash(); window.addEventListener("hashchange", byHash);
  }

  /* ---------- home: the question box hands over to the assistant ---------- */
  var askBox = document.getElementById("ask-znad");
  if (askBox) {
    var hand = function (q) {
      if (window.ZnadReady) { askBox.dispatchEvent(new CustomEvent("znad-ask", { detail: q })); }
      else { askBox.setAttribute("data-asked", q); }        /* the assistant is still loading: it picks this up */
    };
    askBox.addEventListener("submit", function (e) {
      e.preventDefault(); var i = askBox.querySelector("input"); hand(i.value.trim()); i.value = "";
    });
    each(askBox.querySelectorAll(".ask-chips button"), function (b) { b.addEventListener("click", function () { hand(b.textContent); }); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { root.classList.toggle("ask-on", e[0].isIntersecting); }).observe(askBox);
    }
  }

  /* ---------- a slight tilt under the pointer ---------- */
  if (window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    var tilt = function (area, el, x, y) {
      if (!area || !el) { return; }
      area.addEventListener("pointermove", function (e) {
        var r = area.getBoundingClientRect();
        el.style.setProperty(x, ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2));
        el.style.setProperty(y, ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
      });
      area.addEventListener("pointerleave", function () { el.style.setProperty(x, 0); el.style.setProperty(y, 0); });
    };
    tilt(document.querySelector(".hero"), document.querySelector(".portrait"), "--px", "--py");
    each(document.querySelectorAll(".job"), function (j) { tilt(j, j.querySelector(".frame"), "--tx", "--ty"); });
  }

  /* ---------- guide: search by title and section filter ---------- */
  var gSearch = document.getElementById("guide-search");
  if (gSearch) {
    var gFilters = document.querySelectorAll(".guide-filter");
    var gCards = Array.prototype.slice.call(document.querySelectorAll(".guide-body .feature"));
    var gSecs = Array.prototype.slice.call(document.querySelectorAll(".guide-section"));
    var gCount = document.getElementById("guide-count");
    var gEmpty = document.getElementById("guide-empty");
    var gSec = "0";
    var gNorm = function (t) { return (t || "").toLowerCase().replace(/[ً-ٟـ]/g, ""); };
    var gTitles = gCards.map(function (c) { var h = c.querySelector("h3"); return gNorm(h ? h.textContent : ""); });
    var gApply = function () {
      var q = gNorm(gSearch.value.trim()), shown = 0;
      gCards.forEach(function (c, i) {
        var ok = (gSec === "0" || c.getAttribute("data-sec") === gSec) && (!q || gTitles[i].indexOf(q) !== -1);
        c.hidden = !ok; if (ok) shown++;
      });
      gSecs.forEach(function (s) { s.hidden = !s.querySelector(".feature:not([hidden])"); });
      Array.prototype.slice.call(document.querySelectorAll(".guide-part")).forEach(function (p) {
        p.hidden = !p.querySelector(".guide-section:not([hidden])");
      });
      var total = gCount.getAttribute("data-total");
      gCount.textContent = (q || gSec !== "0") ? gCount.getAttribute("data-fmt").replace("{n}", shown).replace("{t}", total) : gCount.textContent;
      if (!q && gSec === "0") gCount.textContent = gCount.getAttribute("data-fmt").replace("{n}", total).replace("{t}", total);
      gEmpty.hidden = shown !== 0;
    };
    gSearch.addEventListener("input", gApply);
    gFilters.forEach(function (b) {
      b.addEventListener("click", function () {
        gSec = b.getAttribute("data-sec");
        gFilters.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        gApply();
      });
    });
    var gShowHash = function () {
      var id = decodeURIComponent((location.hash || "").slice(1)); if (!id) return;
      var t = document.getElementById(id);
      if (t && (t.hidden || (t.closest && t.closest("[hidden]")))) {
        gSearch.value = ""; gSec = "0";
        gFilters.forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-sec") === "0" ? "true" : "false"); });
        gApply(); t.scrollIntoView();
      }
    };
    window.addEventListener("hashchange", gShowHash);
    gShowHash();
  }

  /* ---------- the guide's table of contents folds on a phone ---------- */
  var toc = document.querySelector(".guide-toc");
  var tocBtn = toc && toc.querySelector(".toc-toggle");
  if (toc && tocBtn) {
    tocBtn.addEventListener("click", function () {
      var open = !toc.classList.contains("open");
      toc.classList.toggle("open", open);
      tocBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    toc.addEventListener("click", function (e) {
      if (e.target.closest("a") && window.matchMedia("(max-width: 979px)").matches) {
        toc.classList.remove("open"); tocBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- copy to clipboard ---------- */
  var live = document.getElementById("copy-live");
  var announce = function (text) { if (live) { live.textContent = ""; setTimeout(function () { live.textContent = text; }, 30); } };
  var writeText = function (value) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(value);
    }
    return Promise.reject(new Error("no clipboard"));
  };
  /* fallback: show the address selected, so a long-press or Ctrl+C takes it */
  var showFallback = function (btn, value) {
    var holder = btn.parentNode;
    var field = holder.querySelector(".copy-fallback");
    if (!field) {
      field = document.createElement("input");
      field.type = "text"; field.readOnly = true; field.className = "copy-fallback";
      field.setAttribute("aria-label", T.toCopy);
      holder.appendChild(field);
    }
    field.value = value;
    field.focus(); field.select();
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (e) {}
    return copied;
  };
  var flash = function (btn, labelEl, idle, done) {
    btn.classList.add("done");
    if (labelEl) { labelEl.textContent = done; }
    clearTimeout(btn._t);
    btn._t = setTimeout(function () {
      btn.classList.remove("done");
      if (labelEl) { labelEl.textContent = idle; }
    }, 2000);
  };
  each(document.querySelectorAll(".copy-link, .copy"), function (btn) {
    var labelEl = btn.querySelector(".label");
    var idle = labelEl ? labelEl.textContent : "";
    btn.addEventListener("click", function () {
      var value = btn.getAttribute("data-copy");
      var isLink = btn.classList.contains("copy-link");
      writeText(value).then(function () {
        flash(btn, labelEl, idle, T.copied);
        announce(isLink ? T.linkCopied : T.copied);
      }, function () {
        if (showFallback(btn, value)) {
          flash(btn, labelEl, idle, T.copied);
          announce(isLink ? T.linkCopied : T.copied);
        } else {
          announce(T.pressCopy);
        }
      });
    });
  });
  /* ---------- the assistant (znad.js, assistant.js, assistant.css): loaded once the page is ready, the page does not need it ---------- */
  if (here && window.fetch && window.ReadableStream) {
    var addAssistant = function () {
      var css = document.createElement("link"); css.rel = "stylesheet"; css.href = new URL("assistant.css", here).href;
      css.onload = function () {
        var add = function (file, next) {
          var js = document.createElement("script"); js.src = new URL(file, here).href;
          js.onload = js.onerror = next; document.body.appendChild(js);
        };
        add("znad.js", function () { add("assistant.js", function () { window.ZnadReady = true; }); });
      };
      document.head.appendChild(css);
    };
    if (document.readyState === "complete") { addAssistant(); } else { window.addEventListener("load", addAssistant); }
  }
})();
