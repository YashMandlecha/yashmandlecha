/* Interactive figures on the research page. Everything is computed here from
   textbook formulas or a small live simulation; none of it is research data. */
{
  // Figures are transparent, so their colours follow the page's day or evening theme.
  const night = document.documentElement.dataset.theme === 'midnight';
  const C = night
    ? {grid: '#31486b', text: '#eef2f8', dim: '#a9b8cc', sky: '#74bee8', cream: '#faf0d8', coral: '#f67d61', blue: '#6d90f2'}
    : {grid: '#b4c8d6', text: '#10253a', dim: '#44596b', sky: '#1c7fb8', cream: '#10253a', coral: '#d3452a', blue: '#4054c8'};
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);

  // Sharp canvas that redraws only while on screen. draw(g, width, height, seconds)
  const figure = (id, ratio, draw, live = true) => {
    const c = $(id);
    if (!c) return () => {};
    const g = c.getContext('2d');
    let seen = false, raf = 0;
    const paint = now => {
      const w = c.clientWidth, h = Math.round(w * ratio), d = Math.min(devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      g.font = `${w < 380 ? 13 : 14}px "Hanken Grotesk",sans-serif`; g.lineJoin = g.lineCap = 'round'; g.textAlign = 'left';
      draw(g, w, h, still ? 3 : now / 1000);
      if (seen && live && !still) raf = requestAnimationFrame(paint);
    };
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };
    const io = new IntersectionObserver(e => { seen = e[0].isIntersecting; seen ? again() : cancelAnimationFrame(raf); }, {rootMargin: '80px'});
    io.observe(c);
    const ro = new ResizeObserver(again); ro.observe(c);
    document.fonts?.ready.then(again);
    return again;
  };
  const line = (g, pts, color, width = 2, glow = false) => {
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    if (glow) { g.strokeStyle = color; g.globalAlpha = .18; g.lineWidth = width * 4; g.stroke(); g.globalAlpha = 1; }
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  };
  const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const label = (g, s, x, y, color = C.text, align = 'left') => { g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
  const range = n => Array.from({length: n + 1}, (_, i) => i / n);
  const control = (id, redraw, show) => { const e = $(id); if (!e) return; const f = () => { show(+e.value); redraw(); }; e.addEventListener('input', f); show(+e.value); };

  /* 1. Renormalization group: a relevant direction u grows, an irrelevant one decays. */
  figure('fig-rg', .6, (g, w, h, t) => {
    const x0 = w * .2, y0 = h * .47, X = u => x0 + u * w * .76, rt = u => y0 - h * .25 * (1 - Math.exp(-3.2 * u));
    const skew = w * .1;
    g.fillStyle = 'rgba(90,140,200,.16)'; g.strokeStyle = C.grid; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x0 - skew, h * .24); g.lineTo(x0 + skew, h * .1); g.lineTo(x0 + skew, h * .78); g.lineTo(x0 - skew, h * .92); g.closePath(); g.fill(); g.stroke();
    const starts = [.012, .03, .06, .11, .19, .3], end = 4.6;
    const at = (u0, s) => { const u = u0 * Math.exp(.95 * s); return [X(u), rt(u) + h * .38 * Math.exp(-1.7 * s) * (1 - .12 * u0)]; };
    starts.forEach((u0, i) => {
      const pts = range(90).map(q => at(u0, q * end)).filter(p => p[0] < w - 10);
      line(g, pts, C.sky, 1.4);
      for (let k = 0; k < 3; k++) { const p = at(u0, ((t * .5 + k * end / 3 + i * .37) % end)); if (p[0] < w - 10) dot(g, p[0], p[1], 2.8, C.cream); }
      dot(g, ...at(u0, 0), 3.4, C.sky);
    });
    line(g, range(80).map(u => [X(u * .985), rt(u * .985)]), C.coral, 3.2, true);
    dot(g, x0, y0, 6, C.coral);
    { const s = 'Fixed point', fits = g.measureText(s).width < x0 - 12; label(g, s, fits ? x0 - 10 : 2, fits ? y0 - 13 : h * .06, C.text, fits ? 'right' : 'left'); }
    label(g, 'Renormalized trajectory', w - 14, rt(1) - 16, C.coral, 'right');
    label(g, 'Different starting simulations', X(.02), h * .94, C.sky);
  });

  /* 2. Moments: a heavy quark loop above t^n C(t), with C(t) = exp(-M t). */
  let n = 4;
  const again2 = figure('fig-mom', .74, (g, w, h, t) => {
    const x0 = 26, x1 = w - 18, base = h - 34, top = h * .53, T = 17, X = s => x0 + s / T * (x1 - x0);
    const px = X(n), my = h * .25, r = Math.min(h * .17, (px - x0) * .42), mid = (x0 + px) / 2, half = (px - x0) / 2;
    const arc = s => range(60).map(q => [x0 + q * (px - x0), my + s * r * Math.sin(Math.PI * q)]);
    [.28, .5, .72].forEach((q, k) => {              // gluons between the quark lines
      const x = x0 + q * (px - x0), a = r * Math.sin(Math.PI * q), turns = 5;
      line(g, range(90).map(v => [x + 5 * Math.sin(2 * Math.PI * turns * v + t * 2.2 + k), my - a + v * 2 * a + 3 * Math.cos(2 * Math.PI * turns * v + t * 2.2 + k)]), C.sky, 1.5);
    });
    line(g, arc(-1), C.coral, 3, true); line(g, arc(1), C.coral, 3, true);
    const q = (t * .28) % 1; dot(g, x0 + q * (px - x0), my - r * Math.sin(Math.PI * q), 4.5, C.cream); dot(g, px - q * (px - x0), my + r * Math.sin(Math.PI * q), 4.5, C.cream);
    dot(g, x0, my, 5, C.text); dot(g, px, my, 5, C.text);
    label(g, 'heavy quark', mid, my - r - 10, C.coral, 'center');
    label(g, 'gluons', Math.min(w - 60, px + 14), my + 5, C.sky);
    g.setLineDash([3, 5]); line(g, [[px, my + 8], [px, base]], C.dim, 1); g.setLineDash([]);
    const f = (k, s) => s ? (s / k * Math.exp(1 - s / k)) ** k : 0, Y = v => base - v * (base - top);
    [4, 6, 8, 10, 12].forEach(k => { if (k !== n) line(g, range(140).map(v => [X(v * T), Y(f(k, v * T))]), C.grid, 1.5); });
    const pts = range(160).map(v => [X(v * T), Y(f(n, v * T))]), fill = g.createLinearGradient(0, top, 0, base);
    fill.addColorStop(0, 'rgba(116,190,232,.55)'); fill.addColorStop(1, 'rgba(116,190,232,.04)');
    g.fillStyle = fill; g.beginPath(); g.moveTo(x0, base); pts.forEach(p => g.lineTo(...p)); g.lineTo(x1, base); g.fill();
    line(g, pts, C.sky, 2.6);
    line(g, [[x0, base], [x1, base]], C.dim, 1);
    label(g, 'time between creation and annihilation', x1, h - 12, C.dim, 'right');
  });
  control('mom-n', again2, v => { n = v; $('mom-out').textContent = 'n = ' + v; });

  /* 3. What the higher-derivative term does, in the free theory in two dimensions.
        The surface is the propagator G(r) = Z [K0(m- r) - K0(m+ r)] / 2 pi: particle minus ghost.
        The wire spike is the ordinary K0(m r) / 2 pi, which is infinite at r = 0.
        Below: the two masses, from s^2/M^2 - s + m^2 = 0. For M < 2m they are a complex pair. */
  if ($('fig-hd')) {
    const R = 3.8, rings = 64, turns = 96, tau = 2 * Math.PI, rad = range(rings).map(q => R * q ** 1.7);
    // K0(z), z = r (a + ib), from its integral over exp(-z cosh t); returns [real, imaginary]
    const K0 = (r, a, b) => { let x = 0, y = 0; const d = .05; for (let k = 0; k < 220; k++) { const c = r * Math.cosh(k * d), e = Math.exp(-a * c) * (k ? d : d / 2); if (e < 1e-15) break; x += e * Math.cos(b * c); y -= e * Math.sin(b * c); } return [x, y]; };
    const masses = v => { const D = 1 - 4 / (v * v), q = Math.sqrt(Math.abs(D)), k = v * v / 2;
      if (D > 0) return [[Math.sqrt(k * (1 - q)), 0], [Math.sqrt(k * (1 + q)), 0]];
      const th = Math.atan(q) / 2, l = Math.sqrt(v); return [[l * Math.cos(th), l * Math.sin(th)], [l * Math.cos(th), -l * Math.sin(th)]]; };
    const green = v => { if (Math.abs(v - 2) < .002) v = 2.002; const D = 1 - 4 / (v * v), q = Math.sqrt(Math.abs(D)), [p, g] = masses(v);
      return rad.map(r => (!r ? (D > 0 ? Math.atanh(q) : Math.atan(q)) / q : D > 0 ? (K0(r, p[0], 0)[0] - K0(r, g[0], 0)[0]) / q : -2 * K0(r, p[0], p[1])[1] / q) / tau); };
    const quads = [];                               // far to near, so nearer pieces cover farther ones
    for (let i = 0; i < rings; i++) for (let j = 0; j < turns; j++) quads.push([i, j, (rad[i] + rad[i + 1]) * Math.sin((j + .5) / turns * tau)]);
    quads.sort((a, b) => a[2] - b[2]);
    const cs = range(turns).map(q => [Math.cos(q * tau), Math.sin(q * tau)]);
    const ramp = [[44, 74, 176], [58, 132, 212], [128, 200, 236], [250, 236, 206], [247, 150, 110], [222, 74, 54]];
    const spike = range(40).map(q => { const r = .045 * (R / .045) ** (q * .78); return [r, K0(r, 1, 0)[0] / tau]; });
    let M = 4, G = green(M);
    const again3 = figure('fig-hd', .86, (g, w, h, t) => {
      const a = w * .47 / R, tilt = .33, cx = w / 2, cy = h * .57, H = h * .53 / spike[0][1];
      const P = (r, j, f) => [cx + r * cs[j][0] * a, cy + r * cs[j][1] * a * tilt - f * H];
      const piece = ([i, j]) => {
        const p = P(rad[i], j, G[i]), q = P(rad[i + 1], j, G[i + 1]), u = P(rad[i + 1], j + 1, G[i + 1]), v = P(rad[i], j + 1, G[i]);
        const slope = (G[i] - G[i + 1]) / (rad[i + 1] - rad[i]) * H / a, n = Math.hypot(1, slope);
        const lit = .8 + .34 * (.75 - .55 * slope * cs[j][0] + .25 * slope * cs[j][1]) / n;
        const f = Math.min(4.999, Math.sqrt(Math.max(0, G[i] + G[i + 1]) / 2 / .33) * 5), k = Math.floor(f);
        g.fillStyle = g.strokeStyle = `rgb(${ramp[k].map((e, c) => Math.min(255, Math.round((e + (ramp[k + 1][c] - e) * (f - k)) * lit))).join()})`;
        g.lineWidth = .7; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.lineTo(...u); g.lineTo(...v); g.closePath(); g.fill(); g.stroke();
      };
      const flat = q => rad[q[0]] > R * .55;
      quads.filter(flat).forEach(piece);
      g.save(); g.globalCompositeOperation = 'destination-out'; g.translate(cx, cy); g.scale(1, tilt);   // fade the rim into the page
      const rim = g.createRadialGradient(0, 0, R * a * .6, 0, 0, R * a); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, '#000');
      g.fillStyle = rim; g.beginPath(); g.arc(0, 0, R * a * 1.03, 0, tau); g.fill(); g.restore();
      quads.filter(q => !flat(q)).forEach(piece);
      const top = cy - spike[0][1] * H, fade = g.createLinearGradient(0, top, 0, cy), rgb = night ? '238,242,248' : '16,37,58';
      fade.addColorStop(0, `rgba(${rgb},0)`); fade.addColorStop(.14, `rgba(${rgb},.75)`); fade.addColorStop(.75, `rgba(${rgb},.4)`); fade.addColorStop(1, `rgba(${rgb},0)`);
      const spin = still ? 0 : t * .1, W = (r, k, n, f) => [cx + r * Math.cos(k / n * tau + spin) * a, cy + r * Math.sin(k / n * tau + spin) * a * tilt - f * H];
      const mesh = g.createRadialGradient(cx, cy, 0, cx, cy, R * a * .85); mesh.addColorStop(0, 'rgba(255,255,255,.55)'); mesh.addColorStop(1, 'rgba(255,255,255,0)');
      for (let i = 8; i < rings - 6; i += 6) line(g, range(turns).map((_, j) => P(rad[i], j, G[i])), mesh, .9);     // height lines on the surface
      for (let k = 0; k < 12; k++) line(g, spike.map(([r, f]) => W(r, k, 12, f)), fade, 1);
      for (let i = 2; i < spike.length; i += 3) line(g, range(turns).map((_, j) => P(spike[i][0], j, spike[i][1])), fade, 1);
      const lh = 19, ly = cy - Math.max(G[0] * H * .8, h * .2);
      label(g, 'Field around', 4, top + h * .08); label(g, 'a point source', 4, top + h * .08 + lh);
      label(g, 'without', cx + 26, top + h * .08, C.dim); label(g, 'higher derivatives', cx + 26, top + h * .08 + lh, C.dim);
      { const sy = cy - G[0] * H; line(g, [[cx - w * .1 + 6, ly - 5], [cx, sy]], C.coral, 1.2); dot(g, cx, sy, 3.2, C.coral); }
      label(g, 'with', cx - w * .1, ly - lh, C.coral, 'right'); label(g, 'higher derivatives', cx - w * .1, ly, C.coral, 'right');

      const ox = 14, oy = h * .87, un = (w - 50) / 6.1, at = p => [ox + p[0] * un, oy - p[1] * un];
      line(g, [[ox, oy], [w - 14, oy]], C.dim, 1);
      const [p, q] = masses(M).map(at), pair = M < 2;
      if (pair) for (const j of [0, 1]) line(g, range(40).map(q => at(masses(1 + .9999 * q)[j])), C.grid, 1.5);
      dot(g, ...p, 11, 'rgba(60,140,210,.25)'); dot(g, ...q, 11, 'rgba(230,90,60,.25)'); dot(g, ...p, 6, C.sky); dot(g, ...q, 6, C.coral);
      if (pair) label(g, 'Lee–Wick pair', ox + 1.65 * un, oy - 12);
      else { const near = q[0] - p[0] < 90; label(g, 'particle', p[0] + (near ? 4 : 0), oy + 29, C.sky, near ? 'right' : 'center'); label(g, 'ghost', q[0] + (near ? 6 : 0), oy + 29, C.coral, near ? 'left' : 'center'); }
      label(g, 'mass', w - 14, oy + 29, C.dim, 'right');
    });
    // The slider runs from weak (M = 5.5 m) to strong (M = m)
    control('hd-m', again3, v => { M = 6.5 - v; G = green(M); $('hd-out').textContent = M > 4 ? 'weak' : M > 2 ? 'medium' : 'strong'; });
  }

  /* 4. Four models crossing their transitions together: Ising, 3-state Potts, 6-state clock, phi^4.
        Each tile is a live simulation at temperature t, in units of that model's own transition:
        exact for Ising and Potts, the upper (Kosterlitz-Thouless) one, 0.90, for the clock model, and
        exp(-S/t) for phi^4, with S = sum (d phi)^2/2 + mu2 phi^2/2 + phi^4/4 critical at mu2 = -1.2725. */
  if ($('fig-models')) {
    const L = 96, V = L * L, mu2 = -1.2725, sixth = Math.PI / 3;
    const near = new Int32Array(4 * V);
    for (let i = 0; i < V; i++) { const x = i % L, r = i - x; near.set([r + (x + 1) % L, r + (x + L - 1) % L, (i + L) % V, (i + V - L) % V], 4 * i); }
    const six = [0, 1, 2, 3, 4, 5], cos6 = six.map(k => Math.cos(k * sixth));
    const lattice = kind => {
      const s = kind === 'phi4' ? new Float32Array(V) : new Int8Array(V), stack = new Int32Array(V), seen = new Uint8Array(V);
      const pick = n => Math.floor(Math.random() * n), Tc = {ising: 2 / Math.log(1 + Math.SQRT2), potts: 1 / Math.log(1 + Math.sqrt(3)), clock: .9, phi4: 1}[kind];
      for (let i = 0; i < V; i++) s[i] = kind === 'ising' ? 2 * pick(2) - 1 : kind === 'potts' ? pick(3) : kind === 'clock' ? pick(6) : Math.random() - .5;
      // One Wolff cluster. flip(v) is a symmetry of the model; join(a, b) is the bond probability.
      const cluster = T => {
        let flip, join; const r = pick(6), c = 1 + pick(2);
        if (kind === 'ising') { const p = 1 - Math.exp(-2 / T); flip = v => -v; join = (a, b) => a === b ? p : 0; }
        else if (kind === 'potts') { const p = 1 - Math.exp(-1 / T); flip = v => (v + c) % 3; join = (a, b) => a === b ? p : 0; }
        else if (kind === 'phi4') { flip = v => -v; join = (a, b) => 1 - Math.exp(-2 * a * b / T); }
        else { const e = six.map(k => Math.sin((k - r / 2) * sixth)), p = e.map(a => e.map(b => 1 - Math.exp(-2 * a * b / T))); flip = v => (r - v + 6) % 6; join = (a, b) => p[a][b]; }
        let n = 0, size = 0; const i0 = pick(V); seen.fill(0); seen[i0] = 1; stack[n++] = i0;
        while (n) { const i = stack[--n], v = s[i]; s[i] = flip(v); size++;
          for (let k = 0; k < 4; k++) { const j = near[4 * i + k]; if (!seen[j] && Math.random() < join(v, s[j])) { seen[j] = 1; stack[n++] = j; } } }
        return size; };
      const sweep = (T, moves) => { while (moves--) { const i = pick(V), a = s[i], q = 4 * i; let b, d = 0;
        if (kind === 'phi4') { b = a + 2.4 * (Math.random() - .5); const h = s[near[q]] + s[near[q + 1]] + s[near[q + 2]] + s[near[q + 3]], u = v => (2 + mu2 / 2) * v * v + v ** 4 / 4 - v * h; d = u(b) - u(a); }
        else { b = kind === 'ising' ? -a : kind === 'potts' ? (a + 1 + pick(2)) % 3 : (a + (pick(2) ? 1 : 5)) % 6;
          for (let k = 0; k < 4; k++) { const c = s[near[q + k]]; d += kind === 'ising' ? 2 * a * c : kind === 'potts' ? (a === c) - (b === c) : cos6[(a - c + 6) % 6] - cos6[(b - c + 6) % 6]; } }
        if (d <= 0 || Math.random() < Math.exp(-d / T)) s[i] = b; } };
      const order = () => {                            // the direction the order points in
        if (kind === 'potts') { const n = [0, 0, 0]; s.forEach(v => n[v]++); return n.indexOf(Math.max(...n)); }
        if (kind === 'clock') { let x = 0, y = 0; s.forEach(v => { x += cos6[v]; y += Math.sin(v * sixth); }); return (Math.round(Math.atan2(y, x) / sixth) + 6) % 6; }
        return s.reduce((a, v) => a + v, 0) < 0 ? -1 : 1; };
      return {kind, s, order, sweep: (t, n) => sweep(t * Tc, n), cluster: t => cluster(t * Tc)};
    };
    const hex = c => { const v = parseInt(c.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; }, rgb = ([r, g, b]) => 0xff000000 | b << 16 | g << 8 | r;
    const mix = (a, b, q) => a.map((v, i) => Math.round(v + (b[i] - v) * q));
    const blue = hex('#2f55b9'), coral = hex('#f46c4e'), cream = hex('#faecce');
    const wheel = ['#2f55b9', '#58b4e0', '#9fd8c8', '#faecce', '#f4a06a', '#d8483c'].map(c => rgb(hex(c)));
    const three = [rgb(blue), rgb(coral), rgb(cream)], two = [rgb(coral), 0, rgb(blue)];
    const ramp = range(200).map(q => rgb(q < .5 ? mix(coral, cream, 2 * q) : mix(cream, blue, 2 * q - 1)));
    const models = [['ising', 'Ising'], ['potts', 'Potts'], ['clock', 'Clock'], ['phi4', 'φ⁴']].map(([kind, name]) => {
      const c = document.createElement('canvas'); c.width = c.height = L; const g = c.getContext('2d'), img = g.createImageData(L, L);
      return {...lattice(kind), name, c, g, img, px: new Uint32Array(img.data.buffer)}; });
    let T = 1, busy = 0;
    // Clusters settle a new temperature quickly; single-site moves then keep the pictures calm.
    const settle = ms => models.forEach(l => { const stop = performance.now() + ms / 4; do { l.cluster(T); l.sweep(T, V / 4); } while (performance.now() < stop); });
    settle(200);
    const paintTile = l => { const to = l.order(), s = l.s, px = l.px;   // colours follow the ordered direction
      for (let i = 0; i < V; i++) px[i] = l.kind === 'ising' ? two[s[i] * to + 1] : l.kind === 'potts' ? three[(s[i] - to + 3) % 3] : l.kind === 'clock' ? wheel[(s[i] - to + 6) % 6] : ramp[Math.max(0, Math.min(200, Math.round(100 + 82 * s[i] * to)))];
      l.g.putImageData(l.img, 0, 0); };
    const again4 = figure('fig-models', .88, (g, w, h) => {
      if (busy > 0) { settle(10); busy--; } else models.forEach(l => l.sweep(T, 2500));
      const gap = 14, head = 24, side = (w - gap) / 2, tall = (h - gap) / 2 - head, crop = L * tall / side;
      models.forEach((l, k) => { paintTile(l); const x = (k % 2) * (side + gap), y = (k >> 1) * (head + tall + gap);
        g.imageSmoothingEnabled = l.kind === 'phi4'; g.drawImage(l.c, 0, 0, L, crop, x, y + head, side, tall); label(g, l.name, x, y + 15); });
    });
    control('models-t', again4, v => { T = v; busy = still ? 1 : 40; if (still) settle(160); $('models-out').innerHTML = (v < .985 ? 'below' : v > 1.015 ? 'above' : 'at') + ' T<sub>c</sub>'; });
  }

  /* 5. Casimir: massless fermions in one dimension with bag walls.
        Allowed k = (j + 1/2) pi / L, and E = -pi / (24 L). */
  let sep = 1;
  const again5 = figure('fig-cas', .72, (g, w, h, t) => {
    const mid = w / 2, half = sep * w * .17, l = mid - half, r = mid + half, top = 14, bot = h - 84, wall = 9, ly = bot + 24;
    g.save(); g.beginPath(); g.rect(0, top, l - wall, bot - top); g.rect(r + wall, top, w - r - wall, bot - top); g.clip();
    for (let i = 0; i < 9; i++) { const k = .02 + i * .017, y = top + (i + .5) * (bot - top) / 9;   // outside: any wavelength
      line(g, range(160).map(q => [q * w, y + 9 * Math.sin(k * q * w + i * 1.9) * Math.cos(t * (1 + i * .35) + i)]), C.grid, 1.6); }
    g.restore();
    const cols = [C.coral, C.cream, C.sky, C.blue];
    for (let j = 0; j < 4; j++) { const k = (j + .5) * Math.PI / (2 * half), y = top + (j + .5) * (bot - top) / 4, amp = (bot - top) / 11;
      const at = ph => range(100).map(q => [l + q * 2 * half, y + amp * Math.cos(k * q * 2 * half) * ph]);
      g.globalAlpha = .28; line(g, at(1), cols[j], 1.2); line(g, at(-1), cols[j], 1.2); g.globalAlpha = 1;
      line(g, at(Math.cos(t * (.8 + j * .8) / sep)), cols[j], 2.6, true); }
    const metal = x => { const m = g.createLinearGradient(x, 0, x + wall, 0); m.addColorStop(0, night ? '#f4f7fb' : '#7d93a8'); m.addColorStop(1, night ? '#8fa3bd' : '#3b5268'); g.fillStyle = m; g.fillRect(x, top - 8, wall, bot - top + 16); };
    metal(l - wall); metal(r);
    const a = Math.min(w * .15, 13 / sep ** 2 + 8), y = (top + bot) / 2;                               // force grows as 1/L²
    [[l - wall - 8, 1], [r + wall + 8, -1]].forEach(([x, d]) => { line(g, [[x - d * a, y], [x, y]], C.text, 3); line(g, [[x - d * 8, y - 7], [x, y], [x - d * 8, y + 7]], C.text, 3); });
    line(g, [[l, ly], [r, ly]], C.dim, 1); line(g, [[l, ly - 5], [l, ly + 5]], C.dim, 1); line(g, [[r, ly - 5], [r, ly + 5]], C.dim, 1);
    label(g, 'L', mid, ly + 19, C.text, 'center');
    label(g, 'energy of the vacuum  E = −' + (Math.PI / 24 / sep).toFixed(3), mid, h - 8, C.text, 'center');
  });
  control('cas-l', again5, v => { sep = v; $('cas-out').textContent = 'L = ' + v.toFixed(2); });
}
