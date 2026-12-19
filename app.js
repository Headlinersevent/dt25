(function () {
  document.documentElement.classList.add('js');
  var body = document.body;
  var curtain = document.getElementById('curtain');
  var flash = document.getElementById('flash'), fx = document.getElementById('fx');
  var music = document.getElementById('music'), sound = document.getElementById('sound');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var shots = 0, shotsEl = document.getElementById('shots');
  var fadeTimer = null;
  var T = function (s) { return window.DT ? window.DT.t(s) : s; };
  var TR = function (el) { if (window.DT) window.DT.apply(el); };

  /* ---------- audio: music ---------- */
  function setState(on) {
    sound.setAttribute('aria-pressed', on ? 'true' : 'false');
    sound.setAttribute('aria-label', T(on ? 'Turn music off' : 'Turn music on'));
  }
  document.addEventListener('dt:lang', function () { setState(sound.getAttribute('aria-pressed') === 'true'); });
  function fadeTo(target, ms, done) {
    clearInterval(fadeTimer);
    var start = music.volume, steps = Math.max(1, Math.round(ms / 50)), i = 0;
    fadeTimer = setInterval(function () {
      i++; music.volume = Math.min(1, Math.max(0, start + (target - start) * (i / steps)));
      if (i >= steps) { clearInterval(fadeTimer); if (done) done(); }
    }, 50);
  }
  function play() {
    music.volume = 0;
    var p = music.play();
    if (p && p.then) p.then(function () { setState(true); fadeTo(0.65, 2500); }).catch(function () { setState(false); });
    else { setState(true); fadeTo(0.65, 2500); }
  }
  function pause() { setState(false); fadeTo(0, 600, function () { music.pause(); }); }
  sound.addEventListener('click', function () { unlockAudio(); if (music.paused || sound.getAttribute('aria-pressed') === 'false') play(); else pause(); });

  /* ---------- audio: synthesized camera (no mic / camera access) ---------- */
  var actx = null;
  function unlockAudio() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') actx.resume();
  }
  function soundOn() { return actx && sound.getAttribute('aria-pressed') === 'true'; }
  function noise(t, dur, type, freq, q, gain, decay) {
    var len = Math.max(1, Math.floor(actx.sampleRate * dur)), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay || 4);
    var src = actx.createBufferSource(); src.buffer = buf;
    var f = actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    var g = actx.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(actx.destination); src.start(t);
  }
  function thump(t, gain) {
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.06);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.1);
  }
  // flash charging whine, very quiet
  function charge(dur) {
    if (!soundOn()) return;
    var t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(5600, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  // mechanical SLR: mirror slap + two shutter curtains + film advance
  function shutter(light) {
    if (!soundOn()) return;
    var t = actx.currentTime + 0.005, k = light ? 0.6 : 1;
    noise(t, 0.012, 'highpass', 6000, 0.7, 0.35 * k, 2);         // flash pop
    thump(t, 0.5 * k);                                             // mirror up
    noise(t, 0.03, 'bandpass', 3400, 1.1, 0.95 * k);               // first curtain
    noise(t + 0.07, 0.05, 'bandpass', 1700, 0.9, 0.75 * k);        // second curtain
    thump(t + 0.075, 0.35 * k);                                    // mirror down
    if (!light) for (var i = 0; i < 6; i++) noise(t + 0.2 + i * 0.028, 0.012, 'bandpass', 2400 + i * 90, 2, 0.22, 3); // film advance
  }

  // wooden clapper sticks: sharp crack + short woody body
  function clack(light) {
    if (!soundOn()) return;
    var t = actx.currentTime + 0.005, k = light ? 0.5 : 1;
    noise(t, 0.01, 'highpass', 4800, 0.7, 0.5 * k, 2);
    noise(t, 0.035, 'bandpass', 2300, 1.4, 1.0 * k, 3);
    noise(t + 0.004, 0.07, 'bandpass', 880, 1.1, 0.7 * k, 4);
    thump(t, 0.45 * k);
  }

  /* ---------- flash visuals ---------- */
  function setOrigin(x, y) {
    if (x == null) { x = innerWidth / 2; y = innerHeight * 0.4; }
    flash.style.setProperty('--fx', x + 'px'); flash.style.setProperty('--fy', y + 'px');
  }
  function bulb(x, y) {
    if (x == null) return;
    var b = document.createElement('i'); b.className = 'bulb';
    b.style.left = x + 'px'; b.style.top = y + 'px';
    b.style.transform = 'rotate(' + (Math.random() * 40 - 20) + 'deg)';
    fx.appendChild(b); setTimeout(function () { b.remove(); }, 850);
    var g = document.createElement('i'); g.className = 'ghost';
    g.style.left = x + 'px'; g.style.top = y + 'px';
    fx.appendChild(g); setTimeout(function () { g.remove(); }, 2300);
  }
  function retrigger(el, cls) { el.classList.remove('pre', 'on', 'soft'); void el.offsetWidth; el.classList.add(cls); }
  // full: pre-flash, then main flash with warm decay and afterimage
  function doFlash(x, y, opts) {
    opts = opts || {};
    setOrigin(x, y);
    if (opts.pre && !reduce) {
      retrigger(flash, 'pre');
      setTimeout(function () { main(); }, 130);
    } else main();
    function main() {
      retrigger(flash, opts.soft || reduce ? 'soft' : 'on');
      shutter(opts.light);
      if (!reduce) bulb(x, y);
      if (opts.shake && !reduce) { body.classList.remove('shake'); void body.offsetWidth; body.classList.add('shake'); }
    }
  }
  function countShot() {
    shots++; if (!shotsEl) return;
    shotsEl.textContent = shots; shotsEl.classList.remove('bump'); void shotsEl.offsetWidth; shotsEl.classList.add('bump');
  }

  /* ---------- paparazzi burst on reveal ---------- */
  function paparazzi() {
    var W = innerWidth, H = innerHeight;
    var pts = [[.12,.55,700],[.88,.42,950],[.2,.3,1150],[.8,.7,1500],[.5,.25,1700],[.1,.8,2050],[.9,.22,2300],[.35,.62,2650],[.7,.35,2850]];
    pts.forEach(function (p) {
      setTimeout(function () { doFlash(p[0] * W, p[1] * H, { soft: true, light: true }); }, p[2] + Math.random() * 120);
    });
  }

  /* ---------- curtain + countdown entrance ---------- */
  body.classList.add('locked');
  function enter(withSound) {
    unlockAudio();
    if (withSound) play();
    curtain.classList.add('counting');
    setTimeout(function () { charge(0.9); }, 950);
    setTimeout(function () {
      doFlash(null, null, { pre: true, shake: true });
      curtain.classList.add('open');
      body.classList.remove('locked'); body.classList.add('ready');
      setTimeout(function () { curtain.classList.add('gone'); }, 2400);
      if (!reduce) paparazzi();
    }, 2300);
  }
  document.getElementById('enter').addEventListener('click', function () { enter(true); });
  document.getElementById('enterSilent').addEventListener('click', function () { enter(false); });

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- barcodes ---------- */
  function barcode(svg, seed) {
    if (!svg) return; var x = 0, s = seed, out = '';
    while (x < 120) { s = (s * 9301 + 49297) % 233280; var w = 1 + (s % 3); if ((s >> 3) % 2) out += '<rect x="' + x + '" y="0" width="' + w + '" height="34"/>'; x += w + 1; }
    svg.innerHTML = out;
  }
  barcode(document.getElementById('barcode'), 2525);

  /* ---------- reveal ---------- */
  var els = document.querySelectorAll('.reveal, .sheet');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  } else els.forEach(function (el) { el.classList.add('in'); });

  /* ---------- scene slates on the evening heroes ---------- */
  var heroes = document.querySelectorAll('.ev__hero'), evNames = { d1: 'Spain', d2: 'France', d3: 'Casino', d4: 'Cabaret', d5: 'Gala' };
  heroes.forEach(function (h) {
    var ev = h.parentNode, num = (ev.querySelector('.ev__num') || {}).textContent || '';
    var m = document.createElement('div'); m.className = 'mslate'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<i class="mslate__arm"></i><i class="mslate__bar"></i><div class="mslate__body"><p><span>Scene</span><b>' + num + '</b></p><p><span>Take</span><b>1</b></p><em>' + (evNames[ev.id] || '') + '</em></div>';
    h.appendChild(m); TR(m);
  });
  if ('IntersectionObserver' in window) {
    var hio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('slated'); hio.unobserve(e.target);
        if (!reduce) setTimeout(function () { clack(true); }, 660);
      });
    }, { threshold: 0.3 });
    heroes.forEach(function (h) { hio.observe(h); });
  } else heroes.forEach(function (h) { h.classList.add('slated'); });

  /* ---------- film frames ---------- */
  document.querySelectorAll('.frame').forEach(function (f) {
    f.addEventListener('click', function (e) {
      if (strip.dataset.dragged === '1') return;
      unlockAudio();
      doFlash(e.clientX, e.clientY, { light: false });
      countShot();
      f.classList.remove('shot'); void f.offsetWidth; f.classList.add('shot');
    });
  });
  // drag to scroll on desktop
  var strip = document.getElementById('strip'), down = false, sx = 0, sl = 0;
  strip.addEventListener('mousedown', function (e) { down = true; sx = e.pageX; sl = strip.scrollLeft; strip.dataset.dragged = '0'; strip.style.scrollSnapType = 'none'; });
  window.addEventListener('mouseup', function () { if (!down) return; down = false; strip.style.scrollSnapType = ''; setTimeout(function () { strip.dataset.dragged = '0'; }, 0); });
  strip.addEventListener('mousemove', function (e) { if (!down) return; var dx = e.pageX - sx; if (Math.abs(dx) > 5) strip.dataset.dragged = '1'; strip.scrollLeft = sl - dx; });

  // paparazzi burst: a crowd of cameras, uneven rhythm
  var posing = false;
  document.getElementById('pose').addEventListener('click', function () {
    if (posing) return; posing = true; unlockAudio();
    var n = reduce ? 3 : 8, t = 0;
    for (var i = 0; i < n; i++) {
      t += 110 + Math.random() * 190;
      (function (i, t) {
        setTimeout(function () {
          doFlash(Math.random() * innerWidth, innerHeight * (0.15 + Math.random() * 0.7), { soft: i % 3 !== 0, light: true, shake: i === n - 1 });
          countShot();
          if (i === n - 1) posing = false;
        }, t);
      })(i, t);
    }
  });

  /* ---------- RSVP press pass ---------- */
  var form = document.getElementById('form'), badge = document.getElementById('badge');
  form.addEventListener('submit', function (e) {
    e.preventDefault(); unlockAudio();
    var nm = (document.getElementById('guest').value || '').trim();
    document.getElementById('badgeName').textContent = nm || 'Role confirmed';
    document.getElementById('badgeMeta').textContent = nm ? 'Role confirmed · Leading role' : 'Leading role · All five evenings';
    barcode(document.getElementById('barcode2'), 2525 + 7);
    TR(badge);
    form.hidden = true; badge.hidden = false;
    var r = badge.getBoundingClientRect();
    doFlash(r.left + r.width / 2, r.top + r.height / 3, { pre: true });
  });
})();
