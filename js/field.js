// ─────────────────────────────────────────────────────────────────
// The latent field.
//
// A divergence-free (curl) flow, integrated one step per frame.
// Particles are not animated — they are advected, and they carry
// momentum, so every gesture leaves a wake that decays on its own.
//
//   · curl of an analytic stream function → no sources, no sinks
//   · per-particle velocity + damping     → inertia, not teleporting
//   · the flow follows the cursor's path  → a comet, not a vortex
//   · press anywhere                      → a burst, and a ring
//   · scroll velocity                     → the whole field drags
//   · headings are obstacles              → the flow parts around type
// ─────────────────────────────────────────────────────────────────

const SCALE = 0.0055;      // px → field units
const K1 = 1.1, K2 = 0.9, K3 = 0.55, K4 = 0.4, K5 = 0.7;

// Velocity = curl of a stream function ψ, evaluated analytically.
// Six trig calls, and exactly divergence-free — the flow never drains.
function curl(x, y, t, out) {
  const p1 = K1 * x + t * 0.35;
  const p2 = K2 * y - t * 0.28;
  const p3 = K3 * (x + y) + t * 0.5;
  const p4 = K4 * x - K5 * y + t * 0.19;

  const s1 = Math.sin(p1), c1 = Math.cos(p1);
  const s2 = Math.sin(p2), c2 = Math.cos(p2);
  const c3 = Math.cos(p3);
  const s4 = Math.sin(p4);

  const dPdx = K1 * c1 * c2 + 0.55 * K3 * c3 - 0.42 * K4 * s4;
  const dPdy = -K2 * s1 * s2 + 0.55 * K3 * c3 + 0.42 * K5 * s4;

  out.x = dPdy;          // curl = ( ∂ψ/∂y, −∂ψ/∂x )
  out.y = -dPdx;
}

const AMBER = 'rgba(255, 159, 69,';
const CYAN = 'rgba(79, 216, 255,';
const IVORY = 'rgba(236, 230, 220,';
const MINT = 'rgba(95, 227, 161,';

const TRAIL_LEN = 5;       // lagging attractors that trace the cursor path

