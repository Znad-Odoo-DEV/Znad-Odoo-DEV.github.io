/* Znad, the assistant: a button on every page that opens a chat about Ibrahim's work. Loaded by site.js.
   Answers come from a small server that holds the key; this file only shows them. Text from the server is never
   written as HTML, and only links on the list below become links. */
(function () {
  "use strict";
  var script = document.currentScript;
  var root = new URL("../", script.src);                 /* the folder the site is served from */
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API = local ? "http://127.0.0.1:8791/chat" : "https://portfolio-assistant.znad.workers.dev/chat";
  var ar = document.documentElement.lang === "ar";
  var KEY = "znad-chat", MAX = 600, SEND_TURNS = 12;

  var T = ar ? {
    fab: "اسأل عن أعمالي", open: "افتح المساعد زناد", close: "إغلاق", fresh: "محادثة جديدة",
    name: "زناد", role: "المساعد الذكي لإبراهيم",
    hello: "أهلاً، أنا زناد. اسألني عن إبراهيم أو عن أي مشروع في هذا الموقع.",
    ask: "اكتب سؤالك", send: "إرسال", stop: "إيقاف", thinking: "زناد يبحث عن الجواب",
    note: "زناد ذكاء اصطناعي وقد يخطئ. لا يحتفظ هذا الموقع بنسخة من المحادثة.",
    here: "لخّص لي هذا المشروع",
    chips: ["من هو إبراهيم وماذا يعمل؟", "ما الذي أنجزه في الرواتب والحضور؟", "ما هو Nudge؟", "هل لديه خبرة في ترقية Odoo؟"],
    minute: "أسئلة كثيرة في وقت قصير. انتظر دقيقة ثم أعد المحاولة.",
    visitor: "وصلت إلى حد الأسئلة لهذا اليوم. يمكنك مراسلة إبراهيم مباشرة:",
    day: "المساعد وصل إلى حده اليومي. يمكنك مراسلة إبراهيم مباشرة:",
    failed: "تعذّر الوصول إلى المساعد الآن. أعد المحاولة، أو راسل إبراهيم مباشرة:",
    refusal: "لا أستطيع الإجابة عن هذا السؤال. يمكنك سؤالي عن أعمال إبراهيم، أو مراسلته مباشرة:",
    cut: "توقف الجواب قبل نهايته. اطلب مني أن أكمل.", stopped: "أوقفتَ الجواب.",
    retry: "أعد المحاولة", mail: "البريد الإلكتروني", you: "أنت"
  } : {
    fab: "Ask about my work", open: "Open Znad, the assistant", close: "Close", fresh: "New chat",
    name: "Znad", role: "Ibrahim’s AI assistant",
    hello: "Hi, I’m Znad. Ask me about Ibrahim or any project on this site.",
    ask: "Type your question", send: "Send", stop: "Stop", thinking: "Znad is looking for the answer",
    note: "Znad is an AI and can be wrong. This site keeps no copy of the chat.",
    here: "Sum up this project for me",
    chips: ["Who is Ibrahim and what does he do?", "What has he built for payroll and attendance?", "What is Nudge?", "Has he upgraded a live Odoo database?"],
    minute: "That was a lot of questions at once. Wait a minute, then try again.",
    visitor: "You have reached today’s limit of questions. You can write to Ibrahim directly:",
    day: "The assistant has reached its limit for today. You can write to Ibrahim directly:",
    failed: "The assistant cannot be reached right now. Try again, or write to Ibrahim directly:",
    refusal: "I can’t answer that one. Ask me about Ibrahim’s work, or write to him directly:",
    cut: "The answer stopped before its end. Ask me to go on.", stopped: "You stopped the answer.",
    retry: "Try again", mail: "Email", you: "You"
  };
  var MAIL = "mailto:ibrahim.elznad@gmail.com", WA = "https://wa.me/971525691003";

  /* ---------- small helpers ---------- */
  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text) { n.textContent = text; }
    return n;
  };
  var icon = function (d) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    p.setAttribute("d", d); s.appendChild(p); return s;
  };
  var ICON = { close: "M6 6l12 12M18 6L6 18", fresh: "M12 5v14M5 12h14", send: "M12 19V5M6 11l6-6 6 6", stop: "M8 8h8v8H8z" };
  var iconBtn = function (cls, d, label) {
    var b = el("button", cls); b.type = "button"; b.setAttribute("aria-label", label); b.title = label; b.appendChild(icon(d)); return b;
  };
  var img = function (name, size) {
    var i = el("img"); i.src = new URL("assets/assistant/" + name, root).href; i.width = size; i.height = size; i.alt = ""; i.decoding = "async"; return i;
  };
  /* the moving portrait (znad.js), or the still picture when it is not there */
  var Z = window.Znad;
  var face = function (box, still, size) { if (Z) { Z.mount(box); } else { box.appendChild(img(still, size)); } return box; };
  var mood = function (s, ms) { if (Z) { Z.set(s, ms); } };
  /* the page as the server knows it: /projects/payroll.html, whatever the language or the folder */
  var page = (function () {
    var p = location.pathname.slice(new URL(root).pathname.length - 1).replace(/^\/ar\//, "/").replace(/index\.html$/, "");
    return p || "/";
  })();

  /* ---------- the answer's few marks, built as nodes ---------- */
  var HOSTS = /^https:\/\/(github\.com\/Znad-Odoo-DEV(\/|$)|(www\.)?linkedin\.com\/in\/ibrahim-elzand|wa\.me\/971525691003|znad-odoo-dev\.github\.io(\/|$)|saudconstruction\.com(\/|$)|malakalreem\.com(\/|$)|royal(wooden|arrow)\.odoo\.com(\/|$))/;
  var safeHref = function (u) {
    u = u.replace(/^https:\/\/znad-odoo-dev\.github\.io(?=\/(projects\/|$))/, "");
    if (/^\/((projects\/)?[\w-]+\.html)?(#[\w-]+)?$/.test(u)) { return { href: new URL((ar ? "ar" : ".") + u, root).href, own: true }; }
    if (u.toLowerCase() === MAIL || HOSTS.test(u)) { return { href: u, own: u === MAIL }; }
    return null;
  };
  var link = function (text, u) {
    var ok = safeHref(u);
    if (!ok) { return document.createTextNode(text); }
    var a = el("a", "", text); a.href = ok.href;
    if (!ok.own) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  };
  var inline = function (into, text) {
    var re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|(https:\/\/[^\s<>()]+[^\s<>().,،؛:!?؟])|([\w.+-]+@[\w-]+\.[\w.]+\w)/g, at = 0, m;
    while ((m = re.exec(text))) {
      into.appendChild(document.createTextNode(text.slice(at, m.index)));
      if (m[1]) { into.appendChild(link(m[1], m[2])); }
      else if (m[3]) { into.appendChild(el("strong", "", m[3])); }
      else if (m[4]) { into.appendChild(el("code", "", m[4])); }
      else if (m[5]) { into.appendChild(link(m[5].replace(/^https:\/\//, ""), m[5])); }
      else { into.appendChild(link(m[6], "mailto:" + m[6])); }
      at = re.lastIndex;
    }
    into.appendChild(document.createTextNode(text.slice(at)));
  };
  var render = function (box, text) {
    box.textContent = "";
    var list = null;
    text.split("\n").forEach(function (line) {
      line = line.trim();
      var item = /^([-*•]|\d+[.)])\s+(.*)/.exec(line);
      if (item) {
        var tag = /\d/.test(item[1]) ? "OL" : "UL";
        if (!list || list.tagName !== tag) { list = box.appendChild(el(tag)); }
        inline(list.appendChild(el("li")), item[2]);
        return;
      }
      if (!line) { return; }
      list = null;
      inline(box.appendChild(el("p")), line.replace(/^#+\s*/, ""));
    });
  };
  var setDir = function (box, text) { box.dir = /[؀-ۿ]/.test(text) ? "rtl" : "ltr"; };

  /* ---------- state: kept for this tab, so it follows the visitor from page to page ---------- */
  var chat = { turns: [], open: false };
  try { var saved = JSON.parse(sessionStorage.getItem(KEY)); if (saved && Array.isArray(saved.turns)) { chat = saved; } } catch (e) {}
  var save = function () { try { sessionStorage.setItem(KEY, JSON.stringify({ turns: chat.turns.slice(-40), open: chat.open })); } catch (e) {} };

  /* ---------- the button and the panel ---------- */
  var fab = el("button", "zn-fab"); fab.type = "button";
  fab.setAttribute("aria-label", T.open); fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "zn-panel");
  fab.appendChild(el("span", "zn-fab-label", T.fab));
  var plate = fab.appendChild(el("span", "zn-plate")); face(plate, "znad-face.webp", 96);

  var panel = el("section", "zn-panel"); panel.id = "zn-panel"; panel.hidden = true;
  panel.setAttribute("role", "dialog"); panel.setAttribute("aria-labelledby", "zn-name");
  var head = panel.appendChild(el("header", "zn-head"));
  face(head.appendChild(el("span", "zn-plate zn-small")), "znad-face.webp", 96);
  var who = head.appendChild(el("div", "zn-who"));
  var nm = who.appendChild(el("strong", "", T.name)); nm.id = "zn-name"; who.appendChild(el("span", "", T.role));
  var freshBtn = head.appendChild(iconBtn("zn-icon", ICON.fresh, T.fresh));
  var closeBtn = head.appendChild(iconBtn("zn-icon", ICON.close, T.close));
  var log = panel.appendChild(el("div", "zn-log")); log.setAttribute("role", "log"); log.tabIndex = 0; log.setAttribute("aria-label", T.name);
  var form = panel.appendChild(el("form", "zn-form"));
  var input = form.appendChild(el("textarea")); input.rows = 1; input.maxLength = MAX; input.placeholder = T.ask;
  input.setAttribute("aria-label", T.ask); input.setAttribute("enterkeyhint", "send");
  var sendBtn = form.appendChild(iconBtn("zn-send", ICON.send, T.send)); sendBtn.type = "submit";
  panel.appendChild(el("p", "zn-note", T.note));
  document.body.appendChild(fab); document.body.appendChild(panel);

  var running = null;
  var small = window.matchMedia("(max-width: 640px)");
  var toEnd = function () { log.scrollTop = log.scrollHeight; };
  var nearEnd = function () { return log.scrollHeight - log.scrollTop - log.clientHeight < 60; };

  var bubble = function (role, text) {
    var b = log.appendChild(el("div", "zn-msg zn-" + role));
    b.appendChild(el("span", "zn-sr", role === "user" ? T.you : T.name));
    var body = b.appendChild(el("div", "zn-body"));
    setDir(b, text);
    if (role === "user") { body.textContent = text; } else { render(body, text); }
    return { box: b, body: body };
  };
  var notice = function (text, contact, again) {
    var n = log.appendChild(el("div", "zn-notice")); n.appendChild(el("p", "", text));
    var row = el("div", "zn-row");
    if (again) { var r = row.appendChild(el("button", "zn-chip", T.retry)); r.type = "button"; r.addEventListener("click", function () { n.remove(); run(); }); }
    if (contact) { [[T.mail, MAIL], ["WhatsApp", WA]].forEach(function (c) { var a = link(c[0], c[1]); a.className = "zn-chip"; row.appendChild(a); }); }
    if (row.childNodes.length) { n.appendChild(row); }
    toEnd();
  };
  var draw = function () {
    log.textContent = "";
    freshBtn.hidden = !chat.turns.length;
    if (chat.turns.length) { chat.turns.forEach(function (t) { bubble(t.role, t.text); }); toEnd(); return; }
    var hi = log.appendChild(el("div", "zn-hello"));
    face(hi.appendChild(el("span", "zn-bust")), "znad-bust.webp", 160); hi.appendChild(el("p", "", T.hello));
    var row = hi.appendChild(el("div", "zn-chips"));
    (page.indexOf("/projects/") === 0 ? [T.here].concat(T.chips.slice(0, 3)) : window.ZnadTopic ? [window.ZnadTopic].concat(T.chips.slice(0, 3)) : T.chips).forEach(function (q) {
      var c = row.appendChild(el("button", "zn-chip", q)); c.type = "button";
      c.addEventListener("click", function () { ask(q); });
    });
  };

  /* ---------- asking ---------- */
  var busy = function (on) {
    log.setAttribute("aria-busy", on ? "true" : "false");
    sendBtn.replaceChild(icon(on ? ICON.stop : ICON.send), sendBtn.firstChild);
    sendBtn.setAttribute("aria-label", on ? T.stop : T.send); sendBtn.title = on ? T.stop : T.send;
  };
  var ask = function (text) {
    text = text.trim();
    if (!text || running) { return; }
    if (!chat.turns.length) { log.textContent = ""; }
    chat.turns.push({ role: "user", text: text }); save();
    freshBtn.hidden = false;
    bubble("user", text); input.value = ""; grow(); run();
  };
  var run = function () {
    var ctrl = running = new AbortController();
    busy(true);
    var b = bubble("assistant", ""), text = "", end = "";
    b.box.classList.add("zn-wait");
    var dots = b.body.appendChild(el("span", "zn-dots")); dots.setAttribute("role", "img"); dots.setAttribute("aria-label", T.thinking);
    for (var i = 0; i < 3; i++) { dots.appendChild(el("i")); }
    if (Z) { face(b.body); }
    mood("think"); toEnd();
    var draft = 0;
    var paint = function () {
      draft = 0; if (!text.trim()) { return; }
      var stick = nearEnd(); if (b.box.classList.contains("zn-wait")) { b.box.classList.remove("zn-wait"); mood("talk"); } setDir(b.box, text); render(b.body, text); if (stick) { toEnd(); }
    };
    var on = function (event, data) {
      if (event === "text") { text += data; if (!draft) { draft = requestAnimationFrame(paint); } }
      else if (event === "done") { end = data.end; }
      else if (event === "error") { end = "failed"; }
    };
    fetch(API, {
      method: "POST", signal: ctrl.signal, headers: { "content-type": "application/json" },
      body: JSON.stringify({ lang: ar ? "ar" : "en", page: page, messages: chat.turns.slice(-SEND_TURNS) })
    }).then(function (r) {
      if (!r.ok) { return r.json().catch(function () { return {}; }).then(function (j) { end = r.status === 429 ? j.error : "failed"; }); }
      var reader = r.body.getReader(), dec = new TextDecoder(), buf = "";
      var pump = function () {
        return reader.read().then(function (s) {
          if (s.done) { return; }
          buf += dec.decode(s.value, { stream: true });
          var cut;
          while ((cut = buf.indexOf("\n\n")) !== -1) {
            var m = /^event: (\w+)\ndata: (.*)$/.exec(buf.slice(0, cut)); buf = buf.slice(cut + 2);
            if (m) { on(m[1], JSON.parse(m[2])); }
          }
          return pump();
        });
      };
      return pump();
    }).catch(function () { if (!ctrl.signal.aborted) { end = "failed"; } }).then(function () {
      if (running !== ctrl) { return; }                  /* a new chat was started meanwhile */
      running = null; busy(false);
      if (draft) { cancelAnimationFrame(draft); } paint();
      if (text.trim()) { chat.turns.push({ role: "assistant", text: text.trim() }); } else { b.box.remove(); }
      save();
      mood(text.trim() && end === "ok" ? "happy" : ctrl.signal.aborted ? "idle" : "sorry", 2200);
      if (ctrl.signal.aborted) { notice(T.stopped, false, !text.trim()); }
      else if (end === "cut") { notice(T.cut); }
      else if (end === "minute") { notice(T.minute, false, true); }
      else if (end === "visitor" || end === "day" || end === "refusal") { notice(T[end], true); }
      else if (end !== "ok") { notice(T.failed, true, !text.trim()); }
      else if (!text.trim()) { notice(T.failed, true, true); }
    });
  };

  /* ---------- open, close, keyboard ---------- */
  var setOpen = function (open, focus) {
    chat.open = open; save();
    panel.hidden = !open; fab.setAttribute("aria-expanded", open ? "true" : "false");
    document.documentElement.classList.toggle("zn-open", open);
    if (open && window.ZnadTopic && !chat.turns.length) { draw(); }  /* offers the field on screen */
    if (open) { toEnd(); if (focus) { (small.matches && !chat.turns.length ? closeBtn : input).focus({ preventScroll: true }); } }
    else if (focus) { fab.focus({ preventScroll: true }); }
  };
  var grow = function () { if (input.value.trim()) { setDir(input, input.value); } else { input.removeAttribute("dir"); } input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 132) + "px"; };
  fab.addEventListener("click", function () { setOpen(panel.hidden, true); });
  closeBtn.addEventListener("click", function () { setOpen(false, true); });
  freshBtn.addEventListener("click", function () {
    if (running) { var r = running; running = null; r.abort(); busy(false); mood("idle"); }
    chat.turns = []; save(); draw(); input.focus();
  });
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); setOpen(false, true); } });
  input.addEventListener("input", function () { grow(); if (!running) { mood("listen", 1400); } });
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); if (running) { running.abort(); } else { ask(input.value); } });
  /* on a phone the keyboard shrinks what can be seen: the panel follows it */
  var vv = window.visualViewport;
  if (vv) {
    var fit = function () {
      panel.style.setProperty("--zn-h", vv.height + "px"); panel.style.setProperty("--zn-top", vv.offsetTop + "px");
    };
    vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); fit();
  }

  /* the question box on the home page: its picture comes alive, and its questions open the chat */
  var hero = document.querySelector(".ask-face");
  if (hero && Z) { hero.textContent = ""; Z.mount(hero); }
  var hold = document.getElementById("ask-znad");
  if (hold) {
    hold.addEventListener("input", function () { if (!running) { mood("listen", 1400); } });
    var put = function (q) { setOpen(true, true); ask(q || ""); };
    hold.addEventListener("znad-ask", function (e) { put(e.detail); });
    if (hold.hasAttribute("data-asked")) { put(hold.getAttribute("data-asked")); hold.removeAttribute("data-asked"); }
  }

  /* a question left without an answer (the page changed while it was coming) can be asked again */
  var left = chat.turns.length && chat.turns[chat.turns.length - 1].role === "user";
  draw();
  if (left) { notice(T.stopped, false, true); }
  if (chat.open && !small.matches) { setOpen(true, false); } else { chat.open = false; }
})();
