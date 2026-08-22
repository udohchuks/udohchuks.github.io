// ─────────────────────────────────────────────────────────────────
// Motion primitives.
//
// Rules of the house:
//   1. Nothing pops. Everything settles.
//   2. Motion follows the pointer or the scroll — it is a response,
//      not a performance.
//   3. If the visitor asked for less motion, they get none.
// ─────────────────────────────────────────────────────────────────

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ── reveal on first sight, with a stagger ─────────────────────── */
export function revealOnEnter(selector = '.reveal', stagger = 70) {
  const els = Array.from(document.querySelectorAll(selector));
  if (reduced) {
    els.forEach(el => el.classList.add('seen'));
    return;
  }
  const io = new IntersectionObserver(
    entries => {
      const showing = entries.filter(e => e.isIntersecting);
      showing.forEach((entry, i) => {
        entry.target.style.setProperty('--d', `${Math.min(i * stagger, 420)}ms`);
        entry.target.classList.add('seen');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );
  els.forEach(el => io.observe(el));
}

/* ── text that resolves out of noise ───────────────────────────── */
const GLYPHS = '01¬≡∂λ∆⟨⟩⊗∑◦/\\|<>_·';

function scramble(el, duration = 900) {
  const target = el.dataset.decode || el.textContent;
  const chars = Array.from(target);
  const start = performance.now();
  el.classList.add('scrambling');

  const tick = now => {
    const p = clamp((now - start) / duration, 0, 1);
    // ease-out: early characters lock first, the tail keeps churning
    const settled = Math.floor(chars.length * (1 - Math.pow(1 - p, 2.2)));
    let out = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === ' ') { out += ' '; continue; }
      out += i < settled ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(tick);
    else {
      el.textContent = target;
      el.classList.remove('scrambling');
    }
  };
  requestAnimationFrame(tick);
}

export function decodeOnEnter(selector = '.decode') {
  const els = Array.from(document.querySelectorAll(selector));
  els.forEach(el => {
    if (!el.dataset.decode) el.dataset.decode = el.textContent.trim();
  });
  if (reduced) return;

  const io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        const delay = Number(el.dataset.delay || 0);
        const dur = el.dataset.decode.length > 12 ? 1000 : 780;
        setTimeout(() => scramble(el, dur), delay);
      });
    },
    { threshold: 0.35 }
  );
  els.forEach(el => io.observe(el));
}

/* ── magnetic hover: the element leans toward the cursor ───────── */
export function magnetise(selector = '.magnetic', strength = 0.24) {
  if (reduced || window.matchMedia('(hover: none)').matches) return;
  document.querySelectorAll(selector).forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * strength;
      const dy = (e.clientY - (r.top + r.height / 2)) * strength * 0.8;
      el.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });
}

/* ── one scroll listener, many consumers ───────────────────────── */
export function onScroll(fn) {
  let queued = false;
  const run = () => {
    queued = false;
    fn(window.scrollY, window.innerHeight);
  };
  window.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(run);
    },
    { passive: true }
  );
  window.addEventListener('resize', run, { passive: true });
  run();
}

export function docProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
}

/* ── which section am I in ─────────────────────────────────────── */
export function spyNav(links) {
  const map = new Map();
  links.forEach(a => {
    const id = a.getAttribute('href').slice(1);
    const sec = document.getElementById(id);
    if (sec) map.set(sec, a);
  });
  const io = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        const a = map.get(entry.target);
        if (!a) return;
        if (entry.isIntersecting) {
          links.forEach(l => l.classList.remove('current'));
          a.classList.add('current');
        }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  map.forEach((_, sec) => io.observe(sec));
}

export { clamp };