export class Field {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });

    this.particles = [];
    this.impulses = [];
    this.obstacles = [];
    this.obstacleEls = [];

    this.t = 0;
    this.scrollT = 0;
    this.scrollTarget = 0;
    this.scrollVel = 0;
    this.mood = 0;              // 0 = warm (top of page) → 1 = cool (bottom)

    this.pointer = {
      x: -9999, y: -9999,
      vx: 0, vy: 0,
      lastX: -9999, lastY: -9999,
      active: false,
      down: false,
      speed: 0
    };

    // The comet: a chain of followers that lag the cursor, so the flow
    // gathers along where the pointer has just been, not only where it is.
    this.trail = [];
    for (let i = 0; i < TRAIL_LEN; i++) this.trail.push({ x: -9999, y: -9999 });

    this.running = false;
    this.last = 0;
    this.frameEMA = 16.7;
    this.budget = 1;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this._vec = { x: 0, y: 0 };

    this._onMove = this._onMove.bind(this);
    this._onDown = this._onDown.bind(this);
    this._onUp = this._onUp.bind(this);
    this._onLeave = this._onLeave.bind(this);
    this._frame = this._frame.bind(this);

    window.addEventListener('pointermove', this._onMove, { passive: true });
    window.addEventListener('pointerdown', this._onDown, { passive: true });
    window.addEventListener('pointerup', this._onUp, { passive: true });
    window.addEventListener('pointercancel', this._onUp, { passive: true });
    window.addEventListener('pointerleave', this._onLeave, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop();
      else this.start();
    });
  }

  /* ── input ─────────────────────────────────────────────────── */

  _onMove(e) {
    const p = this.pointer;
    if (p.lastX > -9000) {
      // low-pass the cursor velocity, so a jitter is not a hurricane
      p.vx += ((e.clientX - p.lastX) - p.vx) * 0.35;
      p.vy += ((e.clientY - p.lastY) - p.vy) * 0.35;
    }
    p.lastX = p.x = e.clientX;
    p.lastY = p.y = e.clientY;

    if (!p.active) {
      // entering: snap the comet to the cursor instead of flying in
      for (const n of this.trail) { n.x = p.x; n.y = p.y; }
    }
    p.active = true;
  }

  _onDown(e) {
    this.pointer.down = true;
    this.pointer.x = e.clientX;
    this.pointer.y = e.clientY;
    this.pointer.active = true;
    this.burst(e.clientX, e.clientY, 1);
  }

  _onUp() {
    this.pointer.down = false;
  }

  _onLeave() {
    this.pointer.active = false;
    this.pointer.vx = this.pointer.vy = 0;
    this.pointer.lastX = this.pointer.lastY = -9999;
  }

  // A radial shove, plus a ring you can watch expand.
  burst(x, y, strength = 1) {
    if (this.impulses.length > 6) this.impulses.shift();
    this.impulses.push({ x, y, age: 0, life: 62, strength, r: 0 });

    const n = Math.round(26 * this.budget);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const sp = 2.2 + Math.random() * 3.4;
      const p = this.spawn({});
      p.x = p.px = x + Math.cos(a) * 6;
      p.y = p.py = y + Math.sin(a) * 6;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp;
      p.maxLife = 70 + Math.random() * 90;
      p.alpha = 0.34 + Math.random() * 0.3;
      p.color = Math.random() < 0.6 ? AMBER : CYAN;
      p.spark = Math.random() < 0.35;
      this.particles.push(p);
    }

    // keep the population bounded under repeated clicking
    const cap = this.cap || 900;
    if (this.particles.length > cap * 1.5) {
      this.particles.splice(0, this.particles.length - cap);
    }
  }

  /* ── state from the page ───────────────────────────────────── */

  setScroll(progress, velocity = 0) {
    this.scrollTarget = progress;
    this.scrollVel = velocity;
    this.mood = progress;
  }

  // Large type becomes an obstacle: the flow streams around it.
  setObstacles(els) {
    this.obstacleEls = Array.from(els);
    this.refreshObstacles();
  }

  refreshObstacles() {
    if (!this.h) return;
    const out = [];
    for (const el of this.obstacleEls) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -80 || r.top > this.h + 80) continue;
      if (r.width < 40 || r.height < 20) continue;
      out.push({ x0: r.left, y0: r.top, x1: r.right, y1: r.bottom });
    }
    this.obstacles = out;
  }

  /* ── lifecycle ─────────────────────────────────────────────── */

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // A hidden or not-yet-laid-out page can report a zero viewport.
    // Remember that, and recover on the first frame that has real space.
    if (w < 2 || h < 2) {
      this.degenerate = true;
      return;
    }
    this.degenerate = false;
    this.w = w;
    this.h = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const area = w * h;
    this.cap = Math.round(Math.min(950, Math.max(200, area / 2400)) * this.budget);
    this.seed(this.cap);
    this.refreshObstacles();
  }

  seed(count) {
    const next = [];
    for (let i = 0; i < count; i++) next.push(this.spawn({}));
    this.particles = next;
  }

  spawn(p) {
    const o = p || {};
    o.x = Math.random() * this.w;
    o.y = Math.random() * this.h;
    o.px = o.x;
    o.py = o.y;
    o.vx = 0;
    o.vy = 0;
    o.hot = 0;
    o.life = 0;
    o.maxLife = 150 + Math.random() * 420;
    o.speed = 0.5 + Math.random() * 1.5;
    o.width = Math.random() < 0.12 ? 1.5 : 0.7;
    o.alpha = 0.1 + Math.random() * 0.3;
    o.spark = Math.random() < 0.05;
    o.color = this.pickColour();
    return o;
  }

  // The palette drifts with the page: sodium-warm at the top of the
  // document, computation-cool at the bottom. Particles turn over every
  // few seconds, so the shift is felt rather than seen switching.
  pickColour() {
    const r = Math.random();
    if (r < 0.10) return IVORY;
    if (r < 0.16) return MINT;
    return Math.random() < this.mood ? CYAN : AMBER;
  }

  start() {
    if (this.running || document.hidden) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
  }

  // One still frame, for people who asked for less motion.
  renderStatic() {
    if (!this.w || !this.h) return;
    const ctx = this.ctx;
    const v = this._vec;
    ctx.clearRect(0, 0, this.w, this.h);
    for (const p of this.particles) {
      curl(p.x * SCALE, p.y * SCALE, 0, v);
      const m = Math.hypot(v.x, v.y) || 1;
      ctx.strokeStyle = p.color + (p.alpha * 0.8).toFixed(3) + ')';
      ctx.lineWidth = p.width;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + (v.x / m) * 9, p.y + (v.y / m) * 9);
      ctx.stroke();
    }
  }

  /* ── the loop ──────────────────────────────────────────────── */

  _frame(now) {
    if (!this.running) return;

    const raw = now - this.last;
    const dt = Math.min(raw / 16.6667, 3);
    this.last = now;

    if (this.degenerate || !this.w || !this.h) {
      this.resize();
      if (this.degenerate) {
        requestAnimationFrame(this._frame);
        return;
      }
    }

    // Adaptive quality: if frames get expensive, thin the population
    // once instead of dropping frames forever.
    this.frameEMA += (Math.min(raw, 60) - this.frameEMA) * 0.03;
    if (this.frameEMA > 26 && this.budget > 0.7 && now > 4000) {
      this.budget = 0.6;
      this.cap = Math.round(this.cap * 0.6);
      this.particles.length = Math.min(this.particles.length, this.cap);
    }

    const ctx = this.ctx;
    const p0 = this.pointer;

    // Scroll eases toward its target — the field has inertia.
    this.scrollT += (this.scrollTarget - this.scrollT) * 0.06 * dt;
    this.t += dt * 0.0042;
    const time = this.t + this.scrollT * 3.4;

    // Cursor velocity and scroll drag both bleed away.
    p0.vx *= Math.pow(0.9, dt);
    p0.vy *= Math.pow(0.9, dt);
    this.scrollVel *= Math.pow(0.88, dt);
    p0.speed = Math.hypot(p0.vx, p0.vy);

    // Advance the comet: head chases the cursor, each node chases the one
    // ahead of it. The chain is the path the flow will follow.
    const trail = this.trail;
    if (p0.active) {
      const head = trail[0];
      head.x += (p0.x - head.x) * Math.min(1, 0.34 * dt);
      head.y += (p0.y - head.y) * Math.min(1, 0.34 * dt);
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i], b = trail[i - 1];
        a.x += (b.x - a.x) * Math.min(1, 0.26 * dt);
        a.y += (b.y - a.y) * Math.min(1, 0.26 * dt);
      }
    }

    // Fade the previous frame by erasing, so the canvas stays transparent
    // and either theme shows through underneath.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'source-over';

    for (let i = this.impulses.length - 1; i >= 0; i--) {
      const im = this.impulses[i];
      im.age += dt;
      im.r = (im.age / im.life) * 330;
      if (im.age >= im.life) this.impulses.splice(i, 1);
    }

    const v = this._vec;
    const follow = p0.active;
    const held = p0.down;
    const shear = this.scrollVel;
    const impulses = this.impulses;
    const obstacles = this.obstacles;

    // Direction the cursor is travelling — the flow aligns with it.
    const ps = p0.speed;
    const dirx = ps > 0.4 ? p0.vx / ps : 0;
    const diry = ps > 0.4 ? p0.vy / ps : 0;
    const push = Math.min(ps * 0.16, 2.6);

    for (const p of this.particles) {
      p.px = p.x;
      p.py = p.y;

      // 1. the ambient flow
      curl(p.x * SCALE, p.y * SCALE, time, v);
      let tx = v.x * p.speed;
      let ty = v.y * p.speed;

      // 2. the cursor — the flow follows its path
      if (follow) {
        for (let i = 0; i < TRAIL_LEN; i++) {
          const n = trail[i];
          const dx = n.x - p.x;
          const dy = n.y - p.y;
          const R = 250 - i * 26;
          if (dx > R || dx < -R || dy > R || dy < -R) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 > R * R) continue;

          const d = Math.sqrt(d2) || 1;
          const k = 1 - d / R;
          const w = k * k * (1 - i / (TRAIL_LEN + 1.5));

          // drawn along the path the pointer took
          tx += (dx / d) * w * (held ? 5.2 : 2.5);
          ty += (dy / d) * w * (held ? 5.2 : 2.5);

          // and carried in the direction it is travelling
          tx += dirx * w * push * 2.4;
          ty += diry * w * push * 2.4;

          // a little tangential spin, so nothing collapses to a point
          tx += (-dy / d) * w * 1.15;
          ty += (dx / d) * w * 1.15;

          if (p.hot < w) p.hot = w * 0.7;
        }
      }

      // 3. bursts push outward in an expanding band
      for (const im of impulses) {
        const dx = p.x - im.x;
        const dy = p.y - im.y;
        const d = Math.hypot(dx, dy) || 1;
        const band = Math.abs(d - im.r);
        if (band < 90) {
          const k = (1 - band / 90) * (1 - im.age / im.life) * im.strength;
          tx += (dx / d) * k * 5.5;
          ty += (dy / d) * k * 5.5;
          if (p.hot < k * 0.8) p.hot = k * 0.8;
        }
      }

      // 4. scrolling drags the whole field with the page
      ty += shear * 0.055;

      // 5. large type parts the flow
      for (const o of obstacles) {
        const cx = p.x < o.x0 ? o.x0 : p.x > o.x1 ? o.x1 : p.x;
        const cy = p.y < o.y0 ? o.y0 : p.y > o.y1 ? o.y1 : p.y;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const d2 = dx * dx + dy * dy;
        const M = 54;
        if (d2 < M * M) {
          const d = Math.sqrt(d2) || 0.001;
          const k = 1 - d / M;
          tx += (dx / d) * k * k * 3.4;
          ty += (dy / d) * k * k * 3.4;
        }
      }

      // momentum: blend toward the target, then damp
      p.vx += (tx - p.vx) * 0.14 * dt;
      p.vy += (ty - p.vy) * 0.14 * dt;
      p.vx *= Math.pow(0.985, dt);
      p.vy *= Math.pow(0.985, dt);

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
      if (p.hot) p.hot *= Math.pow(0.92, dt);

      // fade in at birth, out at death — no popping
      const k = p.life / p.maxLife;
      const envelope = Math.min(1, k * 8) * Math.min(1, (1 - k) * 5);

      // faster water is brighter water
      const sp = Math.hypot(p.vx, p.vy);
      const lively = Math.min(1, sp * 0.42);
      const a = Math.min(
        0.95,
        p.alpha * envelope * (0.55 + lively * 0.75) + p.hot * 0.5
      );

      ctx.strokeStyle = p.color + a.toFixed(3) + ')';
      ctx.lineWidth = p.width + lively * 0.5;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      if (p.spark && envelope > 0.4) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = p.color + (0.09 * envelope + p.hot * 0.28).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2 + lively * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }

      if (
        p.life > p.maxLife ||
        p.x < -60 || p.x > this.w + 60 ||
        p.y < -60 || p.y > this.h + 60
      ) {
        this.spawn(p);
      }
    }

    // the visible ring of each burst
    for (const im of impulses) {
      const fade = 1 - im.age / im.life;
      ctx.strokeStyle = AMBER + (fade * fade * 0.22).toFixed(3) + ')';
      ctx.lineWidth = 1 + fade * 1.4;
      ctx.beginPath();
      ctx.arc(im.x, im.y, im.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    requestAnimationFrame(this._frame);
  }
}
