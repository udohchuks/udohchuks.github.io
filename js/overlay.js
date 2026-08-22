// ─────────────────────────────────────────────────────────────────
// Two surfaces that sit above the page.
//
//   · the project reader — a card expands into it, rather than
//     throwing the visitor out to GitHub on the first click
//   · the command palette — ⌘K for people who prefer a keyboard
//
// Both animate from where they came from, and both give focus back
// to whatever opened them.
// ─────────────────────────────────────────────────────────────────

import { CLUSTERS, PROJECTS } from './data.js';
import { reduced } from './motion.js';

const SPRING = 'cubic-bezier(0.16, 1, 0.3, 1)';

const esc = str =>
  String(str).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );

const layer = document.createElement('div');
layer.id = 'layer';
layer.hidden = true;
document.body.appendChild(layer);

let lastFocus = null;
let closer = null;

function lockScroll(on) {
  document.body.style.overflow = on ? 'hidden' : '';
}

function dismiss() {
  if (closer) closer();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') dismiss();
});

/* ═══ the project reader ══════════════════════════════════════ */

export function openProject(pr, fromEl) {
  const cluster = CLUSTERS.find(c => c.id === pr.cluster) || {};
  const no = String(PROJECTS.indexOf(pr) + 1).padStart(2, '0');

  layer.hidden = false;
  layer.innerHTML = `
    <div class="layer-scrim" data-close></div>
    <article class="reader" role="dialog" aria-modal="true"
             aria-label="${esc(pr.title)}" style="--c:${cluster.color || '#ff9f45'}">
      <button class="reader-close" data-close aria-label="Close">
        <span aria-hidden="true">×</span>
      </button>
      <p class="reader-eyebrow mono">${esc(cluster.label || '')} — ${no}</p>
      <h2 class="reader-title">${esc(pr.title)}</h2>
      <p class="reader-badge mono">${esc(pr.badge)}</p>
      <p class="reader-desc">${esc(pr.desc)}</p>
      ${pr.detail ? `<p class="reader-detail">${esc(pr.detail)}</p>` : ''}
      <ul class="reader-tags">${pr.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <a class="reader-link" href="${esc(pr.url)}" target="_blank" rel="noopener">
        Read the code on GitHub <span aria-hidden="true">↗</span>
      </a>
    </article>`;

  lockScroll(true);
  lastFocus = fromEl || document.activeElement;

  const scrim = layer.querySelector('.layer-scrim');
  const panel = layer.querySelector('.reader');

  if (!reduced && fromEl && panel.animate) {
    // FLIP: start from the card the visitor actually clicked
    const a = fromEl.getBoundingClientRect();
    const b = panel.getBoundingClientRect();
    const sx = Math.max(a.width / b.width, 0.1);
    const sy = Math.max(a.height / b.height, 0.1);
    const dx = a.left + a.width / 2 - (b.left + b.width / 2);
    const dy = a.top + a.height / 2 - (b.top + b.height / 2);

    panel.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, opacity: 0.4 },
        { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 }
      ],
      { duration: 620, easing: SPRING }
    );
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: SPRING });
    panel.querySelectorAll(':scope > *').forEach((el, i) =>
      el.animate(
        [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
        { duration: 620, delay: 90 + i * 45, easing: SPRING, fill: 'backwards' }
      )
    );
  }

  layer.querySelectorAll('[data-close]').forEach(el =>
    el.addEventListener('click', () => close())
  );
  panel.querySelector('.reader-close').focus();

  function close() {
    let closed = false;
    const done = () => {
      if (closed) return;
      closed = true;
      layer.hidden = true;
      layer.innerHTML = '';
      lockScroll(false);
      closer = null;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    if (reduced || !panel.animate) return done();
    scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: SPRING });
    const anim = panel.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(16px) scale(0.97)', opacity: 0 }
      ],
      { duration: 260, easing: SPRING }
    );
    // A throttled or background tab may never fire onfinish. The overlay
    // must close either way, so the timer is the guarantee and the
    // animation callback is only an optimisation.
    anim.onfinish = done;
    setTimeout(done, 320);
  }

  closer = close;
}

/* ═══ the command palette ═════════════════════════════════════ */

