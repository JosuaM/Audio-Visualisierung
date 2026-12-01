window.__t = async () => {
  const sl = ms => new Promise(r => setTimeout(r, ms)), a = document.getElementById('audio');
  const errs = [], ce = console.error; console.error = (...x) => { errs.push(x.map(String).join(' ').slice(0, 150)); };
  const onErr = e => errs.push(e.message); addEventListener('error', onErr);
  const key = k => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const all = (root, out = []) => { for (const e of root.querySelectorAll('*')) { if (e.tagName === 'CANVAS') out.push(e); if (e.shadowRoot) all(e.shadowRoot, out); } return out; };
  const vis = () => all(document).filter(c => { const r = c.getBoundingClientRect(); return r.width > 100 && r.height > 80 && r.top < innerHeight && r.bottom > 0; }).slice(0, 5);
  const h = () => { let x = 0; for (const c of vis()) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let j = 0; j < d.length; j += 7) x = (x * 31 + d[j]) | 0; } return x; };
  const out = {};
  for (const mode of ['playing', 'paused']) {
    a.muted = true; a.pause(); await sl(300);
    if (mode === 'playing') { await a.play().catch(e => errs.push(e.message)); await sl(2500); }
    key('p'); await sl(700); const t0 = Einzelbild.t, h0 = h(); await sl(900);
    const o = out[mode] = { canvases: vis().length, t: +t0.toFixed(3), paused: a.paused, still: h() === h0 };
    const hs = [h0]; for (let i = 0; i < 6; i++) { key('.'); await sl(500); hs.push(h()); }
    o.distinct = new Set(hs).size; o.step = +((Einzelbild.t - t0) * 30).toFixed(3);
    for (let i = 5; i >= 0; i--) { key(','); await sl(250); } for (let i = 0; i < 6; i++) { key('.'); await sl(500); hs[i + 1] = h(); } for (let i = 5; i >= 0; i--) { key(','); await sl(250); } await sl(400); hs[0] = h(); for (let i = 0; i < 6; i++) { key('.'); await sl(500); hs[i + 1] = h(); }
    const back = []; for (let i = 5; i >= 0; i--) { key(','); await sl(500); back.push(h() === hs[i]); }
    o.backExact = back.filter(Boolean).length + '/6';
    key('p'); await sl(900); o.off = !Einzelbild.on; o.playingAgain = !a.paused; o.moves = h() !== h0;
  }
  a.pause(); console.error = ce; removeEventListener('error', onErr); out.errs = [...new Set(errs)].slice(0, 5); return out;
};
