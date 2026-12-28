/* Global Quran for LG TV: the screens (Home, Surahs, Listen, Settings, sign-in), the remote (d-pad focus) and the theme. */
(function () {
  "use strict";
  var GQ = window.GQ, S = GQ.Store, A = GQ.Account, P = GQ.Player, pad3 = GQ.pad3;
  function $(id) { return document.getElementById(id); }
  var tv = $("tv"), rail = $("rail"), page = $("page"), listenEl = $("listen"), modal = $("modal"), doneEl = $("done"), toastEl = $("toast"), PR = GQ.Progress;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined && html !== null) e.innerHTML = html; return e; }
  function foc(e, act, onfocus) { e.className += " f"; e.__act = act; e.__focus = onfocus; return e; }
  function qa(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }

  var IC = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    play: '<svg viewBox="0 0 24 24" style="fill:currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" style="fill:currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24" style="fill:currentColor"><path d="M17 5v14L7 12z"/><rect x="5" y="5" width="2.4" height="14"/></svg>',
    next: '<svg viewBox="0 0 24 24" style="fill:currentColor"><path d="M7 5v14l10-7z"/><rect x="16.6" y="5" width="2.4" height="14"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>'
  };

  // ---------- scale the 1920 x 1080 canvas to the screen
  function fit() {
    var w = window.innerWidth || 1920, h = window.innerHeight || 1080, k = Math.min(w / 1920, h / 1080);
    tv.style.transform = "translate(" + Math.round((w - 1920 * k) / 2) + "px," + Math.round((h - 1080 * k) / 2) + "px) scale(" + k + ")";
    scale = k;
  }
  var scale = 1;
  window.addEventListener("resize", fit); fit();

  // ---------- theme
  function applyTheme() {
    var night = S.nightNow();
    tv.className = "tv " + (night ? "night" : "day") + (S.screen === "listen" ? " in-listen" : "");
  }
  setInterval(function () { if (S.theme === "auto") { applyTheme(); if (S.screen === "listen") renderVerse(); } }, 60000);

  // ---------- focus
  var focusEl = null;
  function visible(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function scope() { return modal.classList.contains("on") ? [modal] : S.done ? [doneEl] : S.screen === "listen" ? [$("lbar")] : [rail, page]; }
  function cands() { var out = []; scope().forEach(function (r) { qa(r, ".f").forEach(function (e) { if (visible(e)) out.push(e); }); }); return out; }
  function ensureVisible(e) {
    var box = e.parentNode; while (box && box !== document.body && !(box.className && /\bsc\b/.test(box.className))) box = box.parentNode;
    if (!box || box === document.body) return;
    var r = e.getBoundingClientRect(), b = box.getBoundingClientRect(), m = 90 * scale;
    if (r.top < b.top + m) box.scrollTop -= (b.top + m - r.top) / scale;
    else if (r.bottom > b.bottom - m) box.scrollTop += (r.bottom - (b.bottom - m)) / scale;
  }
  function setFocus(e, noScroll) {
    if (!e) return;
    if (focusEl && focusEl !== e) focusEl.className = focusEl.className.replace(/\s*\bfocus\b/g, "");
    focusEl = e; if (!/\bfocus\b/.test(e.className)) e.className += " focus";
    if (!noScroll) ensureVisible(e);
    if (e.__focus) e.__focus(e);
  }
  function focusFirst() { var c = cands(); var first = null; for (var i = 0; i < c.length; i++) if (/\bfirst\b/.test(c[i].className)) { first = c[i]; break; } setFocus(first || (S.screen === "listen" ? $("lplay") : null) || c.filter(function (x) { return page.contains(x) || modal.contains(x); })[0] || c[0]); }
  function move(dir) {
    var cur = focusEl; if (!cur || !document.body.contains(cur) || !visible(cur)) { focusFirst(); return; }
    var all = cands();
    if (dir === "right" && rail.contains(cur)) { var pf = all.filter(function (x) { return page.contains(x); }); var fi = pf.filter(function (x) { return /\bfirst\b/.test(x.className); })[0] || pf[0]; if (fi) setFocus(fi); return; }
    // the rail is a column of its own: up and down stay in it (or in the page), and left from the page lands on the rail's current item
    var inRail = rail.contains(cur);
    if (dir === "up" || dir === "down") all = all.filter(function (x) { return rail.contains(x) === inRail; });
    // Surahs: Right from the end of a row goes to the panel's main button, and Left from the panel back to its surah (the nearest thing would be a filter)
    if (S.screen === "surahs" && !inRail && !modal.classList.contains("on")) {
      var side = $("spanel"), rc = cur.getBoundingClientRect(), beside = all.some(function (x) { var q1 = x.getBoundingClientRect(); return x !== cur && x.parentNode === cur.parentNode && Math.abs(q1.top - rc.top) < 5 && (dir === "right" ? q1.left > rc.left : q1.left < rc.left); });
      if (!beside && dir === "right" && /\bcard\b/.test(cur.className) && focusKey("p-main")) return;
      if (!beside && dir === "left" && side && side.contains(cur) && focusKey("s" + panelN)) return;
    }
    if (dir === "left" && !inRail && S.screen !== "listen" && !modal.classList.contains("on")) {
      var strict = false, rr0 = cur.getBoundingClientRect();
      all.forEach(function (x) { if (!rail.contains(x) && x !== cur) { var q0 = x.getBoundingClientRect(); if (q0.right <= rr0.left + 3 && Math.min(rr0.bottom, q0.bottom) - Math.max(rr0.top, q0.top) > 0.3 * Math.min(rr0.height, q0.height)) strict = true; } });
      if (!strict) { var cr = qa(rail, ".f.cur")[0] || qa(rail, ".f")[0]; if (cr) setFocus(cr); return; }
    }
    var r = cur.getBoundingClientRect(), best = null, bs = 1e12, pass;
    for (pass = 0; pass < 2 && !best; pass++) {
      all.forEach(function (c) {
        if (c === cur) return;
        var q = c.getBoundingClientRect(), dx = (q.left + q.width / 2) - (r.left + r.width / 2), dy = (q.top + q.height / 2) - (r.top + r.height / 2), prim, perp;
        if (dir === "right") { if (dx < 3) return; prim = dx; perp = Math.abs(dy); }
        else if (dir === "left") { if (dx > -3) return; prim = -dx; perp = Math.abs(dy); }
        else if (dir === "down") { if (dy < 3) return; prim = dy; perp = Math.abs(dx); }
        else { if (dy > -3) return; prim = -dy; perp = Math.abs(dx); }
        if ((dir === "left" || dir === "right") && pass === 0) { var ov = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (ov < 0.3 * Math.min(r.height, q.height)) return; }
        var s = prim + perp * (dir === "up" || dir === "down" ? 2.5 : 1.2);
        if (s < bs) { bs = s; best = c; }
      });
    }
    if (best) setFocus(best);
  }
  function activate() { if (focusEl && focusEl.__act) focusEl.__act(focusEl); }
  function restoreFocus(idx) { var c = cands(); if (!c.length) return; setFocus(c[Math.max(0, Math.min(c.length - 1, idx))], true); }
  function focusIndex() { var c = cands(); return focusEl ? Math.max(0, c.indexOf(focusEl)) : 0; }

  // ---------- rail
  var NAV = [{ k: "home", ic: IC.home }, { k: "surahs", ic: IC.list }, { k: "settings", ic: IC.gear }];
  function renderRail() {
    rail.innerHTML = '<img src="img/icon.png" alt="">';
    NAV.forEach(function (n) {
      var e = mk("div", "it" + (S.screen === n.k ? " cur" : ""), n.ic); e.setAttribute("aria-label", n.k);
      rail.appendChild(foc(e, function () { navigate(n.k); })); e.__nav = n.k;
    });
  }
  function navigate(k) { S.setScreen(k); }

  // ---------- the ring: dotted while a surah is not started, an arc while it goes, a gold disc when it is finished, and x2 the second time
  function ring(n, size, label, line) {
    var c = size / 2, w = line || size * 0.075, r = c - w / 2 - 0.5, full = PR.full(n), going = PR.going(n), L = 2 * Math.PI * r, k = PR.round(n), b = Math.round(Math.min(size * 0.42, 72)), h;
    function circle(cls, rad, width, more) { return '<circle class="' + cls + '" cx="' + c + '" cy="' + c + '" r="' + rad.toFixed(1) + '" stroke-width="' + width.toFixed(1) + '"' + (more || "") + "></circle>"; }
    if (!full && !going) h = circle("rg", r, Math.min(size * 0.03, 4)) + circle("rg dots", r - Math.min(size * 0.09, 14), Math.min(size * 0.025, 3), ' stroke-dasharray="' + Math.min(size * 0.04, 6).toFixed(1) + " " + Math.min(size * 0.06, 9).toFixed(1) + '"');
    else {
      h = circle("tk", r, w);
      if (full) h += circle("fl", r, w) + circle("disc", r - w * 0.9, 0);
      else if (PR.done(n)) h += circle("rg arc", r, w, ' stroke-dasharray="' + (PR.part(n) * L).toFixed(1) + " " + L.toFixed(1) + '" transform="rotate(-90 ' + c + " " + c + ')"');
    }
    return '<div class="ring' + (full ? " full" : "") + '" aria-hidden="true" style="width:' + size + "px;height:" + size + 'px"><svg style="width:' + size + "px;height:" + size + 'px" viewBox="0 0 ' + size + " " + size + '">' + h + "</svg>" +
      '<div class="lb" style="font-size:' + (size * 0.3).toFixed(1) + 'px">' + label + "</div>" +
      (k > 1 ? '<div class="xn" style="height:' + b + "px;min-width:" + b + "px;line-height:" + b + "px;font-size:" + Math.round(b * 0.62) + "px;border-radius:" + b + "px;padding:0 " + Math.round(b * 0.2) + "px;right:" + -Math.round(b * 0.28) + "px;bottom:" + -Math.round(b * 0.19) + 'px">×' + k + "</div>" : "") + "</div>";
  }
  function verses(n) { return n + (n === 1 ? " verse" : " verses"); }
  function named(e, key, label) { e.__key = key; if (label) { e.setAttribute("role", "button"); e.setAttribute("aria-label", label); } return e; }

  // ---------- Home
  var POPULAR = [1, 36, 55, 67, 18, 2, 112, 114];
  function surahCard(n, onfocus, key) {
    var m = GQ.surah(n), line = PR.line(n), e = mk("div", "card", '<div class="top">' + ring(n, key === "s" ? 52 : 60, n) + '<div class="nm sn">' + arName(n) + '</div></div><div class="en">' + esc(m.en) + '</div><div class="st' + (line ? " on" : "") + '">' + (line || verses(m.c)) + "</div>");
    return foc(named(e, (key || "c") + n, m.en + ", surah " + n + ", " + PR.spoken(n)), function () { S.listen(n); }, onfocus);
  }
  /** The started surahs for Home: the one of the saved place first, then the fullest; made up to eight with the popular ones. */
  function carryOn() {
    var l = [], n; for (n = 1; n <= 114; n++) if (PR.going(n)) l.push(n);
    l.sort(function (a, b) { return (b === S.s) - (a === S.s) || PR.part(b) - PR.part(a) || a - b; });
    POPULAR.forEach(function (x) { if (l.length < 8 && l.indexOf(x) < 0) l.push(x); });
    return l.slice(0, 8);
  }
  function summary(quran) { return PR.finishedCount() + " of 114 finished" + (quran ? " · " + PR.quranPercent() + "% of the Quran" : ""); }
  function renderHome() {
    page.innerHTML = ""; var sc = mk("div", "scroll sc"), inner = mk("div", "inner"); sc.appendChild(inner); page.appendChild(sc);
    var m = S.meta(), started = S.started;
    var hero = mk("div", "hero");
    hero.appendChild(mk("div", "small", started ? "Continue listening" : "Welcome"));
    hero.appendChild(mk("div", "name sn", arName(S.s)));
    hero.appendChild(mk("div", "ref", started ? esc(m.en) + " · " + esc(m.me) + " · verse " + S.a + " of " + m.c : "Listen to the Quran, verse by verse, with its translation"));
    var b1 = foc(named(mk("div", "btn gold first", IC.play + (started ? "Resume " + S.s + ":" + S.a : "Start listening")), "resume"), function () { S.resume(); });
    hero.appendChild(b1);
    if (PR.full(S.s)) hero.appendChild(foc(named(mk("div", "btn", "Start again from verse 1"), "again"), function () { S.startAgain(S.s); }));
    else if (started && S.a > 1) hero.appendChild(foc(named(mk("div", "btn", "Start from verse 1"), "one"), function () { S.listen(S.s, 1); }));
    var going = PR.going(S.s), full = PR.full(S.s), big = mk("div", "hring");
    big.innerHTML = ring(S.s, 330, '<b>' + (full ? "✓" : going ? PR.percent(S.s) + "%" : m.c) + "</b><span>" + (full ? "Finished" : going ? verses(PR.left(S.s)) + " left" : "verses") + "</span>", 17);
    big.setAttribute("role", "img"); big.setAttribute("aria-label", m.en + ", " + PR.spoken(S.s)); hero.appendChild(big);
    inner.appendChild(hero);
    var any = PR.any();
    inner.appendChild(mk("div", "h2", any ? "Carry on with <span>" + summary(true) + "</span>" : "Popular surahs"));
    var row = mk("div", "row"); (any ? carryOn() : POPULAR).forEach(function (n) { row.appendChild(surahCard(n, null, "p")); }); inner.appendChild(row);
    inner.appendChild(mk("div", "h2", "All 114 surahs"));
    var all = mk("div", "row"); for (var n = 1; n <= 114; n++) all.appendChild(surahCard(n)); inner.appendChild(all);
  }

  // ---------- Surahs
  var filter = "all", panelN = 0;
  var CHIPS = [["all", "All"], ["going", "In progress"], ["full", "Finished"], ["M", "Meccan"], ["D", "Medinan"], ["juz", "By juz"]];
  function renderSurahs(keep) {
    page.innerHTML = "";
    var left = mk("div", "scroll sc"); left.style.cssText = "right:auto;width:1160px;padding:60px 20px 80px 80px";
    var inner = mk("div", "inner"); left.appendChild(inner);
    inner.appendChild(mk("div", "h1 with", "Surahs" + (PR.any() ? "<span>" + summary(false) + "</span>" : "")));
    var chips = mk("div", "chips");
    CHIPS.forEach(function (c) {
      var e = mk("div", "chip" + (filter === c[0] ? " on" : ""), c[1]); chips.appendChild(foc(named(e, "chip-" + c[0]), function () { filter = c[0]; renderSurahs(); focusKey("chip-" + c[0]); }));
    });
    inner.appendChild(chips);
    var right = mk("div", ""); right.style.cssText = "position:absolute;left:1180px;top:60px;width:590px"; right.id = "spanel";
    var list = GQ.surahs.filter(function (s) { return filter === "all" || filter === "juz" || (filter === "going" ? PR.going(s.n) : filter === "full" ? PR.full(s.n) : s.t === filter); });
    if (filter === "juz") list = list.slice().sort(function (a, b) { return a.j - b.j || a.n - b.n; });
    var grid = mk("div", "row sgrid"), curJ = 0;
    list.forEach(function (s, i) {
      if (filter === "juz" && s.j !== curJ) { curJ = s.j; if (grid.childNodes.length) { inner.appendChild(grid); grid = mk("div", "row sgrid"); } inner.appendChild(mk("div", "lang", "Juz " + s.j)); }
      var c = surahCard(s.n, function () { panel(s.n); }, "s"); if (i === 0) c.className += " first"; grid.appendChild(c);
    });
    inner.appendChild(grid);
    if (!list.length) inner.appendChild(mk("div", "note", filter === "going" ? "No surah is in progress. Listen to a verse to its end and its surah appears here." : "No surah is finished yet. Every verse you listen to fills its ring."));
    page.appendChild(left); page.appendChild(right);
    panel(keep || (list.length ? list[0].n : S.s));
  }
  /** Focus by name, so a page can be drawn again under the remote. */
  function focusKey(k, noScroll) { var c = cands(); for (var i = 0; i < c.length; i++) if (k && c[i].__key === k) { setFocus(c[i], noScroll); return true; } return false; }
  /** Home or Surahs drawn again where it is: the progress or the place changed while it is open. */
  function redraw() {
    if (S.screen !== "home" && S.screen !== "surahs") return;
    var sc = qa(page, ".sc")[0], top = sc ? sc.scrollTop : 0, k = focusEl && focusEl.__key, inRail = focusEl && rail.contains(focusEl), n = panelN;
    if (S.screen === "home") renderHome(); else renderSurahs(n);
    sc = qa(page, ".sc")[0]; if (sc) sc.scrollTop = top;
    if (modal.classList.contains("on") || inRail) return;
    if (!focusKey(k, true) && !focusKey("s" + n, true) && !focusKey("p-main", true)) focusFirst();
  }
  function panel(n) {
    var host = $("spanel"); if (!host) return; var m = GQ.surah(n), full = PR.full(n), going = PR.going(n), from = S.place(n); panelN = n;
    host.innerHTML = "";
    var p = mk("div", "panel");
    p.appendChild(mk("div", "big", ring(n, 270, '<div class="sn">' + arName(n) + "</div>")));
    p.appendChild(mk("div", "en", esc(m.en))); p.appendChild(mk("div", full || going ? "me on" : "me", full || going ? PR.status(n) : esc(m.me)));
    function fact(v, l) { return '<div class="fact"><b>' + v + "</b><span>" + l + "</span></div>"; }
    p.appendChild(mk("div", "facts", fact(m.c, "Verses") + (full || going ? fact(PR.done(n), "Done") + fact(m.j, "Juz") : fact(m.j, "Juz") + fact(m.t === "D" ? "Medinan" : "Meccan", "Place"))));
    function btn(t, key, act, gold, to) { (to || p).appendChild(foc(named(mk("div", "btn" + (gold ? " gold" : ""), t), key), act)); }
    if (full) {
      btn(IC.play + "Start again from verse 1", "p-main", function () { S.startAgain(n); }, true);
      btn("Just open it", "p-open", function () { S.listen(n); });
    } else {
      btn(IC.play + (from > 1 || going ? "Continue from verse " + from : "Listen from verse 1"), "p-main", function () { S.listen(n, from); }, true);
      if (from > 1) btn("Listen from verse 1", "p-one", function () { S.listen(n, 1); });
    }
    btn("Choose a verse", "p-pick", function () { openPicker(n); });
    var two = mk("div", "two"); p.appendChild(two);
    if (!full) btn("Mark as finished", "p-mark", function () { PR.markAll(n); S.say(m.en + " is marked as finished"); }, false, two);
    if (full || going) btn("Reset this surah", "p-reset", function () { askReset(n); }, false, two);
    host.appendChild(p);
  }
  function askReset(n) {
    var m = GQ.surah(n); modalReturn = focusEl; modal.innerHTML = ""; modal.className = "modal on";
    var box = mk("div", "mbox ask"); box.appendChild(mk("div", "h1", "Reset " + esc(m.en) + "?"));
    box.appendChild(mk("div", "note", "Its ring starts from empty" + (A.signedIn ? ", here and on your other devices" : "") + ". This cannot be undone."));
    var r = mk("div", "row"); box.appendChild(r); modal.appendChild(box);
    var no = foc(mk("div", "btn", "Keep it"), closeModal); r.appendChild(no);
    r.appendChild(foc(mk("div", "btn", "Reset this surah"), function () { closeModal(); PR.reset(n); S.say(m.en + " was reset"); }));
    setFocus(no);
  }

  // ---------- verse picker (modal)
  var modalReturn = null;
  function openPicker(n) {
    var m = GQ.surah(n); modalReturn = focusEl; modal.innerHTML = ""; modal.className = "modal on";
    var box = mk("div", "mbox"); box.appendChild(mk("div", "h1", "Choose a verse · " + esc(m.en)));
    var g = mk("div", "vgrid sc"), row = mk("div", "row");
    for (var v = 1; v <= m.c; v++) (function (v) { var e = mk("div", "vnum" + (n === S.s && v === S.a ? " cur" : ""), String(v)); row.appendChild(foc(e, function () { closeModal(); S.listen(n, v); })); })(v);
    g.appendChild(row); box.appendChild(g); modal.appendChild(box);
    var want = qa(modal, ".vnum")[(n === S.s ? S.a : 1) - 1]; setFocus(want || qa(modal, ".f")[0]);
    g.scrollTop = Math.max(0, (want ? want.offsetTop : 0) - 200);
  }
  function closeModal() { modal.className = "modal"; modal.innerHTML = ""; if (modalReturn && document.body.contains(modalReturn)) setFocus(modalReturn, true); else focusFirst(); modalReturn = null; }

  // ---------- Settings
  var cats = ["Arabic text", "Translation", "Reciter", "Translation voice", "Look", "Account"], cat = 0, confirmDelete = false;
  function onOff(v) { return v ? "On" : "Off"; }
  var BGN = { "2": "Ripples", "3": "Night sky", "4": "Aurora" }, THN = { night: "Night", day: "Day", auto: "Match the TV" };
  function cycle(list, cur) { return list[(list.indexOf(cur) + 1) % list.length]; }

  function renderSettings(keepIdx) {
    page.innerHTML = "";
    var c = mk("div", "cats"); c.style.cssText = "position:absolute;left:80px;top:60px";
    c.appendChild(mk("div", "h1", "Settings")); c.lastChild.style.marginBottom = "30px";
    cats.forEach(function (t, i) { var e = mk("div", "cat" + (i === cat ? " on" : ""), esc(t)); c.appendChild(foc(e, function () { focusOpts(); }, function () { if (cat !== i) { cat = i; confirmDelete = false; renderOpts(); markCats(); } })); });
    page.appendChild(c);
    var o = mk("div", "opts sc"); o.id = "opts"; o.style.cssText = "position:absolute;left:640px;right:0;top:0;bottom:0;overflow:hidden;padding:60px 80px 80px 0"; page.appendChild(o);
    renderOpts();
  }
  function markCats() { qa(page, ".cat").forEach(function (e, i) { e.className = e.className.replace(/\s*\bon\b/, "") + (i === cat ? " on" : ""); }); }
  function focusOpts() { var f = qa($("opts"), ".f")[0]; if (f) setFocus(f); }
  function row(t, v, act, o) {
    o = o || {}; var e = mk("div", "opt" + (o.danger ? " danger" : ""), (o.mark !== undefined ? '<div class="mark">' + (o.mark ? "✓" : "") + "</div>" : "") + '<div class="t">' + esc(t) + (o.sub ? "<small>" + esc(o.sub) + "</small>" : "") + "</div>" + (v ? '<div class="v">' + esc(v) + "</div>" : ""));
    return foc(e, act);
  }
  function keepRender(fn) { var i = focusIndex(), top = $("opts") ? $("opts").scrollTop : 0; fn(); var o = $("opts"); if (o) o.scrollTop = top; restoreFocus(i); }
  function renderOpts() {
    var o = $("opts"); if (!o) return; o.innerHTML = ""; var inner = mk("div", "inner"); o.appendChild(inner);
    function add(e) { inner.appendChild(e); }
    function head(t) { add(mk("div", "lang", esc(t))); }
    function note(t) { add(mk("div", "note", esc(t))); }
    var rerender = function () { keepRender(renderOpts); };
    if (cat === 0) {
      add(row("Arabic font", S.font === "mushaf" ? "Madani Mushaf" : "Amiri Quran", function () { S.pickFont(S.font === "mushaf" ? "amiri" : "mushaf"); rerender(); }, { sub: "The Madani Mushaf is the printed page's own lettering" }));
      add(row("Transliteration", onOff(S.translit), function () { S.pickTranslit(!S.translit); rerender(); }));
    } else if (cat === 1) {
      add(row("No translation", "", function () { S.pickTranslation(""); rerender(); }, { mark: !S.tr }));
      if (!S.trs.length) add(mk("div", "loading", S.listsLoaded ? "No translations could be loaded." : "Loading translations…"));
      var lang = null; S.trs.forEach(function (t) { if (t.lang !== lang) { lang = t.lang; head(lang || "other"); } add(row(t.name, "", function () { S.pickTranslation(t.id); rerender(); }, { mark: S.tr === t.id })); });
    } else if (cat === 2) {
      note("One voice always stays on: with the reciter Off, the translation voice is heard on its own.");
      add(row("Off", "", function () { S.pickReciter(""); rerender(); }, { mark: !S.reciter }));
      if (!S.recs.length) add(mk("div", "loading", S.listsLoaded ? "No reciters could be loaded." : "Loading reciters…"));
      S.recs.forEach(function (r) { add(row(r.name, "", function () { S.pickReciter(r.id); rerender(); }, { mark: S.reciter === r.id })); });
    } else if (cat === 3) {
      add(row("Off", "", function () { S.pickTrRec(""); rerender(); }, { mark: !S.trRec }));
      add(row("Auto", "", function () { S.pickTrRec("auto"); rerender(); }, { mark: S.trRec === "auto", sub: S.trRec === "auto" ? S.recName("auto") : "The voice that matches the translation's language" }));
      var l2 = null; S.trRecs.forEach(function (r) { if (r.lang !== l2) { l2 = r.lang; head(l2 || "other"); } add(row(r.name, "", function () { S.pickTrRec(r.id); rerender(); }, { mark: S.trRec === r.id })); });
    } else if (cat === 4) {
      add(row("Theme", THN[S.theme], function () { S.pickTheme(cycle(["night", "day", "auto"], S.theme)); applyTheme(); rerender(); }));
      add(row("Listen background", BGN[S.bg], function () { S.pickBackground(cycle(["2", "3", "4"], S.bg)); rerender(); }));
    } else {
      renderAccount(inner, add, head, note);
    }
  }
  function renderAccount(inner, add, head, note) {
    var f = A.flow;
    if (A.signedIn) {
      note("Signed in" + (A.email ? " as " + A.email : "") + ". Your settings, your place and your progress follow you to your other devices.");
      add(row("Sign out", "", function () { A.signOut(); S.say("Signed out"); }));
      if (!confirmDelete) add(row("Delete account", "", function () { confirmDelete = true; keepRender(renderOpts); }, { danger: true, sub: "Removes your account, place, progress and synced settings from our servers" }));
      else {
        note("This removes your account and everything saved with it. It cannot be undone.");
        add(row("Yes, delete my account", "", function () { A.deleteAccount().then(function (ok) { confirmDelete = false; S.say(ok ? "Account deleted" : "Could not delete the account"); renderOpts(); }); }, { danger: true }));
        add(row("Keep my account", "", function () { confirmDelete = false; keepRender(renderOpts); }));
      }
      return;
    }
    if (f.k === "waiting") {
      add(mk("div", "steps", "On a phone or computer where you are signed in, open <b>" + esc(f.uri) + "</b> and type:"));
      add(mk("div", "code", esc(f.code)));
      add(row("Cancel", "", function () { A.cancelSignIn(); }));
      return;
    }
    note("Signing in is optional: everything works without it. Sign in to keep your settings, your place and your progress through each surah in step with your other devices.");
    if (f.k === "starting") add(mk("div", "loading", "Getting a code…"));
    else {
      if (f.k === "expired") note("That code ran out. Try again.");
      if (f.k === "failed") note("Could not reach the sign-in service. Check the connection and try again.");
      if (f.k === "unavailable") note("Sign-in is not available yet for this TV.");
      add(row("Sign in with a code", "", function () { A.startSignIn(); }));
    }
  }

  // ---------- Listen
  var barTimer = 0, barHidden = false;
  function buildListen() {
    listenEl.innerHTML = '<div class="lstage" id="lstage"></div><div class="lbar" id="lbar"><div class="prog"><i id="lprog"></i></div><div class="ctl" id="lctl"></div></div>';
    var ctl = $("lctl");
    function btn(id, ic, cls, act, label) { var e = mk("div", "cbtn" + (cls ? " " + cls : ""), ic); e.id = id; e.setAttribute("aria-label", label); ctl.appendChild(foc(e, act)); }
    btn("lback", IC.back, "", function () { S.closeListen(); }, "Back to Home");
    btn("lprev", IC.prev, "", function () { S.step(-1); }, "Previous verse");
    btn("lplay", IC.play, "big", function () { S.toggle(); }, "Play or pause");
    btn("lnext", IC.next, "", function () { S.step(1); }, "Next verse");
  }
  function showBar() { var b = $("lbar"); barHidden = false; b.className = "lbar"; clearTimeout(barTimer); barTimer = setTimeout(function () { if (S.screen === "listen" && !modal.classList.contains("on")) { barHidden = true; b.className = "lbar hide"; } }, 5000); }
  /** The Arabic and the translation share one box under the surah name. Whatever the verse's length, the Arabic is shrunk (then the translation) until both fit, so the translation never sits on the Arabic and nothing is cut off. */
  /** The Arabic matters most: the translation gives way first (down to minTr), then the Arabic (down to minAr). */
  function fitLoop(body, ar, tr, limit, minAr, minTr) {
    var fs = parseFloat(ar && ar.style.fontSize) || 0, tf = tr ? (parseFloat(tr.style.fontSize) || 40) : 0, guard = 0;
    while (body.offsetHeight > limit && guard++ < 120) {
      if (tr && tf > minTr) { tf -= 1; tr.style.fontSize = tf + "px"; }
      else if (ar && fs > minAr) { fs = Math.max(minAr, Math.round(fs * 0.97)); ar.style.fontSize = fs + "px"; }
      else break;
    }
    return body.offsetHeight <= limit;
  }
  /** webOS (Chromium 53) fails to paint a very wide or very large Mushaf word (parts go missing or repeat lower down), so no word may be wider than ~215 px. */
  function limitWords(ar) {
    if (!ar) return; var q = ar.querySelectorAll(".qw"), fs = parseFloat(ar.style.fontSize) || 0, g = 0;
    function widest() { var m = 0; for (var i = 0; i < q.length; i++) { var w = q[i].getBoundingClientRect().width; if (w > m) m = w; } return m; }
    while (q.length && fs > 30 && widest() > 215 && g++ < 30) { fs = Math.round(fs * 0.95); ar.style.fontSize = fs + "px"; }
  }
  function fitBody() {
    var st = $("lstage"), body = st && st.querySelector(".lcontent"); if (!body) return;
    var ar = body.querySelector(".arabic"), tr = body.querySelector(".tr");
    // start again from the verse's own sizes (this runs again when a font arrives)
    st.className = st.className.replace(/\s*\btight\b/g, "");
    if (ar) ar.style.fontSize = ar.getAttribute("data-fs") + "px"; if (tr) tr.style.fontSize = "";
    limitWords(ar);
    if (fitLoop(body, ar, tr, 720, 40, 30)) return;
    // the longest verses (2:282): a smaller heading, tighter lines and a taller box
    st.className += " tight";
    if (ar) ar.style.fontSize = ar.getAttribute("data-fs") + "px"; if (tr) tr.style.fontSize = "";
    limitWords(ar);
    fitLoop(body, ar, tr, 820, 34, 25);
  }
  /** The surah's Arabic name (the calligraphy ligature font draws nothing on the TV's old Chromium, so plain Amiri text is used). */
  function arName(n) { var m = GQ.surah(n); return esc(((m && m.ar) || "").replace(/^\S+\s+/, "")); }
  function renderVerse() {
    var st = $("lstage"); if (!st) return; var c = S.content;
    st.className = "lstage" + (S.shown ? "" : " fade");
    if (!c || S.verseFailed) { st.innerHTML = '<div class="verseless">' + (S.verseFailed ? "Couldn't load this verse. Check the connection." : "Loading…") + "</div>"; return; }
    var h = '<div class="head"><div class="name sn">' + arName(c.surah) + '</div><div class="cite">' + esc(c.surahName) + " · " + c.surah + ":" + c.ayah + "</div></div>", ar = c.arab, w = "";
    h += '<div class="lbody"><div class="lcontent">';
    if (ar.mode === "qcf") {
      ar.words.forEach(function (x, k) { w += (k ? (x.end ? "\u00a0" : " ") : "") + '<span class="qw" style="font-family:\'' + x.family + "',serif\">" + esc(x.g) + "</span>"; });
      h += '<div class="arabic qcf" data-fs="' + c.fs + '" style="font-size:' + c.fs + 'px">' + w + "</div>";
    } else h += '<div class="arabic plain" data-fs="' + c.fs + '" style="font-size:' + c.fs + 'px">' + esc(ar.text) + "</div>";
    if (c.translit) h += '<div class="tl">' + esc(c.translit) + "</div>";
    if (c.translation) h += '<div class="tr" style="' + (c.rtl ? "direction:rtl" : "") + '">' + esc(c.translation) + "</div>" + (c.translator ? '<div class="by">' + esc(c.translator) + "</div>" : "");
    h += "</div></div>";
    st.innerHTML = h;
    // fit now, and again once every font has arrived (a late font changes the line heights)
    fitBody();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBody);
    setTimeout(fitBody, 400);
  }
  setInterval(function () { if (S.screen === "listen") { var p = $("lprog"); if (p) p.style.width = (P.progress * 100).toFixed(1) + "%"; } }, 100);
  // ---------- a surah was finished
  function renderDone() {
    var d = S.done; doneEl.className = "done" + (d ? " on" : ""); doneEl.innerHTML = "";
    if (!d) { if (S.screen === "listen" && !modal.classList.contains("on")) { showBar(); setFocus($("lplay"), true); } return; }
    var m = GQ.surah(d.n), h = '<svg class="waves" viewBox="0 0 1920 1080"><circle cx="960" cy="480" r="330" opacity=".3"/><circle cx="960" cy="480" r="430" opacity=".22"/><circle cx="960" cy="480" r="540" opacity=".15"/><circle cx="960" cy="480" r="660" opacity=".1"/></svg>';
    h += '<div class="mid">' + ring(d.n, 250, d.n, 18.8) + '<div class="name sn">' + arName(d.n) + '</div><div class="t">' + esc(m.en) + ' finished</div><div class="u">All ' + verses(m.c) + " · " + PR.finishedCount() + " of 114 surahs · " + PR.quranPercent() + "% of the Quran</div></div>";
    doneEl.innerHTML = h;
    var bar = mk("div", "next"), x = d.next ? GQ.surah(d.next) : null;
    bar.innerHTML = x ? ring(d.next, 76, d.next) + '<div class="w"><small>Starts by itself</small><b>' + esc(x.en) + " · " + verses(x.c) + "</b></div>" : '<div class="w"><b>That was the last surah</b></div>';
    if (x) bar.appendChild(foc(named(mk("div", "btn gold", "Play now"), "d-play"), function () { S.doneNext(); }));
    bar.appendChild(foc(named(mk("div", "btn", x ? "Stop here" : "Home"), "d-stop"), function () { S.closeListen(); }));
    doneEl.appendChild(bar);
    setFocus(qa(doneEl, ".f")[0], true);
  }
  function updatePlay() { var b = $("lplay"); if (b) b.innerHTML = P.playing ? IC.pause : IC.play; }

  // ---------- screens
  var lastScreen = null;
  function renderScreen() {
    var sc = S.screen; applyTheme();
    if (sc === "listen") { GQ.stage.start(); showBar(); renderVerse(); updatePlay(); setFocus($("lplay"), true); lastScreen = sc; return; }
    GQ.stage.stop(); clearTimeout(barTimer);
    renderRail();
    if (sc === "home") renderHome(); else if (sc === "surahs") renderSurahs(); else renderSettings();
    if (sc !== "settings") PR.check();   // what the other devices did
    // focus the first thing on the page (coming back from Listen, the place that was left)
    var pf = qa(page, ".f.first")[0] || qa(page, ".f")[0]; setFocus(pf, true);
    lastScreen = sc;
  }

  GQ.on(function (kind) {
    if (kind === "screen") renderScreen();
    else if (kind === "theme") { applyTheme(); if (S.screen === "listen") renderVerse(); }
    else if (kind === "verse") { if (S.screen === "listen") renderVerse(); }
    else if (kind === "play") updatePlay();
    else if (kind === "progress" || kind === "place") redraw();
    else if (kind === "done") renderDone();
    else if (kind === "settings") { if (S.screen === "settings" && $("opts")) { /* each row re-renders itself */ } }
    else if (kind === "lists" || kind === "account") { if (S.screen === "settings" && $("opts") && !modal.classList.contains("on")) keepRender(renderOpts); }
    else if (kind === "toast") { toastEl.textContent = S.toast || ""; toastEl.className = "toast" + (S.toast ? " on" : ""); }
  });

  // ---------- the remote
  var KEY = { 37: "left", 38: "up", 39: "right", 40: "down", 13: "enter" };
  function isBack(k) { return k === 461 || k === 8 || k === 27 || k === 10009; }
  document.addEventListener("keydown", function (e) {
    var k = e.keyCode, dir = KEY[k];
    // the media keys
    if (S.done) {
      if (k === 413 || isBack(k)) { S.closeListen(); e.preventDefault(); return; }
      if (k === 415 || k === 179 || k === 85 || k === 417 || k === 228) { S.doneNext(); e.preventDefault(); return; }
    }
    if (k === 415 || k === 19 || k === 179 || k === 85) { S.toggle(); if (S.screen === "listen") showBar(); e.preventDefault(); return; }
    if (k === 413) { S.pause(); e.preventDefault(); return; }
    if (k === 417 || k === 228) { S.step(1); e.preventDefault(); return; }
    if (k === 412 || k === 227) { S.step(-1); e.preventDefault(); return; }
    if (isBack(k)) {
      e.preventDefault();
      if (modal.classList.contains("on")) { closeModal(); return; }
      if (S.screen === "listen") {
        // Back hides the player first; Back again (player already hidden) leaves Listen
        if (!barHidden) { clearTimeout(barTimer); barHidden = true; $("lbar").className = "lbar hide"; return; }
        S.closeListen(); return;
      }
      if (S.screen !== "home") { S.setScreen("home"); return; }
      try { if (window.webOS && window.webOS.platformBack) { window.webOS.platformBack(); return; } } catch (x) {}
      window.close(); return;
    }
    if (S.screen === "listen" && !S.done && !modal.classList.contains("on")) {
      if (barHidden && (dir === "left" || dir === "right")) { S.step(dir === "right" ? 1 : -1); e.preventDefault(); return; }
      if (barHidden) { showBar(); e.preventDefault(); return; }
      showBar();
    }
    if (dir === "enter" || k === 32) { activate(); e.preventDefault(); return; }
    if (dir) { move(dir); e.preventDefault(); }
  });

  // the Magic Remote's pointer
  function up(e) { while (e && e !== document.body) { if (e.className && /\bf\b/.test(e.className)) return e; e = e.parentNode; } return null; }
  document.addEventListener("mouseover", function (ev) { var t = up(ev.target); if (t && t !== focusEl && visible(t)) { if (S.screen === "listen") showBar(); setFocus(t, true); } });
  document.addEventListener("click", function (ev) { var t = up(ev.target); if (t) { setFocus(t, true); activate(); } });
  document.addEventListener("mousemove", function () { if (S.screen === "listen") showBar(); });
  document.addEventListener("wheel", function (ev) {
    var sc = null, e = ev.target; while (e && e !== document.body) { if (e.className && /\bsc\b/.test(e.className)) { sc = e; break; } e = e.parentNode; }
    if (sc) sc.scrollTop += ev.deltaY / scale;
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) S.pause(); else { PR.check(); S.refresh(); } });

  // ---------- go
  buildListen();
  S.start();
  renderScreen();
  focusFirst();

  // launch parameters (to open a given verse for a check): ?s=2&a=282&screen=listen&play=1 in a browser, or `ares-launch --params "{'s':2,'a':282}"` on the TV. They are not saved.
  (function () {
    var q = {};
    try { location.search.replace(/^\?/, "").split("&").forEach(function (p) { var kv = p.split("="); if (kv[0]) q[kv[0]] = decodeURIComponent(kv[1] || ""); }); } catch (e) {}
    try { var lp = window.PalmSystem && window.PalmSystem.launchParams; if (lp) { var o = typeof lp === "string" ? JSON.parse(lp) : lp; Object.keys(o).forEach(function (k) { q[k] = String(o[k]); }); } } catch (e) {}
    var n = parseInt(q.s, 10), v = parseInt(q.a, 10);
    if (n >= 1 && n <= 114) {
      var go = function () { if (q.screen === "listen" || q.play) { S.listen(n, v || 1); if (q.play !== "1") S.pause(); } };
      setTimeout(go, 300);
    }
  })();
})();
