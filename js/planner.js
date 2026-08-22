// ─────────────────────────────────────────────────────────────────
// Planning in imagination.
//
// A model-predictive controller running the Cross-Entropy Method —
// the same planner PlaNet uses, and the reason I rebuilt that paper.
//
// Every frame:
//   1. sample K action sequences from a Gaussian over the horizon
//   2. roll each one forward through the dynamics model
//   3. score it, keep the best E, refit the Gaussian to them
//   4. repeat I times, execute only the first action, throw the rest away
//
// The faint lines you can see are the rollouts it imagined and
// discarded. The solid one is the plan it committed to.
//
// Honest note, stated on the page too: the dynamics here are KNOWN
// (a damped double integrator). In PlaNet they are a recurrent state
// space model learned from pixels. The planner is the same; what it
// plans through is the part that has to be learned.
// ─────────────────────────────────────────────────────────────────

const H = 22;          // horizon
const K = 64;          // candidates per iteration
const E = 8;           // elites
const ITERS = 3;       // CEM refits per control step
const DT = 0.16;
const ACC = 1.5;       // actuator authority
const DRAG = 0.92;
const MAX_V = 3.4;

const AMBER = '255, 159, 69';
const CYAN = '79, 216, 255';
const IVORY = '236, 230, 220';

// Box–Muller, because CEM needs Gaussian samples and Math.random is uniform.
let spare = null;
function gauss() {
  if (spare !== null) {
    const s = spare;
    spare = null;
    return s;
  }
  let u = 0, v = 0, s = 0;
  do {
    u = Math.random() * 2 - 1;
    v = Math.random() * 2 - 1;
    s = u * u + v * v;
  } while (s >= 1 || s === 0);
  const m = Math.sqrt((-2 * Math.log(s)) / s);
  spare = v * m;
  return u * m;
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class Planner {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // world units are 0..1 in x, 0..aspect in y — resolution independent
    this.state = { x: 0.15, y: 0.5, vx: 0, vy: 0 };
    this.goal = { x: 0.82, y: 0.35 };
    this.obstacles = [];

    // CEM belief over the action sequence
    this.mean = new Float32Array(H * 2);
    this.std = new Float32Array(H * 2).fill(0.85);

    this.samples = [];      // last iteration's rollouts, for drawing
    this.plan = [];         // the committed trajectory
    this.history = [];
    this.cost = 0;

    this.running = false;
    this.visible = false;
    this.touched = false;   // has the visitor moved the goal yet
    this.autoTimer = 0;
    this.solveAcc = 0;
    this.last = 0;

    this._frame = this._frame.bind(this);
    this._pointer = this._pointer.bind(this);

    canvas.addEventListener('pointerdown', this._pointer);
    canvas.addEventListener('pointermove', e => {
      if (e.buttons) this._pointer(e);
    });

    const io = new IntersectionObserver(
      entries => {
        this.visible = entries[0].isIntersecting;
        if (this.visible) this.start();
        else this.stop();
      },
      { threshold: 0.15 }
    );
    io.observe(canvas);
  }

  _pointer(e) {
    const r = this.canvas.getBoundingClientRect();
    this.goal.x = clamp((e.clientX - r.left) / r.width, 0.04, 0.96);
    this.goal.y = clamp(((e.clientY - r.top) / r.width), 0.04, this.aspect - 0.04);
    this.touched = true;
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (r.width < 10) return;
    this.canvas.width = Math.floor(r.width * this.dpr);
    this.canvas.height = Math.floor(r.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.px = r.width;                 // pixels per world unit
    this.aspect = r.height / r.width;  // world height
    this.seedObstacles();
  }

  seedObstacles() {
    const a = this.aspect || 0.56;
    this.obstacles = [
      { x: 0.42, y: a * 0.32, r: 0.085 },
      { x: 0.58, y: a * 0.74, r: 0.1 },
      { x: 0.76, y: a * 0.3, r: 0.06 }
    ];
  }

  /* ── the model the planner imagines through ─────────────────── */
  step(s, ax, ay) {
    let vx = (s.vx + ax * ACC * DT) * DRAG;
    let vy = (s.vy + ay * ACC * DT) * DRAG;
    const sp = Math.hypot(vx, vy);
    if (sp > MAX_V) {
      vx = (vx / sp) * MAX_V;
      vy = (vy / sp) * MAX_V;
    }
    return { x: s.x + vx * DT, y: s.y + vy * DT, vx, vy };
  }

  rollout(seq, keepPath) {
    let s = this.state;
    let cost = 0;
    const path = keepPath ? [{ x: s.x, y: s.y }] : null;

    for (let t = 0; t < H; t++) {
      s = this.step(s, seq[t * 2], seq[t * 2 + 1]);
      if (path) path.push({ x: s.x, y: s.y });

      const dx = s.x - this.goal.x;
      const dy = s.y - this.goal.y;
      const d = Math.hypot(dx, dy);

      // later steps matter more: reach the goal and stay there
      cost += d * (1 + t * 0.12);

      for (const o of this.obstacles) {
        const od = Math.hypot(s.x - o.x, s.y - o.y);
        if (od < o.r) cost += (o.r - od) * 180;
        else if (od < o.r + 0.05) cost += (o.r + 0.05 - od) * 20;
      }

      // stay inside the frame, and do not thrash the actuators
      if (s.x < 0.03 || s.x > 0.97) cost += 12;
      if (s.y < 0.03 || s.y > this.aspect - 0.03) cost += 12;
      cost += (seq[t * 2] ** 2 + seq[t * 2 + 1] ** 2) * 0.05;
    }
    cost += Math.hypot(s.vx, s.vy) * 1.5;   // arrive slowly
    return { cost, path };
  }

  /* ── one control step of CEM ────────────────────────────────── */
  plan_() {
    const dim = H * 2;
    let candidates = [];

    for (let iter = 0; iter < ITERS; iter++) {
      candidates = [];
      for (let k = 0; k < K; k++) {
        const seq = new Float32Array(dim);
        for (let i = 0; i < dim; i++) {
          seq[i] = clamp(this.mean[i] + this.std[i] * gauss(), -1, 1);
        }
        const last = iter === ITERS - 1;
        const { cost, path } = this.rollout(seq, last);
        candidates.push({ seq, cost, path });
      }

      candidates.sort((a, b) => a.cost - b.cost);
      const elites = candidates.slice(0, E);

      for (let i = 0; i < dim; i++) {
        let m = 0;
        for (const e of elites) m += e.seq[i];
        m /= E;
        let v = 0;
        for (const e of elites) v += (e.seq[i] - m) ** 2;
        this.mean[i] = m;
        this.std[i] = Math.max(0.1, Math.sqrt(v / E));
      }
    }

    this.samples = candidates;
    this.cost = candidates[0].cost;

    // commit the first action only — this is MPC, not open-loop
    this.state = this.step(this.state, this.mean[0], this.mean[1]);
    this.plan = this.rollout(this.mean, true).path;

    // warm-start the next solve by shifting the belief one step forward
    this.mean.copyWithin(0, 2);
    this.mean[dim - 2] = 0;
    this.mean[dim - 1] = 0;
    for (let i = 0; i < dim; i++) this.std[i] = Math.min(0.85, this.std[i] * 1.35);

    this.history.push({ x: this.state.x, y: this.state.y });
    if (this.history.length > 90) this.history.shift();
  }

  /* ── drawing ────────────────────────────────────────────────── */
  toPx(p) {
    return [p.x * this.px, p.y * this.px];
  }

  draw() {
    const ctx = this.ctx;
    const w = this.px;
    const h = this.aspect * this.px;
    ctx.clearRect(0, 0, w, h);

    // obstacles
    for (const o of this.obstacles) {
      const [x, y] = this.toPx(o);
      ctx.strokeStyle = `rgba(${IVORY}, 0.16)`;
      ctx.setLineDash([3, 5]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, o.r * w, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = `rgba(${IVORY}, 0.028)`;
      ctx.fill();
    }

    // everything it imagined and threw away
    ctx.lineWidth = 1;
    for (let i = this.samples.length - 1; i >= 0; i--) {
      const c = this.samples[i];
      if (!c.path) continue;
      const rank = i / this.samples.length;
      ctx.strokeStyle = `rgba(${AMBER}, ${(0.03 + (1 - rank) * 0.07).toFixed(3)})`;
      ctx.beginPath();
      for (let t = 0; t < c.path.length; t++) {
        const [x, y] = this.toPx(c.path[t]);
        t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // the elites it took seriously
    for (let i = Math.min(E, this.samples.length) - 1; i >= 0; i--) {
      const c = this.samples[i];
      if (!c.path) continue;
      ctx.strokeStyle = `rgba(${AMBER}, ${(0.3 - i * 0.025).toFixed(3)})`;
      ctx.beginPath();
      for (let t = 0; t < c.path.length; t++) {
        const [x, y] = this.toPx(c.path[t]);
        t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // where it has actually been
    if (this.history.length > 1) {
      ctx.strokeStyle = `rgba(${IVORY}, 0.22)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      this.history.forEach((p, i) => {
        const [x, y] = this.toPx(p);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
    }

    // the plan it committed to
    if (this.plan.length > 1) {
      ctx.strokeStyle = `rgba(${CYAN}, 0.85)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      this.plan.forEach((p, i) => {
        const [x, y] = this.toPx(p);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();

      const [ex, ey] = this.toPx(this.plan[this.plan.length - 1]);
      ctx.fillStyle = `rgba(${CYAN}, 0.5)`;
      ctx.beginPath();
      ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // the goal
    const [gx, gy] = this.toPx(this.goal);
    const pulse = 1 + Math.sin(performance.now() / 520) * 0.12;
    ctx.strokeStyle = `rgba(${AMBER}, 0.9)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(gx, gy, 9 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(${AMBER}, 0.95)`;
    ctx.beginPath();
    ctx.arc(gx, gy, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // the agent
    const [ax, ay] = this.toPx(this.state);
    ctx.fillStyle = `rgba(${CYAN}, 0.14)`;
    ctx.beginPath();
    ctx.arc(ax, ay, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgb(${CYAN})`;
    ctx.beginPath();
    ctx.arc(ax, ay, 4.4, 0, Math.PI * 2);
    ctx.fill();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
  }

  // A single solved plan, for visitors who asked for less motion.
  renderStatic() {
    if (!this.px) return;
    this.plan_();
    this.draw();
  }

  _frame(now) {
    if (!this.running) return;
    const dt = now - this.last;
    this.last = now;

    // Until someone drags the goal, move it ourselves so the panel is
    // never a still image on arrival.
    if (!this.touched) {
      this.autoTimer += dt;
      if (this.autoTimer > 4200) {
        this.autoTimer = 0;
        this.goal.x = 0.12 + Math.random() * 0.78;
        this.goal.y = 0.1 + Math.random() * (this.aspect - 0.2);
      }
    }

    // Solve at a fixed 20 Hz and draw every frame: a full CEM solve is
    // ~9 ms, which is too much to spend on every single frame.
    this.solveAcc += dt;
    if (this.solveAcc >= 50) {
      this.solveAcc = 0;
      this.plan_();
    }
    this.draw();
    requestAnimationFrame(this._frame);
  }

  get hud() {
    return `K=${K}  H=${H}  elites=${E}  iters=${ITERS}  cost=${this.cost.toFixed(1)}`;
  }
}
