/* Global Quran for LG TV: config, API, mushaf fonts, player, account and the store (all state and logic). No build step; ES2015 without async/await so it runs on webOS 4 (Chromium 53) and up. */
(function () {
  "use strict";
  var GQ = window.GQ = {};

  /** Where this app talks to. APP_ID is the device name for sign-in; LIST_APP is the app version the admin hides translations and reciters per (one "TV" entry shared by every TV app); API_KEY identifies this front end in the usage pages (an identification key, not a secret). */
  var C = GQ.cfg = {
    API: "https://api.globalquran.com", AUTH: "https://api-login.globalquran.com", AUDIO: "https://audio.globalquran.com", CDN: "https://cdn.globalquran.com",
    APP_ID: "lgtv", LIST_APP: "tv", API_KEY: "gq_lgtv_9c535e7a6c1fdb817080647d2cf0f0d4"
  };
  // Trying the app on this computer against another sign-in service: http://localhost:8790/?auth=http://localhost:8097. Only a page served from localhost listens to this; on a TV the page is a file.
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
    var other = /[?&]auth=([^&]+)/.exec(location.search); if (other) C.AUTH = decodeURIComponent(other[1]);
  }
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

  // ---------- mushaf fonts: one glyph per word in its page's font (the plain v2 fonts; no tajweed colours on the TV)
  var fontP = {};
  var Fonts = GQ.Fonts = {
    family: function (page) { return "QCF2_p" + page; },
    /** Loads a page's plain font (v2). The colour (tajweed) fonts are not used on the TV: webOS draws colour fonts unreliably, with words missing. */
    ensure: function (page) {
      var k = "v2-p" + page;
      if (fontP[k]) return fontP[k];
      fontP[k] = new Promise(function (ok) {
        if (typeof FontFace !== "function") { ok(false); return; }
        var f = new FontFace(Fonts.family(page), "url(" + C.CDN + "/fonts/qcf/" + k + ".woff2) format('woff2')");
        f.load().then(function () { document.fonts.add(f); ok(true); }, function () { delete fontP[k]; ok(false); });
      });
      return fontP[k];
    }
  };

  // ---------- player: a verse's voices one after the other (the Arabic reciter, then the translation voice)
  var Player = GQ.Player = (function () {
    var au = new Audio(), urls = [], idx = 0, gen = 0, t0 = 0;
    var P = { playing: false, progress: 0, level: 0, onVoiceEnd: null, onVerseEnd: null, onProblem: null };
    au.preload = "auto";
    function startIdx(i) { idx = i; au.src = urls[i].url; var p = au.play(); if (p && p.catch) p.catch(function () {}); }
    au.addEventListener("ended", function () {
      if (!P.playing || !au.ended) return;   // not ended: the event of a recording that was just replaced
      if (P.onVoiceEnd) P.onVoiceEnd(urls[idx].how);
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
    /** list: [{ url, how }], how: "l" the Arabic, "u" the translation. A voice that plays to its own end is reported with it; skipping or stopping reports nothing. */
    P.play = function (list) { gen++; urls = list; P.progress = 0; P.playing = true; emit("play"); startIdx(0); };
    P.pause = function () { gen++; P.playing = false; au.pause(); emit("play"); };
    return P;
  })();

  // ---------- account: optional sign-in by code, and the synced settings and place
  var Account = GQ.Account = (function () {
    var A = { flow: { k: "idle" }, signedIn: !!ls.get("rt", ""), email: ls.get("email", ""), session: 0, onRemote: null, onSignIn: null, onSignOut: null };
    var access = null, pollTimer = 0, runId = 0;
    function setFlow(f) { A.flow = f; emit("account"); }
    function send(method, path, body, token) {
      var h = { "Content-Type": "application/json" }; if (token) h.Authorization = "Bearer " + token;
      return req(C.AUTH + path, { method: method, headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
        return r.text().then(function (t) { var j = {}; try { j = JSON.parse(t); } catch (e) {} return { status: r.status, json: j }; });
      }).catch(function () { return null; });
    }
    function adoptUser(u) { if (u && u.user_id) ls.set("uid", u.user_id); if (u && u.email) { A.email = u.email; ls.set("email", u.email); } }
    function clear() { ls.del("rt"); ls.del("email"); ls.del("uid"); access = null; A.session++; A.signedIn = false; A.email = ""; if (A.onSignOut) A.onSignOut(); emit("account"); }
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
    /** A request as the person who is signed in. null when there was no answer, or somebody signed in or out meanwhile. A refused token is renewed once; when that is refused too, we are signed out. */
    A.call = function (method, path, body, again) {
      var my = A.session;
      return token().then(function (t) {
        if (!t || my !== A.session) return null;
        return send(method, path, body, t).then(function (r) {
          if (my !== A.session) return null;
          if (r && r.status === 401 && !again) { access = null; return A.call(method, path, body, true); }
          return r;
        });
      });
    };
    /** Who is signed in ("" when not known yet). */
    A.userId = function () { return token().then(function (t) { return t ? ls.get("uid", "") : ""; }); };
    function syncDoc() {
      return A.call("GET", "/api/gq/sync", null).then(function (r) { if (!r || r.status !== 200) return null; return { doc: r.json.data || r.json, at: Date.parse(r.json.updated_at) || 0 }; });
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
                adoptUser(p.json.user); A.session++; A.signedIn = true; setFlow({ k: "idle" }); if (A.onSignIn) A.onSignIn(); A.pull(); return;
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
    A.pull = function () { if (!A.signedIn) return Promise.resolve(); return syncDoc().then(function (d) { if (d && A.onRemote) A.onRemote(d.doc, d.at); }); };
    /** Writes the given settings and place into the account's document, leaving every other key as it was. Answers whether it was saved. */
    A.push = function (set, pos) {
      if (!A.signedIn) return Promise.resolve(false);
      return syncDoc().then(function (d) {
        if (!d) return false;
        var doc = d.doc, s = doc.set || {}; Object.keys(set).forEach(function (k) { s[k] = set[k]; });
        doc.set = s; doc.pos = pos;
        return A.call("PUT", "/api/gq/sync", { data: doc }).then(function (r) { return !!r && r.status === 200; });   // the server reads body.data
      });
    };
    return A;
  })();

  // ---------- progress through each surah (the ring). The record and its rules are in progress.js; here it is kept on the TV, put into words, and sent to the account when someone is signed in.
  var Prog = GQ.Progress = (function () {
    var saved = null; try { saved = JSON.parse(ls.get("progress", "") || "null"); } catch (e) {}
    var p = window.GQProgress.Progress(saved), V = window.GQProgress.VERSES, timer = 0, busy = false, more = false, last = 0;
    function keep() { ls.set("progress", JSON.stringify(p.data())); }
    function changed() { keep(); emit("progress"); }
    function whole(part, some, full) { return full ? 100 : !some ? 0 : Math.max(1, Math.min(99, Math.round(part * 100))); }
    function verses(n) { return n + (n === 1 ? " verse" : " verses"); }
    var G = {
      done: p.done, left: p.left, full: p.full, part: p.part, round: p.round, finished: p.finished, has: p.has,
      /** Going: not full, and something done this time or finished before. */
      going: function (n) { return !p.full(n) && (p.done(n) > 0 || p.round(n) > 1); },
      percent: function (n) { return whole(p.part(n), p.done(n), p.full(n)); },
      /** The short line under a surah's name; "" when it is not started. */
      line: function (n) { return p.full(n) ? "Finished · " + verses(V[n - 1]) : G.going(n) ? G.percent(n) + "% · " + p.left(n) + " left" : ""; },
      status: function (n) { return p.full(n) ? "Finished · " + verses(V[n - 1]) : G.going(n) ? G.percent(n) + "% done · " + verses(p.left(n)) + " left" : ""; },
      spoken: function (n) {
        var k = p.round(n), s = p.full(n) ? "finished, " + verses(V[n - 1]) : G.going(n) ? G.percent(n) + " percent done, " + verses(p.left(n)) + " left" : "not started, " + verses(V[n - 1]);
        return s + (k > 1 ? (p.full(n) ? ", finished " + k + " times" : ", time " + k) : "");
      },
      any: function () { return p.total().verses > 0; },
      finishedCount: function () { return p.total().finished; },
      quranPercent: function () { var t = p.total(); return whole(t.part, t.verses, t.verses >= 6236); },
      /** "Continue": the first verse not done yet (1 when all are). */
      next: function (n) { for (var a = 1; a <= V[n - 1]; a++) if (!p.has(n, a)) return a; return 1; },
      mark: function (n, a, how) { var r = p.mark(n, a, how); keep(); if (r) { emit("progress"); clearTimeout(timer); timer = setTimeout(G.sync, 5000); } return r; },
      markAll: function (n) { p.markAll(n); changed(); G.sync(); },
      startAgain: function (n) { p.startAgain(n); changed(); G.sync(); },
      reset: function (n) { p.reset(n); changed(); G.sync(); },
      /** Leaving, or the recitation was stopped: what is not sent yet goes now. */
      flush: function () { if (p.dirty()) G.sync(); },
      /** The app came to the front, the network is back, or a list of surahs opened. */
      check: function () { var wait = 5000 - (Date.now() - last); if (wait <= 0) G.sync(); else { clearTimeout(timer); timer = setTimeout(G.sync, wait); } },   // at most every 5 s: sooner than that, when the 5 s are over
      sync: function () {
        clearTimeout(timer); if (!Account.signedIn) return Promise.resolve();
        if (busy) { more = true; return Promise.resolve(); }
        busy = true; more = false; last = Date.now();
        function over() { busy = false; if (more) G.sync(); }
        return run().then(over, over);
      },
      signedOut: function () { ls.del("joined"); p.signedOut(); keep(); }
    };
    var ok = function (r) { return !!r && r.status === 200 && !!r.json.s; };
    function run() {
      return Account.userId().then(function (id) {
        if (!id) return;
        // "joined": this person's account has been put together with what was on the TV. Gone after signing out, so every sign-in does it again, also by the same person.
        if (ls.get("joined", "") !== id) return Account.call("GET", "/api/gq/progress").then(function (r) { if (!ok(r)) return; p.signedIn(id, r.json); ls.set("joined", id); changed(); return put(); });
        if (p.dirty()) return put();
        return Account.call("GET", "/api/gq/progress").then(function (r) { if (!ok(r)) return; if (p.got(r.json)) changed(); else keep(); });
      });
    }
    function put() {
      var t = p.take();
      return Account.call("PUT", "/api/gq/progress", { z: t.z, s: t.s, m: t.m, app: C.APP_ID, stats: false }).then(function (r) {
        if (!ok(r)) { p.failed(t); keep(); return; }
        if (p.took(t, r.json)) changed(); else keep();
        if (p.dirty()) { clearTimeout(timer); timer = setTimeout(G.sync, 5000); }
      });
    }
    window.addEventListener("online", function () { G.check(); });
    return G;
  })();
  Account.onSignIn = function () { ls.del("unsent"); Prog.sync(); };
  Account.onSignOut = function () { ls.del("unsent"); Prog.signedOut(); };

  // ---------- the store
  var S = GQ.Store = {
    s: 1, a: 1, started: false, theme: "night", tr: "en.sahih", font: "mushaf", translit: false, bg: "2", reciter: "ar.alafasy", trRec: "auto",
    trs: [], recs: [], trRecs: [], allRecs: [], listsLoaded: false, screen: "home", content: null, shown: true, verseFailed: false, pulse: 0,
    done: null   // a surah was just finished: { n, next }, next 0 after the last one
  };
  var trOthers = [], token = 0, adopting = false, loaded = false, pushT = 0, showT = 0, toastT = 0, edits = 0, pulled = 0;
  var THEMES = ["night", "day", "auto"], FONTS = ["mushaf", "amiri"], BGS = ["2", "3", "4"];

  function load() {
    S.s = Math.max(1, Math.min(114, parseInt(ls.get("s", "1"), 10) || 1));
    S.a = Math.max(1, Math.min(S.meta().c, parseInt(ls.get("a", "1"), 10) || 1));
    S.started = ls.get("started", "0") === "1";
    var t = ls.get("theme", "night"); if (THEMES.indexOf(t) >= 0) S.theme = t;
    var tr = ls.get("tr", "en.sahih"); S.tr = tr === "none" ? "" : tr;
    trOthers = ls.get("trOthers", "").split(",").filter(Boolean);
    var f = ls.get("font", "mushaf"); if (FONTS.indexOf(f) >= 0) S.font = f;
    S.translit = ls.get("tlit", "0") === "1";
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
  S.pickTranslit = function (v) { S.translit = v; ls.set("tlit", v ? "1" : "0"); changed(); };
  S.pickBackground = function (v) { S.bg = v; ls.set("lsbg", v); changed(false); emit("bg"); };
  S.pickReciter = function (id) { S.reciter = id; ls.set("reciter", id || "off"); changed(false); if (Player.playing) S.playNow(); };
  S.pickTrRec = function (id) { S.trRec = id; ls.set("trrec", id || "off"); changed(false); if (Player.playing) S.playNow(); };

  function ownedSet() {
    var list = ([S.tr].filter(Boolean)).concat(trOthers.filter(function (x) { return x !== S.tr; })).join(",");
    return { theme: S.theme, trs: list, tr: S.tr, reciter: S.reciter || "off", rtr: S.trRec || "off", font: S.font, tlit: S.translit ? "1" : "0", lsbg: S.bg };
  }
  function pos() { return S.s + ":" + S.a; }
  /** "unsent" is when something was last changed here that the account does not have yet. It is remembered, so a change made while the network was away still goes. */
  function push() { clearTimeout(pushT); var my = edits; return Account.push(ownedSet(), pos()).then(function (ok) { if (ok && my === edits) ls.del("unsent"); }); }
  function schedulePush() { if (!Account.signedIn) return; edits++; ls.set("unsent", Date.now()); clearTimeout(pushT); pushT = setTimeout(push, 2000); }
  /** The app came to the front, or Listen was left: the account's place and settings are read again, but never while something plays or Listen is open. */
  S.refresh = function () { if (!quiet() || (Date.now() - pulled < 5000 && !ls.get("unsent", ""))) return; pulled = Date.now(); Account.pull(); };
  function quiet() { return !Player.playing && !S.done; }   // paused in Listen is fine: the app was left there, and the person went on elsewhere

  /** The account's document arrived (`at`: when it was saved): its settings and place replace this TV's, unless something here changed later. With no settings saved yet, this TV's are saved instead. */
  Account.onRemote = function (doc, at) {
    if (!quiet()) { pulled = 0; return; }   // Listen reads it again when it closes
    var set = doc.set || {}, owned = ["theme", "trs", "tr", "reciter", "rtr", "font", "tlit", "lsbg"], mine = parseInt(ls.get("unsent", "0"), 10) || 0;
    if (mine > at || !owned.some(function (k) { return k in set; })) { push(); return; }
    ls.del("unsent"); clearTimeout(pushT);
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
    if ((v = str("tlit")) !== null) S.pickTranslit(v === "1");
    if ((v = str("lsbg"))) S.pickBackground(BGS.indexOf(v) >= 0 ? v : "2");
    var q = String(doc.pos || "").split(":").map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x); });
    if (q.length && q[0] >= 1 && q[0] <= 114) { S.s = q[0]; S.a = Math.max(1, Math.min(S.meta().c, q[1] || 1)); S.started = true; ls.set("s", S.s); ls.set("a", S.a); ls.set("started", "1"); }
    adopting = false; S.reshow(); emit("settings"); emit("place");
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
    Prog.check();
    S.show(true).then(function () { return l; }).then(function () { pulled = Date.now(); return Account.pull(); });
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
      var pages = mushaf ? words.map(function (w) { return w.page; }).filter(function (p, k, arr) { return arr.indexOf(p) === k; }) : [];
      return (mushaf ? Promise.all(pages.map(function (p) { return Fonts.ensure(p); })).then(function (r) { return r.every(Boolean); }) : Promise.resolve(false)).then(function (ok) {
        if (my !== token) return;
        var qcf = mushaf && ok, ids = [];
        if (!qcf) ids.push("quran-uthmani");
        if (S.tr) ids.push(S.tr);
        return (ids.length ? Api.surahText(surah, ids) : Promise.resolve({})).then(function (text) {
          if (my !== token) return;
          var uth = (text["quran-uthmani"] || [])[i] || "", arab, plain;
          if (qcf) { arab = { mode: "qcf", words: words.map(function (w) { return { g: w.g, family: Fonts.family(w.page), end: !!w.end }; }) }; plain = words.filter(function (w) { return !w.end; }).map(function (w) { return w.u; }).join(" "); }
          else { arab = { mode: "plain", text: uth }; plain = uth; }
          var tl = S.translit && words ? words.filter(function (w) { return !w.end; }).map(function (w) { return w.tl; }).join(" ").trim() : "";
          var info = S.translationInfo(), n = plain.length;
          var fs = qcf ? (n <= 160 ? 72 : n <= 260 ? 64 : n <= 400 ? 52 : n <= 600 ? 44 : 38) : (n <= 40 ? 120 : n <= 90 ? 100 : n <= 160 ? 80 : n <= 260 ? 64 : n <= 400 ? 52 : n <= 600 ? 44 : 38); // Mushaf words are capped: webOS cannot paint very large ones
          S.content = { surah: surah, ayah: ayah, surahName: m.en, arab: arab, translit: tl, translation: S.tr ? ((text[S.tr] || [])[i] || "") : "", rtl: !!RTL[info ? info.lang : ""], translator: info ? info.name : "", fs: fs, key: surah + ":" + ayah };
          S.pulse = Date.now(); S.shown = true; emit("verse");
        }, function () { if (my === token) { S.verseFailed = true; S.shown = true; emit("verse"); } });
      });
    });
  };

  // moving
  function go(ns, na, play) {
    var n = Math.max(1, Math.min(114, ns)), v = Math.max(1, Math.min(GQ.surah(n).c, na));
    clearDone(); justDone = 0;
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
  /** Where "Continue" opens a surah: the place that was left when it is in this surah, else the first verse not done yet. */
  S.place = function (n) { return n === S.s && S.started ? S.a : Prog.next(n); };
  /** Opens a surah in Listen (without a verse: where it was left) and starts it. */
  S.listen = function (surah, ayah) {
    var na = ayah || S.place(surah);
    S.setScreen("listen"); go(surah, na, true);
  };
  S.startAgain = function (n) { Prog.startAgain(n); S.listen(n, 1); };
  S.resume = function () { S.listen(S.s, S.a); };
  S.closeListen = function () { S.pause(); S.setScreen("home"); S.refresh(); };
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
    playing = { s: S.s, a: S.a }; clearDone();
    Player.play([{ url: v[0], how: "l" }, { url: v[1], how: "u" }].filter(function (x) { return !!x.url; }).map(function (x) { return { url: recUrl(x.url, gl), how: x.how }; }));
  };
  S.pause = function () { clearDone(); Player.pause(); Prog.flush(); };
  S.toggle = function () { if (Player.playing) S.pause(); else S.playNow(); };
  S.recName = function (id) {
    if (!id) return "Off";
    if (id === "auto") { var v = S.trVoice(); if (!v) return "Auto (this translation has no voice)"; for (var i = 0; i < S.allRecs.length; i++) if (S.allRecs[i].id === v) return "Auto: " + S.allRecs[i].name; return "Auto: " + v; }
    for (var k = 0; k < S.allRecs.length; k++) if (S.allRecs[k].id === id) return S.allRecs[k].name;
    return id;
  };

  // a voice played to its own end: that verse is done. Finishing the surah is told when the verse's voices are all through.
  var playing = null, justDone = 0, doneT = 0;
  Player.onVoiceEnd = function (how) {
    if (!playing) return;
    if (how === "u" && justDone) return;   // the Arabic just finished the surah: another mark now would count towards starting it again
    if (Prog.mark(playing.s, playing.a, how) === "finished") justDone = playing.s;
  };
  Player.onVerseEnd = function () {
    var n = justDone; justDone = 0;
    if (n && n === S.s && S.a === GQ.surah(n).c) { finish(n); return; }
    if (n) S.say(GQ.surah(n).en + " finished");   // the missing verse was in the middle: the recitation goes on
    S.step(1, true);
  };
  /** The surah is finished: say so for a moment, then the next one starts by itself. */
  var DONE_FOR = 9000;
  function finish(n) {
    Player.pause(); Prog.flush(); S.done = { n: n, next: n < 114 ? n + 1 : 0 }; emit("done");
    if (S.done.next) doneT = setTimeout(S.doneNext, DONE_FOR);
  }
  function clearDone() { clearTimeout(doneT); if (!S.done) return; S.done = null; emit("done"); }
  S.doneNext = function () { if (!S.done) return; if (!S.done.next) { S.closeListen(); return; } clearDone(); S.step(1, true); };
  Player.onProblem = function (m) { S.say(m); };

  load();
})();
