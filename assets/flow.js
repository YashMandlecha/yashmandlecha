/* Research page figure: a 2D field of angles (XY model) smoothed by gradient flow,
   d(theta_x)/dt = sum over neighbours of sin(theta_y - theta_x).
   The evolution is computed once and stored, so the slider can scrub it. */
{
  const canvas = document.getElementById('flow');
  const slider = document.getElementById('flow-time');
  const out = document.getElementById('flow-out');
  if (canvas && slider) {
    const ctx = canvas.getContext('2d');
    const SCALE = 7, FRAMES = 90, T_MAX = 60, DT = 0.1;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Cyclic palette: cobalt, sky, cream, coral, plum, back to cobalt.
    const stops = [[29,63,187],[116,190,232],[250,240,216],[244,108,78],[84,28,92]];
    const lut = new Uint32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const p = i / 1024 * stops.length, k = Math.floor(p), f = p - k;
      const a = stops[k], b = stops[(k + 1) % stops.length];
      const c = a.map((v, j) => Math.round(v + (b[j] - v) * f));
      lut[i] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
    }
    const timeAt = i => T_MAX * (i / (FRAMES - 1)) ** 3;   // more frames at early times
    let W, H, frames, raf = 0, runId = 0;

    const compute = () => {
      W = 128; H = 80;                                       // lattice sites
      canvas.width = W * SCALE; canvas.height = H * SCALE;   // drawn smoothly between sites
      const n = W * H, id = ++runId;
      let th = Float32Array.from({length: n}, () => Math.random() * 2 * Math.PI), nx = new Float32Array(n), t = 0;
      frames = [th.slice()];
      const work = () => {
        if (id !== runId) return;
        const stop = performance.now() + 9;
        while (frames.length < FRAMES && performance.now() < stop) {
          const goal = timeAt(frames.length);
          while (t < goal - 1e-9) {
            const dt = Math.min(DT, goal - t);
            for (let y = 0; y < H; y++) {
              const r = y * W, up = ((y + H - 1) % H) * W, dn = ((y + 1) % H) * W;
              for (let x = 0; x < W; x++) {
                const v = th[r + x];
                nx[r + x] = v + dt * (Math.sin(th[r + (x + 1) % W] - v) + Math.sin(th[r + (x + W - 1) % W] - v)
                  + Math.sin(th[up + x] - v) + Math.sin(th[dn + x] - v));
              }
            }
            [th, nx] = [nx, th]; t += dt;
          }
          frames.push(th.slice());
        }
        if (frames.length < FRAMES) setTimeout(work, 0);
      };
      work();
    };
    const draw = i => {
      const f = frames[Math.min(Math.round(i), frames.length - 1)];
      // Interpolate the unit vectors (cos, sin), not the angles, so there are no seams.
      const n = W * H, c = new Float32Array(n), q = new Float32Array(n);
      for (let k = 0; k < n; k++) { c[k] = Math.cos(f[k]); q[k] = Math.sin(f[k]); }
      const w = W * SCALE, h = H * SCALE;
      const img = ctx.createImageData(w, h), px = new Uint32Array(img.data.buffer);
      for (let y = 0, k = 0; y < h; y++) {
        const v = y / SCALE, y0 = Math.floor(v), fy = v - y0, r0 = y0 * W, r1 = ((y0 + 1) % H) * W;
        for (let x = 0; x < w; x++, k++) {
          const u = x / SCALE, x0 = Math.floor(u), fx = u - x0, x1 = (x0 + 1) % W;
          const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), d = (1 - fx) * fy, e = fx * fy;
          const cs = a * c[r0 + x0] + b * c[r0 + x1] + d * c[r1 + x0] + e * c[r1 + x1];
          const sn = a * q[r0 + x0] + b * q[r0 + x1] + d * q[r1 + x0] + e * q[r1 + x1];
          px[k] = lut[Math.floor((Math.atan2(sn, cs) / (2 * Math.PI) + 1) * 1024) & 1023];
        }
      }
      ctx.putImageData(img, 0, 0);
      out.textContent = 't = ' + timeAt(i).toFixed(1);
    };
    const show = i => { slider.value = i; draw(i); };
    const play = () => {
      cancelAnimationFrame(raf);
      let pos = 14, last = performance.now();
      const step = now => {
        pos = Math.min(FRAMES - 1, pos + Math.min(50, now - last) * 0.0095, frames.length - 1);
        last = now; show(pos);
        if (pos < FRAMES - 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const start = () => { compute(); still ? waitThen(60) : play(); };
    const waitThen = i => { frames.length > i ? show(i) : setTimeout(waitThen, 30, i); };
    slider.max = FRAMES - 1;
    slider.addEventListener('input', () => { cancelAnimationFrame(raf); draw(+slider.value); });
    canvas.addEventListener('click', start);
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); start(); } });
    io.observe(canvas);
  }
}
