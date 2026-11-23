/* Global Quran for LG TV: config, API, mushaf fonts, player, account and the store (all state and logic). No build step; ES2015 without async/await so it runs on webOS 4 (Chromium 53) and up. */
(function () {
  "use strict";
  var GQ = window.GQ = {};

  /** Where this app talks to. APP_ID is the device name for sign-in; LIST_APP is the app version the admin hides translations and reciters per (one "TV" entry shared by every TV app); API_KEY identifies this front end in the usage pages (an identification key, not a secret). */
  var C = GQ.cfg = {
    API: "https://api.globalquran.com", AUTH: "https://api-login.globalquran.com", AUDIO: "https://audio.globalquran.com", CDN: "https://cdn.globalquran.com",
    APP_ID: "lgtv", LIST_APP: "tv", API_KEY: "gq_lgtv_9c535e7a6c1fdb817080647d2cf0f0d4"
  };
  var RTL = { ar: 1, fa: 1, ur: 1, he: 1, ps: 1, sd: 1, ug: 1, dv: 1, ku: 1 };

  // ---------- small helpers
  var ls = {
    get: function (k, d) { try { var v = localStorage.getItem("gq." + k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("gq." + k, String(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem("gq." + k); } catch (e) {} }
  };
  GQ.ls = ls;
  function pad3(n) { return ("00" + n).slice(-3); }
  GQ.pad3 = pad3;
  function req(url, o) {
    o = o || {}; var h = o.headers || {};
    if (url.indexOf(C.API + "/") === 0) h["X-API-Key"] = C.API_KEY;
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 30000) : 0;
    return fetch(url, { method: o.method || "GET", headers: h, body: o.body, signal: ctl ? ctl.signal : undefined }).then(function (r) { if (timer) clearTimeout(timer); return r; }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }
  function getJSON(url) { return req(url).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }); }

  // ---------- events
  var subs = [];
  GQ.on = function (fn) { subs.push(fn); };
  function emit(kind) { for (var i = 0; i < subs.length; i++) { try { subs[i](kind); } catch (e) { if (window.console) console.error(e); } } }
  GQ.emit = emit;

  // ---------- surahs
  var SURAHS = (window.GQ_SURAHS && window.GQ_SURAHS.surahs) || [];
  GQ.surah = function (n) { return SURAHS[Math.max(1, Math.min(114, n)) - 1] || { n: n, ar: "", en: "Surah " + n, me: "", c: 286, g: 1, t: "M", j: 1, p: 1 }; };
  GQ.surahs = SURAHS;

  // ---------- API
  var mem = { qcf: {}, text: {} };
  var Api = GQ.Api = {
    qcf: function (n) {
      if (mem.qcf[n]) return Promise.resolve(mem.qcf[n]);
      return getJSON(C.CDN + "/quran_data/qcf/" + n + ".json").then(function (a) {
        var v = a.map(function (w) { return w.map(function (x) { return { g: x[0] || "", u: x[1] || "", tl: x[3] || "", page: x[4] | 0, end: !!x[5] }; }); });
        mem.qcf[n] = v; return v;
      });
    },
    /** Verse text by edition id: {id: [verse, ...]} */
    surahText: function (n, ids) {
      var out = {}, missing = [];
      ids.forEach(function (id) { var m = mem.text[n + "|" + id]; if (m) out[id] = m; else missing.push(id); });
      if (!missing.length) return Promise.resolve(out);
      return getJSON(C.API + "/v1/surah/" + n + "/" + missing.map(encodeURIComponent).join("%7C")).then(function (j) {
        var q = j.quran || {};
        missing.forEach(function (id) {
          var e = q[id], list = [];
          if (e) list = Object.keys(e).map(function (k) { return e[k]; }).sort(function (x, y) { return x.ayah - y.ayah; }).map(function (v) { return v.verse; });
          mem.text[n + "|" + id] = list; out[id] = list;
        });
        return out;
      });
    },
    translations: function () {
      return getJSON(C.API + "/v2/list/translation?app=" + C.LIST_APP).then(function (j) {
        var l = j.list || {};
        return Object.keys(l).map(function (id) { var e = l[id]; return { id: id, type: e.type, format: e.format, lang: e.language_code || "", name: e.name || e.english_name || id }; })
          .filter(function (e) { return e.type === "translation" && e.format === "text"; })
          .sort(function (a, b) { return a.lang < b.lang ? -1 : a.lang > b.lang ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : 0; });
      });
    },
    reciters: function () {
      return getJSON(C.API + "/v2/list/recitor?app=" + C.LIST_APP).then(function (j) {
        var l = j.list || {}, rank = ["mp3-128", "mp3-192", "mp3-64", "mp3-48", "mp3-40", "mp3-32"], out = [];
        Object.keys(l).forEach(function (id) {
          var e = l[id], media = e.media; if (!media) return;
          var k = null;
          for (var i = 0; i < rank.length; i++) { var m = media[rank[i]]; if (m && m.status !== "inactive" && m.status !== "disabled") { k = rank[i]; break; } }
          if (!k) return;
          out.push({ id: id, lang: e.language_code || "", name: e.english_name || e.name || id, kbs: k.slice(4) });
        });
        return out;
      });
    }
  };

  // ---------- mushaf fonts: one glyph per word in its page's font. v4 = colour (COLRv0, tajweed baked in), v2 = plain.
  var fontP = {}, colourP = null;
  var Fonts = GQ.Fonts = {
    family: function (page, colour) { return (colour ? "QCF4_p" : "QCF2_p") + page; },
    ensure: function (page, colour) {
      var k = (colour ? "v4-p" : "v2-p") + page;
      if (fontP[k]) return fontP[k];
      fontP[k] = new Promise(function (ok) {
        if (typeof FontFace !== "function") { ok(false); return; }
        var f = new FontFace(Fonts.family(page, colour), "url(" + C.CDN + "/fonts/qcf/" + k + ".woff2) format('woff2')");
        f.load().then(function () { document.fonts.add(f); ok(true); }, function () { delete fontP[k]; ok(false); });
      });
      return fontP[k];
    },
    /** Does this TV's browser draw colour (COLR) fonts? Older webOS engines draw them in one colour; then the app uses Amiri Quran with the tajweed colours instead. Tested once with a real glyph. */
    colourOk: function () {
      if (colourP) return colourP;
      colourP = Promise.all([Api.qcf(1), Fonts.ensure(1, true)]).then(function (r) {
        if (!r[1]) return false;
        var words = r[0][0] || [], cv = document.createElement("canvas"); cv.width = 160; cv.height = 160;
        var cx = cv.getContext("2d"); if (!cx) return false;
        for (var i = 0; i < words.length; i++) {
          cx.clearRect(0, 0, 160, 160); cx.font = "110px " + Fonts.family(1, true); cx.fillStyle = "#000"; cx.textBaseline = "middle"; cx.fillText(words[i].g, 8, 80);
          var d = cx.getImageData(0, 0, 160, 160).data;
          for (var p = 0; p < d.length; p += 4) { if (d[p + 3] > 200 && (Math.abs(d[p] - d[p + 1]) > 50 || Math.abs(d[p + 1] - d[p + 2]) > 50)) return true; }
        }
        return false;
      }).catch(function () { return false; });
      return colourP;
    }
  };

  /** The API's tajweed markup, "[h:1[ٱ]", as coloured runs, one list per word. */
  function tajweedWords(markup, colour) {
    var runs = [], cur = "", rule = null, stack = [], i = 0;
    function flush() { if (cur) { runs.push({ t: cur, r: colour ? rule : null }); cur = ""; } }
    while (i < markup.length) {
      var ch = markup.charAt(i);
      if (ch === "[" && i + 1 < markup.length && /[a-z]/.test(markup.charAt(i + 1))) {
        var j = i + 2;
        if (j < markup.length && markup.charAt(j) === ":") { j++; while (j < markup.length && /[0-9]/.test(markup.charAt(j))) j++; }
        if (j < markup.length && markup.charAt(j) === "[") { flush(); stack.push(markup.charAt(i + 1)); rule = markup.charAt(i + 1); i = j + 1; continue; }
      }
      if (ch === "]") { flush(); stack.pop(); rule = stack.length ? stack[stack.length - 1] : null; i++; continue; }
      if (ch === "[") { i++; continue; }
      cur += ch; i++;
    }
    flush();
    var KEY = { h: "h", s: "h", l: "h", n: "n", p: "p", m: "m", o: "o", q: "q", c: "c", f: "c", w: "w", i: "c", a: "w", u: "w", d: "w", b: "w", g: "c" };   // the reader's rule letters, as the seven colours
    runs.forEach(function (r) { if (r.r) r.r = KEY[r.r] || null; });
    var words = [[]];
    runs.forEach(function (r) {
      r.t.split(" ").forEach(function (p, k) { if (k > 0) words.push([]); if (p) words[words.length - 1].push({ t: p, r: r.r }); });
    });
    return words.filter(function (w) { return w.length; });
  }

  // ---------- player: a verse's voices one after the other (the Arabic reciter, then the translation voice)
  var Player = GQ.Player = (function () {
    var au = new Audio(), urls = [], idx = 0, gen = 0, t0 = 0;
    var P = { playing: false, progress: 0, level: 0, onVerseEnd: null, onProblem: null };
    au.preload = "auto";
    function startIdx(i) { idx = i; au.src = urls[i]; var p = au.play(); if (p && p.catch) p.catch(function () {}); }
    au.addEventListener("ended", function () {
      if (!P.playing) return;
      if (idx + 1 < urls.length) { startIdx(idx + 1); return; }
      P.progress = 1; var g = gen; setTimeout(function () { if (g === gen && P.playing && P.onVerseEnd) P.onVerseEnd(); }, 0);
    });
    au.addEventListener("error", function () {
      if (!P.playing) return;
      if (idx + 1 < urls.length) { startIdx(idx + 1); return; }
      P.playing = false; emit("play"); if (P.onProblem) P.onProblem("This recitation file isn't available");
    });
    setInterval(function () {
      var live = P.playing && !au.paused && !au.ended, now = Date.now();
      var target = live ? 0.32 + 0.22 * Math.sin(now / 140) * Math.sin(now / 410) : 0;
      P.level += (target - P.level) * (target > P.level ? 0.3 : 0.08); if (P.level < 0.002) P.level = 0;
      if (live && au.duration > 0) P.progress = Math.max(0, Math.min(1, (idx + au.currentTime / au.duration) / urls.length));
    }, 33);
    P.play = function (list) { gen++; urls = list; P.progress = 0; P.playing = true; emit("play"); startIdx(0); };
    P.pause = function () { gen++; P.playing = false; au.pause(); emit("play"); };
    return P;
  })();

  // ---------- account: optional sign-in by code, and the synced settings and place
  var Account = GQ.Account = (function () {
    var A = { flow: { k: "idle" }, signedIn: !!ls.get("rt", ""), email: ls.get("email", ""), onRemote: null };
    var access = null, pollTimer = 0, runId = 0;
    function setFlow(f) { A.flow = f; emit("account"); }
    function send(method, path, body, token) {
      var h = { "Content-Type": "application/json" }; if (token) h.Authorization = "Bearer " + token;
      return req(C.AUTH + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
        return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, json: j }; });
      }).catch(function () { return null; });
    }
    function adoptUser(u) { if (u && u.email) { A.email = u.email; ls.set("email", u.email); } }
    function clear() { ls.del("rt"); ls.del("email"); access = null; A.signedIn = false; A.email = ""; emit("account"); }
    function token() {
      if (access && Date.now() + 60000 < access.exp) return Promise.resolve(access.t);
      var rt = ls.get("rt", ""); if (!rt) return Promise.resolve(null);
      return send("POST", "/api/gq/app/refresh", { refresh_token: rt }).then(function (r) {
        if (!r) return null;
        if (r.status === 401) { clear(); return null; }
        if (r.status !== 200 || !r.json.token) return null;
        access = { t: r.json.token, exp: Date.now() + (r.json.expires_in || 900) * 1000 }; adoptUser(r.json.user); return access.t;
      });
    }
    function syncDoc() {
      return token().then(function (t) {
        if (!t) return null;
        return send("GET", "/api/gq/sync", null, t).then(function (r) { if (!r || r.status !== 200) return null; return r.json.data || r.json; });
      });
    }
    A.startSignIn = function () {
      var my = ++runId; clearTimeout(pollTimer); setFlow({ k: "starting" });
      send("POST", "/api/gq/app/device/start", { app: C.APP_ID }).then(function (r) {
        if (my !== runId) return;
        if (!r || r.status !== 200 || !r.json.device_code || !r.json.user_code) { setFlow({ k: r && (r.status === 404 || r.status === 405) ? "unavailable" : "failed" }); return; }
        var device = r.json.device_code, exp = Date.now() + (r.json.expires_in || 600) * 1000, every = Math.max(r.json.interval || 5, 2) * 1000;
        setFlow({ k: "waiting", code: r.json.user_code, uri: (r.json.verification_uri || "https://globalquran.com/watch").replace(/^https?:\/\//, "") });
        (function poll() {
          pollTimer = setTimeout(function () {
            if (my !== runId) return;
            if (Date.now() > exp) { setFlow({ k: "expired" }); return; }
            send("POST", "/api/gq/app/device/poll", { device_code: device }).then(function (p) {
              if (my !== runId) return;
              if (p && p.status === 200 && p.json.status === "approved" && p.json.refresh_token) {
                ls.set("rt", p.json.refresh_token);
                if (p.json.token) access = { t: p.json.token, exp: Date.now() + (p.json.expires_in || 900) * 1000 };
                adoptUser(p.json.user); A.signedIn = true; setFlow({ k: "idle" }); A.pull(); return;
              }
              if (p && (p.json.status === "expired" || p.status === 410)) { setFlow({ k: "expired" }); return; }
              poll();
            });
          }, every);
        })();
      });
    };
    A.cancelSignIn = function () { runId++; clearTimeout(pollTimer); setFlow({ k: "idle" }); };
    A.signOut = function () { var rt = ls.get("rt", ""); clear(); if (rt) send("POST", "/api/gq/app/logout", { refresh_token: rt }); };
    A.deleteAccount = function () {
      return token().then(function (t) {
        if (!t) return false;
        return send("POST", "/api/gq/account/delete", { confirm: true }, t).then(function (r) { if (!r || r.status !== 200) return false; clear(); return true; });
      });
    };
    A.pull = function () { if (!A.signedIn) return Promise.resolve(); return syncDoc().then(function (d) { if (d && A.onRemote) A.onRemote(d); }); };
    /** Writes the given settings and place into the account's document, leaving every other key as it was. */
    A.push = function (set, pos) {
      if (!A.signedIn) return Promise.resolve();
      return syncDoc().then(function (doc) {
        if (!doc) return;
        return token().then(function (t) {
          if (!t) return;
          var s = doc.set || {}; Object.keys(set).forEach(function (k) { s[k] = set[k]; });
          doc.set = s; doc.pos = pos; return send("PUT", "/api/gq/sync", { data: doc }, t);   // the server reads body.data
        });
      });
    };
    return A;
  })();

  // ---------- the store
  var S = GQ.Store = {
    s: 1, a: 1, started: false, theme: "night", tr: "en.sahih", font: "mushaf", tajweed: true, translit: false, bg: "2", reciter: "ar.alafasy", trRec: "auto",
    trs: [], recs: [], trRecs: [], allRecs: [], listsLoaded: false, screen: "home", content: null, shown: true, verseFailed: false, pulse: 0
  };
  var trOthers = [], token = 0, adopting = false, loaded = false, pushT = 0, showT = 0, toastT = 0;
  var THEMES = ["night", "day", "auto"], FONTS = ["mushaf", "amiri"], BGS = ["2", "3", "4"];

  function load() {
    S.s = Math.max(1, Math.min(114, parseInt(ls.get("s", "1"), 10) || 1));
    S.a = Math.max(1, Math.min(S.meta().c, parseInt(ls.get("a", "1"), 10) || 1));
    S.started = ls.get("started", "0") === "1";
    var t = ls.get("theme", "night"); if (THEMES.indexOf(t) >= 0) S.theme = t;
    var tr = ls.get("tr", "en.sahih"); S.tr = tr === "none" ? "" : tr;
    trOthers = ls.get("trOthers", "").split(",").filter(Boolean);
    var f = ls.get("font", "mushaf"); if (FONTS.indexOf(f) >= 0) S.font = f;
    S.tajweed = ls.get("tajweed", "1") === "1"; S.translit = ls.get("tlit", "0") === "1";
    var b = ls.get("lsbg", "2"); if (BGS.indexOf(b) >= 0) S.bg = b;
    var r = ls.get("reciter", "ar.alafasy"); S.reciter = r === "off" ? "" : r;
    var x = ls.get("trrec", "auto"); S.trRec = x === "off" ? "" : x;
    loaded = true;
  }
  S.meta = function () { return GQ.surah(S.s); };
  S.translationInfo = function () { for (var i = 0; i < S.trs.length; i++) if (S.trs[i].id === S.tr) return S.trs[i]; return null; };
  S.trName = function () { if (!S.tr) return "Off"; var i = S.translationInfo(); return i ? i.name : S.tr; };
  S.nightNow = function () {
    if (S.theme === "night") return true; if (S.theme === "day") return false;
    var h = new Date().getHours(); return h >= 19 || h < 6;   // "Match the TV": webOS gives a page no light/dark setting, so evening hours are night
  };

  S.say = function (m) { S.toast = m; emit("toast"); clearTimeout(toastT); toastT = setTimeout(function () { S.toast = null; emit("toast"); }, 2600); };

  // settings: each is saved at once and, signed in, pushed to the account two seconds after the last change
  function changed(redraw) { if (loaded && !adopting) { schedulePush(); if (redraw !== false) S.reshow(); } emit("settings"); }
  S.pickTheme = function (v) { S.theme = v; ls.set("theme", v); changed(false); emit("theme"); };
  S.pickTranslation = function (id) { S.tr = id; ls.set("tr", id); changed(); if (Player.playing) S.playNow(); };
  S.pickFont = function (v) { S.font = v; ls.set("font", v); changed(); };
  S.pickTajweed = function (v) { S.tajweed = v; ls.set("tajweed", v ? "1" : "0"); changed(); };
  S.pickTranslit = function (v) { S.translit = v; ls.set("tlit", v ? "1" : "0"); changed(); };
  S.pickBackground = function (v) { S.bg = v; ls.set("lsbg", v); changed(false); emit("bg"); };
  S.pickReciter = function (id) { S.reciter = id; ls.set("reciter", id || "off"); changed(false); if (Player.playing) S.playNow(); };
  S.pickTrRec = function (id) { S.trRec = id; ls.set("trrec", id || "off"); changed(false); if (Player.playing) S.playNow(); };

  function ownedSet() {
    var list = ([S.tr].filter(Boolean)).concat(trOthers.filter(function (x) { return x !== S.tr; })).join(",");
    return { theme: S.theme, trs: list, tr: S.tr, reciter: S.reciter || "off", rtr: S.trRec || "off", font: S.font, tajweed: S.tajweed ? "1" : "0", tlit: S.translit ? "1" : "0", lsbg: S.bg };
  }
  function pos() { return S.s + ":" + S.a; }
  function schedulePush() { if (!Account.signedIn) return; clearTimeout(pushT); pushT = setTimeout(function () { Account.push(ownedSet(), pos()); }, 2000); }

  /** The account's document arrived: its settings replace this TV's. With none saved yet, this TV's are saved instead. */
  Account.onRemote = function (doc) {
    var set = doc.set || {}, owned = ["theme", "trs", "tr", "reciter", "rtr", "font", "tajweed", "tlit", "lsbg"];
    if (!owned.some(function (k) { return k in set; })) { clearTimeout(pushT); Account.push(ownedSet(), pos()); return; }
    adopting = true;
    function str(k) { return k in set && set[k] !== null && set[k] !== undefined ? String(set[k]) : null; }
    var v;
    if ((v = str("theme")) && THEMES.indexOf(v) >= 0) S.pickTheme(v);
    var trs = str("trs");
    if (trs !== null) { var l = trs.split(",").filter(Boolean); S.pickTranslation(l[0] || ""); trOthers = l.slice(1); ls.set("trOthers", trOthers.join(",")); }
    else if ((v = str("tr")) !== null) S.pickTranslation(v);
    if ((v = str("reciter")) !== null) S.pickReciter(v === "off" ? "" : v);
    if ((v = str("rtr")) !== null) S.pickTrRec(v === "off" ? "" : v);
    if ((v = str("font"))) S.pickFont(FONTS.indexOf(v) >= 0 ? v : "mushaf");
    if ((v = str("tajweed")) !== null) S.pickTajweed(v !== "0");
    if ((v = str("tlit")) !== null) S.pickTranslit(v === "1");
    if ((v = str("lsbg"))) S.pickBackground(BGS.indexOf(v) >= 0 ? v : "2");
    if (!S.started) {
      var q = String(doc.pos || "").split(":").map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x); });
      if (q.length && q[0] >= 1 && q[0] <= 114) { S.s = q[0]; S.a = Math.max(1, Math.min(S.meta().c, q[1] || 1)); S.started = true; ls.set("s", S.s); ls.set("a", S.a); ls.set("started", "1"); }
    }
    adopting = false; S.reshow(); emit("settings");
  };

  // lists
  function loadLists() {
    var a = Api.translations().then(function (t) { S.trs = t; }, function () {});
    var b = Api.reciters().then(function (l) {
      S.allRecs = l;
      S.recs = l.filter(function (r) { return r.lang === "ar"; }).sort(function (x, y) { return (x.id !== "ar.alafasy") - (y.id !== "ar.alafasy") || (x.name < y.name ? -1 : x.name > y.name ? 1 : 0); });
      S.trRecs = l.filter(function (r) { return r.lang !== "ar"; }).sort(function (x, y) { return x.lang < y.lang ? -1 : x.lang > y.lang ? 1 : x.name < y.name ? -1 : x.name > y.name ? 1 : 0; });
    }, function () {});
    return Promise.all([a, b]).then(function () { S.listsLoaded = true; emit("lists"); });
  }

  S.start = function () {
    var l = loadLists();
    S.show(true).then(function () { return l; }).then(function () { return Account.pull(); });
  };

  // what arrives on screen
  S.reshow = function () { clearTimeout(showT); showT = setTimeout(function () { S.show(true); }, 0); };

  S.show = function (quiet) {
    var my = ++token;
    if (!quiet && S.content) { S.shown = false; emit("verse"); }
    S.verseFailed = false;
    var i = S.a - 1, m = S.meta(), surah = S.s, ayah = S.a;
    var wantQcf = S.font === "mushaf" || S.translit;
    var pw = wantQcf ? Api.qcf(surah).then(function (v) { return v[i] || null; }, function () { return null; }) : Promise.resolve(null);
    return pw.then(function (words) {
      if (my !== token) return;
      var mushaf = S.font === "mushaf" && !!words && words.length > 0;
      var colourWanted = mushaf && S.tajweed;
      return (colourWanted ? Fonts.colourOk() : Promise.resolve(true)).then(function (colourOk) {
        if (my !== token) return;
        var pages = mushaf ? words.map(function (w) { return w.page; }).filter(function (p, k, arr) { return arr.indexOf(p) === k; }) : [];
        var useColour = colourWanted && colourOk;
        var fontsReady = !mushaf || (colourWanted && !colourOk) ? Promise.resolve(false) : Promise.all(pages.map(function (p) { return Fonts.ensure(p, useColour); })).then(function (r) { return r.every(Boolean); });
        return fontsReady.then(function (ok) {
          if (my !== token) return;
          var qcf = mushaf && ok;
          var ids = [];
          if (!qcf) ids.push("quran-uthmani", "quran-tajweed");
          if (S.tr) ids.push(S.tr);
          return (ids.length ? Api.surahText(surah, ids) : Promise.resolve({})).then(function (text) {
            if (my !== token) return;
            var uth = (text["quran-uthmani"] || [])[i] || "", arab, plain;
            if (qcf) { arab = { mode: "qcf", words: words.map(function (w) { return { g: w.g, family: Fonts.family(w.page, useColour) }; }), colour: useColour }; plain = words.filter(function (w) { return !w.end; }).map(function (w) { return w.u; }).join(" "); }
            else { var tjv = (text["quran-tajweed"] || [])[i] || uth; arab = { mode: "tj", words: tajweedWords(S.tajweed ? tjv : uth, S.tajweed) }; plain = uth; }
            var tl = S.translit && words ? words.filter(function (w) { return !w.end; }).map(function (w) { return w.tl; }).join(" ").trim() : "";
            var info = S.translationInfo(), n = plain.length;
            var fs = n <= 40 ? 132 : n <= 90 ? 108 : n <= 160 ? 84 : n <= 260 ? 66 : n <= 400 ? 54 : n <= 600 ? 44 : 36;
            S.content = { surah: surah, ayah: ayah, surahName: m.en, arab: arab, translit: tl, translation: S.tr ? ((text[S.tr] || [])[i] || "") : "", rtl: !!RTL[info ? info.lang : ""], translator: info ? info.name : "", fs: fs, key: surah + ":" + ayah };
            S.pulse = Date.now(); S.shown = true; emit("verse");
          }, function () { if (my === token) { S.verseFailed = true; S.shown = true; emit("verse"); } });
        });
      });
    });
  };

  // moving
  function go(ns, na, play) {
    var n = Math.max(1, Math.min(114, ns)), v = Math.max(1, Math.min(GQ.surah(n).c, na));
    S.s = n; S.a = v; ls.set("s", n); ls.set("a", v); schedulePush();
    S.show(false);
    if (play === true || (play === null && Player.playing)) S.playNow();
  }
  S.step = function (dir, play) {
    var ns = S.s, na = S.a + dir;
    if (na > GQ.surah(ns).c) { if (ns === 114) { S.pause(); return; } ns++; na = 1; }
    else if (na < 1) { if (ns === 1) return; ns--; na = GQ.surah(ns).c; }
    go(ns, na, play ? true : null);
  };
  /** Opens a surah in Listen from its first verse (or the saved verse when it is the one in progress) and starts it. */
  S.listen = function (surah, ayah) {
    var na = ayah || (surah === S.s && S.started ? S.a : 1);
    S.setScreen("listen"); go(surah, na, true);
  };
  S.resume = function () { S.listen(S.s, S.a); };
  S.closeListen = function () { S.pause(); S.setScreen("home"); };
  S.setScreen = function (name) { S.screen = name; emit("screen"); };

  // audio
  function recUrl(id, global) {
    var kbs = "128"; for (var i = 0; i < S.allRecs.length; i++) if (S.allRecs[i].id === id) { kbs = S.allRecs[i].kbs; break; }
    return C.AUDIO + "/" + id + "/mp3/" + kbs + "kbs/" + global + ".mp3";
  }
  S.trVoice = function () {
    if (S.trRec === "auto") { var i = S.translationInfo(), l = i ? i.lang : ""; if (!l) return ""; for (var k = 0; k < S.trRecs.length; k++) if (S.trRecs[k].lang === l) return S.trRecs[k].id; return ""; }
    return S.trRec;
  };
  /** The two voices that play for a verse ("" = none; with neither chosen, Alafasy recites). */
  S.voiceIds = function () { var t = S.trVoice(); return (!S.reciter && !t) ? ["ar.alafasy", ""] : [S.reciter, t]; };
  S.playNow = function () {
    S.started = true; ls.set("started", "1");
    var gl = GQ.surah(S.s).g + S.a - 1, v = S.voiceIds();
    Player.play(v.filter(Boolean).map(function (id) { return recUrl(id, gl); }));
  };
  S.pause = function () { Player.pause(); };
  S.toggle = function () { if (Player.playing) S.pause(); else S.playNow(); };
  S.recName = function (id) {
    if (!id) return "Off";
    if (id === "auto") { var v = S.trVoice(); if (!v) return "Auto (this translation has no voice)"; for (var i = 0; i < S.allRecs.length; i++) if (S.allRecs[i].id === v) return "Auto: " + S.allRecs[i].name; return "Auto: " + v; }
    for (var k = 0; k < S.allRecs.length; k++) if (S.allRecs[k].id === id) return S.allRecs[k].name;
    return id;
  };

  Player.onVerseEnd = function () { S.step(1, true); };
  Player.onProblem = function (m) { S.say(m); };

  load();
})();
