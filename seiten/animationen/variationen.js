'use strict';
/* ═════════════════════════════════════════════════════════════════════════
   ✎ HIER VARIATIONEN EINTRAGEN – genutzt von variationen.html
   Jede Variation gehört zu einer Original-Idee aus ideen.js:
     spur  = Schlüssel der Tonspur (z. B. 'flute', 'trumpet', 'mosqfrog')
     idee  = Titel der Original-Idee genau wie in ideen.js (Titel statt Nummer, weil sich Nummern verschieben)
     title = Name der Variation, desc = kurze Beschreibung
     draw(c, s) = zeichnet wie bei den Ideen: s.t (Songzeit), s.bar, s.beat, s.phase (0…1 im Takt),
                  s.w, s.h (Größe), s.col (Spurfarbe), s.fg, s.bg (Bühnenfarben)
   ═════════════════════════════════════════════════════════════════════════ */

/* ---------- Flute 1 „Fallender Kreis mit Nachbildern“: gleiche Bewegung wie das Original, nur als Daten ----------
   Liefert für einen Zeitpunkt alle Kugeln: die Kugel in der Mitte (mid, o = wie voll 0…1) und die fliegenden (p = Fortschritt, down = fliegt unten raus).
   edge = wie weit oben/unten außerhalb des Bildes die Kugeln starten/verschwinden (in Radien) – für Variationen mit größeren Kugeln. */
function fallState(s, t = s.t, edge = 1) {
  const N = 8, T = s.bar / 2, step = T / N, D = T * .3;
  const r = Math.min(s.w, s.h) * .065, x = s.w / 2, mid = s.h * .5;
  const P = [-r * edge, mid, s.h + r * edge];
  const mod = (a, n) => ((a % n) + n) % n, n = Math.floor(t / T);
  const landed = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N);
  const departed = m => clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
  const out = [];
  let mf = n + 1 - mod(n + 1, 2);
  if (mf * T - D > t) mf -= 2;
  const o = (landed(mf) - departed(mf + 1)) / N;
  if (o > 0) out.push({ y: mid, a: Math.min(1, o), o: Math.min(1, o), mid: true });
  for (let m = n - 1; m <= n + 1; m++) {
    const q = mod(m, 2), y0 = P[q], y1 = P[q + 1];
    for (let i = 0; i < N; i++) {
      const t0 = m * T + i * step - D;
      if (t < t0 || t >= t0 + D) continue;
      const p = (t - t0) / D;
      out.push({ y: y0 + (y1 - y0) * p * p, a: .4, p, i, m, down: q === 1, mid: false });
    }
  }
  return { r, x, mid, step, T, out };
}
// Abstand zur Mitte: 0 = Mitte, 1 = Bildrand oben/unten
const fallDist = (s, y) => Math.min(1, Math.abs(y - s.h * .5) / (s.h * .5));
const lerp = (a, b, k) => a + (b - a) * k;
const SPACE = '#05060a';
const spaceBg = (c, s, top = SPACE, bot = SPACE) => { const g = c.createLinearGradient(0, 0, 0, s.h); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, s.w, s.h); };
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(.1, r), 0, Math.PI * 2); c.fill(); };
const mixHex = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), ch = sh => Math.round(lerp(A >> sh & 255, B >> sh & 255, k)); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
const F1 = 'Fallender Kreis mit Nachbildern';

/* ---------- Flute „Tonleiter“: gleicher Ablauf wie das Original, aber als Rückruf je Kugel ----------
   Pro halben Takt m füllt sich Spalte j = m mod COLS (8 Nachbilder im 16tel), im nächsten halben Takt fällt sie raus.
   cb.rest(j, o) = ruhende Kugel (o = wie voll), cb.fallIn(j, p, i) = Nachbild fällt von oben herein, cb.fallOut(j, p, i) = Nachbild verlässt die Stufe.
   dOut = Dauer des Wegs raus (Original: wie herein = 0,3 halbe Takte); länger für Variationen, in denen die Kugeln nach hinten wandern. */
function scaleEach(s, COLS, cb, dOut) {
  const N = 8, T = s.bar / 2, step = T / N, D = T * .3, DO = dOut || D, t = s.t, n = Math.floor(t / T);
  const mod = (a, k) => ((a % k) + k) % k;
  const landed = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N);
  const departed = m => clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
  const back = Math.ceil(DO / T) + 2;
  for (let m = n - back; m <= n + 1; m++) {
    if (m < 0) continue;
    const j = mod(m, COLS), o = (landed(m) - departed(m + 1)) / N;
    if (o > 0 && cb.rest) cb.rest(j, Math.min(1, o), m);
    for (let i = 0; i < N; i++) {
      const tIn = m * T + i * step - D, tOut = (m + 1) * T + i * step - D;
      if (t >= tIn && t < tIn + D && cb.fallIn) cb.fallIn(j, (t - tIn) / D, i, m);
      if (t >= tOut && t < tOut + DO && cb.fallOut) cb.fallOut(j, (t - tOut) / DO, i, m);
    }
  }
}
// Geometrie wie im Original: Spalten nebeneinander, jede Stufe tiefer
function scaleGeom(s, COLS) {
  const gap = s.w / COLS, r = Math.min(gap * .32, s.h * .055), hi = s.h * .22, lo = s.h * .78;
  return { gap, r, X: j => gap * (j + .5), Y: j => hi + (lo - hi) * j / (COLS - 1) };
}
const T1 = 'Tonleiter';

/* ---------- Flute 22 „Strichringe zur Mitte, versetzt“: gleicher Ablauf wie strokeRings(…, true), aber jeder Strich geht an eine eigene Zeichenfunktion ----------
   seg = { cx, cy, dx, dy (Richtung), inner, outer (Abstand zur Mitte), a (Deckkraft), k (Ring 0…15), i (Strich 0…7), q (Zeit im Durchlauf), T } */
const S22 = 'Strichringe zur Mitte, versetzt';
function strokeRingsEach(s, draw, stagger = true) {   // stagger = false: Idee 21 ohne Versatz
  const N = 8, RINGS = 16, T = s.bar / 2, step = T / N;
  const m0 = Math.min(s.w, s.h), cx = s.w / 2, cy = s.h / 2;
  const R0 = m0 * (stagger ? .11 : .07), RMAX = stagger ? Math.hypot(s.w, s.h) * .32 : m0 * .47, dr = (RMAX - R0) / (RINGS - 1), L = dr * (stagger ? 2.6 : 1.1);
  const GROW = step * .45, HALF = 8, FADE = m0 * .22;
  const ST = T * (RINGS - 1 - HALF) / (RINGS - 1), END = RINGS * T, OUT = dr * .25 / T;
  const [, q] = loop(s.t, RINGS * T);
  const FR = R0 * 1.1 + (RMAX * .6 - R0 * 1.1) * Math.min(q, HALF * T) / (RINGS * T);
  const u = cl01((q - HALF * T) / ((RINGS - HALF) * T));
  for (let k = 0; k < RINGS; k++) {
    const off = stagger ? VDC(k) : (k % 2) * .5, R = R0 + k * dr, t0 = stagger ? HALF * T + k * ST : HALF * T;
    const out = stagger ? OUT * Math.max(0, Math.min(q, t0) - k * T) : 0, peak = stagger ? R + OUT * Math.max(0, t0 - k * T) : RMAX;
    const pk = cl01((q - t0) / (END - t0)), drift = stagger ? (peak + L) * pk * pk * pk : (RMAX + L) * u * u * u, fadeOn = cl01((q - t0) / T);
    for (let i = 0; i < N; i++) {
      const tA = (k * N + i) * step; if (q < tA) continue;
      const r = R + out - drift, g = eOut(cl01((q - tA) / GROW));
      const outer = r + L / 2, inner = Math.max(0, outer - L * g);
      if (outer <= 0 || outer - inner < .5) continue;
      const a = (1 - fadeOn * (1 - cl01(r / FADE))) * (stagger ? eIO(cl01(r / FR)) : 1); if (a <= .01) continue;
      const ang = -Math.PI / 2 + (i + off) * Math.PI * 2 / N;
      draw({ cx, cy, dx: Math.cos(ang), dy: Math.sin(ang), inner, outer, a, k, i, q, T, m0, pull: stagger ? pk : u });
    }
  }
}

