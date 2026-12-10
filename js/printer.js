/* Hero animation, looping. The story of a job:
   1. Skan  – the customer's broken part (grey) turns on a turntable while a light plane scans it.
   2. Model – the scan becomes a model; the broken-off piece is rebuilt (highlighted).
   3. Çap   – the new part is printed layer by layer on the build plate (lime).
   It alternates between two parts. Pauses off screen; the button pauses/resumes;
   reduced-motion users see the finished print as a still image. */
(function () {
  const cv = document.getElementById('printer');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = {
    lime: '#AEFE29', limeTop: '#C9FF6B', lime2: '#A3F01F', limeEdge: 'rgba(48,72,6,.55)',
    old: '#5E656C', old2: '#565D63', oldTop: '#7A838B', oldEdge: 'rgba(0,0,0,.35)',
    plate: '#25282B', plateEdge: '#141617', grid: 'rgba(255,255,255,.06)', point: '#FFFFFF', nozzle: '#E8ECEE'
  };
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = v => v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;

  /* ---- the two parts ---- */
  const circle = (cx, cy, r, n = 44) => Array.from({length: n}, (_, i) => { const t = i / n * TAU; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
  function stadium(L, R, n = 22) {
    const a = [];
    for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI; a.push([L + R * Math.cos(t), R * Math.sin(t)]); }
    for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + i / n * Math.PI; a.push([-L + R * Math.cos(t), R * Math.sin(t)]); }
    return a;
  }
  const rsq = (r, rot, n = 48) => Array.from({length: n}, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a);
    const x = r * Math.sign(c) * Math.pow(Math.abs(c), .55), y = r * Math.sign(s) * Math.pow(Math.abs(s), .55);
    return [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]; });
  function makeObject(kind) {
    if (kind === 'vase') {
      const LH = 1.6, N = 26;
      return {rot: .35, N, H: N * LH, broken: 17, layers: Array.from({length: N}, (_, k) => { const r = 32 - 6 * Math.sin(k / N * Math.PI), rot = k * .045; return {z: k * LH, loops: [rsq(r, rot), rsq(r - 4.5, rot)]}; })};
    }
    // bracket with a boss: the boss is snapped off on the customer's part
    const LH = 1.6, PLATE_H = 11.2, N = 29;
    const flange = [stadium(40, 25), circle(-40, 0, 8.5, 28), circle(40, 0, 8.5, 28), circle(0, 0, 7.5, 28)];
    const boss = [circle(0, 0, 18), circle(0, 0, 7.5, 28)];
    return {rot: -0.42, N, H: N * LH, broken: 14, layers: Array.from({length: N}, (_, k) => ({z: k * LH, loops: k * LH < PLATE_H ? flange : boss}))};
  }
  const OBJECTS = [makeObject('part'), makeObject('vase')];
  OBJECTS.forEach(o => {
    let m = 0; o.layers[0].loops.forEach(lp => lp.forEach(([x, y]) => { m = Math.max(m, Math.abs(x), Math.abs(y)); }));
    o.PL = m * 1.18;
    o.pts = [];   // scan points: on the surface of the broken original only
    o.layers.forEach((L, k) => { if (k % 2 || k >= o.broken) return; L.loops.forEach((lp, li) => lp.forEach((p, i) => { if (i % (li ? 3 : 2) === 0) o.pts.push([p[0], p[1], L.z]); })); });
  });

  /* ---- projection ---- */
  let obj = OBJECTS[0], S = 1, OX = 0, OY = 0, W = 0, HH = 0, ROT = 0;
  function P(x, y, z) {
    const c = Math.cos(ROT), s = Math.sin(ROT), rx = x * c - y * s, ry = x * s + y * c;
    return [OX + (rx - ry) * 0.866 * S, OY + ((rx + ry) * 0.5 - z * 1.05) * S];
  }
  function fit() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; HH = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(HH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // fit for any turntable angle: bounds that don't depend on the rotation
    let rObj = 0; obj.layers.forEach(L => L.loops[0].forEach(([x, y]) => { rObj = Math.max(rObj, Math.hypot(x, y)); }));
    const rPlate = obj.PL * Math.SQRT2;
    const x0 = -1.2247 * rPlate, x1 = 1.2247 * rPlate;
    const y0 = Math.min(-.707 * rObj - 1.05 * obj.H - 30, -.707 * rPlate), y1 = .707 * rPlate + 5.25;   // 30 = room for the nozzle
    const pad = 12;
    S = Math.min((W - pad * 2) / (x1 - x0), (HH - pad * 2 - 34) / (y1 - y0));
    OX = W / 2 - (x0 + x1) / 2 * S; OY = (HH - 34) / 2 - (y0 + y1) / 2 * S + 4;
  }

  /* ---- drawing ---- */
  const path = (loop, z) => { loop.forEach(([x, y], i) => { const [a, b] = P(x, y, z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath(); };
  function turntable(alpha) {
    if (alpha <= 0) return;
    const R = obj.PL * 1.05, disc = circle(0, 0, R, 72);
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.fillStyle = C.plateEdge; ctx.beginPath(); path(disc, -5); ctx.fill();
    ctx.fillStyle = C.plate; ctx.beginPath(); path(disc, 0); ctx.fill();
    ctx.fillStyle = C.lime; disc.forEach(([x, y], i) => { if (i % 6) return; const [a, b] = P(x * .93, y * .93, 0); ctx.fillRect(a - 1, b - 1, 2, 2); });
    ctx.restore();
  }
  function plate(alpha) {
    if (alpha <= 0) return;
    const PL = obj.PL, c = [[-PL, -PL], [PL, -PL], [PL, PL], [-PL, PL]];
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.fillStyle = C.plateEdge; ctx.beginPath(); path(c, -5); ctx.fill();
    ctx.fillStyle = C.plate; ctx.beginPath(); path(c, 0); ctx.fill();
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1; const s = PL / 6;
    for (let g = -PL + s; g < PL - 1; g += s) {
      ctx.beginPath(); ctx.moveTo(...P(g, -PL, 0)); ctx.lineTo(...P(g, PL, 0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(...P(-PL, g, 0)); ctx.lineTo(...P(PL, g, 0)); ctx.stroke();
    }
    ctx.restore();
  }
  function solidLayer(L, k, isTop, old) {
    ctx.beginPath(); L.loops.forEach(lp => path(lp, L.z));
    ctx.fillStyle = old ? (isTop ? C.oldTop : (k % 2 ? C.old : C.old2)) : (isTop ? C.limeTop : (k % 2 ? C.lime : C.lime2));
    ctx.fill('evenodd');
    ctx.strokeStyle = old ? C.oldEdge : C.limeEdge; ctx.lineWidth = .8; ctx.beginPath(); L.loops.forEach(lp => path(lp, L.z)); ctx.stroke();
  }
  function contour(L, alpha, w = 1, color = C.lime, z = L.z) {
    ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha *= alpha; ctx.lineWidth = w;
    L.loops.forEach(lp => { ctx.beginPath(); path(lp, z); ctx.stroke(); });
    ctx.restore();
  }

  /* ---- timeline ---- */
  const T_IN = 700, T_SCAN = 2600, T_MODEL = 1700, T_PRINT = 3800, T_HOLD = 2200, T_FADE = 450;
  const A_SCAN = T_IN, A_MODEL = A_SCAN + T_SCAN, A_PRINT = A_MODEL + T_MODEL, DONE = A_PRINT + T_PRINT, CYCLE = DONE + T_HOLD;
  const stageEls = {scan: document.querySelector('.st-scan'), design: document.querySelector('.st-design'), print: document.querySelector('.st-print')};
  let lastStage = '';
  function setStage(s) {
    if (s === lastStage) return; lastStage = s;
    const order = ['scan', 'design', 'print'];
    Object.entries(stageEls).forEach(([k, el]) => { if (!el) return; el.classList.toggle('on', k === s); el.classList.toggle('done', s === 'done' || order.indexOf(k) < order.indexOf(s)); });
  }
  function frame(t) {
    ctx.clearRect(0, 0, W, HH);
    const {layers, N, H, pts, broken} = obj;
    const fade = Math.min(1, t / T_FADE, t > CYCLE - T_FADE ? (CYCLE - t) / T_FADE : 1);
    ctx.save(); ctx.globalAlpha = fade;
    // turntable spins during the scan, then stays at its last angle
    ROT = obj.rot + ease(seg(t, A_SCAN, A_MODEL)) * 1.3;
    const stage = t < A_MODEL ? 'scan' : t < A_PRINT ? 'design' : t < DONE ? 'print' : 'done';
    setStage(stage === 'scan' && t < A_SCAN ? 'scan' : stage);

    const toPlate = seg(t, A_PRINT - 300, A_PRINT + 300);
    turntable(1 - toPlate); plate(toPlate);

    // 1. the customer's broken part (grey), visible until the model takes over
    const oldA = 1 - seg(t, A_MODEL, A_MODEL + 700);
    if (oldA > 0) { ctx.save(); ctx.globalAlpha *= oldA; for (let k = 0; k < broken; k++) solidLayer(layers[k], k, k === broken - 1, true); ctx.restore(); }

    // scan: a plane of light moves down the part; points appear where it has passed
    if (t >= A_SCAN && t < A_MODEL + 900) {
      const f = seg(t, A_SCAN, A_MODEL - 200), zTop = layers[broken - 1].z + 4, zPlane = zTop - f * (zTop + 3);
      const ptsA = 1 - seg(t, A_MODEL + 200, A_MODEL + 900);
      ctx.fillStyle = C.point;
      pts.forEach(([x, y, z]) => { if (z >= zPlane) { const [a, b] = P(x, y, z); ctx.globalAlpha = fade * ptsA * Math.min(1, (z - zPlane) / 5 + .4); ctx.fillRect(a - 1, b - 1, 2, 2); } });
      ctx.globalAlpha = fade;
      if (f < 1) {
        const L = layers.reduce((best, l) => Math.abs(l.z - zPlane) < Math.abs(best.z - zPlane) ? l : best, layers[0]);
        ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 12; contour(L, .95, 1.6, '#fff', zPlane); ctx.restore();
      }
    }
    // 2. model: contours of the full part; the missing piece is rebuilt and highlighted
    if (t >= A_MODEL && t < A_PRINT + T_PRINT) {
      const m = seg(t, A_MODEL + 200, A_MODEL + 900), rebuild = seg(t, A_MODEL + 800, A_PRINT - 100);
      const out = t >= A_PRINT ? .35 : 1;
      layers.forEach((L, k) => {
        if (k < broken) { if (k % 3 === 0 || k === broken - 1) contour(L, m * .7 * out); }
        else if ((k - broken) / (N - broken) <= rebuild && (k % 2 === 0 || k === N - 1)) {
          ctx.save(); ctx.shadowColor = C.lime; ctx.shadowBlur = t < A_PRINT ? 10 : 0; contour(L, out, 1.4); ctx.restore();
        }
      });
    }
    // 3. print the new part on the build plate
    if (t >= A_PRINT) {
      const f = stage === 'done' ? 1 : seg(t, A_PRINT, DONE), exact = f * N, done = Math.floor(exact), part = exact - done;
      for (let k = 0; k < Math.min(done, N); k++) solidLayer(layers[k], k, k === N - 1, false);
      if (stage === 'print' && done < N) {
        const L = layers[done], outer = L.loops[0], n = Math.max(2, Math.floor(outer.length * part));
        ctx.strokeStyle = C.lime; ctx.lineWidth = 2; ctx.beginPath();
        outer.slice(0, n).forEach(([x, y], i) => { const [a, b] = P(x, y, L.z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.stroke();
        const [nx, ny] = P(outer[n - 1][0], outer[n - 1][1], L.z);
        ctx.fillStyle = C.nozzle; ctx.beginPath(); ctx.moveTo(nx, ny - 2); ctx.lineTo(nx - 6, ny - 12); ctx.lineTo(nx + 6, ny - 12); ctx.closePath(); ctx.fill();
        ctx.fillRect(nx - 9, ny - 26, 18, 14);
      }
    }
    ctx.restore();
  }

  /* ---- loop control ---- */
  const btn = document.getElementById('anim-toggle');
  let idx = 0, t0 = 0, raf = 0, paused = false, visible = true, pausedAt = 0;
  function useObject(i) { idx = i % OBJECTS.length; obj = OBJECTS[idx]; fit(); }
  function tick(now) {
    let t = now - t0;
    if (t >= CYCLE) { useObject(idx + 1); t0 = now; t = 0; }
    frame(t); raf = requestAnimationFrame(tick);
  }
  function start() { if (raf || paused || !visible || reduce) return; t0 = performance.now() - pausedAt; raf = requestAnimationFrame(tick); }
  function stop() { if (!raf) return; cancelAnimationFrame(raf); raf = 0; pausedAt = performance.now() - t0; }
  btn?.addEventListener('click', () => { paused = !paused; btn.setAttribute('aria-pressed', String(paused)); btn.classList.toggle('is-paused', paused); paused ? stop() : start(); });

  useObject(0);
  if (reduce) { frame(DONE + 1); if (btn) btn.hidden = true; }
  else {
    frame(0);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? start() : stop(); }, {threshold: 0.15}).observe(cv);
  }
  new ResizeObserver(() => { fit(); if (!raf) frame(reduce ? DONE + 1 : Math.max(0, pausedAt)); }).observe(cv);
})();