const SECTIONS = [
  { label: 'Approach', hint: 'How I work', href: '#approach' },
  { label: 'Position', hint: 'What I think', href: '#position' },
  { label: 'Work', hint: 'Projects', href: '#work' },
  { label: 'Imagination', hint: 'The planner demo', href: '#imagination' },
  { label: 'Trajectory', hint: '2023 to now', href: '#trajectory' },
  { label: 'Signal', hint: 'Recent pushes', href: '#signal' },
  { label: 'Contact', hint: 'Email, GitHub, LinkedIn', href: '#contact' }
];

export function initPalette() {
  let items = [];
  let active = 0;

  const build = () =>
    SECTIONS.map(s => ({ kind: 'Go to', label: s.label, hint: s.hint, href: s.href })).concat(
      PROJECTS.map(p => ({ kind: 'Open', label: p.title, hint: p.badge, project: p }))
    );

  function open() {
    if (!layer.hidden) return;
    layer.hidden = false;
    layer.innerHTML = `
      <div class="layer-scrim" data-close></div>
      <div class="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <input id="palette-input" type="text" autocomplete="off" spellcheck="false"
               placeholder="Jump to a section, or open a project…" aria-label="Search" />
        <ul id="palette-list" role="listbox"></ul>
        <p class="palette-foot mono">↑↓ move · ↵ open · esc close</p>
      </div>`;
    lockScroll(true);
    lastFocus = document.activeElement;

    const input = layer.querySelector('#palette-input');
    const list = layer.querySelector('#palette-list');
    const panel = layer.querySelector('.palette');

    if (!reduced && panel.animate) {
      panel.animate(
        [{ opacity: 0, transform: 'translateY(-14px) scale(0.98)' },
         { opacity: 1, transform: 'none' }],
        { duration: 420, easing: SPRING }
      );
      layer.querySelector('.layer-scrim')
        .animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: SPRING });
    }

    function render(q) {
      const needle = q.trim().toLowerCase();
      items = build().filter(
        i => !needle ||
          i.label.toLowerCase().includes(needle) ||
          i.hint.toLowerCase().includes(needle)
      );
      active = 0;
      list.innerHTML = items.length
        ? items
            .map(
              (i, n) => `
          <li role="option" aria-selected="${n === 0}" class="${n === 0 ? 'on' : ''}" data-n="${n}">
            <span class="mono palette-kind">${esc(i.kind)}</span>
            <span class="palette-label">${esc(i.label)}</span>
            <span class="palette-hint">${esc(i.hint)}</span>
          </li>`
            )
            .join('')
        : '<li class="palette-empty">Nothing matches that.</li>';
    }

    function mark() {
      list.querySelectorAll('li[data-n]').forEach(li => {
        const on = Number(li.dataset.n) === active;
        li.classList.toggle('on', on);
        li.setAttribute('aria-selected', String(on));
        if (on) li.scrollIntoView({ block: 'nearest' });
      });
    }

    function choose() {
      const item = items[active];
      if (!item) return;
      close();
      if (item.href) {
        const target = document.querySelector(item.href);
        if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      } else if (item.project) {
        setTimeout(() => openProject(item.project, null), 220);
      }
    }

    render('');
    input.addEventListener('input', () => render(input.value));
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        active = Math.min(active + 1, items.length - 1);
        mark();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        active = Math.max(active - 1, 0);
        mark();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        choose();
      }
    });
    list.addEventListener('click', e => {
      const li = e.target.closest('li[data-n]');
      if (!li) return;
      active = Number(li.dataset.n);
      choose();
    });
    layer.querySelector('[data-close]').addEventListener('click', () => close());
    input.focus();

    function close() {
      layer.hidden = true;
      layer.innerHTML = '';
      lockScroll(false);
      closer = null;
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    closer = close;
  }

  document.addEventListener('keydown', e => {
    const typing = /^(input|textarea)$/i.test(e.target.tagName);
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      open();
    } else if (e.key === '?' && !typing) {
      e.preventDefault();
      open();
    }
  });

  document.querySelectorAll('[data-palette]').forEach(el =>
    el.addEventListener('click', open)
  );
}
