// ─────────────────────────────────────────────────────────────────
// The plate.
//
// The field, drawn over the portrait and blended with `screen`, so
// the streamlines light the photograph instead of covering it.
// Seeded deterministically from my name: same seed, same picture,
// every time.
// ─────────────────────────────────────────────────────────────────

const NAME = 'Chukwuemeka Samuel Udoh';

// xmur3 + mulberry32: a small, seedable PRNG so the plate is stable.
function seedFrom(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const K1 = 1.1, K2 = 0.9, K3 = 0.55, K4 = 0.4, K5 = 0.7;

function curl(x, y, t, out) {
  const p1 = K1 * x + t * 0.35;
  const p2 = K2 * y - t * 0.28;
  const p3 = K3 * (x + y) + t * 0.5;
  const p4 = K4 * x - K5 * y + t * 0.19;
  const s1 = Math.sin(p1), c1 = Math.cos(p1);
  const s2 = Math.sin(p2), c2 = Math.cos(p2);
  const c3 = Math.cos(p3);
  const s4 = Math.sin(p4);
  out.x = -K2 * s1 * s2 + 0.55 * K3 * c3 + 0.42 * K5 * s4;
  out.y = -(K1 * c1 * c2 + 0.55 * K3 * c3 - 0.42 * K4 * s4);
}

export class Plate {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.t = 0;
    this.clock = 0;
    this.last = 0;
    this.running = false;
    this.visible = false;
    this._frame = this._frame.bind(this);

    const io = new IntersectionObserver(
      entries => {
        this.visible = entries[0].isIntersecting;
        if (this.visible) this.start();
        else this.stop();
      },
      { threshold: 0.1 }
    );
    io.observe(canvas);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (r.width < 10) return;
    this.size = r.width;
    this.canvas.width = Math.floor(r.width * this.dpr);
    this.canvas.height = Math.floor(r.width * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // The overlay is lifted off his face: a soft hole punched through the
    // streamlines so the flow reads at the edges and the portrait reads
    // where it matters.
    const S = this.size;
    const g = this.ctx.createRadialGradient(
      S * 0.5, S * 0.37, 0, S * 0.5, S * 0.37, S * 0.44);
    g.addColorStop(0, 'rgba(0, 0, 0, 0.94)');
    g.addColorStop(0.45, 'rgba(0, 0, 0, 0.72)');
    g.addColorStop(0.78, 'rgba(0, 0, 0, 0.22)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    this.faceMask = g;

    this.seed();
  }

  seed() {
    const rand = mulberry32(seedFrom(NAME)());
    const n = 320;
    this.streams = [];
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * 0.5;
      const r = rand();
      this.streams.push({
        x: 0.5 + Math.cos(a) * rr,
        y: 0.5 + Math.sin(a) * rr,
        len: 22 + rand() * 54,
        alpha: 0.1 + rand() * 0.32,
        colour: r < 0.14 ? '236, 230, 220' : r < 0.46 ? '79, 216, 255' : '255, 159, 69',
        width: rand() < 0.16 ? 1.5 : 0.85,
        dash: [0.06 + rand() * 0.085, 0.1 + rand() * 0.12],
        speed: 0.045 + rand() * 0.05,
        phase: rand() * 6.28
      });
    }
  }

  draw() {
    if (!this.size) return;
    const ctx = this.ctx;
    const S = this.size;
    const v = { x: 0, y: 0 };

    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    ctx.clip();

    for (const s of this.streams) {
      let x = s.x;
      let y = s.y;
      ctx.strokeStyle = `rgba(${s.colour}, ${s.alpha.toFixed(3)})`;
      ctx.lineWidth = s.width;
      ctx.setLineDash([s.dash[0] * S, s.dash[1] * S]);
      ctx.lineDashOffset = -(this.clock * s.speed + s.phase * 0.05) * S;
      ctx.beginPath();
      ctx.moveTo(x * S, y * S);
      for (let k = 0; k < s.len; k++) {
        curl(x * 6.2, y * 6.2, this.t + s.phase, v);
        const m = Math.hypot(v.x, v.y) || 1;
        x += (v.x / m) * 0.0085;
        y += (v.y / m) * 0.0085;
        ctx.lineTo(x * S, y * S);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    if (this.faceMask) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = this.faceMask;
      ctx.fillRect(0, 0, S, S);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(236, 230, 220, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
  }

  _frame(now) {
    if (!this.running) return;
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0.016;
    this.last = now;
    this.clock += dt;       // drives the travelling dashes
    this.t += dt * 0.11;    // and the field itself keeps evolving underneath
    this.draw();
    requestAnimationFrame(this._frame);
  }
}
