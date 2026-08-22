// ─────────────────────────────────────────────────────────────────
// udoh.lab — entry point
// ─────────────────────────────────────────────────────────────────

import { CLUSTERS, PROJECTS, MILESTONES, LANG_COLORS } from './data.js';
import { Field } from './field.js';
import { Planner } from './planner.js';
import { Plate } from './plate.js';
import { openProject, initPalette } from './overlay.js';
import {
  reduced,
  revealOnEnter,
  decodeOnEnter,
  magnetise,
  onScroll,
  docProgress,
  spyNav,
  clamp
} from './motion.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

const esc = str =>
  String(str).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );

/* ═══ theme ═══════════════════════════════════════════════════ */
const root = document.documentElement;
const themeBtn = $('#theme-toggle');
const themeLabel = themeBtn.querySelector('.theme-label');

function applyTheme(name) {
  root.dataset.theme = name;
  themeLabel.textContent = name;
  themeBtn.setAttribute(
    'aria-label',
    name === 'ink' ? 'Switch to paper mode' : 'Switch to ink mode'
  );
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = name === 'ink' ? '#08090B' : '#F0EBE1';
}

applyTheme(localStorage.getItem('udoh-theme') || 'ink');

themeBtn.addEventListener('click', () => {
  const next = root.dataset.theme === 'ink' ? 'paper' : 'ink';
  applyTheme(next);
  localStorage.setItem('udoh-theme', next);
});

/* ═══ work grid ═══════════════════════════════════════════════ */
const grid = $('#work-grid');
const colorOf = id => (CLUSTERS.find(c => c.id === id) || {}).color || '#ff9f45';

grid.innerHTML = PROJECTS.map((p, i) => {
  const c = colorOf(p.cluster);
  return `
    <button class="card" type="button" data-i="${i}"
            data-cluster="${p.cluster}" style="--c:${c}">
      <span class="card-top">
        <span class="card-badge">${esc(p.badge)}</span>
        <span class="card-no">${String(i + 1).padStart(2, '0')}</span>
      </span>
      <h3 class="card-title">${esc(p.title)}</h3>
      <p class="card-desc">${esc(p.desc)}</p>
      <ul class="card-tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <span class="card-open">Read more <span>&rarr;</span></span>
    </button>`;
}).join('');

const cards = $$('.card');

grid.addEventListener('click', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  openProject(PROJECTS[Number(card.dataset.i)], card);
});

// pointer-tracked glow: the card lights where you are looking
if (!reduced) {
  cards.forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

/* ═══ filters, with a FLIP transition ═════════════════════════ */
const filters = $('#filters');
const filterDefs = [{ id: null, label: 'All', color: null }].concat(CLUSTERS);

filters.innerHTML = filterDefs
  .map(
    (f, i) => `
    <button class="chip${i === 0 ? ' active' : ''}" type="button"
            data-cluster="${f.id || ''}"
            ${f.color ? `style="--dotc:${f.color}"` : ''}>
      ${f.color ? '<i></i>' : ''}${esc(f.label)}
    </button>`
  )
  .join('');

function applyFilter(cluster) {
  const first = new Map();
  cards.forEach(c => first.set(c, c.getBoundingClientRect()));

  cards.forEach(c => {
    const show = !cluster || c.dataset.cluster === cluster;
    c.classList.toggle('hidden', !show);
    c.style.display = show ? '' : 'none';
  });

  if (reduced || !cards[0] || !cards[0].animate) return;

  cards.forEach(c => {
    if (c.classList.contains('hidden')) return;
    const a = first.get(c);
    const b = c.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (!dx && !dy) return;
    c.animate(
      [
        { transform: `translate(${dx}px, ${dy}px)` },
        { transform: 'translate(0, 0)' }
      ],
      { duration: 620, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
    );
  });
}

filters.addEventListener('click', e => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  filters.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  applyFilter(btn.dataset.cluster || null);
});

/* ═══ trajectory ══════════════════════════════════════════════ */
const milestonesEl = $('#milestones');
milestonesEl.innerHTML = MILESTONES.map(
  m => `
  <li class="milestone">
    <span class="milestone-year mono">${esc(m.year)}</span>
    <h3 class="milestone-title">${esc(m.title)}</h3>
    <p class="milestone-body">${esc(m.body)}</p>
  </li>`
).join('');

const milestoneEls = $$('.milestone');
const railFill = $('#rail-fill');
const timeline = $('#timeline');

/* ═══ ambient field ═══════════════════════════════════════════ */
const field = new Field($('#field'));
field.resize();

// Large type displaces the flow, so the field streams around the headings.
field.setObstacles(
  document.querySelectorAll('.hero-name, .section-title, .contact-head')
);
if (reduced) field.renderStatic();
else field.start();

window.addEventListener('load', () => {
  field.resize();
  planner.resize();
  plate.resize();
  if (reduced) {
    field.renderStatic();
    planner.renderStatic();
    plate.draw();
  }
});

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    field.resize();
    planner.resize();
    plate.resize();
    if (reduced) {
      field.renderStatic();
      planner.renderStatic();
      plate.draw();
    }
  }, 180);
});

