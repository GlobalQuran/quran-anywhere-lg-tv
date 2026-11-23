/* The light behind the verse in Listen: Ripples (default), Night sky, Aurora. Drawn in 960 x 540 units on a 1280 x 720 canvas that the page scales to the screen. Only runs while Listen is open. Rings and shapes use only 8, 16 or 32-fold counts (never six-pointed figures). */
(function () {
  "use strict";
  var GQ = window.GQ, cv = document.getElementById("stage"), cx = cv.getContext("2d"), W = 960, H = 540;
  var running = false, motes = [], stars = [], last = 0;
  function rnd() { return Math.random(); }
  for (var i = 0; i < 90; i++) motes.push({ x: rnd(), y: rnd(), r: 0.5 + rnd() * 1.4, v: 0.00002 + rnd() * 0.00005, p: rnd() * 6.28, tw: rnd() < 0.25 });
  for (i = 0; i < 160; i++) stars.push({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.3, p: rnd() * 6.28, s: 0.0006 + rnd() * 0.0016 });

  function gold(night, a) { return night ? "rgba(223,190,96," + a + ")" : "rgba(150,115,30," + a + ")"; }

  function ripples(t, dt, night) {
    var P = GQ.Player, amp = P.level, ph = t * (P.playing ? 1 : 0.3), cxp = W / 2, cyp = H * 0.46;
    var pu = Math.max(0, 1 - (Date.now() - GQ.Store.pulse) / 1500);
    // breathing halo
    var r0 = 250 + 40 * Math.sin(ph / 1700) + amp * 120;
    var g = cx.createRadialGradient(cxp, cyp, 10, cxp, cyp, r0);
    g.addColorStop(0, gold(night, night ? 0.22 + amp * 0.3 : 0.2 + amp * 0.2)); g.addColorStop(1, gold(night, 0));
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    // rings of light spreading out
    for (var k = 0; k < 6; k++) {
      var f = ((ph / 4200) + k / 6) % 1, r = 60 + f * 460, a = (1 - f) * (night ? 0.5 : 0.4) * (0.5 + amp + pu);
      cx.beginPath(); cx.arc(cxp, cyp, r, 0, 6.2832); cx.lineWidth = 1.2 + (1 - f) * 2; cx.strokeStyle = gold(night, Math.min(0.7, a)); cx.stroke();
    }
    // a 16-lobed ring that follows the voice
    var lobes = 16, rr = 150 + amp * 60 + pu * 30;
    cx.beginPath();
    for (var d = 0; d <= 128; d++) {
      var th = d / 128 * 6.2832, rad = rr + (10 + amp * 34) * Math.sin(th * lobes + ph / 600) + 4 * Math.sin(th * 8 - ph / 900);
      var x = cxp + Math.cos(th) * rad, y = cyp + Math.sin(th) * rad;
      if (d === 0) cx.moveTo(x, y); else cx.lineTo(x, y);
    }
    cx.closePath(); cx.lineWidth = 1.6; cx.strokeStyle = gold(night, 0.45 + amp * 0.4); cx.stroke();
    // drifting motes
    for (var m = 0; m < motes.length; m++) {
      var o = motes[m]; o.y -= o.v * dt; if (o.y < -0.02) { o.y = 1.02; o.x = rnd(); }
      var tw = o.tw ? 0.5 + 0.5 * Math.sin(t / 500 + o.p) : 1;
      cx.beginPath(); cx.arc(o.x * W + Math.sin(t / 3000 + o.p) * 6, o.y * H, o.r, 0, 6.2832); cx.fillStyle = gold(night, (night ? 0.5 : 0.35) * tw); cx.fill();
    }
  }

  function sky(t, dt, night) {
    var P = GQ.Player, amp = P.level;
    var g = cx.createLinearGradient(0, 0, 0, H);
    if (night) { g.addColorStop(0, "#050a16"); g.addColorStop(1, "#0b1a2a"); } else { g.addColorStop(0, "#f3efe0"); g.addColorStop(1, "#e2dfd0"); }
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    for (var s = 0; s < stars.length; s++) {
      var o = stars[s], tw = 0.45 + 0.55 * Math.sin(t * o.s + o.p), x = (o.x * W + t * 0.004) % W;
      cx.beginPath(); cx.arc(x, o.y * H, o.r * (1 + amp * 0.6), 0, 6.2832);
      cx.fillStyle = night ? "rgba(255,246,214," + (0.25 + 0.7 * tw) + ")" : "rgba(150,115,30," + (0.1 + 0.3 * tw) + ")"; cx.fill();
    }
    var hg = cx.createRadialGradient(W / 2, H * 0.46, 10, W / 2, H * 0.46, 320);
    hg.addColorStop(0, gold(night, 0.12 + amp * 0.2)); hg.addColorStop(1, gold(night, 0)); cx.fillStyle = hg; cx.fillRect(0, 0, W, H);
  }

  function aurora(t, dt, night) {
    var P = GQ.Player, amp = P.level;
    cx.fillStyle = night ? "#06101a" : "#eef0e6"; cx.fillRect(0, 0, W, H);
    var cols = night ? [[60, 220, 160], [90, 140, 255], [200, 120, 255]] : [[40, 170, 120], [70, 110, 220], [170, 90, 220]];
    var old = cx.globalCompositeOperation; cx.globalCompositeOperation = night ? "lighter" : "source-over";
    for (var b = 0; b < 3; b++) {
      var c = cols[b];
      for (var k = 0; k < 7; k++) {
        var x = W * (k / 6) + Math.sin(t / (2600 + b * 700) + k + b) * 90, y = H * (0.28 + b * 0.14) + Math.cos(t / (3100 + b * 500) + k * 1.3) * 50 + amp * 20;
        var g = cx.createRadialGradient(x, y, 0, x, y, 190 + amp * 80);
        g.addColorStop(0, "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (night ? 0.16 : 0.1) + ")"); g.addColorStop(1, "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0)");
        cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      }
    }
    cx.globalCompositeOperation = old;
  }

  function frame(now) {
    if (!running) return;
    var dt = Math.min(64, last ? now - last : 16); last = now;
    var night = document.getElementById("tv").className.indexOf("night") >= 0;
    cx.setTransform(1280 / W, 0, 0, 1280 / W, 0, 0); cx.clearRect(0, 0, W, H);
    var bg = GQ.Store.bg;
    if (bg === "3") sky(now, dt, night); else if (bg === "4") aurora(now, dt, night); else ripples(now, dt, night);
    requestAnimationFrame(frame);
  }
  GQ.stage = {
    start: function () { if (running) return; running = true; last = 0; requestAnimationFrame(frame); },
    stop: function () { running = false; }
  };
})();
