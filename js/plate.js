// ─────────────────────────────────────────────────────────────────
// The plate.
//
// There is no photograph of me on this site yet, so this stands in
// its place: the same field that runs behind the page, but seeded
// deterministically from my name. Same seed, same picture, every
// time — it is a portrait in the sense that it is only mine.
//
// To replace it with an actual photograph later, swap the <canvas>
// in the markup for an <img> and delete this module.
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
    this.seed();
  }

  seed() {
    const rand = mulberry32(seedFrom(NAME)());
    const n = 190;
    this.streams = [];
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * 0.48;
      const r = rand();
      this.streams.push({
        x: 0.5 + Math.cos(a) * rr,
        y: 0.5 + Math.sin(a) * rr,
        len: 18 + rand() * 46,
        alpha: 0.1 + rand() * 0.42,
        colour: r < 0.14 ? '236, 230, 220' : r < 0.46 ? '79, 216, 255' : '255, 159, 69',
        width: rand() < 0.14 ? 1.3 : 0.7,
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
    ctx.restore();

    ctx.strokeStyle = 'rgba(236, 230, 220, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();
  }

  start() {
    if (this.running) return;
    this.running = true;
    requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
  }

  _frame() {
    if (!this.running) return;
    this.t += 0.0016;      // it breathes; it does not perform
    this.draw();
    requestAnimationFrame(this._frame);
  }
}