/* ═══ the planner, and the plate ══════════════════════════════ */
const plannerCanvas = $('#planner');
const planner = new Planner(plannerCanvas);
planner.resize();
if (reduced) {
  planner.stop();
  planner.renderStatic();
}

const hud = $('#demo-hud');
const stage = plannerCanvas.closest('.demo-stage');
plannerCanvas.addEventListener('pointerdown', () => stage.classList.add('touched'));
setInterval(() => {
  if (planner.visible) hud.textContent = planner.hud;
}, 400);

const plate = new Plate($('#plate'));
plate.resize();
if (reduced) {
  plate.stop();
  plate.draw();
}

initPalette();

/* ═══ scroll-linked chrome ════════════════════════════════════ */
const masthead = $('#masthead');
const scrollFill = $('#scroll-fill');

let lastScrollY = window.scrollY;

onScroll((y, vh) => {
  const p = docProgress();
  const velocity = y - lastScrollY;
  lastScrollY = y;

  scrollFill.style.transform = `scaleX(${p})`;
  field.setScroll(p, velocity);
  field.refreshObstacles();
  masthead.classList.toggle('docked', y > 24);
  document.body.classList.toggle('scrolled', y > 24);

  // the rail fills as the timeline passes the reading line
  const r = timeline.getBoundingClientRect();
  const line = vh * 0.62;
  const filled = clamp((line - r.top) / r.height, 0, 1);
  railFill.style.transform = `scaleY(${filled})`;

  milestoneEls.forEach(el => {
    const top = el.getBoundingClientRect().top;
    el.classList.toggle('lit', top < line);
  });
});

/* ═══ live signal from GitHub ═════════════════════════════════ */
const EXCLUDED = new Set(['udohchuks.github.io']);
const logEl = $('#activity-log');

const shortDate = iso =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function row(repo) {
  const lang = repo.language
    ? `<span class="log-lang"><span class="lang-dot" style="background:${
        LANG_COLORS[repo.language] || '#a29a8f'
      }"></span>${esc(repo.language)}</span>`
    : '<span></span>';
  const desc = repo.description
    ? `<span class="log-desc">${esc(repo.description)}</span>`
    : '';
  return `
    <a class="log-row reveal" href="${esc(repo.html_url)}" target="_blank" rel="noopener">
      <span class="log-date mono">${shortDate(repo.pushed_at)}</span>
      <span>
        <span class="log-name">${esc(repo.name)}</span>
        ${desc}
      </span>
      ${lang}
    </a>`;
}

async function loadSignal() {
  try {
    const res = await fetch(
      'https://api.github.com/users/udohchuks/repos?sort=pushed&per_page=30'
    );
    if (!res.ok) throw new Error(res.status);
    const repos = await res.json();
    const items = repos.filter(r => !r.fork && !EXCLUDED.has(r.name)).slice(0, 6);
    if (!items.length) throw new Error('empty');
    logEl.innerHTML = items.map(row).join('');
    revealOnEnter('#activity-log .reveal', 60);
  } catch (err) {
    logEl.innerHTML = `
      <p class="log-status mono">
        The live feed is quiet right now. Everything is catalogued at
        <a href="https://github.com/udohchuks?tab=repositories" target="_blank" rel="noopener">github.com/udohchuks ↗</a>
      </p>`;
  }
}

loadSignal();

/* ═══ wire the motion ═════════════════════════════════════════ */
$$('.hero-name .decode').forEach((el, i) => (el.dataset.delay = String(i * 220)));

revealOnEnter('.reveal', 70);
revealOnEnter('.card', 55);
decodeOnEnter('.decode');
magnetise('.btn', 0.22);
magnetise('.channel', 0.05);
spyNav($$('.nav a'));

$('#year').textContent = new Date().getFullYear();