/* ---------- Hilfen, um eine Original-Idee unverändert zu zeichnen und dann zu färben, zu spiegeln oder mit Schweif zu versehen ---------- */
const K2 = 'Kreis zieht sich zusammen', K3 = 'Kreis wandert im Uhrzeigersinn', W12 = 'Welle läuft mit', SPI = 'Spirale nach innen', SPO = 'Spirale nach außen';
const ideaOf = title => IDEAS.flute.find(i => i.title === title);
const LAYERS = {};
function layer(key, s) {             // unsichtbare Zeichenfläche in Kastengröße (scharf auf Retina)
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(s.w * dpr)), H = Math.max(1, Math.round(s.h * dpr));
  const L = LAYERS[key] || (LAYERS[key] = document.createElement('canvas'));
  if (L.width !== W || L.height !== H) { L.width = W; L.height = H; }
  const x = L.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.shadowBlur = 0; x.clearRect(0, 0, W, H); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [L, x];
}
function paintIdea(key, s, title, t, fg, mod) { const [L, x] = layer(key, s); x.save(); ideaOf(title).draw(x, { ...s, t, fg, ...mod }); x.restore(); return [L, x]; }
// Schweif: die Idee zu früheren Zeitpunkten, immer blasser (col/alpha je Nachbild j, 0 = jetzt)
function trailLayer(s, title, n, dt, col, alpha, mod) {
  const [A, a] = layer('acc', s);
  for (let j = n - 1; j >= 0; j--) { const [L] = paintIdea('tmp', s, title, s.t - j * dt, col(j), mod); a.globalAlpha = alpha(j); a.drawImage(L, 0, 0, s.w, s.h); }
  a.globalAlpha = 1; return [A, a];
}
function tint(x, s, stops, R) {      // färbt alles Gezeichnete mit einem Verlauf von der Mitte nach außen
  const g = x.createRadialGradient(s.w / 2, s.h / 2, 0, s.w / 2, s.h / 2, R || Math.min(s.w, s.h) * .5);
  stops.forEach((col, k) => g.addColorStop(k / (stops.length - 1), col));
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, s.w, s.h); x.globalCompositeOperation = 'source-over';
}
/* ---------- Flute 2 und 3 mit einer Zeichenfunktion je Kugel (gleicher Ablauf wie in ideen.js) – für Schweife wie beim Labor-Kaleidoskop ---------- */
function k2Each(s, t, ball) {          // „Kreis zieht sich zusammen“
  const N = 8, T = s.bar / 2, step = T / N, D = T * .3, EARLY = step * .5;
  const m0 = Math.min(s.w, s.h), r = m0 * .055, R = m0 * .33, cx = s.w / 2, cy = s.h / 2;
  const ang = i => -Math.PI / 2 + i * Math.PI * 2 / N, n = Math.floor(t / T);
  const arrived = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N), left = m => clamp(Math.floor((t - m * T + EARLY) / step) + 1, 0, N);
  let mi = n - ((n % 2) + 2) % 2 + 2; while (mi * T - D > t) mi -= 2;
  const o = (arrived(mi) - left(mi + 1)) / N;
  if (o > 0) ball(cx, cy, Math.min(1, o), r, -1);
  const cyc = Math.floor((t + D) / (2 * T));
  for (let i = 0; i < N; i++) {
    const away = k => t >= 2 * k * T + i * step - D && t < (2 * k + 1) * T + i * step - EARLY + D;
    if (away(cyc) || away(cyc - 1)) continue;
    ball(cx + Math.cos(ang(i)) * R, cy + Math.sin(ang(i)) * R, .45, r, i);
  }
  for (let m = n - 1; m <= n + 1; m++) {
    const inward = ((m % 2) + 2) % 2 === 0;
    for (let i = 0; i < N; i++) {
      const t0 = m * T + i * step - (inward ? D : EARLY); if (t < t0 || t >= t0 + D) continue;
      const p = (t - t0) / D, k = inward ? 1 - p * p : 1 - (1 - p) * (1 - p);
      ball(cx + Math.cos(ang(i)) * R * k, cy + Math.sin(ang(i)) * R * k, .45, r, i);
    }
  }
}
function k3Each(s, t, ball) {          // „Kreis wandert im Uhrzeigersinn“
  const N = 8, T = s.bar / 2, step = T / N, D = T * .3, EARLY = step * .5;
  const m0 = Math.min(s.w, s.h), R = m0 * .2, r = m0 * .04;
  const dir = i => -Math.PI / 2 + i * Math.PI / 4, ap = R / (2 * Math.tan(Math.PI / 8));
  const H = j => { j = ((j % 8) + 8) % 8; let x = s.w / 2 - R / 2, y = s.h / 2 - ap; for (let q = 0; q < j; q++) { x += Math.cos(dir(2 + q)) * R; y += Math.sin(dir(2 + q)) * R; } return [x, y]; };
  const lp = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
  const n = Math.floor(t / T), K = Math.floor(n / 2);
  const arrived = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N), left = m => clamp(Math.floor((t - m * T + EARLY) / step) + 1, 0, N);
  for (let k = K - 1; k <= K + 1; k++) {
    const h = H(k), nx = H(k + 1), ring = i => [h[0] + Math.cos(dir(i)) * R, h[1] + Math.sin(dir(i)) * R];
    const o = (arrived(2 * k - 1) - left(2 * k)) / N;
    if (o > 0) ball(h[0], h[1], Math.min(1, o), r, -1, k, 0);
    for (let i = 0; i < N; i++) {
      const o0 = 2 * k * T + i * step - EARLY, o1 = o0 + D, c0 = (2 * k + 1) * T + i * step - D, c1 = c0 + D;
      if (t >= o0 && t < o1) { const p = (t - o0) / D; ball(...lp(h, ring(i), 1 - (1 - p) * (1 - p)), .45, r, i, k, 0); }
      else if (t >= o1 && t < c0) ball(...ring(i), .45, r, i, k, 0);
      else if (t >= c0 && t < c1) { const p = (t - c0) / D; ball(...lp(ring(i), nx, p * p), .45, r, i, k, p * p); }   // k = Takt (Schritt im Kreis), letzter Wert = Weg zur nächsten Mitte 0…1
    }
  }
}
// Schweif wie beim Labor-Kaleidoskop: dieselben Kugeln zu 6 früheren Zeitpunkten, jede etwas kleiner, blasser und im Farbton verschoben
function cometTrail(c, s, each, col, bg) {
  spaceBg(c, s, bg[0], bg[1]);
  const n = 6, dt = s.bar * .022;
  c.globalCompositeOperation = 'lighter';
  for (let j = n - 1; j >= 0; j--) {
    each(s, s.t - j * dt, (x, y, a, r, i) => {
      c.globalAlpha = Math.min(1, a * (j ? 1.4 : 2)) * (1 - j * .16);
      c.fillStyle = col(i, j / (n - 1));
      dot(c, x, y, r * (1 - j * .11));
    });
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
const pastellCol = (i, k) => mixHex('#6ff5e6', '#f2a0d6', Math.min(1, k + (i < 0 ? 0 : i / 7) * .35));
const marsCol = (i, k) => k < .5 ? mixHex('#ffd27a', '#ff7a2a', k * 2) : mixHex('#ff7a2a', '#2fbf9a', k * 2 - 1);
// Galaxie-Leuchten wie bei 16a: Idee weiß zeichnen, von innen nach außen färben (Kern warm-weiß → Gold → Violett → Blau) und weich glühen lassen
function galaxyIdea(c, s, title, R) {
  spaceBg(c, s, '#05060a', '#07070c');
  const [L, x] = paintIdea('tmp', s, title, s.t, '#fff');
  tint(x, s, ['#fff4d6', '#ffcf8a', '#9a8cff', '#4a6cff'], R || Math.hypot(s.w, s.h) * .45);
  const m0 = Math.min(s.w, s.h), cg = c.createRadialGradient(s.w / 2, s.h / 2, 0, s.w / 2, s.h / 2, m0 * .25);
  cg.addColorStop(0, 'rgba(255,230,190,.3)'); cg.addColorStop(1, 'rgba(255,230,190,0)'); c.fillStyle = cg; c.fillRect(0, 0, s.w, s.h);
  c.globalCompositeOperation = 'lighter'; c.shadowColor = '#ffcf8a'; c.shadowBlur = m0 * .03;
  c.drawImage(L, 0, 0, s.w, s.h);
  c.shadowBlur = 0; c.globalCompositeOperation = 'source-over';
}
// Doppelhelix aus „Welle läuft mit“: Welle + Spiegelbild in einem Streifen der Höhe h ab y0
function helix(c, s, y0, h, colA, colB) {
  const w = ideaOf(W12), ss = { ...s, h };
  c.save(); c.translate(0, y0); w.draw(c, { ...ss, fg: colA }); c.translate(0, h); c.scale(1, -1); w.draw(c, { ...ss, fg: colB }); c.restore();
}
/* ---------- Gestreckt mit Hüpfer (1i, 1j, 1k): side 0 = senkrecht, 1 = je Kugel abwechselnd rechts/links, 2 = je Runde abwechselnd ---------- */
function hopFall(c, s, side) {
  const N = 8, T = s.bar / 2, step = T / N, D = T * .3, t = s.t;
  const r = Math.min(s.w, s.h) * .065, x0 = s.w / 2, mid = s.h * .5, top = -r, bot = s.h + r, H = s.h * .16;
  const ball = (x, y, k, dx, dy) => ovalMove(c, x, y, r, 1 + .55 * k, dx, dy);
  c.fillStyle = s.fg; c.globalAlpha = .4;
  const m0 = Math.floor(t / T), m = m0 - (((m0 % 2) + 2) % 2);   // Gruppen starten in geraden Halbtakten
  for (let g = m - 2; g <= m + 2; g += 2) {
    for (let i = 0; i < N; i++) {
      const dir = side === 2 ? ((((g / 2) % 2) + 2) % 2 ? 1 : -1) : (i % 2 ? -1 : 1);   // 2 = ganze Runde gleich, abwechselnd links/rechts
      const arr = g * T + i * step, X = (side ? 1 : 0) * dir * s.w * .22, x1 = x0 + X;   // Landepunkt
      if (t >= arr - D && t < arr) {                // reinfallen
        const u = ((t - arr + D) / D) ** 2; ball(x0, top + (mid - top) * u, Math.sin(Math.PI * u), 0, 1);
      } else if (t >= arr && t < arr + T) {         // Hüpfer: einen halben Takt, Bogen zur Seite (oder senkrecht)
        const v = (t - arr) / T, h = 4 * v * (1 - v), vy = -H * 4 * (1 - 2 * v), vx = X || 1e-9;
        ball(x0 + X * v, mid - H * h, Math.sin(Math.PI * h) * .6, X ? vx : 0, X ? vy : (v < .5 ? -1 : 1));
      } else if (t >= arr + T && t < arr + T + D) { // rausfallen wie vorher
        const u = ((t - arr - T) / D) ** 2; ball(x1, mid + (bot - mid) * u, Math.sin(Math.PI * u), 0, 1);
      }
    }
  }
  c.globalAlpha = 1;
}
/* ---------- Bewegung als Oval: je schneller, desto länger in Flugrichtung (Fläche bleibt gleich) ---------- */
function ovalMove(c, x, y, r, st, dx, dy) {
  c.beginPath(); c.ellipse(x, y, r * st, r / Math.sqrt(st), Math.atan2(dy, dx), 0, Math.PI * 2); c.fill();
}
/* ---------- Vorhang mit 3 Tonleitern (7i, 7j, 7m) mit Zeichenfunktion je Kugel: rev = vorne/hinten getauscht, stagger = nacheinander ---------- */
function curtainCascade(s, rev, stagger, paint) {
  const COLS = 8, B = 3, N = 8, T = s.bar / 2, step = T / N, D = T * .3, t = s.t, n = Math.floor(t / T);
  const r0 = .07, bandH = 1.84 / B, zj = rev ? j => (COLS - 1 - j) * .9 : j => j * .42;
  const Y = (b, j) => -.92 + b * bandH + bandH * (.18 + .64 * j / (COLS - 1));
  const mod = (a, k) => ((a % k) + k) % k;
  const landed = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N), departed = m => clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
  const fly = (j, z, k, t0base) => {
    const from = k ? Y(k - 1, j) : -curtainOff(z, r0), to = k < B ? Y(k, j) : curtainOff(z, r0);
    for (let i = 0; i < N; i++) { const t0 = t0base + i * step - D; if (t < t0 || t >= t0 + D) continue; const p = (t - t0) / D; paint(from + (to - from) * p * p, z, .4, r0, { j, b: k, rest: false, p }); }
  };
  if (stagger) {
    for (let m = n - B - 1; m <= n + 1; m++) {
      if (m < 0) continue;
      const j = mod(m, COLS), z = zj(j);
      for (let b = 0; b < B; b++) { const o = (landed(m + b) - departed(m + b + 1)) / N; if (o > 0) paint(Y(b, j), z, Math.min(1, o), r0, { j, b, rest: true }); }
      for (let k = 0; k <= B; k++) fly(j, z, k, (m + k) * T);
    }
  } else {
    for (let j = COLS - 1; j >= 0; j--) {
      const z = zj(j);
      let m = n - mod(n - j, COLS); if ((m + COLS) * T - D <= t) m += COLS;
      const o = clamp(1 - (departed(m) - landed(m)) / N, 0, 1);
      for (let b = 0; b < B; b++) paint(Y(b, j), z, o, r0, { j, b, rest: true });
      for (let k = 0; k <= B; k++) fly(j, z, k, m * T);
    }
  }
}
const glowBall = (c, s, col, blur) => { c.fillStyle = col; c.shadowColor = col; c.shadowBlur = Math.min(s.w, s.h) * blur; };
const warmCool = k => `hsl(${(395 - 185 * cl01(k)) % 360} 88% 62%)`;   // 0 = Orange … 1 = Blau (über Rot, Magenta, Violett)

/* ---------- Flute 9 „Linien ziehen sich auf“ mit Zeichenfunktion je Linie (gleiche Linien wie das Original) ----------
   L = { x (0…1), tail, head (0…1 von oben), lane, i, k, growing } */
const L9 = 'Linien ziehen sich auf';
function lineEach(s, draw) {
  const idea = ideaOf(L9), N = 8, T = s.bar / 2, step = T / N, D = step * 2.5, lanes = 18;
  const ease = p => 1 - (1 - p) * (1 - p), cyc = Math.floor(s.t / (2 * T));
  for (const k of [cyc - 1, cyc]) {
    if (k < 0) continue;
    const t0 = k * 2 * T;
    for (let i = 0; i < N; i++) {
      const tIn = t0 + i * step, tOut = t0 + T + i * step;
      if (s.t < tIn || s.t >= tOut + D) continue;
      const gi = clamp((s.t - tIn) / D, 0, 1), head = ease(gi), tail = ease(clamp((s.t - tOut) / D, 0, 1));
      if (head <= tail) continue;
      const lane = noRepeat(idea.picks, k * N + i, lanes, N, 3);
      draw({ x: (lane + .5) / lanes, tail, head, lane, i, k, growing: gi < 1 });
    }
  }
}

/* ---------- Flute 18 „Rechteckige Spirale“ mit Zeichenfunktion je Kugel (gleicher Ablauf wie rectSpiralRun) ----------
   draw(x, y, r, a, b, speed, dx, dy, u) – speed 0 = ruht, dx/dy = Flugrichtung, u = 0 außen … 1 Mitte */
const R18 = 'Rechteckige Spirale';
const NOOP = new Proxy({}, { get: () => () => {}, set: () => true });
function rectEach(s, draw) {
  const P = FPC[17].def, path = rectSpiralPath(s.w, s.h, P.count);
  if (path.end == null) rectSpiralRun(NOOP, s, P, path, false);   // berechnet einmalig das Endstück der Bahn (wird am Pfad gespeichert)
  const N = 8, T = s.bar / 2, step = T / N, D = T * SPEEDF[P.speed];
  const { g } = path, p0 = path.pts[0], p1 = path.pts[1], pts = path.pts.slice(1), L = pts.length - 1, SH = .45;
  const r0 = g * .3, hor = Math.abs(p1[0] - p0[0]) > Math.abs(p1[1] - p0[1]), start = hor ? [-r0 * 1.5, p0[1]] : [p0[0], -r0 * 1.5];
  const dir = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const dl = dir(pts[L - 1], pts[L]), dp = dir(pts[L - 2], pts[L - 1]), cw = Math.abs(-dp[1] - dl[0]) + Math.abs(dp[0] - dl[1]) < .01;
  const dn = cw ? [-dl[1], dl[0]] : [dl[1], -dl[0]], END = [pts[L][0] + dn[0] * path.end, pts[L][1] + dn[1] * path.end];
  const pos = u => {
    if (u >= L) { const f = Math.min(1, u - L); return [pts[L][0] + (END[0] - pts[L][0]) * f, pts[L][1] + (END[1] - pts[L][1]) * f]; }
    const i = Math.floor(u), f = u - i, a = i < 0 ? start : pts[i], b = pts[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  const emit = (u, al, b, speed) => {
    let rr = r0 * Math.pow(SH, clamp(u, 0, L) / L); if (u > L) rr *= Math.max(0, 1 - (u - L) ** 2);
    if (rr < .3 || al <= 0) return;
    const [x, y] = pos(u), A = pos(Math.max(-1, u - .02)), B = pos(Math.min(L + 1, u + .02));
    draw(x, y, rr, al, b, speed, B[0] - A[0], B[1] - A[1], clamp(u / L, 0, 1));
  };
  const t = s.t, n = Math.floor(t / T);
  const landed = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N), departed = m => clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
  for (let b = Math.max(0, n - L - 3); b <= n + 1; b++) {
    if (b % 2) continue;
    for (let m = Math.max(b, n - 1); m <= n + 1; m++) {
      const to = m - b, o = (landed(m) - departed(m + 1)) / N;
      if (o > 0) emit(to, Math.min(1, o), b, 0);
      for (let i = 0; i < N; i++) { const t0 = m * T + i * step - D; if (t < t0 || t >= t0 + D) continue; const p = (t - t0) / D; emit(to - 1 + p * p * (3 - 2 * p), .4, b, 6 * p * (1 - p)); }
    }
  }
}
const S21 = 'Strichringe zur Mitte';
// Spirale nach außen mit 4 Armen (wie 17b) in eine beliebige Zeichenfläche
function fourArms(x, s, t, fg, arms = 4) {   // arms = 2: zwei Arme, genau gegenüber
  for (let k = 0; k < arms; k++) { x.save(); x.translate(s.w / 2, s.h / 2); x.rotate(k * Math.PI * 2 / arms); x.translate(-s.w / 2, -s.h / 2); ideaOf(SPO).draw(x, { ...s, t, fg: typeof fg === 'function' ? fg(k) : fg }); x.restore(); }
  x.globalAlpha = 1;
}
const BOKEH = ['#ffb347', '#ff7a3d', '#3fd0c9', '#ffd27a', '#d65cff', '#ff9a5a', '#5aa8ff', '#ff5f8f'];
/* ---------- Frog & Building ---------- */
const ideaIn = (spur, title) => IDEAS[spur].find(i => i.title === title);
// Zeichenfläche „verkleiden“: Linienstärke skalieren, Farbe je Strich, Transformation je Pfad, Punkte verzerren – die Idee selbst bleibt unverändert
function wrapCtx(c, h) {
  let nS = 0, nB = 0;
  return new Proxy(c, {
    get(t, k) {
      if (k === 'stroke') return (...a) => { if (h.stroke) t.strokeStyle = h.stroke(nS); nS++; t.stroke(...a); };
      if (k === 'beginPath') return () => { if (h.begin) h.begin(nB); nB++; t.beginPath(); };
      if ((k === 'moveTo' || k === 'lineTo') && h.pt) return (x, y) => { const q = h.pt(x, y); t[k](q[0], q[1]); };
      const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
    },
    set(t, k, v) { if (k === 'lineWidth' && h.lw) v *= h.lw; if (k === 'strokeStyle' && h.stroke) return true; t[k] = v; return true; },
  });
}
// Idee in eine Zeichenfläche malen und mit Verlauf von innen nach außen färben, dann aufs Bild
function tintedIdea(c, s, spur, title, stops, ctxMod, R) {
  const [L, x] = layer('tmp', s); x.save(); ideaIn(spur, title).draw(ctxMod ? ctxMod(x) : x, { ...s, fg: '#fff' }); x.restore();
  tint(x, s, stops, R); c.drawImage(L, 0, 0, s.w, s.h);
}
const FE = 'Echo', FV = 'Verzerrter Kreis', BT = 'Teilen und wieder verschmelzen';
// Building 1 „Teilen und wieder verschmelzen“ – gleicher Ablauf, mit Stellschrauben:
// O.rad(r, n) = Kugelgröße bei n Kugeln, O.boost = wie viel größer beim Zusammenfließen, O.wob = Stärke des Wackelns, O.color(balls, s) = Farbe,
// O.softEnd = am Ende nicht rausfliegen, sondern teilen und auflösen, O.render(c, balls, info) = eigene Darstellung statt Metaballs, O.post = danach zeichnen (info.b = Schlag im Takt, info.last = letzte Runde)
function buildingRun(c, s, O) {
    const B = s.beat, ROUNDS = 6;
    const [kk, pp] = loop(s.t, s.bar * ROUNDS, s.bar * 18 + s.beat);   // 6 Takte, beginnt mit dem Building-Einsatz (Takt 19.2)
    const r0 = Math.min(ROUNDS - 1, Math.floor(pp / s.bar)), b = (pp - r0 * s.bar) / B;
    const m0 = Math.min(s.w, s.h), r = m0 * .085;
    const rad = n => O.rad ? O.rad(r, n) : r * Math.sqrt(2 / n);          // alle Kugeln zusammen haben immer gleich viel Fläche wie 2 große
    const count = rd => 4 + 2 * rd;                 // Runde 0 → 4 Kugeln, dann 6, 8, 10 …
    const lerp = (A, Z, e) => [A[0] + (Z[0] - A[0]) * e, A[1] + (Z[1] - A[1]) * e];
    const mid = (A, Z) => lerp(A, Z, .5);
    const centroid = L => [L.reduce((v, P) => v + P[0], 0) / L.length, L.reduce((v, P) => v + P[1], 0) / L.length];
    const keepIn = P => [Math.min(s.w * .65, Math.max(s.w * .35, P[0])), Math.min(s.h * .62, Math.max(s.h * .38, P[1]))];
    const R = (rd, i) => rnd(kk * 10 + rd, i, 23);
    const split = (M, rd) => {                      // wohin sich die Kugeln verteilen: ein lockerer Ring, je mehr Kugeln, desto weiter
      const n = count(rd), a0 = R(rd, 50) * Math.PI * 2, rr = rad(n);
      const cy0 = rd === 3 ? s.h * .66 : rd === 4 ? s.h * .36 : M[1];   // 4. Mal: Kugeln wandern nach unten · 5. Mal: wieder nach oben · 6. Mal: wie gewohnt
      const vf = rd === 3 || rd === 4 ? .6 : 1;      // dabei etwas flacher, damit der Ring ins Bild passt
      return Array.from({ length: n }, (_, j) => {
        const a = a0 + j * Math.PI * 2 / n + (R(rd, 60 + j) - .5) * (Math.PI / n), d = m0 * (.16 + .018 * n) * (.8 + .4 * R(rd, 90 + j));
        if (rd === ROUNDS - 1 && !O.softEnd) { const D = Math.hypot(s.w, s.h) * (.56 + .12 * R(rd, 90 + j)); return [M[0] + Math.cos(a) * D, M[1] + Math.sin(a) * D]; }   // zum Schluss fliegen alle aus dem Bild
        return [Math.min(s.w - rr, Math.max(rr, M[0] + Math.cos(a) * d * 1.25)), Math.min(s.h - rr, Math.max(rr, cy0 + Math.sin(a) * d * vf))];
      });
    };
    // Runde 0: zwei Kugeln kommen herein (wie Idee 1)
    let P1, P2;
    for (let q = 0; q < 20; q++) {
      P1 = [s.w * (.2 + .6 * R(0, q * 4)), s.h * (.25 + .5 * R(0, q * 4 + 1))];
      P2 = [s.w * (.2 + .6 * R(0, q * 4 + 2)), s.h * (.25 + .5 * R(0, q * 4 + 3))];
      if (Math.hypot(P1[0] - P2[0], P1[1] - P2[1]) > m0 * .4) break;
    }
    // Verlauf bis zur aktuellen Runde: Mitte M und die Kugeln Q nach dem Teilen
    let M = mid(P1, P2), Q = split(M, 0), prevQ = null, grpA = null, grpB = null;
    for (let rd = 1; rd <= r0; rd++) {
      const o = Q.map((_, i) => i);                 // zufällig in zwei Hälften aufteilen
      for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(R(rd, i) * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      prevQ = Q; grpA = o.slice(0, o.length / 2); grpB = o.slice(o.length / 2);
      M = keepIn(mid(centroid(grpA.map(i => Q[i])), centroid(grpB.map(i => Q[i]))));
      Q = split(M, rd);
    }
    const balls = [];
    const wob = (P, i, amp) => amp <= 0 ? P : [P[0] + amp * Math.sin(s.t * 38 + i * 2.1) * (.7 + .3 * Math.sin(s.t * 11 + i)), P[1] + amp * Math.cos(s.t * 45 + i * 1.3) * (.7 + .3 * Math.cos(s.t * 13 + i))];
    const A = m0 * .008 * (O.wob ?? 1);                            // wie stark sie wackeln – ab dem Auseinandergehen bis zum nächsten Zusammenfließen
    if (b < 2.15) {
      if (r0 === 0) {
        const far = Math.hypot(s.w, s.h) * .75, from = (P, i) => { const a = R(0, 100 + i) * Math.PI * 2; return [P[0] + Math.cos(a) * far, P[1] + Math.sin(a) * far]; };
        const j = eIn(seg(b, 1.5, 2));
        balls.push([...lerp(lerp(from(P1, 0), P1, eOut(seg(b, 0, .4))), M, j), r * (1 + (O.boost || 0) * j)]);
        if (b >= 1) balls.push([...lerp(lerp(from(P2, 1), P2, eOut(seg(b, 1, 1.4))), M, j), r * (1 + (O.boost || 0) * j)]);
      } else {
        const rr = rad(prevQ.length), j = eIn(seg(b, 1.6, 2.05));   // Hälfte A auf Schlag 1, Hälfte B auf Schlag 2, dann alles zusammen
        const mA = centroid(grpA.map(i => prevQ[i])), mB = centroid(grpB.map(i => prevQ[i]));
        const go = (grp, m, t0, t1) => grp.forEach((i, n) => {
          const st = t0 + (t1 - t0) * .25 * rnd(kk * 10 + r0, 200 + i, 24);   // nicht alle ganz gleichzeitig – wirkt lebendiger
          const e = eIn(seg(b, st, t1));
          balls.push([...lerp(lerp(wob(prevQ[i], i, A * (1 - seg(b, st, st + .2))), m, e), M, j), rr * (1 + (O.boost || 0) * j)]);   // wackeln, bis sie losfliegen
        });
        go(grpA, mA, 0, .85); go(grpB, mB, .85, 1.6);
      }
    } else {
      const last = r0 === ROUNDS - 1, rr = rad(Q.length);
      const e = last && !O.softEnd ? seg(b, 2.15, 4) ** 1.4 : eOut(seg(b, 2.15, 3.85));   // in mehr Kugeln teilen · zum Schluss gemächlich aus dem Bild
      const amp = A * seg(b, 2.15, 2.5);            // schon auf dem Weg nach außen leicht wackeln
      const fade = last && O.softEnd ? 1 - eIn(seg(b, 2.5, 3.95)) : 1;   // sanftes Ende: teilen sich normal und lösen sich auf
      Q.forEach((P, i) => balls.push([...wob(lerp(M, P, e), i, amp), rr * (1 + (O.boost || 0) * (1 - e)) * fade]));
    }
    const info = { b, r0, last: r0 === ROUNDS - 1, kk };
    if (O.render) O.render(c, balls, info);
    else { c.fillStyle = O.color ? O.color(balls, s) : s.fg; metaballs(c, s.w, s.h, balls, Math.max(3, s.w / 120)); }
    if (O.post) O.post(c, balls, info);
    c.globalAlpha = 1;
}
// Frog 2 „Verzerrter Kreis“ – gleicher Ablauf wie in ideen.js, mit Stellschrauben:
// O.kick = false: kein Zucken auf dem Schlag (gleichmäßig) · O.K = Anzahl Abbilder · O.center(t, f) = Versatz der Mitte je Abbild (f = 0 außen … 1 innerstes)
function fvRun(c, s, O = {}) {
  const B = s.beat, F = frogSeq(s), g = F.g, m0 = Math.min(s.w, s.h);
  const R = m0 * (.04 + .3 * eOut(g)), lw = m0 * (.014 + .03 * g), K = O.K || 7;
  const ring = (t, sc, cx, cy) => {
    const kick = O.kick === false ? .5 : Math.exp(-(((t % B) + B) % B) / B * 5);
    const A = R * (.04 + .4 * g * g) * (.7 + .6 * kick) * sc;
    c.beginPath();
    for (let q = 0; q <= 360; q++) {
      const a = q / 360 * Math.PI * 2;
      let d = .45 * Math.sin(6 * a + t * 7) + .3 * Math.sin(11 * a - t * 11) + .25 * Math.sin(23 * a + t * 19);
      d = d > 0 ? d * (1 + d) : d;
      const r = Math.max(.5, R * sc + A * d);
      q ? c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    c.closePath(); c.stroke();
  };
  c.strokeStyle = s.fg; c.lineJoin = 'round';
  for (let i = K - 1; i >= 0; i--) {
    const f = i / (K - 1), tt = s.t - i * .045 * 6 / (K - 1), o = O.center ? O.center(tt, f) : [0, 0];
    c.globalAlpha = cl01(g / .12) * (i ? .7 * (1 - f) ** 1.3 + .08 : 1);
    c.lineWidth = Math.max(.6, lw * (1 - .85 * f));
    ring(tt, 1 - .8 * f, s.w / 2 + o[0], s.h / 2 + o[1]);
  }
  c.globalAlpha = 1;
}
// Echo im Raum: jeder Echo-Kreis bekommt eine Höhe (je nach Alter a = 0 neu/innen … 1 alt/außen) – so entsteht ein Berg, ein Vulkan oder ein Trichter
function echoSpace(c, s, height, idea = ideaIn('frog', FE)) {
  spaceBg(c, s, '#05060a', '#0b0d14');
  const base = c.getTransform(), cx = s.w / 2, cy = s.h / 2, m0 = Math.min(s.w, s.h), step = s.beat / 2, F = frogSeq(s);
  const tilt = .36 + .1 * Math.sin(s.t / (s.bar * 8) * Math.PI * 2), t0 = s.t - Math.floor(s.t / step) * step;
  const W = wrapCtx(c, { begin: n => { const a = (t0 + n * step) / F.L; c.setTransform(base); c.translate(cx, cy + m0 * .14); c.scale(1.12, tilt); c.translate(-cx, -cy - height(a, F.g, m0) / tilt); } });
  c.shadowColor = '#ffcf8a'; c.shadowBlur = m0 * .02;
  idea.draw(W, { ...s, fg: '#ffe2b0' });
  c.setTransform(base); c.shadowBlur = 0;
}
// Kamerafahrt für die Videoidee „Strichringe → Echo mit Mosquito-Dellen“: k = 0 → Blick von oben (genau das Original „Echo mit Mosquito-Delle“),
// k = 1 → Blick von der Seite, genau wie Variation 1d „Im Raum – Vulkan mit Dellen“. Dazwischen kippt die Kamera weich, der Berg wächst, Farben und Schein blenden über.
// warme Farbe der Kamerafahrt in den Videoideen – bewusst wenig gesättigt, damit der Schein auf Schwarz nicht rötlich-braun wirkt
const MF_WARM = '#fff0d8', MF_GLOW = '#fff3e2';
const MF_VOLCANO = (a, g, m0) => m0 * .42 * eOut(g) * (1 - Math.min(1, a)) ** 1.6;
function echoCam(c, s, k, flat = 0) {          // flat 0 … 1: der Berg sinkt zur flachen Scheibe zusammen
  const e = eIO(cl01(k)), idea = ideaIn('mosqfrog', MF);
  if (e <= 0) { idea.draw(c, s); return; }
  c.save(); c.globalAlpha = e; spaceBg(c, s, '#05060a', '#0b0d14'); c.restore();
  const base = c.getTransform(), cx = s.w / 2, cy = s.h / 2, m0 = Math.min(s.w, s.h), step = s.beat / 2, F = frogSeq(s);
  const tilt1 = .36 + .1 * Math.sin(s.t / (s.bar * 8) * Math.PI * 2), tilt = 1 + (tilt1 - 1) * e, sx = 1 + .12 * e, oy = m0 * .14 * e;
  const t0 = s.t - Math.floor(s.t / step) * step;
  const W = wrapCtx(c, { begin: n => { const a = (t0 + n * step) / F.L; c.setTransform(base); c.translate(cx, cy + oy); c.scale(sx, tilt); c.translate(-cx, -cy - MF_VOLCANO(a, F.g, m0) * e * (1 - flat) / tilt); } });
  const fg = /^#[0-9a-f]{6}$/i.test(s.fg) ? mixHex(s.fg, MF_WARM, e) : (e < .5 ? s.fg : MF_WARM);
  c.shadowColor = MF_GLOW; c.shadowBlur = m0 * .02 * e;
  idea.draw(W, { ...s, fg });
  c.setTransform(base); c.shadowBlur = 0;
}
// Echo mit gestrichelten Kreisen oder Punkten: Strichmuster passt sich der Liniendicke jedes Kreises an und dreht sich langsam
function echoDash(c, s, dash, cap) {
  const W = wrapCtx(c, {});
  const st = W.stroke;
  const P = new Proxy(W, { get(t, k) { if (k === 'stroke') return () => { const lw = c.lineWidth; c.setLineDash(dash(lw)); c.lineDashOffset = -s.t / s.bar * lw * 6; c.lineCap = cap; st(); }; return t[k]; }, set(t, k, v) { t[k] = v; return true; } });
  ideaIn('frog', FE).draw(P, s);
  c.setLineDash([]); c.lineDashOffset = 0; c.lineCap = 'butt';
}
// Building: Metaballs in eine eigene Zeichenfläche (für Schein, Spiegelung)
function blobLayer(s, balls, col) { const [L, x] = layer('tmp', s); x.fillStyle = col; metaballs(x, s.w, s.h, balls, Math.max(3, s.w / 120)); return L; }
const centroidOf = balls => balls.length ? [balls.reduce((v, b) => v + b[0], 0) / balls.length, balls.reduce((v, b) => v + b[1], 0) / balls.length] : [0, 0];
// Staub beim Auflösen am Ende (sanftes Ende)
function dustEnd(c, s, balls, info, col) {
  if (!info.last || info.b < 2.4) return;
  const p = seg(info.b, 2.4, 4), m0 = Math.min(s.w, s.h);
  c.fillStyle = col;
  balls.forEach((b, i) => { for (let k = 0; k < 16; k++) {
    const a = rnd(i, k, 61) * Math.PI * 2, d = (rnd(i, k, 62) * .8 + .2) * m0 * .12 * eOut(p);
    c.globalAlpha = (1 - p) * .7; dot(c, b[0] + Math.cos(a) * d, b[1] + Math.sin(a) * d - m0 * .05 * p, m0 * .004 * (1 + rnd(i, k, 63)));
  } });
  c.globalAlpha = 1;
}
const MF = 'Echo mit Mosquito-Delle';
// Farbe je Richtung: wo die Dellen drücken, wird die Linie farbig (Kegelverlauf um die Mitte)
function dentGradient(c, s, push, base, hot) {
  if (!c.createConicGradient) return base;
  const g = c.createConicGradient(0, s.w / 2, s.h / 2), m0 = Math.min(s.w, s.h), dents = (push || []).filter(d => d.A > .3);
  for (let j = 0; j <= 72; j++) {
    const th = j / 72 * Math.PI * 2; let D = 0;
    for (const dn of dents) { const d = Math.abs(((th - dn.phi) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); D += dn.A * Math.exp(-(d / dn.sig) * (d / dn.sig)); }
    g.addColorStop(j / 72, mixHex(base, hot, cl01(D / (m0 * .12))));
  }
  return g;
}
// Spirale nach außen (4 Arme): jede Kugel als Licht, das umso schärfer wird, je näher (größer) sie ist – hinten unscharfer Schein, vorne klare Kugel
function sharpArms(c, s, colorFn, arms = 4) {
  const m0 = Math.min(s.w, s.h), RS = m0 * .055; let r = 0, arm = 0;
  const P = new Proxy(c, { get(t, k) {
    if (k === 'arc') return (x, y, rr) => { r = rr; };
    if (k === 'beginPath') return () => {};
    if (k === 'fill') return () => {
      const q = cl01(r / RS), Rb = r * (1 + 3.2 * (1 - q)), col = colorFn(q, arm), g = t.createRadialGradient(0, 0, 0, 0, 0, Rb);
      g.addColorStop(0, col); g.addColorStop(.12 + .8 * q, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      const a = t.globalAlpha; t.globalAlpha = Math.min(1, a * 1.7) * (.4 + .6 * q); t.fillStyle = g; t.beginPath(); t.arc(0, 0, Rb, 0, Math.PI * 2); t.fill(); t.globalAlpha = a;
    };
    const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
  }, set(t, k, v) { t[k] = v; return true; } });
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < arms; k++) { arm = k; c.save(); c.translate(s.w / 2, s.h / 2); c.rotate(k * Math.PI / 2); c.translate(-s.w / 2, -s.h / 2); ideaOf(SPO).draw(P, { ...s, fg: '#fff' }); c.restore(); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// Verzerrter Ring wie bei Frog 2 (Rand zittert wie eine Frequenz); sy = Stauchung in der Höhe (für Ringe im Raum)
function fvRing(c, cx, cy, R, A, t, sy = 1) {
  c.beginPath();
  for (let q = 0; q <= 180; q++) {
    const a = q / 180 * Math.PI * 2;
    let d = .45 * Math.sin(6 * a + t * 7) + .3 * Math.sin(11 * a - t * 11) + .25 * Math.sin(23 * a + t * 19);
    d = d > 0 ? d * (1 + d) : d;
    const r = Math.max(.5, R + A * d), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * sy;
    q ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.closePath();
}
// Turm aus Ringen, der dauerhaft nach oben wächst; die Kamera fährt mit. Alle halben Schläge kommt oben ein neuer Ring dazu (wie beim Echo).
// Die Breite hängt von der Höhe ab → der Turm wird mal weit, mal eng. O.distort = verzerrte Ringe (Frog 2), O.sway = seitliches Schwanken, O.col(age01) = Farbe,
// O.echo = Größe und Anzahl wie beim Echo (wächst mit dem Frog-Ablauf), O.dents = Mosquito-Dellen, O.boost(u, y) = 0 … 1 zusätzliches Leuchten je Ring (Videoidee 3)
function ringTower(c, s, O) {
  spaceBg(c, s, '#05060a', '#0b0d14');
  const m0 = Math.min(s.w, s.h), step = s.beat / 2, F = frogSeq(s), v = m0 * .05 / step, headY = s.h * .3;
  const tilt = .3 + .08 * Math.sin(s.t / (s.bar * 8) * Math.PI * 2), headH = s.t * v, n0 = Math.floor(s.t / step);
  c.lineJoin = 'round';
  const dents = O.dents ? (mosqDents(s) || []).filter(d => d.A > .3) : [];
  for (let n = n0 - 70; n <= n0; n++) {             // von unten (alt) nach oben (neu) zeichnen
    const h = n * step * v, y = headY + (headH - h), age = s.t - n * step;
    if (y > s.h + m0 * .6 || age < 0) continue;
    const u = h / m0, shape = cl01(.5 + .3 * Math.sin(u * 2.1) + .2 * Math.sin(u * 5.3 + 1));   // mal auseinander, mal zusammen
    const grow = eOut(cl01(age / (s.beat * 1.1)));
    // O.echo: Größe wie beim Echo – je älter ein Kreis, desto größer; und nur so viele Kreise, wie das Echo gerade hat (wächst im Frog-Ablauf, beim Wechsel fällt es zurück)
    // O.echo: Größe folgt dem Echo – ein Kreis wächst, solange der Frog-Abschnitt anhält (bis höchstens so weit wie das Echo gerade reicht);
    // fällt das Echo beim Wechsel zurück, wandern die Kreise wieder nach innen. Es verschwindet nichts, der Turm läuft weiter.
    const R = O.echo ? (m0 * .03 + m0 * .42 * Math.pow(Math.min(age, F.g * F.L) / F.L, .75)) * (.8 + .2 * shape) * (.6 + .4 * grow)
                     : m0 * (.05 + .3 * shape) * grow * (1 + .2 * cl01(age / F.L)) * (.85 + .3 * F.g);
    const ev = 1;
    const x = s.w / 2 + (O.sway ? O.sway(u, s.t) : 0), fade = (1 - cl01((y - headY) / (s.h * .8))) * ev;
    if (R < .5 || fade <= 0) continue;
    const col = O.col(cl01(age / (s.beat * 12)));
    const bo = O.boost ? O.boost(u, y) : 0;
    c.strokeStyle = bo > .01 ? toWhite(col, Math.min(1, bo * .8)) : col; c.shadowColor = bo > .01 ? '#ffd9a0' : col; c.shadowBlur = m0 * .015 * (1 + 4 * bo);
    c.globalAlpha = Math.min(1, fade * (.35 + .65 * grow) * (1 + 1.5 * bo)); c.lineWidth = Math.max(.7, m0 * .012 * (.5 + .9 * shape)) * (1 + .8 * bo);
    if (O.distort) fvRing(c, x, y, R, R * (.08 + .3 * F.g * F.g), s.t - age * .3, tilt);
    else if (dents.length) {                          // Mosquito-Dellen drücken in den Ring (wie beim Echo mit Delle)
      const gr = eIO(cl01((R - m0 * .05) / (m0 * .55)));
      c.beginPath();
      for (let j = 0; j <= 120; j++) { const th = j / 120 * Math.PI * 2; let D = 0;
        for (const dn of dents) { const d = Math.abs(((th - dn.phi) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); D += dn.A * Math.exp(-(d / dn.sig) * (d / dn.sig)); }
        const rr = Math.max(.5, R - D * gr); j ? c.lineTo(x + Math.cos(th) * rr, y + Math.sin(th) * rr * tilt) : c.moveTo(x + Math.cos(th) * rr, y + Math.sin(th) * rr * tilt); }
    }
    else { c.beginPath(); c.ellipse(x, y, R, R * tilt, 0, 0, Math.PI * 2); }
    c.stroke();
  }
  c.shadowBlur = 0; c.globalAlpha = 1;
}
// Farbe (#rrggbb oder rgb(…)) Richtung Weiß aufhellen, k = 0 … 1
function toWhite(col, k) {
  const m = /^#([0-9a-f]{6})$/i.exec(col), v = m ? [0, 8, 16].map(sh => parseInt(m[1], 16) >> (16 - sh) & 255) : (col.match(/\d+/g) || [255, 255, 255]).slice(0, 3).map(Number);
  return `rgb(${v.map(x => Math.round(x + (255 - x) * k)).join(',')})`;
}
// Ringe einer Kugel-Liste mit Schweif (Building): dieselbe Idee zu früheren Zeitpunkten
function buildingHist(s, n, dt) {
  const H = [];
  for (let j = 0; j < n; j++) buildingRun(NOOP, { ...s, t: s.t - j * dt }, { render: (c, balls) => { H[j] = balls.map(b => b.slice()); } });
  return H;
}
// Nur das Licht einer Zeichnung zeigen: weit links außerhalb zeichnen und nur ihren Schein zurück ins Bild schieben
function lightOnly(c, s, paint) {
  const [L, x] = layer('tmp', s), m0 = Math.min(s.w, s.h), dpr = c.getTransform().a || 1, off = s.w * 3;
  paint(x);
  c.globalCompositeOperation = 'lighter';
  for (const [blur, al] of [[m0 * .09, .9], [m0 * .045, .9], [m0 * .02, .6]]) {
    c.shadowColor = '#ffffff'; c.shadowBlur = blur * dpr; c.shadowOffsetX = off * dpr; c.globalAlpha = al; c.drawImage(L, -off, 0, s.w, s.h);
  }
  c.shadowOffsetX = 0; c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
/* ---------- Ringtone 9 „Punkte wandern die Spirale nach außen“ (gleicher Ablauf wie ringSpiral) ---------- */
const RG9 = 'Punkte wandern die Spirale nach außen';
function ringSpiralEach(s, inward, draw) {
  const CYC = 8, TOT = CYC * 6, m0 = Math.min(s.w, s.h), Rmax = m0 * .46, Q = .949, turn = Math.PI * 2 / 14;
  const first = Math.round((DUR - CYC * s.bar) / s.bar), bt = ((((s.t / s.bar - first) % CYC) + CYC) % CYC) * 4;
  const T = [.5, .75, 1.5, 1.75, 2.5, 2.75];
  for (let g = 0; g < TOT; g++) {
    const cyc = Math.floor(g / 6), tA = cyc * 4 + T[g % 6]; if (bt < tA) continue;
    const tO = Math.floor(g / 4) * 4 + 3 + (g % 4) / 4, f = eIn(seg(bt, tO, tO + .3)); if (f >= 1) continue;
    const u = (inward ? g : TOT - 1 - g) + (inward ? -1 : 1) * 5 * f;
    const R = Rmax * Math.pow(Q, u), a = -Math.PI / 2 + u * turn, rr = Math.max(m0 * .007, R * .085);
    draw(s.w / 2 + Math.cos(a) * R, s.h / 2 + Math.sin(a) * R, rr, { u, g, f, R, a, Rmax, bt, appear: seg(bt, tA, tA + .25) });
  }
}
/* ---------- Riser: Varianten für beide Ideen (Farbe, Raum, Zoom, Nachhall, Schatten) ---------- */
const RS1 = 'Luft holen', RS2 = 'Wirbel zum Kreis';
const riserPhase = s => { const B = s.beat, [, p] = loop(s.t, 5 * B, s.bar * 23 + B); return p / (5 * B); };   // 0 … 1 im Durchlauf (2¾ rein · 2¼ raus)
function riserVariations(title, nr) {
  const R = () => ideaIn('riser', title);
  return [
    { spur: 'riser', idee: title, title: 'Galaxie-Farben',
      desc: 'Die Striche leuchten in den Farben der Galaxie: In der Mitte warm-weiß und golden, nach außen violett und blau, mit weichem Schein.',
      draw(c, s) { spaceBg(c, s, '#05060a', '#07070c'); const m0 = Math.min(s.w, s.h), dpr = c.getTransform().a || 1;
        const [L, x] = layer('tmp', s); x.save(); R().draw(x, { ...s, fg: '#ffffff' }); x.restore(); tint(x, s, ['#fff4d6', '#ffcf8a', '#9a8cff', '#4a6cff'], Math.hypot(s.w, s.h) * .5);
        c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = '#ffcf8a'; c.shadowBlur = m0 * .025 * dpr; c.drawImage(L, 0, 0, s.w, s.h); c.restore(); } },
    { spur: 'riser', idee: title, title: 'Im Raum',
      desc: 'Das Ganze liegt flach im Raum wie auf einem Boden, auf den man schräg schaut, und dreht sich langsam. Beim Einatmen hebt sich die Mitte leicht an, beim Ausatmen sinkt sie wieder. Goldenes Licht.',
      draw(c, s) { spaceBg(c, s, '#05060a', '#0b0d14'); const m0 = Math.min(s.w, s.h), p = riserPhase(s), lift = Math.sin(Math.PI * Math.min(1, p / .55)) * m0 * .08;
        const tilt = .38 + .1 * Math.sin(s.t / (s.bar * 8) * Math.PI * 2), rot = s.t / (s.bar * 16) * Math.PI * 2;
        c.save(); c.translate(s.w / 2, s.h * .55 - lift); c.scale(1.2, tilt); c.rotate(rot); c.translate(-s.w / 2, -s.h / 2);
        c.shadowColor = '#ffcf8a'; c.shadowBlur = m0 * .02; R().draw(c, { ...s, fg: '#ffe2b0' }); c.restore(); c.shadowBlur = 0; } },
    { spur: 'riser', idee: title, title: 'Reinzoomen',
      desc: 'Während eines Durchlaufs zoomt die Kamera stetig hinein: Beim Einatmen ist das Bild noch weit, beim Ausatmen ist man ganz nah dran, dann beginnt es wieder weit.',
      draw(c, s) { const p = riserPhase(s), z = .75 + .9 * eIO(p); c.save(); c.translate(s.w / 2, s.h / 2); c.scale(z, z); c.translate(-s.w / 2, -s.h / 2); R().draw(c, s); c.restore(); } },
    { spur: 'riser', idee: title, title: 'Rauszoomen',
      desc: 'Umgekehrt: Zu Beginn ist man ganz nah dran, und während des Durchlaufs zoomt die Kamera hinaus, bis alles klein in der Mitte liegt.',
      draw(c, s) { const p = riserPhase(s), z = 1.7 - .95 * eIO(p); c.save(); c.translate(s.w / 2, s.h / 2); c.scale(z, z); c.translate(-s.w / 2, -s.h / 2); R().draw(c, s); c.restore(); } },
    { spur: 'riser', idee: title, title: 'Nachhall',
      desc: 'Hinter der Bewegung liegen mehrere Nachbilder: dasselbe Bild etwas früher, jedes ein Stück größer, blasser und leicht verdreht. Dadurch hallt jede Bewegung wie ein Echo nach außen nach.',
      draw(c, s) { const n = 6, dt = s.beat * .09, [A, a] = layer('acc', s);
        for (let j = n - 1; j >= 0; j--) { const [L, x] = layer('tmp', s); x.save(); R().draw(x, { ...s, t: s.t - j * dt }); x.restore(); const k = 1 + j * .06;
          a.save(); a.globalAlpha = j ? .38 * (1 - j / n) : 1; a.translate(s.w / 2, s.h / 2); a.rotate(j * .05); a.scale(k, k); a.drawImage(L, -s.w / 2, -s.h / 2, s.w, s.h); a.restore(); }
        c.drawImage(A, 0, 0, s.w, s.h); } },
    { spur: 'riser', idee: title, title: 'Farbiger Schatten',
      desc: 'Die weißen Striche werfen einen weichen, farbigen Schatten schräg nach unten rechts: orange, wie von einem tiefen Licht von oben links. Das gibt dem Ganzen Tiefe, als würden die Striche über dem Hintergrund schweben.',
      draw(c, s) { spaceBg(c, s, '#0a0a10', '#0f0f18'); const m0 = Math.min(s.w, s.h), dpr = c.getTransform().a || 1;
        const [L, x] = layer('tmp', s); x.save(); R().draw(x, { ...s, fg: '#ffffff' }); x.restore();
        c.save(); c.shadowColor = 'rgba(255,122,42,.85)'; c.shadowBlur = m0 * .02 * dpr; c.shadowOffsetX = m0 * .025 * dpr; c.shadowOffsetY = m0 * .035 * dpr; c.drawImage(L, 0, 0, s.w, s.h); c.restore(); } },
  ];
}
const PASTELL = ['#6ff5e6', '#a9d6f0', '#f2a0d6'], MARS = ['#ffd27a', '#ff7a2a', '#2fbf9a'], GOLD = ['#fff4d6', '#ffcf8a', '#c98a4a'];

// Vorhang: Seitenwände im Raum, gespiegelt links/rechts. y = Höhe auf der Wand (−1 oben … 1 unten), z = Tiefe (0 = vorne am Bildrand, größer = weiter hinten)
function curtainBall(c, s, y, z, a, r0) {
  const k = 1 / (1 + z), ry = r0 * s.h / 2 * k;
  if (ry <= 0 || !isFinite(ry)) return;
  c.globalAlpha = a;
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(s.w / 2 + sd * s.w / 2 * .94 * k, s.h / 2 + y * s.h / 2 * k, ry * .55, ry, 0, 0, Math.PI * 2); c.fill(); }
}
const curtainOff = (z, r0) => (1 + z) * (1 + r0) + r0;   // so weit oben/unten auf der Wand ist man bei Tiefe z außerhalb des Bildes
// Standard-Tonleiter mit austauschbarer Farbe und seitlichem Versatz beim Fallen
function scaleDraw(c, s, COLS, color, sway) {
  const G = scaleGeom(s, COLS), out = s.h + G.r;
  const ball = (x, y, a) => { c.globalAlpha = a; c.fillStyle = color ? color(y) : s.fg; dot(c, x, y, G.r); };
  scaleEach(s, COLS, {
    rest: (j, o) => ball(G.X(j), G.Y(j), o),
    fallIn: (j, p) => ball(G.X(j) + (sway ? sway(p, G) : 0), -G.r + (G.Y(j) + G.r) * p * p, .4),
    fallOut: (j, p) => ball(G.X(j) + (sway ? sway(p, G) : 0), G.Y(j) + (out - G.Y(j)) * p * p, .4),
  });
  c.globalAlpha = 1;
}

// 16 Kreise mit Nachbildern (22f / 22g): jeden halben Takt löst sich ein neuer Kreis vom letzten und gleitet mit 8 Nachbildern eine Stufe weiter.
// Bis zur Hälfte wird der Abstand der Kreise größer, danach immer enger; ab der Hälfte werden die Linien dicker – innen am meisten, außen am wenigsten.
// inward = false: aus der Mitte nach außen (22f) · inward = true: von außen herein zur Mitte (22g)
function circleRings(c, s, inward) {
  const RINGS = 16, HALF = 8, N = 8, T = s.bar / 2, step = T / N, D = T * .55;
  const m0 = Math.min(s.w, s.h), cx = s.w / 2, cy = s.h / 2;
  const SP_MAX = 1.4, SP_END = .4;
  const sp = tq => tq < HALF * T ? 1 + (SP_MAX - 1) * tq / (HALF * T) : SP_MAX - (SP_MAX - SP_END) * eIO(cl01((tq - HALF * T) / ((RINGS - HALF) * T)));
  // so groß wie möglich, aber kein Kreis verlässt je das Bild (bzw. erreicht beim Hereinkommen die Mitte)
  // 22g: einmal angekommen bleibt jeder Kreis stehen – nur der Abstand zum vorigen hängt davon ab, wann er kam (bis zur Hälfte weiter, danach enger)
  const Z = [0]; for (let k = 1; k < RINGS; k++) Z[k] = Z[k - 1] + sp(k * T);
  let F = 0; if (inward) F = Z[RINGS - 1]; else for (let i = 0; i <= RINGS * 16; i++) { const tq = i * T / 16; F = Math.max(F, Math.min(RINGS - 1, Math.floor(tq / T)) * sp(tq)); }
  const R_IN = m0 * .035, R_OUT = m0 * .47, dr = (R_OUT - R_IN) / F;
  const [, q] = loop(s.t, RINGS * T), n = Math.min(RINGS - 1, Math.floor(q / T)), t0 = n * T;
  const fade = 1 - cl01((q - (RINGS - .5) * T) / (T * .5));        // am Ende verblassen
  const slot = (k, tq) => inward ? R_OUT - Z[k] * dr : R_IN + k * dr * sp(tq);
  const start = tq => n ? slot(n - 1, tq) : inward ? Math.hypot(s.w, s.h) / 2 + m0 * .03 : 0;   // vom letzten Kreis; der erste kommt aus der Mitte (22f) bzw. von außerhalb des Bildes (22g)
  const mv = tq => eOut(cl01((tq - t0) / D));
  const moving = tq => { const a = start(tq); return a + (slot(n, tq) - a) * mv(tq); };
  const thick = eIO(cl01((q - HALF * T) / ((RINGS - HALF) * T)));
  const lw = k => m0 * (.005 + thick * .024 * Math.pow(inward ? cl01(k / (RINGS - 1)) : 1 - cl01(k / (RINGS - 1)), 1.4));   // in beiden Fällen innen am dicksten
  c.strokeStyle = s.fg;
  const ring = (r, a, k) => { if (r < .5 || a <= .01) return; c.globalAlpha = a * fade; c.lineWidth = Math.max(1, lw(k)); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); };
  for (let k = 0; k < n; k++) ring(slot(k, q), 1, k);              // bisherige Kreise: keine Nachbilder
  for (let j = N; j >= 1; j--) {                                    // Nachbilder nur vom wandernden Kreis, je ein 16tel früher
    const tq = q - j * step; if (tq < t0) continue;
    ring(moving(tq), .5 * (1 - j / (N + 1)), n - 1 + (n ? mv(tq) : 1));
  }
  ring(moving(q), 1, n - 1 + (n ? mv(q) : 1));
  c.globalAlpha = 1;
}

const VARIATIONS = [
  {
    spur: 'flute', idee: F1,
    title: 'Klein in der Mitte',
    desc: 'Die Kugeln werden auf dem Weg nach unten kleiner, sind in der Mitte am kleinsten und wachsen beim Rausfallen wieder.',
    draw(c, s) {
      const F = fallState(s, s.t, 2);
      c.fillStyle = s.fg;
      for (const b of F.out) { c.globalAlpha = b.a; dot(c, F.x, b.y, F.r * lerp(.4, 1.9, fallDist(s, b.y))); }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Sternenstaub',
    desc: 'Moodboard: Klangwelle aus Punkten, Staub um das schwarze Loch. Die Kugeln sind Wolken aus feinen Punkten und ziehen eine Staubspur hinter sich her. Die Kugel in der Mitte füllt sich mit jeder Kugel mit mehr Staub.',
    draw(c, s) {
      spaceBg(c, s, '#06070b', '#0b0c12');
      const PTS = 70, dpt = Math.max(.7, Math.min(s.w, s.h) / 260);
      const cloud = (x, y, R, n, a, seed, spread) => {
        c.globalAlpha = a;
        for (let k = 0; k < n; k++) {
          const ang = rnd(seed, k, 1) * Math.PI * 2, rr = Math.sqrt(rnd(seed, k, 2)) * R;
          const sx = (rnd(seed, k, 3) - .5) * spread, sy = (rnd(seed, k, 4) - .5) * spread * .5;
          dot(c, x + Math.cos(ang) * rr + sx, y + Math.sin(ang) * rr + sy, dpt * (.6 + rnd(seed, k, 5)));
        }
      };
      c.fillStyle = '#e9e6dc';
      // Staubspur: frühere Positionen, immer lockerer und blasser
      const dt = s.bar / 2 / 8 * .22;
      for (let j = 7; j >= 1; j--) {
        const G = fallState(s, s.t - j * dt);
        for (const b of G.out) if (!b.mid) cloud(G.x, b.y, G.r * (1 + j * .08), Math.round(PTS * (1 - j / 9)), .5 * (1 - j / 8), b.m * 31 + b.i, G.r * j * .35);
      }
      const F = fallState(s);
      for (const b of F.out) {
        if (b.mid) cloud(F.x, b.y, F.r * 1.1, Math.round(PTS * 2.2 * b.o), .95, 999, 0);
        else cloud(F.x, b.y, F.r, PTS, .9, b.m * 31 + b.i, 0);
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Pastell-Komet',
    desc: 'Moodboard: Space Oddity. Die Kugeln fallen als Kometen mit einem Schweif, der von Türkis zu Rosa verläuft. Die Kugel in der Mitte wird mit jeder ankommenden Kugel größer und mit jeder, die unten rausfällt, wieder kleiner.',
    draw(c, s) {
      spaceBg(c, s, '#0a1622', '#0d1c2b');
      const A = '#6ff5e6', B = '#f2a0d6', dt = s.bar / 2 / 8 * .12;
      c.globalCompositeOperation = 'lighter';
      for (let j = 10; j >= 0; j--) {
        const G = fallState(s, s.t - j * dt), k = j / 10;
        c.fillStyle = mixHex(A, B, k);
        for (const b of G.out) {
          if (b.mid) continue;
          c.globalAlpha = j ? .28 * (1 - k) : .9;
          dot(c, G.x, b.y, G.r * (1 - k * .55));
        }
      }
      // Mitte wächst mit jeder ankommenden Kugel und schrumpft mit jeder, die rausfällt (über eine 16tel weich geglättet)
      const F = fallState(s);
      let o = 0; for (let k = 0; k < 6; k++) { const m = fallState(s, s.t - k * F.step / 6).out.find(b => b.mid); o += (m ? m.o : 0) / 6; }
      if (o > .005) {
        const R = F.r * (.25 + 1.55 * o), g = c.createRadialGradient(F.x, F.mid - R * .3, 0, F.x, F.mid, R * 1.6);
        g.addColorStop(0, A); g.addColorStop(.55, B); g.addColorStop(1, 'rgba(242,160,214,0)');
        c.globalAlpha = Math.min(1, .5 + o); c.fillStyle = g; dot(c, F.x, F.mid, R * 1.6);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Sonnenaufgang am Horizont',
    desc: 'Moodboard: Erde aus dem All. Die Mitte ist ein leuchtender Horizont. Oben fallen warme, orange Sonnen herunter, und wenn die Mitte voll ist, strahlt sie wie aufgehende Sonne. Darunter fallen die Kugeln kühl und blau weiter.',
    draw(c, s) {
      spaceBg(c, s, '#03040a', '#04060d');
      const F = fallState(s), m = F.out.find(b => b.mid), o = m ? m.o : 0, hy = F.mid;
      // Erde unter dem Horizont
      const eg = c.createLinearGradient(0, hy, 0, s.h); eg.addColorStop(0, '#0e2a52'); eg.addColorStop(.25, '#0a1830'); eg.addColorStop(1, '#05080f');
      c.fillStyle = eg; c.fillRect(0, hy, s.w, s.h - hy);
      c.globalCompositeOperation = 'lighter';
      const hg = c.createLinearGradient(0, hy - F.r, 0, hy + F.r); hg.addColorStop(0, 'rgba(60,140,255,0)'); hg.addColorStop(.5, `rgba(90,170,255,${.35 + .5 * o})`); hg.addColorStop(1, 'rgba(60,140,255,0)');
      c.fillStyle = hg; c.fillRect(0, hy - F.r, s.w, F.r * 2);
      for (const b of F.out) {
        if (b.mid) continue;
        const up = b.y < hy, R = F.r * .9;
        const g = c.createRadialGradient(F.x, b.y, 0, F.x, b.y, R * 2.2);
        g.addColorStop(0, up ? '#fff1d0' : '#d8ecff'); g.addColorStop(.35, up ? 'rgba(255,150,60,.8)' : 'rgba(80,150,255,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = up ? .9 : .6; c.fillStyle = g; dot(c, F.x, b.y, R * 2.2);
      }
      if (o > 0) {   // Sonne auf dem Horizont mit waagrechtem Lichtstreifen
        const R = F.r * (.6 + .6 * o), g = c.createRadialGradient(F.x, hy, 0, F.x, hy, R * 3.5);
        g.addColorStop(0, '#fffaf0'); g.addColorStop(.2, 'rgba(255,190,110,.9)'); g.addColorStop(1, 'rgba(255,120,40,0)');
        c.globalAlpha = o; c.fillStyle = g; dot(c, F.x, hy, R * 3.5);
        const sg = c.createLinearGradient(0, 0, s.w, 0); sg.addColorStop(0, 'rgba(255,200,140,0)'); sg.addColorStop(.5, 'rgba(255,230,200,.9)'); sg.addColorStop(1, 'rgba(255,200,140,0)');
        c.fillStyle = sg; c.fillRect(0, hy - 1 - o, s.w, 2 + 2 * o);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Galaxie',
    desc: 'Die Farben der Galaxie-Spirale (16a): Die Kugel in der Mitte leuchtet warm-weiß wie ein Galaxiekern, die fallenden Kugeln werden nach außen golden, dann violett und blau. Alles hat einen weichen Schein.',
    draw(c, s) { galaxyIdea(c, s, F1, s.h * .55); },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Verglühen',
    desc: 'Die Farben wie bei 22b: Oben fallen die Kugeln rot-orange herein und werden auf dem Weg zur Mitte immer heller. In der Mitte glühen sie fast weiß und strahlen, je voller sie ist. Unten kühlen sie zu Blau ab.',
    draw(c, s) {
      spaceBg(c, s, '#07070c', '#0a0a12');
      const F = fallState(s), m0 = Math.min(s.w, s.h);
      const col = y => { const k = cl01(y / s.h); return k < .5 ? `hsl(${15 + 30 * k * 2} 90% ${50 + 38 * k * 2}%)` : `hsl(${230 - 30 * (1 - (k - .5) * 2)} 85% ${88 - 33 * (k - .5) * 2}%)`; };
      c.globalCompositeOperation = 'lighter';
      for (const b of F.out) {
        c.globalAlpha = b.mid ? b.a : .55; c.fillStyle = b.mid ? '#fff6e6' : col(b.y);
        c.shadowColor = b.mid ? '#ffcf8a' : col(b.y); c.shadowBlur = b.mid ? m0 * .08 * b.o : m0 * .02;
        dot(c, F.x, b.y, F.r);
      }
      c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Bunte Kometen',
    desc: 'Wie die Kometen bei 22a: Jede der 8 Kugeln hat ihre eigene leuchtende Farbe und zieht einen Schweif aus kleiner werdenden Punkten hinter sich her. Die Kugel in der Mitte leuchtet warm-weiß. Auf dunklem Violett.',
    draw(c, s) {
      spaceBg(c, s, '#100b1a', '#0c0914');
      const n = 6, dt = s.bar * .022;
      c.globalCompositeOperation = 'lighter';
      for (let j = n - 1; j >= 0; j--) {
        const F = fallState(s, s.t - j * dt);
        for (const b of F.out) {
          if (b.mid && j) continue;
          c.globalAlpha = (b.mid ? b.a : .9) * (1 - j * .16);
          c.fillStyle = b.mid ? 'hsl(40 90% 80%)' : `hsl(${(b.i * 40 + (b.down ? 20 : 0)) % 360} 85% ${j ? 60 : 72}%)`;
          dot(c, F.x, b.y, F.r * (1 - j * .11));
        }
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Gestreckt in Bewegung',
    desc: 'Die Kugeln verformen sich beim Fliegen weich zum Oval und wieder zurück: Sie starten rund, ziehen sich auf halber Strecke langsam in die Länge (die Fläche bleibt gleich) und kommen wieder als runde Kugel an. Ohne Sprünge beim Start oder beim Ankommen.',
    draw(c, s) {
      const F = fallState(s); c.fillStyle = s.fg;
      for (const b of F.out) {
        c.globalAlpha = b.a;
        if (b.mid) { dot(c, F.x, b.y, F.r); continue; }
        // rund → Oval → rund nach dem Weg (nicht nach der Zeit): u = zurückgelegte Strecke 0..1,
        // am stärksten genau in der Mitte zwischen Start und Ziel, zu beiden Enden gleichmäßig weniger
        const u = b.p * b.p, k = Math.sin(Math.PI * u);
        ovalMove(c, F.x, b.y, F.r, 1 + .55 * k, 0, 1);
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Gestreckt mit Hüpfer',
    desc: 'Wie „Gestreckt in Bewegung“, aber jede Kugel springt beim Ankommen in der Mitte noch einmal etwas hoch und fällt einen halben Takt lang zurück in die Mitte. Danach fällt sie wie vorher unten raus. Auch beim Hüpfen ist sie am höchsten Punkt und in der Mitte rund und dazwischen leicht oval.',
    draw(c, s) { hopFall(c, s, 0); },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Hüpfer nach rechts und links',
    desc: 'Wie „Gestreckt mit Hüpfer“, aber die Kugeln springen aus der Mitte abwechselnd im Bogen nach rechts und nach links. Der Sprung dauert einen halben Takt, danach fällt die Kugel von dort, wo sie gelandet ist, unten raus. Rund am Start, am höchsten Punkt und bei der Landung, dazwischen leicht oval in Flugrichtung.',
    draw(c, s) { hopFall(c, s, 1); },
  },
  {
    spur: 'flute', idee: F1,
    title: 'Hüpfer – rundenweise links und rechts',
    desc: 'Wie „Hüpfer nach rechts und links“, aber alle Kugeln einer Runde springen in dieselbe Richtung: in einer Runde alle im Bogen nach links, in der nächsten alle nach rechts. Danach fallen sie von dort, wo sie gelandet sind, unten raus.',
    draw(c, s) { hopFall(c, s, 2); },
  },
  /* ═══ Flute „Tonleiter“ ═══ */
  {
    spur: 'flute', idee: T1,
    title: '16 Stufen',
    desc: 'Dieselbe Tonleiter mit 16 statt 8 Spalten. Jede Spalte bleibt einen halben Takt, ein Durchlauf dauert also 8 statt 4 Takte.',
    draw(c, s) { scaleDraw(c, s, 16); },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Warm nach kalt',
    desc: 'Die Farbe hängt von der Höhe ab: oben warmes Orange, über Rot und Magenta zu kühlem Blau unten. Auch die Stufen der Tonleiter werden nach rechts unten immer kühler.',
    draw(c, s) { scaleDraw(c, s, 8, y => `hsl(${(395 - 185 * cl01(y / s.h)) % 360} 88% 60%)`); },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Wellig fallend',
    desc: 'Die Kugeln fallen in einer dezenten Welle leicht nach links und rechts statt gerade nach unten. Die Nachbilder bilden dadurch eine geschwungene Spur.',
    draw(c, s) { scaleDraw(c, s, 8, null, (p, G) => Math.sin(p * Math.PI * 2) * G.gap * .16); },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Mehrere Tonleitern untereinander',
    desc: '3 Tonleitern übereinander. Jeden halben Takt rückt eine Spalte weiter: Alle Kugeln dieser Spalte fallen eine Tonleiter tiefer, oben kommt eine neue herein und die unterste fällt raus.',
    draw(c, s) {
      const COLS = 8, B = 3, N = 8, T = s.bar / 2, step = T / N, D = T * .3, t = s.t, n = Math.floor(t / T);
      const gap = s.w / COLS, top = s.h * .04, bandH = s.h * .92 / B, r = Math.min(gap * .3, bandH * .1);
      const X = j => gap * (j + .5), Y = (b, j) => top + b * bandH + bandH * (.18 + .64 * j / (COLS - 1));
      const ball = (x, y, a) => { c.globalAlpha = a; dot(c, x, y, r); };
      c.fillStyle = s.fg;
      for (let j = 0; j < COLS; j++) {
        let m = n - (((n - j) % COLS) + COLS) % COLS;          // letzte Runde dieser Spalte …
        if ((m + COLS) * T - D <= t) m += COLS;                 // … oder die nächste, wenn sie schon losgeht
        const landed = clamp(Math.floor((t - m * T) / step) + 1, 0, N), dep = clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
        const o = clamp(1 - (dep - landed) / N, 0, 1);          // während des Rückens kurz blasser
        for (let b = 0; b < B; b++) ball(X(j), Y(b, j), o);
        for (let i = 0; i < N; i++) {
          const t0 = m * T + i * step - D; if (t < t0 || t >= t0 + D) continue;
          const p = (t - t0) / D;
          for (let b = 0; b <= B; b++) {                         // jede Stufe rutscht in die gleiche Stufe der Tonleiter darunter
            const from = b ? Y(b - 1, j) : -r, to = b < B ? Y(b, j) : s.h + r;
            ball(X(j), from + (to - from) * p * p, .4);
          }
        }
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Nach hinten wegwandern',
    desc: 'Die Kugeln fallen wie gewohnt auf ihre Stufe. Danach fallen sie nicht unten raus, sondern wandern perspektivisch nach hinten zur Bildmitte: Sie werden kleiner, flacher (oval) und blasser.',
    draw(c, s) {
      const COLS = 8, G = scaleGeom(s, COLS), vx = s.w / 2, vy = s.h * .42;
      c.fillStyle = s.fg;
      const ball = (x, y, z, a, flat) => { const k = 1 / (1 + z); c.globalAlpha = a; c.beginPath(); c.ellipse(vx + (x - vx) * k, vy + (y - vy) * k, G.r * k, G.r * k * flat, 0, 0, Math.PI * 2); c.fill(); };
      scaleEach(s, COLS, {
        rest: (j, o) => ball(G.X(j), G.Y(j), 0, o, 1),
        fallIn: (j, p) => ball(G.X(j), -G.r + (G.Y(j) + G.r) * p * p, 0, .4, 1),
        fallOut: (j, p) => ball(G.X(j), G.Y(j) + s.h * .25 * eOut(p), 7 * eIO(p), .45 * (1 - p * .7), lerp(1, .35, eOut(p))),
      }, s.bar * .75);
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Vorhang von beiden Seiten',
    desc: 'Die Tonleiter läuft gespiegelt von links und rechts gleichzeitig wie zwei Vorhänge zur Mitte. Die Spalten stehen wie auf Seitenwänden im Raum, also weiter hinten, je näher sie der Mitte sind (deshalb oval). Nach dem Landen wandern die Kugeln weiter nach hinten weg.',
    draw(c, s) {
      const COLS = 8, cx = s.w / 2, cy = s.h * .5, Wx = s.w / 2 * .94, Hy = s.h / 2, r0 = .12;
      const zj = j => j * .42, Yw = j => -.5 + j / (COLS - 1);
      c.fillStyle = s.fg;
      const ball = (y, z, a) => { const k = 1 / (1 + z), ry = r0 * Hy * k; c.globalAlpha = a;
        for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(cx + sd * Wx * k, cy + y * Hy * k, ry * .55, ry, 0, 0, Math.PI * 2); c.fill(); } };
      scaleEach(s, COLS, {
        rest: (j, o) => ball(Yw(j), zj(j), o),
        fallIn: (j, p) => { const y0 = -(1 + zj(j)) * (1 + r0) - r0; ball(y0 + (Yw(j) - y0) * p * p, zj(j), .4); },
        fallOut: (j, p) => ball(Yw(j) + .35 * eOut(p), zj(j) + 5 * eIO(p), .45 * (1 - p * .7)),
      }, s.bar * .75);
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Bokeh-Stadtlichter',
    desc: 'Moodboard: unscharfe Stadtlichter. Jede Spalte hat ihr eigenes warmes oder buntes Licht auf dunklem Grund. Beim Hereinfallen sind die Kugeln groß und unscharf, auf ihrer Stufe werden sie scharf und strahlen leicht, beim Rausfallen werden sie wieder unscharf.',
    draw(c, s) {
      spaceBg(c, s, '#0b0a0d', '#120d0c');
      const PAL = ['#ffb347', '#ff7a3d', '#3fd0c9', '#ffd27a', '#d65cff', '#ff9a5a', '#5aa8ff', '#ff5f8f'];
      const COLS = 8, G = scaleGeom(s, COLS), out = s.h + G.r * 3;
      const blob = (x, y, col, blur, a) => {
        const R = G.r * (1 + 1.6 * blur), g = c.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, col); g.addColorStop(Math.max(.1, .8 - .7 * blur), col); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = a; c.fillStyle = g; dot(c, x, y, R);
      };
      c.globalCompositeOperation = 'lighter';
      scaleEach(s, COLS, {
        rest: (j, o) => { blob(G.X(j), G.Y(j), PAL[j], 0, o); c.globalAlpha = .16 * o; c.fillStyle = PAL[j]; dot(c, G.X(j), G.Y(j), G.r * 2.4); },
        fallIn: (j, p) => blob(G.X(j), -G.r * 3 + (G.Y(j) + G.r * 3) * p * p, PAL[j], 1 - p, .35 + .25 * p),
        fallOut: (j, p) => blob(G.X(j), G.Y(j) + (out - G.Y(j)) * p * p, PAL[j], p, .6 - .3 * p),
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Vorhang – nach vorne',
    desc: 'Wie der Vorhang von beiden Seiten, nur umgekehrt: Die Tonleiter beginnt tief hinten, nah an der Bildmitte, und läuft nach vorne zu den Rändern. Nach dem Landen wandern die Kugeln weiter nach vorne auf dich zu, werden größer und verschwinden seitlich aus dem Bild.',
    draw(c, s) {
      const COLS = 8, r0 = .12, zj = j => (COLS - 1 - j) * .9, Yw = j => -.5 + j / (COLS - 1);   // hinterste Spalte tief im Raum – beginnt nah an der Bildmitte
      c.fillStyle = s.fg;
      scaleEach(s, COLS, {
        rest: (j, o) => curtainBall(c, s, Yw(j), zj(j), o, r0),
        fallIn: (j, p) => { const y0 = -curtainOff(zj(j), r0); curtainBall(c, s, y0 + (Yw(j) - y0) * p * p, zj(j), .4, r0); },
        fallOut: (j, p) => { const e = eIn(p); curtainBall(c, s, Yw(j) + .25 * eOut(p), zj(j) - (zj(j) + .55) * e, .45 * (1 - p * .6), r0); },
      }, s.bar * .75);
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Vorhang mit mehreren Tonleitern',
    desc: 'Mehrere Tonleitern untereinander und der Vorhang zusammen: Auf beiden Seitenwänden liegen 3 Tonleitern übereinander, die nach hinten zur Mitte laufen. Jeden halben Takt rückt eine Spalte weiter. Alle Kugeln dieser Spalte fallen eine Tonleiter tiefer, oben kommt eine neue herein und die unterste fällt raus.',
    draw(c, s) {
      const COLS = 8, B = 3, N = 8, T = s.bar / 2, step = T / N, D = T * .3, t = s.t, n = Math.floor(t / T);
      const r0 = .07, bandH = 1.84 / B, zj = j => j * .42;
      const Y = (b, j) => -.92 + b * bandH + bandH * (.18 + .64 * j / (COLS - 1));
      c.fillStyle = s.fg;
      for (let j = COLS - 1; j >= 0; j--) {
        const z = zj(j);
        let m = n - (((n - j) % COLS) + COLS) % COLS;
        if ((m + COLS) * T - D <= t) m += COLS;
        const landed = clamp(Math.floor((t - m * T) / step) + 1, 0, N), dep = clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
        const o = clamp(1 - (dep - landed) / N, 0, 1);
        for (let b = 0; b < B; b++) curtainBall(c, s, Y(b, j), z, o, r0);
        for (let i = 0; i < N; i++) {
          const t0 = m * T + i * step - D; if (t < t0 || t >= t0 + D) continue;
          const p = (t - t0) / D;
          for (let b = 0; b <= B; b++) {
            const from = b ? Y(b - 1, j) : -curtainOff(z, r0), to = b < B ? Y(b, j) : curtainOff(z, r0);
            curtainBall(c, s, from + (to - from) * p * p, z, .4, r0);
          }
        }
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Vorhang mit mehreren Tonleitern, nacheinander',
    desc: 'Wie 7i, aber die Spalten fallen nicht gleichzeitig. Zuerst fällt links und rechts außen eine Kugel auf den ersten Punkt der obersten Tonleiter. Während sie eine Tonleiter tiefer fällt, kommt von oben eine Kugel zum zweiten Punkt. Fallen diese beiden weiter, kommt die nächste zum dritten Punkt und so fort. So läuft eine schräge Welle durch die drei Tonleitern.',
    draw(c, s) {
      const COLS = 8, B = 3, N = 8, T = s.bar / 2, step = T / N, D = T * .3, t = s.t, n = Math.floor(t / T);
      const r0 = .07, bandH = 1.84 / B, zj = j => j * .42;
      const Y = (b, j) => -.92 + b * bandH + bandH * (.18 + .64 * j / (COLS - 1));
      const mod = (a, k) => ((a % k) + k) % k;
      const landed = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N);
      const departed = m => clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
      c.fillStyle = s.fg;
      // Kugel der Runde m gehört zu Spalte m mod 8: im halben Takt m kommt sie oben an, in m+1 fällt sie eine Tonleiter tiefer, … in m+3 unten raus
      for (let m = n - B - 1; m <= n + 1; m++) {
        if (m < 0) continue;
        const j = mod(m, COLS), z = zj(j);
        for (let b = 0; b < B; b++) {
          const o = (landed(m + b) - departed(m + b + 1)) / N;
          if (o > 0) curtainBall(c, s, Y(b, j), z, Math.min(1, o), r0);
        }
        for (let k = 0; k <= B; k++) {
          const from = k ? Y(k - 1, j) : -curtainOff(z, r0), to = k < B ? Y(k, j) : curtainOff(z, r0);
          for (let i = 0; i < N; i++) {
            const t0 = (m + k) * T + i * step - D; if (t < t0 || t >= t0 + D) continue;
            const p = (t - t0) / D;
            curtainBall(c, s, from + (to - from) * p * p, z, .4, r0);
          }
        }
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Nach hinten wegwandern – Kreis aus 16 Punkten',
    desc: 'Wie 7e, aber die Punkte liegen nicht auf einer Diagonalen, sondern auf einem Kreis aus 16 Punkten. Oben geht es los, dann im Uhrzeigersinn weiter, jeden halben Takt ein Punkt, nach 8 Takten ist der Kreis einmal herum. Nach dem Landen wandern die Kugeln nach hinten in die Bildmitte wie in einen Tunnel.',
    draw(c, s) {
      const K = 16, m0 = Math.min(s.w, s.h), R = m0 * .36, r = m0 * .045, vx = s.w / 2, vy = s.h / 2;
      const a = j => -Math.PI / 2 + j * Math.PI * 2 / K, X = j => vx + Math.cos(a(j)) * R, Y = j => vy + Math.sin(a(j)) * R;
      c.fillStyle = s.fg;
      const ball = (x, y, z, al, flat) => { const k = 1 / (1 + z); c.globalAlpha = al; c.beginPath(); c.ellipse(vx + (x - vx) * k, vy + (y - vy) * k, r * k, r * k * flat, 0, 0, Math.PI * 2); c.fill(); };
      scaleEach(s, K, {
        rest: (j, o) => ball(X(j), Y(j), 0, o, 1),
        fallIn: (j, p) => ball(X(j), -r + (Y(j) + r) * p * p, 0, .4, 1),
        fallOut: (j, p) => ball(X(j), Y(j), 7 * eIO(p), .45 * (1 - p * .7), lerp(1, .5, eOut(p))),
      }, s.bar * .75);
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Kreis aus 16 Punkten – aus der Mitte heraus',
    desc: 'Die Umkehrung von 7k: Die Kugeln kommen klein und flach aus der Bildmitte, als kämen sie aus einem Tunnel auf dich zu, und landen auf den 16 Punkten des Kreises. Oben geht es los, dann im Uhrzeigersinn weiter, jeden halben Takt ein Punkt. Danach fliegen sie weiter nach vorne, werden größer und verschwinden.',
    draw(c, s) {
      const K = 16, m0 = Math.min(s.w, s.h), R = m0 * .36, r = m0 * .045, vx = s.w / 2, vy = s.h / 2;
      const a = j => -Math.PI / 2 + j * Math.PI * 2 / K, X = j => vx + Math.cos(a(j)) * R, Y = j => vy + Math.sin(a(j)) * R;
      c.fillStyle = s.fg;
      const ball = (j, z, al, flat) => { const k = 1 / (1 + z); c.globalAlpha = al; c.beginPath(); c.ellipse(vx + (X(j) - vx) * k, vy + (Y(j) - vy) * k, r * k, r * k * flat, 0, 0, Math.PI * 2); c.fill(); };
      scaleEach(s, K, {
        rest: (j, o) => ball(j, 0, o, 1),
        fallIn: (j, p) => ball(j, 7 * (1 - eOut(p)), .4 * (.3 + .7 * p), lerp(.5, 1, p)),
        fallOut: (j, p) => ball(j, -.6 * eIn(p), .45 * (1 - p), 1),
      });
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Vorhang mit mehreren Tonleitern, nacheinander – umgekehrt',
    desc: 'Wie 7j, nur umgekehrt im Raum: Die schräge Welle beginnt hinten nah an der Bildmitte und läuft nach vorne zu den Rändern. Zuerst fällt hinten in der Mitte eine Kugel auf den ersten Punkt, während sie eine Tonleiter tiefer fällt, kommt die nächste etwas weiter vorne dazu und so fort.',
    draw(c, s) {
      const COLS = 8, B = 3, N = 8, T = s.bar / 2, step = T / N, D = T * .3, t = s.t, n = Math.floor(t / T);
      const r0 = .07, bandH = 1.84 / B, zj = j => (COLS - 1 - j) * .9;   // erste Spalte hinten in der Mitte, dann nach vorne
      const Y = (b, j) => -.92 + b * bandH + bandH * (.18 + .64 * j / (COLS - 1));
      const mod = (a, k) => ((a % k) + k) % k;
      const landed = m => clamp(Math.floor((t - m * T) / step) + 1, 0, N);
      const departed = m => clamp(Math.floor((t - m * T + D) / step) + 1, 0, N);
      c.fillStyle = s.fg;
      // Kugel der Runde m gehört zu Spalte m mod 8: im halben Takt m kommt sie oben an, in m+1 fällt sie eine Tonleiter tiefer, … in m+3 unten raus
      for (let m = n - B - 1; m <= n + 1; m++) {
        if (m < 0) continue;
        const j = mod(m, COLS), z = zj(j);
        for (let b = 0; b < B; b++) {
          const o = (landed(m + b) - departed(m + b + 1)) / N;
          if (o > 0) curtainBall(c, s, Y(b, j), z, Math.min(1, o), r0);
        }
        for (let k = 0; k <= B; k++) {
          const from = k ? Y(k - 1, j) : -curtainOff(z, r0), to = k < B ? Y(k, j) : curtainOff(z, r0);
          for (let i = 0; i < N; i++) {
            const t0 = (m + k) * T + i * step - D; if (t < t0 || t >= t0 + D) continue;
            const p = (t - t0) / D;
            curtainBall(c, s, from + (to - from) * p * p, z, .4, r0);
          }
        }
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Gestreckt in Bewegung',
    desc: 'Wie 1i bei der Tonleiter: Fallende Kugeln werden mit zunehmender Geschwindigkeit zu langen Ovalen, und auf ihrer Stufe sind sie wieder rund.',
    draw(c, s) {
      const COLS = 8, G = scaleGeom(s, COLS), out = s.h + G.r; c.fillStyle = s.fg;
      scaleEach(s, COLS, {
        rest: (j, o) => { c.globalAlpha = o; dot(c, G.X(j), G.Y(j), G.r); },
        fallIn: (j, p) => { c.globalAlpha = .4; ovalMove(c, G.X(j), -G.r + (G.Y(j) + G.r) * p * p, G.r, 1 + 1.3 * p, 0, 1); },
        fallOut: (j, p) => { c.globalAlpha = .4; ovalMove(c, G.X(j), G.Y(j) + (out - G.Y(j)) * p * p, G.r, 1 + 1.3 * p, 0, 1); },
      });
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Vorhang nach vorne – Galaxie',
    desc: '7h in Galaxie-Farben: Tief hinten in der Bildmitte leuchten die Kugeln violett und blau. Je weiter sie nach vorne kommen, desto wärmer werden sie, über Gold bis fast weiß, mit weichem Schein.',
    draw(c, s) {
      spaceBg(c, s, '#05060a', '#07070c');
      const COLS = 8, r0 = .12, zj = j => (COLS - 1 - j) * .9, Yw = j => -.5 + j / (COLS - 1);
      const P = (y, z, a) => { const k = cl01(z / 6.3); glowBall(c, s, k < .45 ? mixHex('#fff4d6', '#ffcf8a', k / .45) : mixHex('#ffcf8a', '#6a5cff', (k - .45) / .55), .035 / (1 + Math.max(0, z) * .4)); curtainBall(c, s, y, z, a, r0); };
      c.globalCompositeOperation = 'lighter';
      scaleEach(s, COLS, {
        rest: (j, o) => P(Yw(j), zj(j), o),
        fallIn: (j, p) => { const y0 = -curtainOff(zj(j), r0); P(y0 + (Yw(j) - y0) * p * p, zj(j), .4); },
        fallOut: (j, p) => P(Yw(j) + .25 * eOut(p), zj(j) - (zj(j) + .55) * eIn(p), .45 * (1 - p * .6)),
      }, s.bar * .75);
      c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Mehrere Tonleitern – warm nach kalt',
    desc: '7i mit Farben wie bei 22b: Die oberste Tonleiter leuchtet warm in Orange und Rot, die mittlere in Magenta und Violett, die unterste kühl in Blau. Fällt eine Kugel eine Tonleiter tiefer, kühlt sie dabei ab.',
    draw(c, s) {
      spaceBg(c, s, '#07070c', '#0a0a12');
      c.globalCompositeOperation = 'lighter';
      curtainCascade(s, false, false, (y, z, a, r0) => { glowBall(c, s, warmCool((y + 1) / 2), .025 / (1 + z * .4)); curtainBall(c, s, y, z, a, r0); });
      c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Nacheinander – Mars-Farben',
    desc: '7j in den Farben von 17b und dem Mars-Poster: Die Spalten leuchten abwechselnd orange und grüntürkis, mit leichtem Schein auf fast schwarzem Grund.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      c.globalCompositeOperation = 'lighter';
      curtainCascade(s, false, true, (y, z, a, r0, I) => { glowBall(c, s, I.j % 2 ? '#2fbf9a' : '#ff7a2a', .03 / (1 + z * .4)); curtainBall(c, s, y, z, a, r0); });
      c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: T1,
    title: 'Nacheinander umgekehrt – bunte Kometen',
    desc: '7m wie die Kometen bei 22a: Jede Spalte hat ihre eigene leuchtende Farbe, und die fallenden Kugeln ziehen einen Schweif aus kleiner werdenden Punkten hinter sich her. Auf dunklem Violett.',
    draw(c, s) {
      spaceBg(c, s, '#100b1a', '#0c0914');
      const n = 6, dt = s.bar * .022;
      c.globalCompositeOperation = 'lighter';
      for (let k = n - 1; k >= 0; k--) {
        curtainCascade({ ...s, t: s.t - k * dt }, true, true, (y, z, a, r0, I) => {
          if (I.rest && k) return;
          c.fillStyle = `hsl(${I.j * 45} 85% ${k ? 60 : 72}%)`;
          curtainBall(c, s, y, z, (I.rest ? a : .9) * (1 - k * .16), r0 * (1 - k * .11));
        });
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 2 „Kreis zieht sich zusammen“ ═══ */
  {
    spur: 'flute', idee: K2,
    title: 'Kugeln mit Schweif – Pastell',
    desc: 'Die Kugeln ziehen einen Schweif wie die Kreise im Kaleidoskop im Labor hinter sich her: einige kleinere, blassere Kugeln, die ihnen folgen. Der Kopf ist türkis, der Schweif wird rosa. Auf Nachtblau wie das Poster „Space Oddity“ aus dem Moodboard.',
    draw(c, s) { cometTrail(c, s, k2Each, pastellCol, ['#0a1622', '#0d1c2b']); },
  },
  {
    spur: 'flute', idee: K2,
    title: 'Kugeln mit Schweif – Mars-Glut',
    desc: 'Dieselben Schweife in den Farben des Mars-Posters aus dem Moodboard: Der Kopf glüht gelb, der Schweif läuft über Orange zu Grüntürkis aus.',
    draw(c, s) { cometTrail(c, s, k2Each, marsCol, ['#07090b', '#0b0d10']); },
  },
  {
    spur: 'flute', idee: K2,
    title: 'Kugeln mit Schweif – Mars-Glut, Flug in die Mitte',
    desc: 'Wie 2b, aber man fliegt dauerhaft auf die Mitte zu. Die Kugel in der Mitte bleibt immer gleich groß. Die Kugeln, die außen herum kreisen, wandern beim Näherkommen weiter nach außen, werden größer und verlassen das Bild. Aus der Mitte taucht derweil klein ein neuer Kreis auf, der genau dasselbe tut, und so geht es immer weiter hinein.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      const cx = s.w / 2, cy = s.h / 2, per = s.bar * 2, ph = ((s.t / per) % 1 + 1) % 1, q = 2.6, n = 6, dt = s.bar * .022;
      c.globalCompositeOperation = 'lighter';
      for (let L = 0; L < 5; L++) {
        const sc = .14 * q ** (L + ph); if (sc > 9) continue;
        const show = cl01((sc - .14) / .4);              // neuer Kreis blendet aus der Mitte ein
        for (let j = n - 1; j >= 0; j--) k2Each(s, s.t - j * dt, (x, y, a, r, i) => {
          if (i < 0) return;
          const X = cx + (x - cx) * sc, Y = cy + (y - cy) * sc, R = r * Math.sqrt(sc) * (1 - j * .11);
          if (X < -R || Y < -R || X > s.w + R || Y > s.h + R) return;
          c.globalAlpha = show * Math.min(1, a * (j ? 1.4 : 2)) * (1 - j * .16); c.fillStyle = marsCol(i, j / (n - 1)); dot(c, X, Y, R);
        });
      }
      k2Each(s, s.t, (x, y, a, r, i) => { if (i < 0) { c.globalAlpha = Math.min(1, a * 2); c.fillStyle = '#ffd27a'; dot(c, cx, cy, r); } });   // Mitte: immer gleich groß
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 3 „Kreis wandert im Uhrzeigersinn“ ═══ */
  {
    spur: 'flute', idee: K3,
    title: 'Kugeln mit Schweif – Pastell',
    desc: 'Die Kugeln ziehen beim Öffnen und beim Weiterwandern einen Schweif wie die Kreise im Labor-Kaleidoskop hinter sich her. Türkis zu Rosa auf Nachtblau.',
    draw(c, s) { cometTrail(c, s, k3Each, pastellCol, ['#0a1622', '#0d1c2b']); },
  },
  {
    spur: 'flute', idee: K3,
    title: 'Kugeln mit Schweif – Mars-Glut',
    desc: 'Dieselben Schweife in den Mars-Farben: gelb glühender Kopf, Schweif über Orange zu Grüntürkis.',
    draw(c, s) { cometTrail(c, s, k3Each, marsCol, ['#07090b', '#0b0d10']); },
  },
  {
    spur: 'flute', idee: K3,
    title: 'Neue Farbe bei jedem Schritt',
    desc: 'Jedes Mal, wenn die Mitte einen Schritt im Kreis weiterwandert, haben die Kugeln eine neue Farbe. Auf dem Weg in die nächste Mitte gehen sie weich in die neue Farbe über, und von dort öffnet sich der Kreis in dieser Farbe. Nach 8 Schritten ist der Kreis herum und die Farben beginnen von vorn. Farben aus dem Moodboard auf dunklem Grund.',
    draw(c, s) {
      spaceBg(c, s, '#07080d', '#0a0b12');
      const PAL = ['#ff7a2a', '#ffd27a', '#6ff5e6', '#5aa8ff', '#9a8cff', '#f2a0d6', '#ff5f8f', '#2fbf9a'], col = k => PAL[((k % 8) + 8) % 8];
      k3Each(s, s.t, (x, y, a, r, i, k, mx) => { c.globalAlpha = Math.min(1, a * 1.6); c.fillStyle = mx ? mixHex(col(k), col(k + 1), mx) : col(k); dot(c, x, y, r); });
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: K3,
    title: 'Im Raum',
    desc: 'Die Kugeln schweben über einem Boden im Raum. Man schaut schräg von oben darauf, und der Raum dreht sich langsam, während er leicht auf und ab kippt. Jede Kugel wirft einen Schatten auf den Boden. Kugeln weiter hinten werden kleiner und blasser.',
    draw(c, s) {
      spaceBg(c, s, '#05060a', '#0b0d14');
      const m0 = Math.min(s.w, s.h), cx = s.w / 2, cy = s.h * .52, D0 = 2.2, HGT = .08;
      const yaw = s.t / (s.bar * 16) * Math.PI * 2, tilt = .95 + .18 * Math.sin(s.t / (s.bar * 8) * Math.PI * 2);   // eine Drehung in 16 Takten, kippt in 8 Takten einmal auf und ab
      const cs = Math.cos(yaw), sn = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
      const P = (X, Y, U) => { const xr = X * cs - Y * sn, yr = X * sn + Y * cs, z = D0 - yr * ct - U * st, k = D0 / z;
        return [cx + xr * k * m0, cy + (yr * st - U * ct) * k * m0, k, z]; };
      // Kugeln sammeln, nach Tiefe sortieren: Schatten, dann Kugeln von hinten nach vorn
      const balls = [];
      k3Each(s, s.t, (x, y, a, r) => { const X = (x - s.w / 2) / m0 * 1.6, Y = (y - s.h / 2) / m0 * 1.6; balls.push({ a, rr: r / m0 * 1.6, B: P(X, Y, HGT), S: P(X, Y, 0) }); });
      balls.sort((p, q) => q.B[3] - p.B[3]);
      c.fillStyle = '#000';
      for (const b of balls) { c.globalAlpha = .45 * Math.min(1, b.a * 2); c.beginPath(); c.ellipse(b.S[0], b.S[1], b.rr * m0 * b.S[2], b.rr * m0 * b.S[2] * st * .9, 0, 0, Math.PI * 2); c.fill(); }
      for (const b of balls) {
        const R = b.rr * m0 * b.B[2], fog = cl01((b.B[2] - .6) / .7);
        const g = c.createRadialGradient(b.B[0] - R * .35, b.B[1] - R * .35, R * .1, b.B[0], b.B[1], R);
        g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#ffe2b8'); g.addColorStop(1, '#c98a4a');
        c.globalAlpha = Math.min(1, b.a * 2) * (.35 + .65 * fog); c.fillStyle = g; dot(c, b.B[0], b.B[1], R);
      }
      c.globalAlpha = 1;
    },
  },
  /* ═══ Flute 12 „Welle läuft mit“ ═══ */
  {
    spur: 'flute', idee: W12,
    title: 'Mehrere DNA-Stränge',
    desc: 'Drei Doppelhelices wie bei 12b untereinander, jede mit ihrem eigenen Farbpaar: Orange und Blau, Rosa und Türkis, Gold und Violett. Alle laufen im gleichen Takt, wie mehrere DNA-Stränge nebeneinander unter dem Mikroskop.',
    draw(c, s) {
      spaceBg(c, s, '#06070b', '#0a0b12');
      const PAIRS = [['#ff9a5a', '#5aa8ff'], ['#f2a0d6', '#6ff5e6'], ['#ffd27a', '#9a8cff']], h = s.h / 3;
      c.globalCompositeOperation = 'lighter';
      PAIRS.forEach(([a, b], k) => helix(c, s, k * h, h, a, b));
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: W12,
    title: 'Doppelhelix',
    desc: 'Die Welle und ihr Spiegelbild laufen gleichzeitig: eine warm (Orange), eine kühl (Blau). Zusammen sehen sie aus wie ein Doppelstrang, der sich ineinander dreht, und wo sich die Kugeln kreuzen, treffen sich die Farben.',
    draw(c, s) {
      spaceBg(c, s, '#06070b', '#0a0b12');
      c.globalCompositeOperation = 'lighter';
      ideaOf(W12).draw(c, { ...s, fg: '#ffb347' });
      c.save(); c.translate(0, s.h); c.scale(1, -1); ideaOf(W12).draw(c, { ...s, fg: '#5aa8ff' }); c.restore();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 16 „Spirale nach innen“ ═══ */
  {
    spur: 'flute', idee: SPI,
    title: 'Galaxie',
    desc: 'Moodboard: Milchstraße. Die Spirale leuchtet wie eine Galaxie: innen ein warmer, fast weißer Kern, nach außen Gold, dann kühles Violett und Blau. Die Kugeln haben einen weichen Schein.',
    draw(c, s) {
      spaceBg(c, s, '#05060a', '#07070c');
      const [L, x] = paintIdea('tmp', s, SPI, s.t, '#fff');
      tint(x, s, ['#fff4d6', '#ffcf8a', '#9a8cff', '#4a6cff'], Math.hypot(s.w, s.h) * .45);
      const m0 = Math.min(s.w, s.h), cg = c.createRadialGradient(s.w / 2, s.h / 2, 0, s.w / 2, s.h / 2, m0 * .25);
      cg.addColorStop(0, 'rgba(255,230,190,.35)'); cg.addColorStop(1, 'rgba(255,230,190,0)'); c.fillStyle = cg; c.fillRect(0, 0, s.w, s.h);
      c.globalCompositeOperation = 'lighter'; c.shadowColor = '#ffcf8a'; c.shadowBlur = m0 * .03;
      c.drawImage(L, 0, 0, s.w, s.h);
      c.shadowBlur = 0; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: SPI,
    title: 'Zwei Arme',
    desc: 'Die Spirale bekommt einen zweiten Arm, um einen halben Kreis gedreht, wie bei einer Spiralgalaxie. Ein Arm ist warm (Orange), der andere kühl (Türkis).',
    draw(c, s) {
      spaceBg(c, s, '#06070b', '#0a0b12');
      c.globalCompositeOperation = 'lighter';
      ideaOf(SPI).draw(c, { ...s, fg: '#ffb347' });
      c.save(); c.translate(s.w / 2, s.h / 2); c.rotate(Math.PI); c.translate(-s.w / 2, -s.h / 2); ideaOf(SPI).draw(c, { ...s, fg: '#6ff5e6' }); c.restore();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 17 „Spirale nach außen“ ═══ */
  {
    spur: 'flute', idee: SPO,
    title: 'Pastell-Schweif',
    desc: 'Die Kugeln ziehen beim Wandern nach außen einen Schweif von Türkis zu Rosa hinter sich her. Weil sie außen größer und schneller werden, sieht es aus, als würde man durch einen Wirbel fliegen.',
    draw(c, s) {
      spaceBg(c, s, '#0a1622', '#0d1c2b');
      const [A] = trailLayer(s, SPO, 9, s.bar / 2 / 8 * .2, j => mixHex('#6ff5e6', '#f2a0d6', j / 8), j => j ? .4 * (1 - j / 9) : 1);
      c.globalCompositeOperation = 'lighter'; c.drawImage(A, 0, 0, s.w, s.h); c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: SPO,
    title: 'Vier Arme – Mars-Farben',
    desc: 'Vier Spiralarme, jeweils um eine Vierteldrehung versetzt, abwechselnd in Orange und Grüntürkis wie das Mars-Poster aus dem Moodboard. Zusammen wirkt es wie ein Strudel, der aus der Mitte herausdreht.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) { c.save(); c.translate(s.w / 2, s.h / 2); c.rotate(k * Math.PI / 2); c.translate(-s.w / 2, -s.h / 2); ideaOf(SPO).draw(c, { ...s, fg: k % 2 ? '#2fbf9a' : '#ff7a2a' }); c.restore(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 22 „Strichringe zur Mitte, versetzt“ ═══ */
  {
    spur: 'flute', idee: S22,
    title: 'Kometen statt Striche',
    desc: 'Statt Strichen fliegen Punkte mit Schweif wie im Kaleidoskop im Labor. Der Kopf sitzt am inneren Ende und der Schweif zeigt nach außen, wird dünner und blasser. Jeder Ring hat seine eigene leuchtende Farbe auf dunklem Violett. Wenn die Ringe zur Mitte ziehen, sieht es aus wie ein Schwarm, der hineinfliegt.',
    draw(c, s) {
      spaceBg(c, s, '#100b1a', '#0c0914');
      c.globalCompositeOperation = 'lighter';
      strokeRingsEach(s, g => {
        const len = g.outer - g.inner, head = g.m0 * .02, n = 7;
        for (let j = n - 1; j >= 0; j--) {                 // Schweif: Punkte vom Kopf nach außen, immer kleiner und blasser
          const d = g.inner + len * j / (n - 1);
          c.globalAlpha = g.a * (1 - j / n) * (j ? .7 : 1);
          c.fillStyle = `hsl(${(g.k * 40 + g.q / g.T * 8 + j * 8) % 360} 85% ${j ? 60 : 72}%)`;
          dot(c, g.cx + g.dx * d, g.cy + g.dy * d, head * (1 - j * .11));
        }
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: S22,
    title: 'Farbwechsel warm nach kalt',
    desc: 'Die Striche wechseln ihre Farbe. Die ersten Ringe sind warm (Orange, Rot), jeder weitere Ring wird kühler über Magenta und Violett bis Blau. Wenn die Ringe zur Mitte ziehen, verglühen sie: Kurz vor der Mitte werden sie hell, fast weiß.',
    draw(c, s) {
      spaceBg(c, s, '#07070c', '#0a0a12');
      c.lineCap = 'round'; c.lineWidth = Math.max(2, Math.min(s.w, s.h) * .011);
      strokeRingsEach(s, g => {
        const hue = (395 - 185 * g.k / 15) % 360, light = 58 + 30 * g.pull * g.pull;
        c.globalAlpha = g.a; c.strokeStyle = `hsl(${hue} ${88 - 50 * g.pull * g.pull}% ${light}%)`;
        c.beginPath(); c.moveTo(g.cx + g.dx * g.inner, g.cy + g.dy * g.inner); c.lineTo(g.cx + g.dx * g.outer, g.cy + g.dy * g.outer); c.stroke();
      });
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: S22,
    title: 'Mit Nachbild',
    desc: 'Hinter dem Strahlenkranz liegen mehrere Nachbilder: dasselbe Bild etwas früher, jedes ein Stück größer und blasser. Neue Striche hallen so nach außen nach, und wenn die Ringe zur Mitte ziehen, ziehen sie lange, weiche Spuren hinter sich her.',
    draw(c, s) {
      const n = 7, dt = s.bar / 2 / 8 * .6, [A, a] = layer('acc', s);
      for (let j = n - 1; j >= 0; j--) {
        const [L] = paintIdea('tmp', s, S22, s.t - j * dt, s.fg), k = 1 + j * .045;
        a.save(); a.globalAlpha = j ? .4 * (1 - j / n) : 1; a.translate(s.w / 2, s.h / 2); a.scale(k, k); a.drawImage(L, -s.w / 2, -s.h / 2, s.w, s.h); a.restore();
      }
      c.drawImage(A, 0, 0, s.w, s.h);
    },
  },
  {
    spur: 'flute', idee: S22,
    title: '16 Kreise aus der Mitte mit Nachbildern',
    desc: 'Jeden halben Takt spannt sich aus der Mitte eine weiße Kreiskontur auf, gefolgt von 8 Nachbildern (im 16tel, wie bei Idee 1), die immer blasser werden. Kommt der nächste Kreis von innen, rücken alle bisherigen Kreise eine Stufe weiter nach außen. So entstehen nacheinander 16 Kreise (8 Takte). Dabei dehnt sich das ganze Bild langsam ein wenig aus; im letzten halben Takt verblasst alles, dann beginnt es von vorn.',
    draw(c, s) {
      const RINGS = 16, N = 8, T = s.bar / 2, step = T / N, D = T * .55;
      const m0 = Math.min(s.w, s.h), cx = s.w / 2, cy = s.h / 2;
      const R0 = m0 * .035, dr = (m0 * .46 - R0) / (RINGS - 1);
      // Zustand zum Zeitpunkt t: Radien aller bisher erschienenen Kreise (der neueste innen, ältere je eine Stufe weiter außen)
      const state = t => {
        const [, q] = loop(t, RINGS * T), n = Math.min(RINGS - 1, Math.floor(q / T)), p = eOut(cl01((q - n * T) / D));
        const grow = 1 + .14 * q / (RINGS * T);                        // alles dehnt sich langsam aus
        const fade = 1 - cl01((q - (RINGS - .5) * T) / (T * .5));      // am Ende verblassen
        const out = [];
        for (let k = 0; k <= n; k++) out.push((k === n ? R0 * p : R0 + (n - 1 - k + p) * dr) * grow);
        return { out, fade };
      };
      c.strokeStyle = s.fg; c.lineWidth = Math.max(1.5, m0 * .006);
      for (let j = N; j >= 0; j--) {                                    // 8 Nachbilder (je ein 16tel früher) + das Bild jetzt
        const { out, fade } = state(s.t - j * step);
        c.globalAlpha = fade * (j ? .5 * (1 - j / (N + 1)) : 1);
        for (const r of out) { if (r < .5) continue; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); }
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: S22,
    title: '16 Kreise – nur der äußerste wandert',
    desc: 'Ruhigere Fassung von 22d: Die Kreise, die schon da sind, bleiben still stehen. Jeden halben Takt löst sich ein neuer Kreis vom bisher äußersten (der erste aus der Mitte) und gleitet eine Stufe weiter nach außen – nur dieser eine zieht 8 Nachbilder (im 16tel) hinter sich her. Nach 16 Kreisen (8 Takten) verblasst alles und es beginnt von vorn. Das Ganze dehnt sich dabei ganz langsam ein wenig aus.',
    draw(c, s) {
      const RINGS = 16, N = 8, T = s.bar / 2, step = T / N, D = T * .55;
      const m0 = Math.min(s.w, s.h), cx = s.w / 2, cy = s.h / 2;
      const R0 = m0 * .035, dr = (m0 * .46 - R0) / (RINGS - 1);
      const [, q] = loop(s.t, RINGS * T), n = Math.min(RINGS - 1, Math.floor(q / T)), t0 = n * T;
      const grow = 1 + .14 * q / (RINGS * T);                          // alles dehnt sich langsam aus
      const fade = 1 - cl01((q - (RINGS - .5) * T) / (T * .5));        // am Ende verblassen
      const slot = k => R0 + k * dr;
      const moving = tq => (n ? slot(n - 1) : 0) + (slot(n) - (n ? slot(n - 1) : 0)) * eOut(cl01((tq - t0) / D));
      c.strokeStyle = s.fg; c.lineWidth = Math.max(1.5, m0 * .006);
      const ring = (r, a) => { if (r * grow < .5 || a <= .01) return; c.globalAlpha = a * fade; c.beginPath(); c.arc(cx, cy, r * grow, 0, Math.PI * 2); c.stroke(); };
      for (let k = 0; k < n; k++) ring(slot(k), 1);                    // stehende Kreise: keine Bewegung, keine Nachbilder
      for (let j = N; j >= 1; j--) {                                   // Nachbilder nur vom wandernden Kreis, je ein 16tel früher
        const tq = q - j * step; if (tq < t0) continue;
        ring(moving(tq), .5 * (1 - j / (N + 1)));
      }
      ring(moving(q), 1);
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: S22,
    title: '16 Kreise – erst weiter, dann enger',
    desc: 'Wie 22e: Jeden halben Takt löst sich ein neuer Kreis vom äußersten und gleitet mit 8 Nachbildern eine Stufe weiter. Bis zur Hälfte (8 Kreise) wandern dabei alle Kreise langsam nach außen, die äußeren am meisten. Ab der Hälfte hört das auf und es kehrt sich um: Die äußeren Kreise rücken immer mehr Richtung Mitte, alles wird enger, während weiter neue Kreise dazukommen. Anfangs sind alle Linien dünn. Ab der Hälfte werden sie nach und nach dicker – innen am stärksten, nach außen immer weniger –, so wirkt die Mitte, als würde sie nach oben kommen. Die Kreise nutzen die Fläche, bleiben aber immer ganz im Bild. Nach 16 Kreisen verblasst alles und es beginnt von vorn.',
    draw(c, s) { circleRings(c, s, false); },
  },
  {
    spur: 'flute', idee: S22,
    title: '16 Kreise – von außen herein',
    desc: 'Umgekehrt zu 22f: Der erste Kreis kommt von außerhalb des Bildes herein, jeder weitere löst sich vom bisher innersten und gleitet mit 8 Nachbildern (im 16tel) eine Stufe weiter zur Mitte. Angekommene Kreise bleiben stehen. Bis zur Hälfte wird der Abstand zum jeweils nächsten Kreis größer, danach immer kleiner – zur Mitte hin wird es enger. Ab der Hälfte werden die Linien dicker – innen am meisten, nach außen immer weniger. Nach 16 Kreisen verblasst alles und es beginnt von vorn.',
    draw(c, s) { circleRings(c, s, true); },
  },
  /* ═══ Flute 9 „Linien ziehen sich auf“ ═══ */
  {
    spur: 'flute', idee: L9,
    title: 'Warm nach kalt',
    desc: 'Dieselben Linien, aber mit einem Farbverlauf von oben nach unten: oben warmes Orange, über Rot und Magenta bis Blau unten. Eine Linie, die sich aufzieht, wird also auf dem Weg nach unten immer kühler.',
    draw(c, s) {
      spaceBg(c, s, '#07070c', '#0a0a12');
      const g = c.createLinearGradient(0, 0, 0, s.h); for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, warmCool(k / 4));
      c.strokeStyle = g; c.lineWidth = Math.max(2.5, s.w * .012);
      lineEach(s, L => { c.beginPath(); c.moveTo(L.x * s.w, L.tail * s.h); c.lineTo(L.x * s.w, L.head * s.h); c.stroke(); });
    },
  },
  {
    spur: 'flute', idee: L9,
    title: 'Meteore',
    desc: 'Die Linien schießen wie Meteore herunter: Vorne sitzt ein heller, glühender Kopf, dahinter wird die Linie nach oben hin blasser und orange. Steht die Linie, verglüht der Kopf. Beim Verschwinden wird sie von oben her aufgezehrt.',
    draw(c, s) {
      spaceBg(c, s, '#05060a', '#0a0b12');
      const lw = Math.max(2.5, s.w * .012);
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      lineEach(s, L => {
        const x = L.x * s.w, y0 = L.tail * s.h, y1 = L.head * s.h, g = c.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, 'rgba(255,120,40,0)'); g.addColorStop(.7, 'rgba(255,150,70,.7)'); g.addColorStop(1, 'rgba(255,240,215,1)');
        c.strokeStyle = g; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
        if (L.growing) { c.fillStyle = '#fff4e0'; c.shadowColor = '#ffb070'; c.shadowBlur = lw * 4; dot(c, x, y1, lw * 1.1); c.shadowBlur = 0; }
      });
      c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: L9,
    title: 'Leuchtende Mars-Linien',
    desc: 'Die Linien leuchten abwechselnd orange und grüntürkis wie das Mars-Poster, mit weichem Schein. Wo sich Schein und Linien überlagern, mischen sich die Farben.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      const lw = Math.max(2.5, s.w * .012);
      c.globalCompositeOperation = 'lighter'; c.lineWidth = lw; c.shadowBlur = lw * 3;
      lineEach(s, L => { const col = L.i % 2 ? '#2fbf9a' : '#ff7a2a'; c.strokeStyle = col; c.shadowColor = col; c.beginPath(); c.moveTo(L.x * s.w, L.tail * s.h); c.lineTo(L.x * s.w, L.head * s.h); c.stroke(); });
      c.shadowBlur = 0; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 18 „Rechteckige Spirale“ ═══ */
  {
    spur: 'flute', idee: R18,
    title: 'Gestreckt in Bewegung',
    desc: 'Die Kugeln werden beim Sprung von Ecke zu Ecke zu Ovalen, die in Flugrichtung gestreckt sind: Sie starten rund, sind in der Mitte der Kante am schnellsten und am längsten und kommen an der nächsten Ecke wieder rund an.',
    draw(c, s) {
      c.fillStyle = s.fg;
      rectEach(s, (x, y, r, a, b, v, dx, dy) => { c.globalAlpha = a; if (v) ovalMove(c, x, y, r, 1 + v * .9, dx, dy); else dot(c, x, y, r); });
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'flute', idee: R18,
    title: 'Verglühen zur Mitte',
    desc: 'Farben wie bei 22b: Außen sind die Kugeln warm orange, mit jeder Ecke Richtung Mitte werden sie kühler über Magenta und Violett bis Blau und leuchten leicht.',
    draw(c, s) {
      spaceBg(c, s, '#07070c', '#0a0a12');
      c.globalCompositeOperation = 'lighter';
      rectEach(s, (x, y, r, a, b, v, dx, dy, u) => { glowBall(c, s, warmCool(u), .02); c.globalAlpha = Math.min(1, a * 1.5); dot(c, x, y, r); });
      c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: R18,
    title: 'Würfel',
    desc: 'Andere Form: Statt Kugeln wandern Quadrate mit plastischem Licht (3D) durch die eckige Spirale, in warmem Orange. Das passt zu den rechten Winkeln der Bahn.',
    draw(c, s) { rectSpiral(c, s, { ...FPC[17].def, element: 'Quadrat', dim: '3D', hue: 'Orange', sat: 'Gesättigt', light: 'Mittel' }); },
  },
  {
    spur: 'flute', idee: R18,
    title: 'Bunte Kometen',
    desc: 'Wie die Kometen bei 22a: Jede Kugel hat ihre eigene leuchtende Farbe und zieht beim Sprung zur nächsten Ecke einen Schweif aus kleiner werdenden Punkten hinter sich her. Auf dunklem Violett.',
    draw(c, s) {
      spaceBg(c, s, '#100b1a', '#0c0914');
      const n = 6, dt = s.bar * .022;
      c.globalCompositeOperation = 'lighter';
      for (let k = n - 1; k >= 0; k--) rectEach({ ...s, t: s.t - k * dt }, (x, y, r, a, b, v) => {
        if (!v && k) return;
        c.globalAlpha = (v ? .9 : a) * (1 - k * .16); c.fillStyle = `hsl(${(b * 23) % 360} 85% ${k ? 60 : 72}%)`; dot(c, x, y, r * (1 - k * .11));
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 21 „Strichringe zur Mitte“ ═══ */
  {
    spur: 'flute', idee: S21,
    title: 'Leuchtende Mars-Ringe',
    desc: 'Die Ringe leuchten abwechselnd orange und grüntürkis wie das Mars-Poster, mit weichem Schein. Wenn alle zusammen zur Mitte ziehen, verschwimmen die Farben ineinander.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      const lw = Math.max(2, Math.min(s.w, s.h) * .011);
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineWidth = lw; c.shadowBlur = lw * 3;
      strokeRingsEach(s, g => { const col = g.k % 2 ? '#2fbf9a' : '#ff7a2a'; c.globalAlpha = g.a; c.strokeStyle = col; c.shadowColor = col;
        c.beginPath(); c.moveTo(g.cx + g.dx * g.inner, g.cy + g.dy * g.inner); c.lineTo(g.cx + g.dx * g.outer, g.cy + g.dy * g.outer); c.stroke(); }, false);
      c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: S21,
    title: 'Kugeln mit Schweif – Mars-Glut',
    desc: 'Wie 3b: Statt Strichen sind es Kugeln mit Schweif. Der Kopf glüht gelb, der Schweif zeigt nach außen und läuft über Orange zu Grüntürkis aus. Wenn die Ringe zur Mitte ziehen, fliegen sie wie glühende Funken hinein.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      c.globalCompositeOperation = 'lighter';
      strokeRingsEach(s, g => {
        const len = g.outer - g.inner, n = 6, head = g.m0 * .022;
        for (let j = n - 1; j >= 0; j--) { const d = g.inner + len * j / (n - 1); c.globalAlpha = g.a * (1 - j * .16); c.fillStyle = marsCol(0, j / (n - 1)); dot(c, g.cx + g.dx * d, g.cy + g.dy * d, head * (1 - j * .11)); }
      }, false);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'flute', idee: S21,
    title: 'Bokeh-Lichter',
    desc: 'Wie 7g: Statt Strichen sind es weiche, unscharfe Lichter in warmen und bunten Farben, wie Stadtlichter durch eine unscharfe Linse. Jeder Strich ist ein länglicher Lichtfleck, der beim Wandern zur Mitte heller und schärfer wird.',
    draw(c, s) {
      spaceBg(c, s, '#0b0a0d', '#120d0c');
      c.globalCompositeOperation = 'lighter';
      strokeRingsEach(s, g => {
        const mid = (g.inner + g.outer) / 2, x = g.cx + g.dx * mid, y = g.cy + g.dy * mid, R = Math.max(2, (g.outer - g.inner) * .6) * (1.3 - .5 * g.pull), col = BOKEH[(g.k + g.i) % 8];
        const gr = c.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, col); gr.addColorStop(.35 + .4 * g.pull, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = g.a * .75; c.fillStyle = gr; dot(c, x, y, R);
      }, false);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Flute 17 „Spirale nach außen“ – weitere Vier-Arme-Versionen ═══ */
  {
    spur: 'flute', idee: SPO,
    title: 'Vier Arme – Schwarz-Weiß',
    desc: 'Die vier Arme von 17b ohne Farbe, wie das Original in Schwarz und Weiß (passt sich Hell/Dunkel an).',
    draw(c, s) { fourArms(c, s, s.t, s.fg); },
  },
  {
    spur: 'flute', idee: SPO,
    title: 'Vier Arme – Bokeh',
    desc: 'Die vier Arme als Bokeh-Stadtlichter wie bei 7g: Jeder Arm hat seine eigenen warmen oder bunten Lichter mit weichem, unscharfem Schein. Je weiter außen, desto größer und verschwommener wirken sie.',
    draw(c, s) {
      spaceBg(c, s, '#0b0a0d', '#120d0c');
      const [L, x] = layer('tmp', s), m0 = Math.min(s.w, s.h);
      fourArms(x, s, s.t, k => ['#ffb347', '#ff5f8f', '#3fd0c9', '#d65cff'][k]);
      c.globalCompositeOperation = 'lighter';
      for (const [blur, al] of [[m0 * .07, .7], [m0 * .025, .8], [0, .55]]) { c.shadowColor = '#ffb070'; c.shadowBlur = blur; c.globalAlpha = al; c.drawImage(L, 0, 0, s.w, s.h); }
      c.shadowBlur = 0; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Frog 1 „Echo“ ═══ */
  {
    spur: 'frog', idee: FE,
    title: 'Warm innen, kühl außen',
    desc: 'Die Echo-Kreise bekommen einen Farbverlauf: In der Mitte entstehen sie warm-weiß und orange, beim Wachsen nach außen werden sie magenta und zuletzt blau.',
    draw(c, s) { spaceBg(c, s, '#07070c', '#0a0a12'); tintedIdea(c, s, 'frog', FE, ['#fff1d6', '#ff9a3d', '#e0459a', '#4f7bff'], null, Math.hypot(s.w, s.h) * .5); },
  },
  {
    spur: 'frog', idee: FE,
    title: 'Dicke Linien',
    desc: 'Dasselbe Echo mit gut doppelt so dicken Linien. Die Kreise wirken schwer und fast flächig, außen bleiben feine Ringe übrig.',
    draw(c, s) { ideaIn('frog', FE).draw(wrapCtx(c, { lw: 2.4 }), s); },
  },
  {
    spur: 'frog', idee: FE,
    title: 'Im Raum – Vulkan',
    desc: 'Das Echo liegt im Raum, und die Mitte hebt sich langsam nach oben: Die neuen, inneren Kreise schweben hoch, die älteren außen liegen flach. So wächst ein leuchtender Berg wie ein Vulkan, der mit dem Frog-Ablauf höher wird und beim Wechsel wieder zusammensinkt. Der Blickwinkel kippt dabei langsam.',
    draw(c, s) { echoSpace(c, s, (a, g, m0) => m0 * .42 * eOut(g) * (1 - Math.min(1, a)) ** 1.6); },
  },
  {
    spur: 'frog', idee: FE,
    title: 'Im Raum – auf und ab',
    desc: 'Wie der Vulkan, aber die Mitte bewegt sich langsam abwechselnd nach oben und nach unten: Einmal wölbt sich das Echo zu einem Berg, dann sinkt es zu einem Trichter ein, in den man hineinschaut. Ein Hin und Her dauert 4 Takte.',
    draw(c, s) { echoSpace(c, s, (a, g, m0) => m0 * .36 * Math.sin(s.t / (s.bar * 4) * Math.PI * 2) * (1 - Math.min(1, a)) ** 1.6); },
  },
  {
    spur: 'frog', idee: FE,
    title: 'Echo-Turm nach oben',
    desc: 'Die Echo-Kreise stapeln sich dauerhaft nach oben, die Kamera fährt mit, und oben kommt alle halben Schläge ein neuer Kreis dazu. Der Turm läuft immer weiter, ohne zurückzusetzen. Die Kreise wandern dabei nach außen, solange ein Frog-Abschnitt anhält (je länger, desto weiter), und beim Wechsel wieder nach innen. So atmet der Turm im Rhythmus des Frogs. Dazu wird er mal etwas weiter, mal enger. Goldenes Leuchten.',
    draw(c, s) { const m0 = Math.min(s.w, s.h); ringTower(c, s, { echo: true, col: a => mixHex('#fff1d6', '#ffb867', a), sway: (u, t) => m0 * .04 * Math.sin(u * 1.3) }); },
  },
  {
    spur: 'frog', idee: FE,
    title: 'Verzerrt',
    desc: 'Drei unsichtbare Dellen wandern gleichmäßig um die Mitte und drücken die Echo-Kreise ein. Ihre Tiefe schwillt weich an und ab, ohne Ruck. Die Kreise schwappen dadurch wie eine weiche Masse.',
    draw(c, s) {
      const m0 = Math.min(s.w, s.h);
      echoRings(c, s, [0, 1, 2].map(k => ({ phi: s.t * .6 + k * Math.PI * 2 / 3, A: m0 * (.075 + .035 * Math.sin(s.t * 1.3 + k * 2.1)), sig: .55 })));
    },
  },
  {
    spur: 'frog', idee: FE,
    title: 'Gestrichelt',
    desc: 'Die Echo-Kreise bestehen aus Strichen statt aus durchgehenden Linien. Die Striche sind so lang wie der Kreis dick ist, innen also lang und kräftig, außen fein, und drehen sich langsam im Kreis.',
    draw(c, s) { echoDash(c, s, lw => [lw * 1.6, lw * 1.4], 'butt'); },
  },
  {
    spur: 'frog', idee: FE,
    title: 'Punkte im Kreis',
    desc: 'Statt Linien bestehen die Echo-Kreise aus runden Punkten im Kreis. Innen sind die Punkte groß, außen klein und dicht, und die Punktkreise drehen sich langsam.',
    draw(c, s) { echoDash(c, s, lw => [.001, lw * 1.9], 'round'); },
  },
  /* ═══ Frog 2 „Verzerrter Kreis“ ═══ */
  {
    spur: 'frog', idee: FV,
    title: 'Dicke Linien – Mars-Glut',
    desc: 'Deutlich dickere Linien. Der äußere Kreis glüht gelb, die Abbilder nach innen werden orange und zuletzt grüntürkis, wie die Mars-Glut-Farben von 3b.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      c.globalCompositeOperation = 'lighter';
      ideaIn('frog', FV).draw(wrapCtx(c, { lw: 1.9, stroke: n => marsCol(0, 1 - n / 6) }), s);
      c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'frog', idee: FV,
    title: 'Feine Linien',
    desc: 'Ganz dünne Linien wie ein feiner Draht. Die zitternden Abbilder ergeben ein zartes Netz, in dem man jede einzelne Schwingung sieht.',
    draw(c, s) { ideaIn('frog', FV).draw(wrapCtx(c, { lw: .28 }), s); },
  },
  {
    spur: 'frog', idee: FV,
    title: 'Turm im Raum',
    desc: 'Der Kreis und seine Abbilder liegen flach im Raum und stapeln sich nach oben: Je kleiner ein Abbild, desto höher schwebt es, wie ein zitternder Turm oder Trichter. Der Blickwinkel kippt langsam. Die Farben gehen von Gold unten zu Violett oben.',
    draw(c, s) {
      spaceBg(c, s, '#05060a', '#0b0d14');
      const base = c.getTransform(), cx = s.w / 2, cy = s.h / 2, m0 = Math.min(s.w, s.h);
      const tilt = .38 + .14 * Math.sin(s.t / (s.bar * 8) * Math.PI * 2);
      const W = wrapCtx(c, {
        begin: n => { c.setTransform(base); c.translate(cx, cy + m0 * .18); c.scale(1, tilt); c.translate(-cx, -cy - (6 - n) * m0 * .09 / tilt); },
        stroke: n => mixHex('#9a8cff', '#ffcf8a', n / 6),
      });
      c.globalCompositeOperation = 'lighter';
      ideaIn('frog', FV).draw(W, s);
      c.setTransform(base); c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'frog', idee: FV,
    title: 'Flüssig verzerrt',
    desc: 'Über den Kreis läuft zusätzlich eine flüssige Verzerrung, als sähe man ihn durch bewegtes Wasser oder heiße Luft. Alles bewegt sich gleichmäßig, ohne Zucken auf dem Schlag.',
    draw(c, s) {
      const m0 = Math.min(s.w, s.h), t = s.t, A = m0 * (.024 + .01 * Math.sin(t * 1.7));
      fvRun(wrapCtx(c, { pt: (x, y) => [x + A * Math.sin(y / m0 * 9 + t * 3.1), y + A * Math.sin(x / m0 * 7 - t * 2.4)] }), s, { kick: false });
    },
  },
  {
    spur: 'frog', idee: FV,
    title: 'Tunnel, der sich bewegt',
    desc: 'Der verzerrte Kreis wird zu einem langen Tunnel aus 14 Abbildern, in den man hineinschaut. Das hintere Ende schwenkt langsam abwechselnd nach rechts und links, leicht auch nach oben und unten, und der Tunnel windet sich hinterher. So sieht man immer ein Stück der Seitenwand. Gleichmäßig, ohne Zucken.',
    draw(c, s) {
      const m0 = Math.min(s.w, s.h), P = s.bar * 2;
      fvRun(c, s, { kick: false, K: 14, center: (t, f) => { const e = f ** 1.4; return [m0 * .3 * Math.sin(t / P * Math.PI) * e, m0 * .1 * Math.sin(t / (P * 1.5) * Math.PI) * e]; } });
    },
  },
  {
    spur: 'frog', idee: FV,
    title: 'Flug durch den Tunnel',
    desc: 'Man fliegt dauerhaft in den Tunnel aus verzerrten Ringen hinein und durch seine Mitte. Die Ringe reagieren wie beim Original auf den Frog-Ablauf, nur deutlich stärker: Je länger ein Abschnitt klingt, desto heftiger reißen die Ränder aus und desto dicker werden die Linien. Beim Wechsel beruhigen sie sich wieder. Der Tunnel windet sich, sodass man in den Kurven die Wände sieht. Farbe und Liniendicke wie bei 2e.',
    draw(c, s) {
      const m0 = Math.min(s.w, s.h), F = frogSeq(s), g = F.g, N = 42, dz = .32, camZ = s.t * 1.1, cx = s.w / 2, cy = s.h / 2;
      const path = Z => [m0 * .55 * Math.sin(Z * .19) + m0 * .15 * Math.sin(Z * .47), m0 * .38 * Math.sin(Z * .13 + 1)];
      const C0 = path(camZ + .6), far = N * dz, lw = m0 * (.014 + .03 * g);
      c.lineJoin = 'round'; c.strokeStyle = s.fg;
      for (let i = N; i >= 1; i--) {
        const Zw = (Math.floor(camZ / dz) + i) * dz, z = Zw - camZ; if (z < .12) continue;
        const k = 1 / z, P = path(Zw), x = cx + (P[0] - C0[0]) * k * .6, y = cy + (P[1] - C0[1]) * k * .6, R = m0 * .4 * k * (.85 + .3 * g);
        const al = cl01((z - .12) / .35) * cl01((far - z) / (far * .45));
        if (al <= 0 || R > m0 * 6) continue;
        fvRing(c, x, y, R, R * (.05 + .7 * g * g), Zw * 1.7 + s.t * .4);   // Verzerrung folgt dem Frog-Ablauf, viel stärker als im Original
        c.globalAlpha = al; c.lineWidth = Math.max(.6, Math.min(m0 * .08, lw * k * .45)); c.stroke();
      }
      c.globalAlpha = 1;
    },
  },
  {
    spur: 'frog', idee: FV,
    title: 'Tunnel nach oben',
    desc: 'Der Tunnel aus verzerrten Ringen wächst dauerhaft nach oben, und die Kamera fährt mit. Dabei schwankt er hin und her, mal weiter nach links, mal nach rechts, und wird mal weit, mal eng. Die Ringe zittern wie beim Original. Unten sind sie violett, nach oben goldener.',
    draw(c, s) { const m0 = Math.min(s.w, s.h); ringTower(c, s, { distort: true, col: a => mixHex('#ffd9a0', '#8f7cff', a), sway: (u, t) => m0 * (.16 * Math.sin(u * 1.4 + t * .3) + .05 * Math.sin(u * 3.7)) }); },
  },
  {
    spur: 'frog', idee: FV,
    title: 'Schlange im Raum',
    desc: 'Die verzerrten Ringe bilden eine Schlange, die sich durch den Raum bewegt: nach links und rechts, hoch und runter, mal näher, mal weiter weg. Der Körper folgt dem Kopf, und die Ringe stehen immer quer zur Bewegungsrichtung. Biegt sie zur Seite ab, sieht man sie von der Seite als schmale Ovale, kommt sie auf dich zu, als runde Ringe. Zum Schwanz hin wird sie dünner und blasser. Der Kopf leuchtet golden, der Körper wird violett.',
    draw(c, s) {
      spaceBg(c, s, '#05060a', '#0b0d14');
      const m0 = Math.min(s.w, s.h), F = frogSeq(s), N = 34, dt = .085;
      const P = t => [s.w * (.32 * Math.sin(t * .55) + .08 * Math.sin(t * 1.3)), s.h * (.28 * Math.sin(t * .8 + 1) + .06 * Math.sin(t * 1.9)), m0 * (1.6 + .8 * Math.sin(t * .45))];
      const rings = [];
      for (let i = 0; i < N; i++) {
        const tt = s.t - i * dt, A = P(tt), B = P(tt - .02), k = m0 * 1.6 / A[2];   // Maßstab nach Tiefe (vorne > 1, hinten < 1)
        const T = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], Tl = Math.hypot(...T) || 1;   // Bewegungsrichtung: Ringe stehen quer dazu
        rings.push({ i, tt, z: A[2], x: s.w / 2 + A[0] * k, y: s.h / 2 + A[1] * k, k, ang: Math.atan2(T[1], T[0]), ratio: Math.max(.22, Math.abs(T[2]) / Tl) });
      }
      rings.sort((a, b) => b.z - a.z);
      c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
      for (const r of rings) {
        const f = r.i / (N - 1), R = m0 * (.13 + .05 * F.g) * r.k * (1 - .65 * f), col = mixHex('#ffd9a0', '#8f7cff', f);
        c.save(); c.translate(r.x, r.y); c.rotate(r.ang); c.scale(r.ratio, 1);
        fvRing(c, 0, 0, R, R * (.1 + .25 * F.g), r.tt);
        c.restore();
        c.strokeStyle = col; c.globalAlpha = (1 - f) * .85 + .1; c.lineWidth = Math.max(.8, m0 * .012 * r.k * (1 - .6 * f)); c.stroke();
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  /* ═══ Building 1 „Teilen und wieder verschmelzen“ ═══ */
  {
    spur: 'building', idee: BT,
    title: 'Masse teilt sich',
    desc: 'Die Kugeln werden mit jedem Teilen deutlich kleiner, denn dieselbe Masse verteilt sich auf immer mehr Kugeln: bei 4 Kugeln noch groß, bei 14 nur noch klein. Wenn sie zusammenfließen, schwillt die Masse an und ist im Moment der Vereinigung am größten. Beim Auseinandergehen schrumpft sie wieder.',
    draw(c, s) { buildingRun(c, s, { rad: (r, n) => r * 2.4 / n, boost: .45 }); },
  },
  {
    spur: 'building', idee: BT,
    title: 'Weniger Wackeln',
    desc: 'Dasselbe wie das Original, aber die Kugeln wackeln nur noch ganz leicht, etwa ein Viertel so stark. Es wirkt ruhiger.',
    draw(c, s) { buildingRun(c, s, { wob: .25 }); },
  },
  {
    spur: 'building', idee: BT,
    title: 'Masse teilt sich, ruhiger',
    desc: 'Masse teilt sich und weniger Wackeln zusammen: Die Kugeln werden mit jedem Teilen kleiner und schwellen beim Zusammenfließen an, dabei wackeln sie nur leicht.',
    draw(c, s) { buildingRun(c, s, { rad: (r, n) => r * 2.4 / n, boost: .45, wob: .25 }); },
  },
  {
    spur: 'building', idee: BT,
    title: 'Schein nach unten',
    desc: 'Die Masse leuchtet warm-weiß und wirft einen weichen, goldenen Schein nach unten. Unten spiegelt sie sich schwach wie auf einem glänzenden Boden, und darunter liegt ein Lichtfleck, der mitwandert.',
    draw(c, s) {
      spaceBg(c, s, '#06070b', '#0b0c12');
      const m0 = Math.min(s.w, s.h), F = s.h * .9, dpr = c.getTransform().a || 1;
      buildingRun(c, s, { render: (c, balls) => {
        const L = blobLayer(s, balls, '#fff1dc'), [mx] = centroidOf(balls);
        c.save(); c.translate(mx, F); c.scale(1, .2);
        const pool = c.createRadialGradient(0, 0, 0, 0, 0, m0 * .45); pool.addColorStop(0, 'rgba(255,200,130,.22)'); pool.addColorStop(1, 'rgba(255,200,130,0)');
        c.fillStyle = pool; dot(c, 0, 0, m0 * .45); c.restore();
        c.save(); c.globalAlpha = .18; c.translate(0, F); c.scale(1, -.3); c.translate(0, -F); c.drawImage(L, 0, 0, s.w, s.h); c.restore();
        c.save(); c.shadowColor = '#ffb867'; c.shadowBlur = m0 * .09 * dpr; c.shadowOffsetY = m0 * .07 * dpr; c.globalCompositeOperation = 'lighter'; c.drawImage(L, 0, 0, s.w, s.h); c.restore();
        c.drawImage(L, 0, 0, s.w, s.h);
      } });
    },
  },
  {
    spur: 'building', idee: BT,
    title: 'Lichtkegel nach unten',
    desc: 'Unter der Masse scheint ein einziger, zarter Lichtkegel nach unten, wie ein Scheinwerfer im leichten Nebel. Er ist so breit wie die Kugeln gerade verteilt sind, wird nach unten etwas breiter und verblasst. Unten liegt ein schwacher, ovaler Lichtfleck.',
    draw(c, s) {
      spaceBg(c, s, '#04050a', '#0a0b12');
      const m0 = Math.min(s.w, s.h), F = s.h * .94, dpr = c.getTransform().a || 1;
      buildingRun(c, s, { render: (c, balls) => {
        if (balls.length) {
          let x0 = Infinity, x1 = -Infinity, yb = -Infinity;
          for (const [x, y, r] of balls) { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); yb = Math.max(yb, y); }
          const mx = (x0 + x1) / 2, hw = Math.max(m0 * .04, (x1 - x0) / 2) * .8;
          if (yb < F) {
            c.globalCompositeOperation = 'lighter';
            for (const [k, a] of [[1, .035], [.65, .045]]) {          // zwei Lagen → weicher Rand
              const top = hw * k, bot = (hw + (F - yb) * .35) * k, g = c.createLinearGradient(0, yb, 0, F);
              g.addColorStop(0, `rgba(255,228,180,${a * 2})`); g.addColorStop(1, `rgba(255,210,150,${a * .3})`);
              c.fillStyle = g; c.beginPath(); c.moveTo(mx - top, yb); c.lineTo(mx + top, yb); c.lineTo(mx + bot, F); c.lineTo(mx - bot, F); c.closePath(); c.fill();
            }
            const pw = hw + (F - yb) * .35;
            c.save(); c.translate(mx, F); c.scale(1, .18);
            const pool = c.createRadialGradient(0, 0, 0, 0, 0, pw * 1.2); pool.addColorStop(0, 'rgba(255,220,160,.16)'); pool.addColorStop(1, 'rgba(255,220,160,0)');
            c.fillStyle = pool; dot(c, 0, 0, pw * 1.2); c.restore();
            c.globalCompositeOperation = 'source-over';
          }
        }
        const L = blobLayer(s, balls, '#fff4e2');
        c.save(); c.shadowColor = '#ffcf8a'; c.shadowBlur = m0 * .03 * dpr; c.drawImage(L, 0, 0, s.w, s.h); c.restore();
      } });
    },
  },
  {
    spur: 'building', idee: BT,
    title: 'Leuchtwelle beim Teilen',
    desc: 'Jedes Mal, wenn sich die Masse teilt, geht von ihr eine leuchtende Welle als Kreis nach außen, und die Kugeln strahlen kurz hell auf. Danach klingt der Schein ab, bis sie wieder zusammenfließen.',
    draw(c, s) {
      spaceBg(c, s, '#06070b', '#0b0c12');
      const m0 = Math.min(s.w, s.h), dpr = c.getTransform().a || 1;
      buildingRun(c, s, { render: (c, balls, I) => {
        const p = I.b >= 2.15 ? seg(I.b, 2.15, 3.4) : 1, L = blobLayer(s, balls, '#fff1dc');
        if (p < 1) { const [mx, my] = centroidOf(balls); c.strokeStyle = '#ffcf8a'; c.globalAlpha = (1 - p) * .8; c.lineWidth = m0 * .014 * (1 - p) + 1;
          c.beginPath(); c.arc(mx, my, m0 * (.08 + .7 * eOut(p)), 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; }
        c.save(); c.shadowColor = '#ffcf8a'; c.shadowBlur = m0 * (.015 + .08 * (1 - p)) * dpr; c.drawImage(L, 0, 0, s.w, s.h); c.restore();
      } });
    },
  },
  {
    spur: 'building', idee: BT,
    title: 'Sanftes Ende',
    desc: 'Am Ende springen die Kugeln nicht aus dem Bild. Sie teilen sich wie in den Runden davor, werden dann immer kleiner und lösen sich in feinen Staub auf, der sich verteilt und verblasst.',
    draw(c, s) { buildingRun(c, s, { softEnd: true, post: (c, balls, I) => dustEnd(c, s, balls, I, s.fg) }); },
  },
  {
    spur: 'building', idee: BT,
    title: 'Bokeh',
    desc: 'Die Kugeln als leuchtende Lichter wie Stadtlichter in der Nacht: ein heller, fast weißer Kern, darum ein farbiger Schein und ein großer, ganz weicher Lichthof, der in die Dunkelheit ausläuft. Jede Kugel hat eine warme oder bunte Farbe. Wo sie zusammenfließen, addiert sich das Licht und wird heller. Am Ende teilen sie sich und verglimmen.',
    draw(c, s) {
      spaceBg(c, s, '#07060a', '#0c0a0b');
      buildingRun(c, s, { softEnd: true, render: (c, balls) => {
        c.globalCompositeOperation = 'lighter';
        balls.forEach(([x, y, r], i) => {
          const col = BOKEH[i % 8], halo = c.createRadialGradient(x, y, 0, x, y, r * 4);
          halo.addColorStop(0, rgba(col, .35)); halo.addColorStop(.35, rgba(col, .12)); halo.addColorStop(1, rgba(col, 0));
          c.fillStyle = halo; dot(c, x, y, r * 4);                           // großer, weicher Lichthof
          const glow = c.createRadialGradient(x, y, 0, x, y, r * 1.5);
          glow.addColorStop(0, '#fffaf0'); glow.addColorStop(.3, col); glow.addColorStop(1, rgba(col, 0));
          c.fillStyle = glow; dot(c, x, y, r * 1.5);                         // heller Kern mit farbigem Schein
        });
        c.globalCompositeOperation = 'source-over';
      } });
    },
  },
  {
    spur: 'flute', idee: SPO,
    title: 'Vier Arme – nur Licht',
    desc: 'Wie das Bokeh der vier Arme, aber ohne die Kugeln selbst: Man sieht nur ihr Licht, weiche farbige Lichtflecken, die sich mit den Armen nach außen drehen, wie Lichter in einer nebligen Nacht.',
    draw(c, s) { spaceBg(c, s, '#0b0a0d', '#120d0c'); lightOnly(c, s, x => fourArms(x, s, s.t, k => ['#ffb347', '#ff5f8f', '#3fd0c9', '#d65cff'][k])); },
  },
  {
    spur: 'flute', idee: SPO,
    title: 'Vier Arme – Schwarz-Weiß, wird scharf',
    desc: 'Die vier Arme in Schwarz und Weiß: Hinten in der Mitte sind die Kugeln nur unscharfes, weiches Licht. Je weiter sie nach vorne (außen) kommen, desto schärfer werden sie, bis sie vorne klare weiße Kugeln sind, als würde die Kamera scharfstellen.',
    draw(c, s) { spaceBg(c, s, '#000000', '#000000'); sharpArms(c, s, () => '#ffffff', 4); },
  },
  {
    spur: 'flute', idee: SPO,
    title: 'Ein Arm – nur Licht',
    desc: 'Die Spirale nach außen mit nur einem Arm, wie im Original, aber nur als weiches Licht ohne die Kugeln selbst. Farben wandern von Gold über Rosa zu Türkis.',
    draw(c, s) { spaceBg(c, s, '#0b0a0d', '#120d0c'); lightOnly(c, s, x => { const [L2, y] = layer('tmp2', s); ideaOf(SPO).draw(y, { ...s, fg: '#fff' }); tint(y, s, ['#ffb347', '#ff5f8f', '#3fd0c9'], Math.hypot(s.w, s.h) * .5); x.drawImage(L2, 0, 0, s.w, s.h); }); },
  },
  {
    spur: 'flute', idee: SPO,
    title: 'Ein Arm – Schwarz-Weiß, wird scharf',
    desc: 'Die Spirale nach außen mit einem Arm in Schwarz und Weiß: In der Mitte unscharfes Licht, nach außen werden die Kugeln immer schärfer, bis sie klar sind.',
    draw(c, s) { spaceBg(c, s, '#000000', '#000000'); sharpArms(c, s, () => '#ffffff', 1); },
  },
  {
    spur: 'flute', idee: SPO,
    title: 'Zwei Arme – Schwarz-Weiß',
    desc: 'Wie 17c, aber nur mit zwei Spiralarmen, die sich genau gegenüberliegen (eine halbe Drehung versetzt). In Schwarz und Weiß wie das Original (passt sich Hell/Dunkel an).',
    draw(c, s) { fourArms(c, s, s.t, s.fg, 2); },
  },
  /* ═══ Flute 24 „Wirbel aus Kreisen“ ═══ */
  {
    spur: 'flute', idee: 'Wirbel aus Kreisen',
    title: 'Gefüllt, mit mehr Abstand',
    desc: 'Wie das Original, aber die Kreise sind weiß gefüllt und kleiner, sodass zwischen ihnen mehr Luft bleibt und sie nicht mehr aneinanderhängen. Statt die Kontur zu zeichnen, wächst jeder Kreis im 16tel aus seinem Mittelpunkt heraus. Die 8 Spiralarme bleiben gleich.',
    draw(c, s) { circleVortex(c, s, { fill: true, size: .1 }); },
  },
  /* ═══ Mosquito + Frog „Echo mit Mosquito-Delle“ ═══ */
  {
    spur: 'mosqfrog', idee: MF,
    title: 'Farbe in den Dellen',
    desc: 'Die Echo-Kreise leuchten fast weiß. Wo die Mosquito-Dellen hineindrücken, glühen die Linien orange, je tiefer die Delle, desto kräftiger. Die Farbe wandert mit den Dellen mit.',
    draw(c, s) {
      spaceBg(c, s, '#07090f', '#0a0d16');
      const push = mosqDents(s), g = dentGradient(c, s, push, '#e9ecff', '#ff7a2a');
      echoRings(wrapCtx(c, { stroke: () => g }), s, push);
    },
  },
  {
    spur: 'mosqfrog', idee: MF,
    title: 'Stärker und flüssig verzerrt',
    desc: 'Die Dellen drücken anderthalbmal so tief, und über das Ganze läuft eine weiche, flüssige Verzerrung wie durch Wasser. Die Kreise sind indigoblau, und in den Dellen glühen sie golden-weiß wie ein Galaxiekern.',
    draw(c, s) {
      spaceBg(c, s, '#07090f', '#0a0d16');
      const m0 = Math.min(s.w, s.h), t = s.t, A = m0 * (.02 + .008 * Math.sin(t * 1.7));
      const push = (mosqDents(s) || []).map(d => ({ ...d, A: d.A * 1.5 })), g = dentGradient(c, s, push, '#7d8bff', '#fff1c8');
      echoRings(wrapCtx(c, { stroke: () => g, pt: (x, y) => [x + A * Math.sin(y / m0 * 8 + t * 2.6), y + A * Math.sin(x / m0 * 6 - t * 2.1)] }), s, push);
    },
  },
  {
    spur: 'mosqfrog', idee: MF,
    title: 'Gekippte Scheibe',
    desc: 'Das Echo mit seinen Dellen liegt auf einer Scheibe im Raum, die sich langsam dreht und dabei kippt: mal schaut man fast von oben darauf, mal ganz flach von der Seite. In Schwarz und Weiß (passt sich Hell/Dunkel an).',
    draw(c, s) {
      const tilt = .3 + .55 * (.5 + .5 * Math.sin(s.t / (s.bar * 6) * Math.PI * 2)), rot = s.t / (s.bar * 10) * Math.PI * 2;
      c.save(); c.translate(s.w / 2, s.h / 2); c.rotate(rot * .25); c.scale(1.1, tilt); c.rotate(rot); c.translate(-s.w / 2, -s.h / 2);
      echoRings(c, s, mosqDents(s));
      c.restore();
    },
  },
  {
    spur: 'mosqfrog', idee: MF,
    title: 'Im Raum – Vulkan mit Dellen',
    desc: 'Wie der Vulkan beim Frog-Echo: Die inneren Kreise heben sich zu einem leuchtenden Berg, und die Mosquito-Dellen drücken seitlich in die Hänge hinein.',
    draw(c, s) { echoSpace(c, s, MF_VOLCANO, ideaIn('mosqfrog', MF)); },
  },
  {
    spur: 'mosqfrog', idee: MF,
    title: 'Im Raum – dauerhaft nach oben',
    desc: 'Wie der Vulkan mit Dellen, aber ohne Zurücksetzen: Die Kreise stapeln sich dauerhaft nach oben, und die Kamera fährt mit. Der Turm wird mal weit, mal eng, und bei jedem Mosquito-Ton drücken die Dellen von der Seite in die Kreise.',
    draw(c, s) { const m0 = Math.min(s.w, s.h); ringTower(c, s, { dents: true, col: a => mixHex('#fff1d6', '#ffb867', a), sway: (u, t) => m0 * .04 * Math.sin(u * 1.3) }); },
  },
  {
    spur: 'building', idee: BT,
    title: 'Kugeln mit Schweif – bunt',
    desc: 'Statt einer zusammenfließenden Masse fliegen einzelne Kugeln mit Schweif wie im Labor-Kaleidoskop. Jede Kugel hat ihre eigene leuchtende Farbe, und der Schweif aus kleiner werdenden Kugeln verschiebt sich leicht im Farbton. Beim Zusammenfließen laufen die bunten Schweife in einem Punkt zusammen, beim Teilen sprühen sie auseinander.',
    draw(c, s) {
      spaceBg(c, s, '#100b1a', '#0c0914');
      const n = 7, H = buildingHist(s, n, s.beat * .06);
      c.globalCompositeOperation = 'lighter';
      for (let j = n - 1; j >= 0; j--) (H[j] || []).forEach(([x, y, r], i) => {
        c.globalAlpha = j ? .75 * (1 - j / n) : 1; c.fillStyle = `hsl(${(i * 47 + j * 9) % 360} 85% ${j ? 60 : 70}%)`; dot(c, x, y, r * (1 - j * .1));
      });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    },
  },
  {
    spur: 'building', idee: BT,
    title: 'Kugeln mit Schweif – Mars-Glut',
    desc: 'Die Masse fließt wie im Original zusammen und leuchtet gelb glühend. Dazu zieht jede Kugel einen Schweif hinter sich her, der über Orange zu Grüntürkis ausläuft, wie bei 3b.',
    draw(c, s) {
      spaceBg(c, s, '#07090b', '#0b0d10');
      const n = 7, H = buildingHist(s, n, s.beat * .06), m0 = Math.min(s.w, s.h), dpr = c.getTransform().a || 1;
      c.globalCompositeOperation = 'lighter';
      for (let j = n - 1; j >= 1; j--) (H[j] || []).forEach(([x, y, r]) => { c.globalAlpha = .7 * (1 - j / n); c.fillStyle = marsCol(0, j / (n - 1)); dot(c, x, y, r * (1 - j * .1)); });
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      const L = blobLayer(s, H[0] || [], '#ffd27a');
      c.save(); c.shadowColor = '#ff9a3d'; c.shadowBlur = m0 * .03 * dpr; c.drawImage(L, 0, 0, s.w, s.h); c.restore();
    },
  },
  /* ═══ Ringtone 9 „Punkte wandern die Spirale nach außen“ ═══ */
  {
    spur: 'ring', idee: RG9,
    title: 'Farbverlauf nach außen',
    desc: 'Die Punkte leuchten in der Mitte violett und werden nach außen über Rosa zu warmem Gold, mit leichtem Schein. Das Band aus Punkten wandert so durch die Farben.',
    draw(c, s) { spaceBg(c, s, '#07070c', '#0b0a12'); const m0 = Math.min(s.w, s.h);
      c.globalCompositeOperation = 'lighter';
      ringSpiralEach(s, false, (x, y, rr, I) => { const k = cl01(I.R / I.Rmax), col = k < .5 ? mixHex('#7d6cff', '#ff6fb0', k * 2) : mixHex('#ff6fb0', '#ffd27a', k * 2 - 1); glowBall(c, s, col, .015); dot(c, x, y, rr); });
      c.shadowBlur = 0; c.globalCompositeOperation = 'source-over'; },
  },
  {
    spur: 'ring', idee: RG9,
    title: 'Im Raum – Spiralturm',
    desc: 'Die Spirale liegt im Raum und windet sich in die Höhe: Die inneren Punkte liegen unten, nach außen steigt die Spirale an wie eine Wendeltreppe. Man schaut schräg darauf, sie dreht sich langsam, und die Punkte sind plastisch schattiert. Weiter hinten werden sie kleiner und blasser.',
    draw(c, s) { spaceBg(c, s, '#05060a', '#0b0d14'); const m0 = Math.min(s.w, s.h), rot = s.t / (s.bar * 12) * Math.PI * 2, tilt = .42, D0 = 2.4, pts = [];
      ringSpiralEach(s, false, (x, y, rr, I) => { const X = Math.cos(I.a + rot) * I.R / m0, Y = Math.sin(I.a + rot) * I.R / m0, U = (I.R / I.Rmax) * .55;
        const z = D0 - Y * Math.cos(tilt * 2) - U * .6, k = D0 / z; pts.push([s.w / 2 + X * k * m0, s.h * .62 + (Y * Math.sin(tilt * 2) - U) * k * m0, rr * k, z]); });
      pts.sort((a, b) => b[3] - a[3]);
      for (const [x, y, r, z] of pts) { const g = c.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#ffe2b8'); g.addColorStop(1, '#c98a4a');
        c.globalAlpha = cl01(1.6 - z * .45); c.fillStyle = g; dot(c, x, y, r); }
      c.globalAlpha = 1; },
  },
  {
    spur: 'ring', idee: RG9,
    title: 'Drei Spuren',
    desc: 'Drei Spiralen gleichzeitig, um je ein Drittel gedreht, wie drei Spuren, die zusammen klingen: eine in Orange, eine in Türkis, eine in Rosa. Zusammen ergeben sie eine dreiarmige Galaxie aus Punkten.',
    draw(c, s) { spaceBg(c, s, '#07080d', '#0a0b12'); const COL = ['#ff9a3d', '#3fd0c9', '#ff6fb0'];
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) { const a0 = k * Math.PI * 2 / 3; ringSpiralEach(s, false, (x, y, rr) => { const dx = x - s.w / 2, dy = y - s.h / 2;
        c.fillStyle = COL[k]; dot(c, s.w / 2 + dx * Math.cos(a0) - dy * Math.sin(a0), s.h / 2 + dx * Math.sin(a0) + dy * Math.cos(a0), rr); }); }
      c.globalCompositeOperation = 'source-over'; },
  },
  {
    spur: 'ring', idee: RG9,
    title: 'Große Kugeln',
    desc: 'Die Punkte sind deutlich größer und wachsen nach außen stark an, sodass sie sich berühren und überlappen. Jede neue Kugel ploppt kurz etwas größer auf und setzt sich dann. Plastisch schattiert in Weiß und Gold.',
    draw(c, s) { spaceBg(c, s, '#06070b', '#0b0c12');
      ringSpiralEach(s, false, (x, y, rr, I) => { const r = rr * 2.1 * (1 + .35 * Math.sin(Math.PI * I.appear) * (1 - I.appear * .3)), g = c.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
        g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#ffe2b8'); g.addColorStop(1, '#b07a3e'); c.fillStyle = g; dot(c, x, y, r); }); },
  },
  {
    spur: 'ring', idee: RG9,
    title: 'Nachhall',
    desc: 'Jeder Punkt zieht einen Schweif aus Nachbildern hinter sich her, wenn das Band weiterwandert und die alten Punkte zur Mitte zurückrutschen. Die Nachbilder werden kleiner und blasser, wie ein Klang, der nachhallt.',
    draw(c, s) { const n = 6, dt = s.beat * .08; c.fillStyle = s.fg;
      for (let j = n - 1; j >= 0; j--) ringSpiralEach({ ...s, t: s.t - j * dt }, false, (x, y, rr) => { c.globalAlpha = j ? .35 * (1 - j / n) : 1; dot(c, x, y, rr * (1 - j * .1)); });
      c.globalAlpha = 1; },
  },
  /* ═══ Riser ═══ */
  ...riserVariations(RS1),
  ...riserVariations(RS2),
];
