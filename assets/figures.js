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
    label(g, 'Fixed point', x0 - 10, y0 - 13, C.text, 'right');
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
    const R = 3.8, rings = 54, turns = 72, tau = 2 * Math.PI, rad = range(rings).map(q => R * q ** 1.7);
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
      const wave = (t * .9) % (R + 1.5);            // a pulse of light spreading from the source
      const piece = ([i, j]) => {
        const p = P(rad[i], j, G[i]), q = P(rad[i + 1], j, G[i + 1]), u = P(rad[i + 1], j + 1, G[i + 1]), v = P(rad[i], j + 1, G[i]);
        const r = (rad[i] + rad[i + 1]) / 2, slope = (G[i] - G[i + 1]) / (rad[i + 1] - rad[i]) * H / a, n = Math.hypot(1, slope);
        const lit = .8 + .34 * (.75 - .55 * slope * cs[j][0] + .25 * slope * cs[j][1]) / n + (still ? 0 : .3 * Math.exp(-(((r - wave) / .16) ** 2)));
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
      for (let j = 0; j < turns; j += 6) line(g, spike.map(([r, f]) => P(r, j, f)), fade, 1);
      for (let i = 2; i < spike.length; i += 3) line(g, range(turns).map((_, j) => P(spike[i][0], j, spike[i][1])), fade, 1);
      label(g, 'ordinary theory', cx + 24, top + h * .1, C.dim);
      label(g, 'with the new term', cx - w * .1, cy - Math.max(G[0] * H * .8, h * .2), C.coral, 'right');

      const ox = 14, oy = h * .87, un = (w - 50) / 6.1, at = p => [ox + p[0] * un, oy - p[1] * un];
      line(g, [[ox, oy], [w - 14, oy]], C.dim, 1);
      const [p, q] = masses(M).map(at), pair = M < 2;
      if (pair) for (const j of [0, 1]) line(g, range(40).map(q => at(masses(1 + .9999 * q)[j])), C.grid, 1.5);
      dot(g, ...p, 11, 'rgba(60,140,210,.25)'); dot(g, ...q, 11, 'rgba(230,90,60,.25)'); dot(g, ...p, 6, C.sky); dot(g, ...q, 6, C.coral);
      if (pair) label(g, 'Lee–Wick pair', ox + 1.65 * un, oy - 12);
      else { const near = q[0] - p[0] < 90; label(g, 'particle', p[0] + (near ? 4 : 0), oy + 29, C.sky, near ? 'right' : 'center'); label(g, 'ghost', q[0] + (near ? 6 : 0), oy + 29, C.coral, near ? 'left' : 'center'); }
      label(g, 'mass', w - 14, oy + 29, C.dim, 'right');
    });
    control('hd-m', again3, v => { M = v; G = green(v); $('hd-out').textContent = 'M = ' + v.toFixed(1) + ' m'; });
  }

  /* 4. A live Ising model (Wolff clusters plus Metropolis) beside Onsager's exact curve. */
  if ($('fig-ising')) {
    const L = 192, n2 = L * L, s = new Int8Array(n2).fill(1), tc = 2 / Math.log(1 + Math.SQRT2);
    const tileC = document.createElement('canvas'); tileC.width = tileC.height = L;
    const tg = tileC.getContext('2d'), img = tg.createImageData(L, L), px = new Uint32Array(img.data.buffer), stack = new Int32Array(n2);
    let T = 2.27, mag = 1;
    const nb = i => { const x = i % L, r = i - x; return [r + (x + 1) % L, r + (x + L - 1) % L, (i + L) % n2, (i + n2 - L) % n2]; };
    const wolff = () => { const add = 1 - Math.exp(-2 / T), i0 = Math.floor(Math.random() * n2), v = s[i0]; let k = 0, size = 1; s[i0] = -v; stack[k++] = i0;
      while (k) for (const j of nb(stack[--k])) if (s[j] === v && Math.random() < add) { s[j] = -v; stack[k++] = j; size++; } return size; };
    const metro = c => { const p = [1, 1, 1, Math.exp(-4 / T), Math.exp(-8 / T)]; while (c--) { const i = Math.floor(Math.random() * n2), [a, b, d, e] = nb(i), q = s[i] * (s[a] + s[b] + s[d] + s[e]) / 2; if (Math.random() < p[q + 2]) s[i] = -s[i]; } };
    const settle = ms => { const stop = performance.now() + ms; while (performance.now() < stop) { for (let k = 0; k < 4; k++) wolff(); metro(3000); } };
    for (let i = 0; i < n2; i++) s[i] = Math.random() < .5 ? 1 : -1;
    settle(140);
    let busy = 0;
    const again4 = figure('fig-ising', .6, (g, w, h, t) => {
      if (busy > 0) { settle(9); busy--; } else metro(9000);
      let sum = 0; for (let i = 0; i < n2; i++) sum += s[i];
      const major = sum >= 0 ? 1 : -1; mag += (Math.abs(sum) / n2 - mag) * .15;
      for (let i = 0; i < n2; i++) px[i] = s[i] === major ? 0xffb9552f : 0xff4e6cf4;   // 0xAABBGGRR
      tg.putImageData(img, 0, 0);
      const side = h - 24; g.imageSmoothingEnabled = true; g.drawImage(tileC, 12, 12, side, side);
      const x0 = side + 38, x1 = w - 14, y0 = h - 40, y1 = 40, X = v => x0 + (v - 1.4) / 2 * (x1 - x0), Y = v => y0 - v * (y0 - y1);
      line(g, [[x0, y1 - 8], [x0, y0], [x1, y0]], C.dim, 1);
      g.setLineDash([3, 5]); line(g, [[X(tc), y1], [X(tc), y0]], C.dim, 1); g.setLineDash([]);
      line(g, range(200).map(q => { const v = 1.4 + q * 2; return [X(v), Y(v < tc ? (1 - Math.sinh(2 / v) ** -4) ** .125 : 0)]; }), C.cream, 2.2);
      dot(g, X(T), Y(mag), 9, 'rgba(244,108,78,.3)'); dot(g, X(T), Y(mag), 5, C.coral);
      label(g, 'order', x0, y1 - 16, C.dim); label(g, 'temperature', x1, y0 + 24, C.dim, 'right');
    });
    control('ising-t', again4, v => { T = v; busy = still ? 1 : 30; if (still) settle(80); $('ising-out').textContent = 'T = ' + v.toFixed(2); });
  }

  /* 5. Casimir: massless fermions in one dimension with bag walls.
        Allowed k = (j + 1/2) pi / L, and E = -pi / (24 L). */
  let sep = 1;
  const again5 = figure('fig-cas', .66, (g, w, h, t) => {
    const mid = w / 2, half = sep * w * .17, l = mid - half, r = mid + half, top = 26, bot = h - 50, wall = 9;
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
    line(g, [[l, h - 30], [r, h - 30]], C.dim, 1); line(g, [[l, h - 35], [l, h - 25]], C.dim, 1); line(g, [[r, h - 35], [r, h - 25]], C.dim, 1);
    label(g, 'L', mid, h - 10, C.text, 'center');
  });
  control('cas-l', again5, v => { sep = v; $('cas-out').textContent = 'E = −' + (Math.PI / 24 / v).toFixed(3); });
}
