/* Big animations for the service pages. Each loops while its page is on screen,
   has a pause button, and shows a still frame to visitors who turn off motion. */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const C = {
    lime: '#AEFE29', limeTop: '#C9FF6B', lime2: '#A3F01F', edge: 'rgba(48,72,6,.55)',
    plate: '#25282B', plateEdge: '#141617', grid: 'rgba(255,255,255,.06)', white: '#FFFFFF', dim: 'rgba(255,255,255,.35)'
  };
  const TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = v => { v = clamp(v); return v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2; };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const circle = (cx, cy, r, n = 44) => Array.from({length: n}, (_, i) => { const a = i / n * TAU; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  function stadium(L, R, n = 20) {
    const a = [];
    for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI; a.push([L + R * Math.cos(t), R * Math.sin(t)]); }
    for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + i / n * Math.PI; a.push([-L + R * Math.cos(t), R * Math.sin(t)]); }
    return a;
  }
  const star = (pts, rO, rI, rot) => Array.from({length: pts * 2 * 3}, (_, i) => {
    const a = i / (pts * 6) * TAU + rot, k = (i % 6) / 6, w = Math.cos(k * TAU) * .5 + .5;   // rounded star
    const r = rI + (rO - rI) * w; return [r * Math.cos(a), r * Math.sin(a)];
  });

  /* ---------- stage: canvas + isometric projection ---------- */
  function makeStage(canvas) {
    const ctx = canvas.getContext('2d');
    const st = {ctx, W: 0, H: 0, S: 1, OX: 0, OY: 0, rot: 0};
    st.P = (x, y, z) => { const c = Math.cos(st.rot), s = Math.sin(st.rot), rx = x * c - y * s, ry = x * s + y * c;
      return [st.OX + (rx - ry) * .866 * st.S, st.OY + ((rx + ry) * .5 - z * 1.05) * st.S]; };
    st.resize = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      st.W = r.width; st.H = r.height; canvas.width = Math.round(st.W * d); canvas.height = Math.round(st.H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    st.fitTo = (pts, rot = 0, pad = 26) => {
      st.rot = rot; st.S = 1; st.OX = 0; st.OY = 0;
      const p = pts.map(q => st.P(...q)), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
      const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      st.S = Math.min((st.W - pad * 2) / (x1 - x0), (st.H - pad * 2 - 30) / (y1 - y0));
      st.OX = st.W / 2 - (x0 + x1) / 2 * st.S; st.OY = (st.H - 30) / 2 - (y0 + y1) / 2 * st.S + 6;
    };
    st.path = (loop, z, close = true) => { loop.forEach(([x, y], i) => { const [a, b] = st.P(x, y, z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); if (close) ctx.closePath(); };
    st.plate = (PL, z = 0, th = 5) => {
      const c = [[-PL, -PL], [PL, -PL], [PL, PL], [-PL, PL]];
      ctx.fillStyle = C.plateEdge; ctx.beginPath();
      [[c[1], c[2]], [c[2], c[3]]].forEach(([p1, p2]) => { ctx.moveTo(...st.P(p1[0], p1[1], z)); ctx.lineTo(...st.P(p2[0], p2[1], z)); ctx.lineTo(...st.P(p2[0], p2[1], z - th)); ctx.lineTo(...st.P(p1[0], p1[1], z - th)); ctx.closePath(); });
      ctx.fill(); ctx.fillStyle = C.plate; ctx.beginPath(); st.path(c, z); ctx.fill();
      ctx.strokeStyle = C.grid; ctx.lineWidth = 1; const s = PL / 6;
      for (let g = -PL + s; g < PL - 1; g += s) { ctx.beginPath(); ctx.moveTo(...st.P(g, -PL, z)); ctx.lineTo(...st.P(g, PL, z)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(...st.P(-PL, g, z)); ctx.lineTo(...st.P(PL, g, z)); ctx.stroke(); }
    };
    st.layer = (loops, z, k, top, edges = true) => {
      ctx.beginPath(); loops.forEach(lp => st.path(lp, z));
      ctx.fillStyle = top ? C.limeTop : (k % 2 ? C.lime : C.lime2); ctx.fill('evenodd');
      if (edges) { ctx.strokeStyle = C.edge; ctx.lineWidth = .8; ctx.beginPath(); loops.forEach(lp => st.path(lp, z)); ctx.stroke(); }
    };
    st.lines = (loops, z, color, alpha = 1, w = 1) => { ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha *= alpha; ctx.lineWidth = w; loops.forEach(lp => { ctx.beginPath(); st.path(lp, z); ctx.stroke(); }); ctx.restore(); };
    // box with visible faces (top, +x side, +y side)
    st.box = (x0, x1, y0, y1, z0, z1, fill, stroke, alpha = 1) => {
      ctx.save(); ctx.globalAlpha *= alpha;
      const f = [[[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]]];
      ctx.fillStyle = fill;
      f.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...st.P(a[0], a[1], z0)); ctx.lineTo(...st.P(b[0], b[1], z0)); ctx.lineTo(...st.P(b[0], b[1], z1)); ctx.lineTo(...st.P(a[0], a[1], z1)); ctx.closePath(); ctx.fill(); });
      ctx.beginPath(); st.path([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z1); ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke; ctx.lineWidth = 1;
        ctx.beginPath(); st.path([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z1); ctx.stroke();
        [[x1, y0], [x1, y1], [x0, y1]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(...st.P(x, y, z0)); ctx.lineTo(...st.P(x, y, z1)); ctx.stroke(); });
        ctx.beginPath(); ctx.moveTo(...st.P(x1, y0, z0)); ctx.lineTo(...st.P(x1, y1, z0)); ctx.lineTo(...st.P(x0, y1, z0)); ctx.stroke();
      }
      ctx.restore();
    };
    st.nozzle = (x, y, z) => { const [a, b] = st.P(x, y, z); ctx.fillStyle = '#E8ECEE'; ctx.beginPath(); ctx.moveTo(a, b - 2); ctx.lineTo(a - 6, b - 12); ctx.lineTo(a + 6, b - 12); ctx.closePath(); ctx.fill(); ctx.fillRect(a - 10, b - 28, 20, 16); };
    st.label = (txt, alpha = 1) => { ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = C.lime; ctx.font = `600 ${Math.max(15, Math.min(22, st.W / 26))}px Unbounded, sans-serif`; ctx.fillText(txt, 22, 38); ctx.restore(); };
    st.text = (txt, x, y, color = C.lime, size = 13, align = 'center') => { ctx.save(); ctx.fillStyle = color; ctx.font = `600 ${size}px Onest, sans-serif`; ctx.textAlign = align; ctx.fillText(txt, x, y); ctx.restore(); };
    return st;
  }
  const fadeAlpha = (t, T, f = 380) => Math.min(1, t / f, (T - t) / f);

  /* ---------- 1. Scan: object on a turntable, laser line, point cloud builds up ---------- */
  const SCAN = (() => {
    const R = h => 22 + 7 * Math.sin(h * .085 + .4) - h * .1 + (h < 6 ? 5 : 0);
    const pts = []; for (let hi = 0; hi <= 34; hi++) for (let ai = 0; ai < 60; ai++) pts.push([hi * 2, ai / 60 * TAU]);
    const T = 7600, TURN = 5200, LASER = Math.PI / 2 - .7;
    return {T, still: 5400, draw(st, t) {
      const {ctx, W, H} = st, k = Math.min(W / 175, (H - 40) / 150), cx = W * .56, cy = H * .70;
      ctx.globalAlpha = fadeAlpha(t, T);
      const th = t / TURN * TAU, got = Math.min(th, TAU);
      // turntable
      ctx.fillStyle = C.plateEdge; ctx.beginPath(); ctx.ellipse(cx, cy + 7 * k, 52 * k, 52 * k * .34, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C.plate; ctx.beginPath(); ctx.ellipse(cx, cy, 52 * k, 52 * k * .34, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C.lime; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + th; ctx.globalAlpha = fadeAlpha(t, T) * (Math.sin(a) > 0 ? .9 : .3); ctx.fillRect(cx + Math.cos(a) * 48 * k - 1, cy + Math.sin(a) * 48 * k * .34 - 1, 2, 2); }
      ctx.globalAlpha = fadeAlpha(t, T);
      // mesh rings appear after the turn
      const mesh = seg(t, TURN, TURN + 900);
      if (mesh > 0) { ctx.strokeStyle = C.lime; ctx.lineWidth = 1; for (let h = 0; h <= 68; h += 4) { ctx.globalAlpha = fadeAlpha(t, T) * mesh * .45; ctx.beginPath(); ctx.ellipse(cx, cy - h * k, R(h) * k, R(h) * k * .34, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = fadeAlpha(t, T); }
      // captured points
      for (const [h, phi] of pts) {
        if (((LASER - phi) % TAU + TAU) % TAU > got) continue;
        const a = phi + th, r = R(h), x = Math.cos(a) * r, y = Math.sin(a) * r;
        ctx.globalAlpha = fadeAlpha(t, T) * (y > 0 ? .95 : .28);
        ctx.fillStyle = C.white; ctx.fillRect(cx + x * k - .9, cy - h * k + y * k * .34 - .9, 1.8, 1.8);
      }
      ctx.globalAlpha = fadeAlpha(t, T);
      // scanner + laser while turning
      if (t < TURN) {
        const sx = cx - 112 * k, sy = cy - 56 * k;
        const lx = h => cx + Math.cos(LASER) * R(h) * k, ly = h => cy - h * k + Math.sin(LASER) * R(h) * k * .34;
        ctx.fillStyle = 'rgba(174,254,41,.10)'; ctx.beginPath(); ctx.moveTo(sx + 14 * k, sy); for (let h = 0; h <= 68; h += 4) ctx.lineTo(lx(h), ly(h)); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = C.lime; ctx.lineWidth = 2; ctx.shadowColor = C.lime; ctx.shadowBlur = 10; ctx.beginPath(); for (let h = 0; h <= 68; h += 2) h ? ctx.lineTo(lx(h), ly(h)) : ctx.moveTo(lx(h), ly(h)); ctx.stroke(); ctx.shadowBlur = 0;
        ctx.fillStyle = '#3A3F44'; ctx.fillRect(sx - 14 * k, sy - 9 * k, 28 * k, 18 * k);
        ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(sx + 8 * k, sy, 3 * k, 0, TAU); ctx.fill();
        ctx.fillStyle = '#9aa1a8'; ctx.beginPath(); ctx.arc(sx - 6 * k, sy, 3 * k, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3A3F44'; ctx.fillRect(sx - 2 * k, sy + 9 * k, 4 * k, cy - sy);
      }
      // progress
      const pct = Math.round(got / TAU * 100);
      st.text(`${pct}%`, 22, H - 22, pct === 100 ? C.lime : C.dim, 14, 'left');
    }};
  })();

  /* ---------- 2. Design: sketch with dimensions → extrude to 3D → solid ---------- */
  const DESIGN = (() => {
    const flange = [stadium(40, 25), circle(-40, 0, 8.5, 28), circle(40, 0, 8.5, 28), circle(0, 0, 7.5, 28)];
    const boss = [circle(0, 0, 18), circle(0, 0, 7.5, 28)];
    const FH = 11, H = 40, T = 8200;
    const bounds = [[-80, -60, 0], [80, 60, 0], [-80, 60, 0], [80, -60, 0], [0, 0, H + 6]];
    return {T, still: 6400, draw(st, t) {
      const {ctx} = st; st.fitTo(bounds, -.42); ctx.globalAlpha = fadeAlpha(t, T);
      // sketch grid
      ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
      for (let g = -80; g <= 80; g += 10) { ctx.beginPath(); ctx.moveTo(...st.P(g, -60, 0)); ctx.lineTo(...st.P(g, 60, 0)); ctx.stroke(); }
      for (let g = -60; g <= 60; g += 10) { ctx.beginPath(); ctx.moveTo(...st.P(-80, g, 0)); ctx.lineTo(...st.P(80, g, 0)); ctx.stroke(); }
      const sk = seg(t, 200, 2300), ex = ease(seg(t, 2600, 4400)), sh = seg(t, 4500, 5600);
      const e = ex * H;
      // solid (fades in)
      if (sh > 0) {
        ctx.save(); ctx.globalAlpha *= sh;
        for (let z = 0; z <= FH - 1; z += 1) st.layer(flange, z, 1, false, false);
        st.layer(flange, FH, 0, true, false);
        for (let z = FH; z <= H - 1; z += 1) st.layer(boss, z, 1, false, false);
        st.layer(boss, H, 0, true, false);
        ctx.restore();
      }
      // wireframe
      const wf = 1 - sh * .75;
      if (sk > 0) {
        const outer = flange[0], n = Math.max(2, Math.floor(outer.length * Math.min(1, sk * 1.4)));
        ctx.strokeStyle = C.white; ctx.globalAlpha = fadeAlpha(t, T) * wf; ctx.lineWidth = 1.4; ctx.beginPath(); st.path(outer.slice(0, n), 0, n === outer.length); ctx.stroke();
        if (sk > .7) st.lines(flange.slice(1), 0, C.white, (sk - .7) / .3 * wf, 1.4);
        if (sk > .85) st.lines([boss[0]], 0, C.white, (sk - .85) / .15 * wf * .6, 1);
      }
      if (ex > 0) {
        const zf = Math.min(e, FH);
        st.lines(flange, zf, C.white, wf, 1.2);
        flange[0].forEach(([x, y], i) => { if (i % 3) return; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.globalAlpha = fadeAlpha(t, T) * wf; ctx.beginPath(); ctx.moveTo(...st.P(x, y, 0)); ctx.lineTo(...st.P(x, y, zf)); ctx.stroke(); });
        if (e > FH) { st.lines(boss, e, C.white, wf, 1.2); boss[0].forEach(([x, y], i) => { if (i % 4) return; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.moveTo(...st.P(x, y, FH)); ctx.lineTo(...st.P(x, y, e)); ctx.stroke(); }); }
      }
      ctx.globalAlpha = fadeAlpha(t, T);
      // dimensions
      const dm = seg(t, 1500, 2300) * (1 - sh);
      if (dm > 0) {
        ctx.save(); ctx.globalAlpha *= dm; ctx.strokeStyle = C.lime; ctx.lineWidth = 1;
        const a = st.P(-65, 38, 0), b = st.P(65, 38, 0);
        ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
        [[-65], [65]].forEach(([x]) => { ctx.beginPath(); ctx.moveTo(...st.P(x, 30, 0)); ctx.lineTo(...st.P(x, 44, 0)); ctx.stroke(); });
        st.text('130', (a[0] + b[0]) / 2 + 10, (a[1] + b[1]) / 2 + 18);
        const c = st.P(40, 0, 0); st.text('Ø17', c[0] + 22, c[1] + 4);
        if (ex > 0) { const h0 = st.P(70, -30, 0), h1 = st.P(70, -30, e); ctx.beginPath(); ctx.moveTo(...h0); ctx.lineTo(...h1); ctx.stroke(); st.text(String(Math.round(e)), h1[0] + 16, (h0[1] + h1[1]) / 2); }
        ctx.restore();
      }
      st.text(sh > 0 ? 'model.stl' : ex > 0 ? 'Extrude' : 'Sketch', 22, st.H - 22, C.dim, 14, 'left');
    }};
  })();

  /* shared: a twisted hollow vase (FDM) */
  const rsq = (r, rot, n = 48) => Array.from({length: n}, (_, i) => { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a);
    const x = r * Math.sign(c) * Math.pow(Math.abs(c), .55), y = r * Math.sign(s) * Math.pow(Math.abs(s), .55);
    return [x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]; });
  const VASE_N = 24, VASE_LH = 1.6;
  const vaseLayer = k => { const r = 30 - 6 * Math.sin(k / VASE_N * Math.PI) , rot = k * .045; return [rsq(r, rot), rsq(r - 4.5, rot)]; };

  /* ---------- 3. FDM: nozzle prints a twisted hollow vase layer by layer ---------- */
  const FDM = (() => {
    const PL = 50, T = 7600, layers = Array.from({length: VASE_N}, (_, k) => vaseLayer(k));
    return {T, still: 6200, draw(st, t) {
      const {ctx} = st; ctx.globalAlpha = fadeAlpha(t, T);
      st.fitTo([[-PL, -PL, 0], [PL, PL, 0], [PL, -PL, -5], [-PL, PL, -5], [0, 0, VASE_N * VASE_LH + 22]], .35);
      st.plate(PL);
      const f = seg(t, 300, 5800), ex = f * VASE_N, done = Math.floor(ex);
      for (let k = 0; k < Math.min(done, VASE_N); k++) st.layer(layers[k], k * VASE_LH, k, k === VASE_N - 1);
      if (done < VASE_N && f > 0) {
        const outer = layers[done][0], n = Math.max(2, Math.floor(outer.length * (ex - done))), z = done * VASE_LH;
        ctx.strokeStyle = C.lime; ctx.lineWidth = 2; ctx.beginPath(); st.path(outer.slice(0, n), z, false); ctx.stroke();
        st.nozzle(...outer[n - 1], z);
      }
      st.text(`${Math.min(VASE_N, done)} / ${VASE_N}`, 22, st.H - 22, done >= VASE_N ? C.lime : C.dim, 14, 'left');
    }};
  })();

  /* ---------- 4. SLA: platform lifts the part out of the resin, layer by layer ---------- */
  const SLA = (() => {
    const SN = 26, SLH = 1.6, VAT = 11, T = 7600;
    const part = Array.from({length: SN}, (_, k) => [star(6, 23 - k * .25 + 3 * Math.sin(k * .35), 14, k * .055)]);
    return {T, still: 6400, draw(st, t) {
      const {ctx} = st; ctx.globalAlpha = fadeAlpha(t, T);
      const f = seg(t, 300, 5200), built = Math.floor(f * SN), lift = ease(seg(t, 5300, 6200)) * 22;
      const zPlat = VAT + 1 + built * SLH + lift;
      st.fitTo([[-50, -50, 0], [50, 50, 0], [-50, 50, 0], [50, -50, 0], [0, 0, VAT + SN * SLH + 40]], .3);
      st.box(-50, 50, -50, 50, 0, VAT, 'rgba(174,254,41,.07)', 'rgba(255,255,255,.22)');
      for (let k = built - 1; k >= 0; k--) st.layer(part[k], zPlat - (k + 1) * SLH, k, false);
      if (built > 0 && built < SN) { const ph = (f * SN) % 1; ctx.save(); ctx.globalAlpha *= (1 - ph) * .8; ctx.fillStyle = C.lime; ctx.shadowColor = C.lime; ctx.shadowBlur = 18; ctx.beginPath(); st.path(part[built][0], VAT); ctx.fill(); ctx.restore(); }
      st.box(-15, 15, -15, 15, zPlat, zPlat + 3, '#4A5056', 'rgba(255,255,255,.35)');
      const top = VAT + SN * SLH + 40; ctx.strokeStyle = '#4A5056'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(...st.P(-6, -6, zPlat + 3)); ctx.lineTo(...st.P(-6, -6, top)); ctx.stroke();
      st.text(`${Math.min(SN, built)} / ${SN}`, 22, st.H - 22, built >= SN ? C.lime : C.dim, 14, 'left');
    }};
  })();

  /* ---------- 5. Repair: take the printer apart, fix the hotend, put it back, test print ---------- */
  const REPAIR = (() => {
    const T = 10400;
    const parts = [
      {id: 'base',   b: [-56, 56, -46, 46, 0, 8],     c: ['#3A3F44', '#2A2E32', '#22262A'], off: [0, 0, -18]},
      {id: 'motor',  b: [-52, -38, 28, 42, 8, 22],    c: ['#4A5056', '#353A3F', '#2B3035'], off: [-22, 22, 0]},
      {id: 'bed',    b: [-40, 40, -36, 36, 12, 15],   c: ['#30353A', '#24282C', '#1D2124'], off: [0, 0, -8], grid: true},
      {id: 'postL',  b: [-62, -54, -5, 5, 8, 104],    c: ['#5A6168', '#454B51', '#3A3F44'], off: [-30, 0, 0]},
      {id: 'postR',  b: [54, 62, -5, 5, 8, 104],      c: ['#5A6168', '#454B51', '#3A3F44'], off: [30, 0, 0]},
      {id: 'top',    b: [-62, 62, -5, 5, 104, 112],   c: ['#5A6168', '#454B51', '#3A3F44'], off: [0, 0, 26]},
      {id: 'gantry', b: [-54, 54, -4, 4, 46, 52],     c: ['#6A7279', '#555C62', '#474D53'], off: [0, -26, 16]},
      {id: 'hotend', b: [-9, 9, 4, 22, 28, 54],       c: ['#E8ECEE', '#C9CFD3', '#B3BABF'], off: [0, 46, 22], hot: true}
    ];
    // solid box: top, +x face, +y face
    function solid(st, b, c, alpha = 1) {
      const {ctx} = st, [x0, x1, y0, y1, z0, z1] = b; ctx.save(); ctx.globalAlpha *= alpha;
      const face = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((p, i) => { const q = st.P(...p); i ? ctx.lineTo(...q) : ctx.moveTo(...q); }); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = .8; ctx.stroke(); };
      face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], c[1]);
      face([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], c[2]);
      face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c[0]);
      ctx.restore();
    }
    const add = (b, o, k) => [b[0] + o[0] * k, b[1] + o[0] * k, b[2] + o[1] * k, b[3] + o[1] * k, b[4] + o[2] * k, b[5] + o[2] * k];
    return {T, still: 3600, draw(st, t) {
      const {ctx} = st; ctx.globalAlpha = fadeAlpha(t, T);
      st.fitTo([[-95, -50, -20], [95, 50, -20], [-95, 50, 0], [95, -50, 0], [0, 0, 140], [0, 95, 60]], .1, 22);
      const ex = ease(seg(t, 900, 2100)) * (1 - ease(seg(t, 5600, 6800)));
      const fix = seg(t, 2300, 5300), test = seg(t, 7000, 8600);
      // order parts back-to-front
      const placed = parts.map(p => ({...p, bb: add(p.b, p.off, ex)})).sort((a, b) => ((a.bb[1] + a.bb[0]) / 2 + (a.bb[3] + a.bb[2]) / 2) - ((b.bb[1] + b.bb[0]) / 2 + (b.bb[3] + b.bb[2]) / 2) || a.bb[4] - b.bb[4]);
      for (const p of placed) {
        let c = p.c;
        if (p.hot && fix > 0 && fix < 1) { const blink = Math.sin(fix * 30) > 0; c = blink && fix < .45 ? ['#FFFFFF', '#E0E4E6', '#CDD3D6'] : p.c; }
        if (p.hot && fix >= 1) c = ['#C9FF6B', '#AEFE29', '#93DC1C'];
        solid(st, p.bb, c);
        if (p.grid) { ctx.strokeStyle = C.grid; const [x0, x1, y0, y1, , z1] = p.bb; for (let g = x0 + 10; g < x1; g += 10) { ctx.beginPath(); ctx.moveTo(...st.P(g, y0, z1)); ctx.lineTo(...st.P(g, y1, z1)); ctx.stroke(); } }
        if (p.hot) {
          const [x0, x1, y0, y1, z0] = p.bb, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
          // old nozzle drops out, new one screws in
          const out = seg(fix, .35, .6), inn = seg(fix, .6, .9);
          const nozzle = (dz, col, a) => { const [nx, ny] = st.P(cx, cy, z0 - 7 - dz); const [bx, by] = st.P(cx, cy, z0 - dz); ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx + 6, by); ctx.lineTo(nx, ny); ctx.closePath(); ctx.fill(); ctx.restore(); };
          if (fix < .6) nozzle(out * 26, '#8A9096', 1 - out);
          if (fix >= .6) nozzle((1 - inn) * 22, C.lime, Math.max(.2, inn));
          // wrench turning next to the hotend while fixing
          if (fix > 0 && fix < 1) { const [wx, wy] = st.P(x1 + 6, cy, z0 + 8), r = fix * 12; ctx.save(); ctx.translate(wx, wy); ctx.rotate(Math.sin(r) * .7); ctx.strokeStyle = C.lime; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, 0); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(31, 0, 6, .9, TAU - .9); ctx.stroke(); ctx.restore(); }
          // test print under the nozzle
          if (test > 0) { const n = Math.ceil(test * 5), sq = rsq(9, 0, 24).map(([x, y]) => [x + cx, y + cy]); for (let k = 0; k < n; k++) st.layer([sq], 15 + k * 1.5, k, k === n - 1); }
        }
      }
      const lab = t < 900 ? 'Diagnostika' : t < 2300 ? 'Sökmə' : t < 5600 ? 'Təmir' : t < 7000 ? 'Yığma' : t < 8800 ? 'Test' : '✓';
      st.text(lab, 22, st.H - 22, lab === '✓' ? C.lime : C.dim, 15, 'left');
    }};
  })();

  /* ---------- 6. Silicone mould: pour silicone around the master, split, cast copies ---------- */
  const MOULD = (() => {
    const fl = [stadium(18, 13), circle(-18, 0, 4.5, 20), circle(18, 0, 4.5, 20)], bs = [circle(0, 0, 9, 36)];
    const master = z0 => { const L = []; for (let z = 0; z < 7; z += 1) L.push([fl, z0 + z]); for (let z = 7; z < 26; z += 1) L.push([bs, z0 + z]); return L; };
    const BX = 44, BY = 32, BZ = 40, BASE = 5, T = 10200;
    // cavity outline on the cut plane x = 0 (y,z)
    const cut = [[-31, BASE], [31, BASE], [31, BASE + 7], [9, BASE + 7], [9, BASE + 26], [-9, BASE + 26], [-9, BASE + 7], [-31, BASE + 7]];
    return {T, still: 7600, draw(st, t) {
      const {ctx} = st; ctx.globalAlpha = fadeAlpha(t, T);
      st.fitTo([[-BX - 26, -BY, 0], [BX + 26, BY, 0], [BX + 26, -BY, 0], [-BX - 26, BY, 0], [0, 0, BZ + 34]], .15);
      const pour = seg(t, 300, 2300), open1 = ease(seg(t, 2500, 3400)) * (1 - ease(seg(t, 4200, 4900))), mOut = ease(seg(t, 2700, 3700));
      const cast = seg(t, 5000, 6600), open2 = ease(seg(t, 6900, 7700)), lift = ease(seg(t, 7700, 8400)) * 14;
      const d = Math.max(open1, open2) * 26;
      const sil = 'rgba(235,240,236,.20)';
      // master model (before/while pouring), then lifted away
      if (mOut < 1) { ctx.save(); ctx.globalAlpha *= 1 - mOut; master(BASE + mOut * 46).forEach(([lp, z], k, arr) => st.layer(lp, z, k, k === arr.length - 1)); ctx.restore(); }
      // cast copy
      if (cast > 0) { const lay = master(BASE + lift); const n = Math.floor(cast * lay.length); lay.slice(0, n).forEach(([lp, z], k) => st.layer(lp, z, k, k === lay.length - 1 || k === n - 1)); }
      if (pour < 1) {
        // walls (open box) and rising silicone while pouring
        const zf = BASE + pour * (BZ - BASE);
        st.box(-BX, BX, -BY, BY, 0, BASE, 'rgba(255,255,255,.08)', 'rgba(255,255,255,.3)');
        st.box(-BX, BX, -BY, BY, BASE, zf, sil, null);
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); st.path([[-BX, -BY], [BX, -BY], [BX, BY], [-BX, BY]], BZ); ctx.stroke();
        [[BX, -BY], [BX, BY], [-BX, BY], [-BX, -BY]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(...st.P(x, y, 0)); ctx.lineTo(...st.P(x, y, BZ)); ctx.stroke(); });
        // pour stream
        if (pour > 0) { const [a, b] = st.P(BX * .5, -BY * .4, BZ + 30), [c, e] = st.P(BX * .5, -BY * .4, zf); ctx.strokeStyle = 'rgba(235,240,236,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, e); ctx.stroke(); }
      } else {
        // two silicone halves; left half's cut face shows the cavity
        st.box(-BX - d, -d, -BY, BY, 0, BZ, 'rgba(235,240,236,.26)', 'rgba(255,255,255,.35)');
        ctx.save(); ctx.strokeStyle = C.lime; ctx.lineWidth = 1.6; ctx.globalAlpha *= clamp(d / 8); ctx.beginPath(); cut.forEach(([y, z], i) => { const [a, b] = st.P(-d, y, z); i ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }); ctx.closePath(); ctx.stroke(); ctx.restore();
        st.box(d, BX + d, -BY, BY, 0, BZ, 'rgba(235,240,236,.26)', 'rgba(255,255,255,.35)');
        if (cast > 0 && cast < 1) { const [a, b] = st.P(0, 0, BZ + 30), [c, e] = st.P(0, 0, BASE + cast * 26); ctx.strokeStyle = C.lime; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, e); ctx.stroke(); }
      }
      st.text(t < 2400 ? 'Silikon' : t < 4900 ? 'Qəlib' : t < 6900 ? 'Tökmə' : 'Hazır', 22, st.H - 22, t > 6900 ? C.lime : C.dim, 14, 'left');
    }};
  })();

  const ANIMS = {scan: SCAN, design: DESIGN, fdm: FDM, sla: SLA, repair: REPAIR, mould: MOULD};
  // captions for the small step text under some animations, per language
  const CAP = {
    az: {Diagnostika: 'Diagnostika', 'Sökmə': 'Sökmə', 'Təmir': 'Təmir', 'Yığma': 'Yığma', Test: 'Test', Silikon: 'Silikon', 'Qəlib': 'Qəlib', 'Tökmə': 'Tökmə', Hazır: 'Hazır', Sketch: 'Eskiz', Extrude: 'Həcm', 'model.stl': 'model.stl'},
    ru: {Diagnostika: 'Диагностика', 'Sökmə': 'Разборка', 'Təmir': 'Ремонт', 'Yığma': 'Сборка', Test: 'Тест', Silikon: 'Силикон', 'Qəlib': 'Форма', 'Tökmə': 'Отливка', Hazır: 'Готово', Sketch: 'Эскиз', Extrude: 'Выдавливание', 'model.stl': 'model.stl'},
    en: {Diagnostika: 'Diagnostics', 'Sökmə': 'Taking apart', 'Təmir': 'Repair', 'Yığma': 'Reassembly', Test: 'Test print', Silikon: 'Silicone', 'Qəlib': 'Mould', 'Tökmə': 'Casting', Hazır: 'Done', Sketch: 'Sketch', Extrude: 'Extrude', 'model.stl': 'model.stl'},
    tr: {Diagnostika: 'Arıza tespiti', 'Sökmə': 'Sökme', 'Təmir': 'Tamir', 'Yığma': 'Montaj', Test: 'Test baskısı', Silikon: 'Silikon', 'Qəlib': 'Kalıp', 'Tökmə': 'Döküm', Hazır: 'Hazır', Sketch: 'Eskiz', Extrude: 'Ekstrüzyon', 'model.stl': 'model.stl'}
  };

  /* ---------- run each canvas ---------- */
  document.querySelectorAll('canvas[data-anim]').forEach(cv => {
    const anim = ANIMS[cv.dataset.anim]; if (!anim) return;
    const st = makeStage(cv), btn = cv.parentElement.querySelector('.anim-toggle');
    const origText = st.text; st.text = (txt, ...a) => origText(((CAP[document.documentElement.lang] || CAP.az)[txt]) || txt, ...a);
    let raf = 0, t0 = 0, el = 0, visible = false, paused = false;
    const draw = t => { st.ctx.clearRect(0, 0, st.W, st.H); st.ctx.save(); anim.draw(st, t); st.ctx.restore(); };
    const tick = now => { el = (now - t0) % anim.T; draw(el); raf = requestAnimationFrame(tick); };
    const start = () => { if (raf || paused || !visible || reduce) return; t0 = performance.now() - el; raf = requestAnimationFrame(tick); };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    st.resize(); draw(reduce ? anim.still : 0);
    if (reduce && btn) btn.hidden = true;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? start() : stop(); }, {threshold: .25}).observe(cv);
    new ResizeObserver(() => { st.resize(); if (!raf) draw(reduce ? anim.still : el); }).observe(cv);
    btn?.addEventListener('click', () => { paused = !paused; btn.setAttribute('aria-pressed', String(paused)); btn.classList.toggle('is-paused', paused); paused ? stop() : start();
      btn.setAttribute('aria-label', (window.I18N?.[document.documentElement.lang] || window.I18N?.az || {})[paused ? 'hero.play' : 'hero.pause'] || ''); });
    cv._redraw = () => { if (!raf) draw(reduce ? anim.still : el); };
  });
})();
