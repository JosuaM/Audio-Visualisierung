'use strict';
/* Einzelbild: P hält die Animationen genau beim aktuellen Bild an (nochmal P = weiter),
   „,“ und „.“ gehen ein Bild zurück bzw. vor (30 Bilder pro Sekunde wie beim MP4-Export).

   Einbau auf einer Seite:
     Einzelbild.start({ audio, dur: DUR, resync });          // resync nur, wenn die Seite ohne Ton weiterlaufen kann
     in der Uhr:         if (Einzelbild.on) return Einzelbild.t;
     in der Bildschleife: shown = Einzelbild.bild(t, shown);  // t = Zeit der Animation, shown = angezeigte Songposition */
window.Einzelbild = (() => {
  const FPS = 30, EPS = .01;
  let host = null, on = false, t = 0, pos = 0, at = 0;    // at = Position, an der der Player stehen soll
  let lastT = 0, lastPos = 0;                             // zuletzt gezeichnetes Bild
  let resume = false, free = false, steps = 0, drawnT = 0, badge = null;
  let base = null;                                        // Werte beim Anhalten – so führt Zurückblättern exakt zum selben Bild
  const clip = v => Math.max(0, Math.min(host.dur, v));
  // Manche Server (z. B. python -m http.server) erlauben kein Springen im Ton – ein Versuch würde den Song auf 0 setzen
  const setAudio = v => {
    const r = host.audio.seekable;
    if (r.length && r.end(r.length - 1) >= v - .05) try { host.audio.currentTime = v; } catch (e) {}
  };

  function hold() {
    const a = host.audio;
    resume = !a.paused; on = true; steps = 0;
    t = drawnT = lastT; pos = lastPos;
    free = !resume && Math.abs(t - pos) > EPS;            // Vorschau, die ohne Ton im Songtempo läuft
    at = resume ? clip(pos) : a.currentTime || 0;
    base = { t, pos, at };
    if (resume) { a.pause(); setAudio(at); }               // Player genau auf das angehaltene Bild stellen
    show();
  }
  function release(play) {
    on = false; show();
    if (host.resync) host.resync(free ? t : at);
    if (play) host.audio.play().catch(() => {});
  }
  function step(n) {
    if (!on) hold();
    steps += n;
    if (!free) steps = Math.max(-Math.floor(base.at * FPS), Math.min(Math.floor((host.dur - base.at) * FPS), steps));   // nicht über Anfang / Ende hinaus
    const d = steps / FPS;
    t = free ? base.t + d : clip(base.t + d); pos = clip(base.pos + d); at = clip(base.at + d);
    setAudio(at); show();
  }
  function show() {
    if (!on) { if (badge) badge.hidden = true; return; }
    if (!badge) {
      badge = document.createElement('div');
      badge.setAttribute('role', 'status');
      badge.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9999;pointer-events:none;'
        + 'padding:6px 12px;border-radius:999px;background:rgba(20,20,22,.88);color:#fff;white-space:nowrap;'
        + 'font:600 12px/1.4 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums';
      document.body.appendChild(badge);
    }
    const s = Math.max(0, pos), m = Math.floor(s / 60), r = (s - m * 60).toFixed(2).padStart(5, '0').replace('.', ',');
    const where = free ? `Vorschau ${steps > 0 ? '+' : ''}${steps} Bilder` : `${m}:${r} · Bild ${Math.round(s * FPS)}`;
    badge.textContent = `❚❚ ${where}   ·   ,  .  Bild zurück / vor   ·   P weiter`;
    badge.hidden = false;
  }

  const typing = el => el.isContentEditable || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'
    || (el.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button', 'color'].includes(el.type));

  function start(h) {
    host = h;
    window.addEventListener('keydown', ev => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || window.EXPORTING || typing(ev.composedPath()[0])) return;
      const n = ev.key === ',' ? -1 : ev.key === '.' ? 1 : 0, p = ev.key === 'p' || ev.key === 'P';
      if (!n && !p) return;
      ev.preventDefault(); ev.stopPropagation();
      if (n) step(n);
      else if (!ev.repeat) { if (on) release(resume); else hold(); }
    }, true);
    // Play (Leertaste, Knopf) hebt das Anhalten auf
    h.audio.addEventListener('play', () => { if (on) release(false); });
    // Springen (Fortschrittsbalken, Pfeiltasten, Zeitleiste) verschiebt das angehaltene Bild mit
    h.audio.addEventListener('seeking', () => {
      const v = h.audio.currentTime;
      if (on && Math.abs(v - at) > EPS) { t = pos = at = v; base = { t, pos, at }; free = false; steps = 0; show(); }
    });
  }

  return {
    start,
    get on() { return on; },
    get t() { return t; },
    get pos() { return pos; },
    bild(animT, shown) { if (on) return pos; lastT = animT; lastPos = shown; return shown; },
    // Zeitschritt für weiche Übergänge: im angehaltenen Bild steht alles, beim Blättern genau ein Bild weiter
    dt(real) { if (!on) return real; const d = Math.abs(t - drawnT); drawnT = t; return Math.max(1e-9, d); },
  };
})();
