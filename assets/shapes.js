/* Small cubes, loose like records nobody sorted, that arrange themselves into the shape of each field.
   Plain canvas, no library. They move when a section arrives, under the pointer and with the scroll, then rest.
   With reduced motion the finished shape is drawn once and stays still. */
(function () {
  "use strict";
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("IntersectionObserver" in window) || !document.createElement("canvas").getContext) { return; }
  var $ = function (s) { return document.querySelector(s); };

  /* ---------- shapes: rows of characters, one cube each; the digit is the colour ---------- */
  var grid = function (rows, z, y0) {
    var out = [];
    rows.forEach(function (r, y) { r.split("").forEach(function (c, x) { if (c !== " ") { out.push([x, y + (y0 || 0), z || 0, .92, +c]); } }); });
    return out;
  };
  var D = {
    ai: [grid([" 1111111 ", "111111111", "112121211", "111111111", " 1111111 ", "  11     ", "  1      "])],
    hr: [[0, 1, 2, 3].reduce(function (o, i) {
      var x = i * 2.6, c = i % 2; return o.concat([[x, 0, 0, 1.15, 2], [x, 1.35, 0, 1.2, c], [x, 2.45, 0, 1.2, c], [x - .95, 1.5, 0, .6, c], [x + .95, 1.5, 0, .6, c], [x - .3, 3.45, 0, .62, 0], [x + .3, 3.45, 0, .62, 0]]);
    }, [])],
    stock: [(function () {
      var o = [], y, x, z; for (y = 0; y < 4; y++) { for (x = 0; x < y + 1; x++) { for (z = 0; z < Math.min(y + 1, 3); z++) { o.push([x * 1.15 - y * .575, y * 1.12, z * 1.15 - Math.min(y, 2) * .575, 1.05, (x + y + z) % 3]); } } } return o;
    })()],
    web: [grid(["2222222222", "1111111111", "1000111111", "1000100001", "1000111111", "1000100011", "1111111111"]).concat([[0, 0, .6, .5, 1], [1, 0, .6, .5, 1], [2, 0, .6, .5, 1]])],
    trade: [[0, 1].reduce(function (o, s) { for (var i = 0; i < 12; i++) { o.push([s * 7 + i % 2, 3 - (i >> 2), i >> 1 & 1, .95, s]); } return o; }, []).concat([0, 1, 2, 3, 4, 5].map(function (i) { return [1.6 + i * .95, 1.1 - Math.sin((i + .5) / 6 * Math.PI) * 2.2, .5, .62, 2]; }))],
    property: [grid([" 111          ", "11 11         ", "1   1222222222", "11 11    2  2 ", " 111     2  2 "])],
    suite: [[0, 1, 2, 3].reduce(function (o, i) {
      var x = i * 3.2, a, b, c; for (a = 0; a < 2; a++) { for (b = 0; b < 2; b++) { for (c = 0; c < 2; c++) { o.push([x + a, b, c, .95, i % 3]); } } }
      if (i < 3) { o.push([x + 1.75, .5, .5, .42, 2], [x + 2.4, .5, .5, .42, 2]); } return o;
    }, [])],
    upgrade: [grid([" 1  222", "11  2 2", " 1  222", " 1  2 2", "111 222"]), grid([" 1  222", "11  2 2", " 1  222", " 1    2", "111 222"])],
    contact: [grid(["1111111111111", "1200000000021", "1022000002201", "1000220220001", "1000002000001", "1000000000001", "1111111111111"])]
  };
  /* three colours a field, strong enough for both themes */
  var INK = {
    ai: ["#8f6fd0", "#6d49b5", "#f2c14e"], hr: ["#2f9cbd", "#146f8f", "#f2b27a"], stock: ["#e58a4f", "#c96329", "#f3c98b"],
    web: ["#1f6f7c", "#f2d9a0", "#e08a4c"], trade: ["#4f9f68", "#2f7a48", "#f0b64d"], property: ["#c2588b", "#a23a6d", "#f0b64d"],
    suite: ["#f2d9a0", "#e08a4c", "#6fc0c4"], upgrade: ["#5a8fe0", "#7f9cc4", "#2f66bd"], contact: ["#d9ebe8", "#0f5563", "#e08a4c"],
    hero: ["#f2d9a0", "#2b8a97", "#e08a4c", "#8f6fd0", "#4f9f68", "#c2588b"]
  };
  var rgb = function (h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); };
  var shade = function (c, k) { return "rgb(" + c.map(function (v) { return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); }).join(",") + ")"; };
  /* the faces a cube can show: normal, corners, light */
  var F = [[[0, -1, 0], .32], [[0, 1, 0], -.45], [[1, 0, 0], -.26], [[-1, 0, 0], -.16], [[0, 0, 1], 0], [[0, 0, -1], -.35]].map(function (f) {
    var n = f[0], a = n[0] ? 0 : n[1] ? 1 : 2, u = (a + 1) % 3, v = (a + 2) % 3;
    return { n: n, k: f[1], q: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (p) { var c = [0, 0, 0]; c[a] = n[a] / 2; c[u] = p[0] / 2; c[v] = p[1] / 2; return c; }) };
  });

  var actors = [];
  var Actor = function (box, key, loose) {
    var cv = document.createElement("canvas"), g = cv.getContext("2d");
    cv.className = "cubes"; cv.setAttribute("aria-hidden", "true"); box.appendChild(cv);
    var ink = INK[key].map(function (h) { var c = rgb(h); return F.map(function (f) { return shade(c, f.k); }); });
    var poses = loose ? [loose] : D[key].map(function (p) {
      var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      p.forEach(function (c) { for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i]); hi[i] = Math.max(hi[i], c[i]); } });
      return p.map(function (c) { return [c[0] - (lo[0] + hi[0]) / 2, c[1] - (lo[1] + hi[1]) / 2, c[2] - (lo[2] + hi[2]) / 2, c[3], c[4]]; });
    });
    var wide = 0, high = 0; poses[0].forEach(function (c) { wide = Math.max(wide, Math.abs(c[0]) + 1); high = Math.max(high, Math.abs(c[1]) + 1); });
    var n = Math.max.apply(null, poses.map(function (p) { return p.length; }));
    var cubes = [], i, W = 0, H = 0, dpr = 1, now = 0, until = 0, seen = false, on = false, pose = 0, px = 0, py = 0, rx = 0, ry = 0, last = 0;
    for (i = 0; i < n; i++) { cubes.push({ p: [0, 0, 0], v: [0, 0, 0], d: Math.random() * .5, s: 0 }); }
    var goal = function (i) { return poses[pose][i] || poses[pose][i % poses[pose].length]; };
    var scatter = function (k) {
      cubes.forEach(function (c) { var a = Math.random() * 6.28, r = (.6 + Math.random()) * k; c.p = [Math.cos(a) * r * wide, Math.sin(a) * r * high, (Math.random() - .5) * wide]; c.v = [0, 0, 0]; c.t0 = now + c.d; });
    };
    var size = function () {
      W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
    };
    var draw = function () {
      if (!W) { return; }
      var u = loose ? W / loose.across() : Math.min(W / (wide * 2 + 1.6), H / (high * 2 + 2));
      var a = ry, b = rx, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      var turn = function (x, y, z) { var X = x * ca + z * sa, Z = -x * sa + z * ca; return [X, y * cb - Z * sb, y * sb + Z * cb]; };
      var eye = loose ? 30 : wide * 6;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = "round"; g.lineWidth = 1;
      var show = F.map(function (f) { return turn(f.n[0], f.n[1], f.n[2]); });
      cubes.map(function (c, i) { return { c: c, i: i, o: turn(c.p[0], c.p[1], c.p[2]) }; }).sort(function (m, k) { return m.o[2] - k.o[2]; }).forEach(function (e) {
        var t = goal(e.i), s = e.c.s * t[3]; if (s < .02) { return; }
        var own = null;   /* the loose ones each hang at their own angle */
        if (loose) {
          var A = e.i * 1.9 + now * .22 + px * .5, B = .45 + e.i % 3 * .2 + py * .3, cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
          own = function (q) { var X = q[0] * cA + q[2] * sA, Z = -q[0] * sA + q[2] * cA; return [X, q[1] * cB - Z * sB, q[1] * sB + Z * cB]; };
        }
        F.forEach(function (f, k) {
          var nrm = own ? own(f.n) : show[k]; if (nrm[0] * -e.o[0] + nrm[1] * -e.o[1] + nrm[2] * (eye - e.o[2]) <= s / 2) { return; }
          g.beginPath();
          f.q.forEach(function (q, j) {
            if (own) { q = own(q); }
            var r = turn(e.c.p[0] + q[0] * s, e.c.p[1] + q[1] * s, e.c.p[2] + q[2] * s), m = eye / (eye - r[2]) * u;
            g[j ? "lineTo" : "moveTo"](W / 2 + r[0] * m, H / 2 + r[1] * m);
          });
          g.closePath(); g.fillStyle = g.strokeStyle = ink[t[4] % ink.length][k]; g.fill(); g.stroke();
        });
      });
    };
    var base = loose ? [.05, 0] : key === "stock" || key === "suite" || key === "trade" ? [.5, -.55] : [.22, -.42];
    var step = function (t) {
      if (!on) { return; }
      var dt = Math.min(.033, (t - last) / 1000 || .016); last = t; now += dt;
      if (poses.length > 1 && now > 2.4) { pose = Math.floor((now - 2.4) / 2.6) % 2 === 0 ? 1 : 0; if (until - now < 1.5) { pose = 1; } }
      var busy = false;
      cubes.forEach(function (c, i) {
        var q = goal(i), wave = loose ? .5 : key === "hr" ? .34 * Math.max(0, Math.sin(now * 3 - Math.floor(i / 7) * .9)) : key === "ai" && q[4] === 2 ? .3 * Math.max(0, Math.sin(now * 4 - q[0] * .8)) : .05;
        var fade = Math.max(0, Math.min(1, until - now));
        var ty = q[1] - (key === "hr" || q[4] === 2 && key === "ai" ? wave * fade : wave * Math.sin(now * 1.1 + i * 1.7) * fade), tx = q[0], tz = q[2];
        if (key === "trade" && i >= 24) { var k = ((i - 24) / 6 + now * .16) % 1; if (fade < 1) { k = (i - 23.5) / 6 * (1 - fade) + k * fade; } tx = (k - .5) * 5.6; ty = -.4 - Math.sin(k * Math.PI) * 2.2; }
        var go = now >= (c.t0 || 0); c.s += ((go ? 1 : 0) - c.s) * dt * 6;
        [tx, ty, tz].forEach(function (g, j) { var f = go ? (g - c.p[j]) * 42 - c.v[j] * 9.5 : 0; c.v[j] += f * dt; c.p[j] += c.v[j] * dt; if (Math.abs(c.v[j]) > .02) { busy = true; } });
      });
      rx += (base[0] + py * (loose ? .05 : .3) - rx) * dt * 4; ry += (base[1] + px * (loose ? .06 : .6) + (loose ? 0 : Math.sin(now * .5) * .12 * Math.min(1, Math.max(0, until - now))) - ry) * dt * 4;
      draw();
      if (now > until && !busy && Math.abs(base[1] + px * (loose ? .06 : .6) - ry) < .004) { on = false; return; }
      requestAnimationFrame(step);
    };
    var wake = function (s) { until = Math.max(until, now + s); if (!on && seen && !still) { on = true; last = performance.now(); requestAnimationFrame(step); } };
    var me = {
      look: function (x, y) { px = x; py = y; wake(.6); },
      see: function (v) { if (v && !seen) { seen = true; size(); if (still) { draw(); } if (!me.met) { me.met = true; if (!still) { scatter(loose ? .4 : 1.5); } } wake(loose ? 9 : 11); } else if (!v) { seen = false; on = false; } },
      burst: function () { if (!still) { cubes.forEach(function (c) { for (var j = 0; j < 3; j++) { c.v[j] += (c.p[j] * 2.4 + (Math.random() - .5) * 14); } }); wake(5); } },
      fit: function () { size(); if (loose) { poses = [loose.again()]; } if (still || !on) { draw(); } }
    };
    rx = base[0]; ry = base[1];
    if (still) { pose = poses.length - 1; cubes.forEach(function (c, i) { c.p = goal(i).slice(0, 3); c.s = 1; }); }
    size(); if (still) { draw(); }
    cv.actor = me; actors.push(me); return cv;
  };

  /* ---------- where they stand ---------- */
  var io = new IntersectionObserver(function (l) { l.forEach(function (e) { e.target.actor.see(e.isIntersecting); }); }, { rootMargin: "-6% 0px" });
  Object.keys(D).forEach(function (k) {
    var box = k === "contact" ? $("#contact .wrap") : $("#" + k + " .field-head"); if (!box) { return; }
    var cv = new Actor(box, k); io.observe(cv);
    cv.addEventListener("pointerenter", function () { cv.actor.burst(); });
    cv.addEventListener("click", function () { cv.actor.burst(); });
  });
  var hero = $(".hero");
  if (hero) {
    /* placed by hand, clear of the words: across from the start of the line, down, depth, size */
    var wideAt = [[.3, .05, -6, .6], [.455, .09, -2, .9], [.485, .24, -5, .6], [.45, .37, -7, .5], [.478, .5, -1, 1.05], [.445, .605, -4, .6], [.34, .615, -6, .5],
      [.6, .035, -6, .6], [.8, .03, -3, .8], [.965, .07, -1, 1.1], [.98, .27, -5, .7], [.965, .47, -2, .9], [.975, .66, -4, .8], [.86, .655, -1, .6], [.7, .66, -3, .9], [.55, .665, -6, .6], [.985, .9, -3, .9]];
    var tallAt = [[.1, .16, -2, .9], [.27, .34, -5, .7], [.44, .14, -4, .6], [.12, .62, -4, .7], [.36, .68, -1, 1], [.5, .46, -6, .6], [.22, .86, -5, .5]];   /* down: within the strip beside Znad */
    var rtl = document.documentElement.dir === "rtl", place = function () {
      var w = hero.clientWidth, h = hero.clientHeight, small = innerWidth <= 860, k = small ? 14 : 26, u = w / k, face = hero.querySelector(".ask-face");
      return (small ? tallAt : wideAt).map(function (c, i) { return [(c[0] - .5) * (rtl ? -1 : 1) * k, ((small && face ? (face.getBoundingClientRect().top - hero.getBoundingClientRect().top + c[1] * face.offsetHeight) / h : c[1]) - .5) * h / u, c[2], c[3], i % 6]; });
    };
    var loose = place(); loose.again = place; loose.across = function () { return innerWidth <= 860 ? 14 : 26; };
    var back = new Actor(hero, "hero", loose); back.classList.add("cubes-hero"); io.observe(back);
  }
  if (!still && matchMedia("(hover: hover)").matches) {
    addEventListener("pointermove", function (e) { var x = e.clientX / innerWidth * 2 - 1, y = e.clientY / innerHeight * 2 - 1; actors.forEach(function (a) { a.look(x, y); }); }, { passive: true });
  }
  if (!still) { var sy = scrollY; addEventListener("scroll", function () { var d = Math.max(-1, Math.min(1, (scrollY - sy) / 60)); sy = scrollY; actors.forEach(function (a) { a.look(d, 0); }); }, { passive: true }); }
  addEventListener("resize", function () { actors.forEach(function (a) { a.fit(); }); });

  /* ---------- the page takes the colour of the field being read ---------- */
  var fields = document.querySelectorAll(".field");
  if (fields.length) {
    var tone = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { document.documentElement.dataset.field = e.target.id; } }); }, { rootMargin: "-48% 0px -48% 0px" });
    Array.prototype.forEach.call(fields, function (f) { tone.observe(f); });
    new IntersectionObserver(function (e) { if (!e[0].isIntersecting) { delete document.documentElement.dataset.field; } }, { rootMargin: "-45% 0px -45% 0px" }).observe($("#work"));
  }
})();
