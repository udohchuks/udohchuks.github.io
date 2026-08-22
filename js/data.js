// ─────────────────────────────────────────────────────────────────
// Content. Everything on the page that is not chrome lives here.
// ─────────────────────────────────────────────────────────────────

const GH = repo => `https://github.com/udohchuks/${repo}`;

export const CLUSTERS = [
  { id: 'swe', label: 'Software', color: '#ff9f45' },
  { id: 'control', label: 'Robotics & Control', color: '#4fd8ff' },
  { id: 'wm', label: 'World Models', color: '#c39bff' },
  { id: 'arch', label: 'Architectures', color: '#5fe3a1' },
  { id: 'sci', label: 'AI for Science', color: '#ff7a8a' }
];

export const PROJECTS = [
  /* ── shipped software ─────────────────────────────────────── */
  {
    title: 'DeepDive',
    badge: 'Platform · TypeScript',
    cluster: 'swe',
    desc:
      'A local-only platform for designing and building software through test-verified learning paths. Strict ESM monorepo, Vitest throughout, architectural invariants written down before the code.',
    tags: ['TypeScript', 'Monorepo', 'Vitest', 'Local-First'],
    url: GH('DeepDive')
  },
  {
    title: 'Vendorlize — Phasion Sense',
    badge: 'Product · Full-Stack',
    cluster: 'swe',
    desc:
      'A virtual try-on studio and digital catalogue for local merchants: customers scan their silhouette, simulate a fit, and order direct. Runs end to end with no API keys or external services.',
    tags: ['TypeScript', 'Node', 'Product'],
    url: GH('vendorlize')
  },
  {
    title: 'Local AI Workshop',
    badge: 'Teaching · Web',
    cluster: 'swe',
    desc:
      'The site and materials I built for a workshop on building, fine-tuning and running small language models entirely on your own machine.',
    tags: ['TypeScript', 'Workshop', 'Docs'],
    url: GH('Local-AI-workshop')
  },

  /* ── robotics & control ───────────────────────────────────── */
  {
    title: 'Path Planning & Navigation',
    badge: 'Robotics',
    cluster: 'control',
    desc:
      'Planning and navigation work from the mechatronics side of my degree — how an agent chooses where to go next, and what it costs when the plan is wrong.',
    tags: ['Planning', 'Navigation', 'Mechatronics'],
    url: GH('pathPlanningNavigation')
  },
  {
    title: 'PlaNet — Deep Planning Network',
    badge: 'From the Paper',
    cluster: 'control',
    desc:
      'An agent that learns latent dynamics from pixels and then plans entirely in imagination with the Cross-Entropy Method — continuous control without ever running the real system forward. Hafner et al., rebuilt from the paper.',
    tags: ['RSSM', 'CEM Planning', 'Continuous Control'],
    url: GH('Planet_world_model_paper')
  },
  {
    title: 'Dreamer V1',
    badge: 'From the Paper',
    cluster: 'control',
    desc:
      'Learning behaviours by backpropagating value gradients through an imagined trajectory — the successor to PlaNet, taken apart the same way. A controller that learned its own physics.',
    tags: ['Actor-Critic', 'Imagination', 'PyTorch'],
    url: GH('Dreamer-V1---World-Model')
  },

  /* ── world models ─────────────────────────────────────────── */
  {
    title: 'World Models — Ha & Schmidhuber',
    badge: 'From the Paper',
    cluster: 'wm',
    desc:
      'The 2018 paper from first principles: a VAE for vision, an MDN-RNN for time, a CMA-ES controller small enough to read in one sitting.',
    tags: ['VAE', 'MDN-RNN', 'CMA-ES'],
    url: GH('world_model')
  },
  {
    title: 'LM-JEPA for Symbolic Regression',
    badge: 'Representation Learning',
    cluster: 'wm',
    desc:
      'JEPA applied to symbolic regression — tabular data encoded at IEEE-754 bit level, decoded into RPN formulas, constrained by unit dimensionality. Written as my Google Summer of Code proposal to ML4SCI.',
    tags: ['JEPA', 'Self-Supervised', 'PyTorch'],
    url: GH('GSOC-LM-JEPA_for_Symbolic_Regression')
  },
  {
    title: 'Summer Research Notes',
    badge: 'Reading',
    cluster: 'wm',
    desc:
      'A documented reading programme on world models and continual learning — the papers behind everything else on this page, with notes on what actually held up.',
    tags: ['World Models', 'Continual Learning', 'Notes'],
    url: GH('Summer-Research')
  },

  /* ── architectures ────────────────────────────────────────── */
  {
    title: 'Modern ViT, From Scratch',
    badge: 'From the Paper',
    cluster: 'arch',
    desc:
      'The Vision Transformer rebuilt and modernised — 2D rotary embeddings, RMSNorm, SwiGLU feed-forward, scaled dot-product attention.',
    tags: ['Transformers', 'RoPE 2D', 'SDPA'],
    url: GH('Modern_VIT_implentation')
  },
  {
    title: 'Gemma 3 270M, From Scratch',
    badge: 'From the Paper',
    cluster: 'arch',
    desc:
      'A faithful re-implementation in PyTorch: grouped-query attention, rotary embeddings, RMSNorm, SwiGLU, tokenizer wired end to end.',
    tags: ['GQA', 'RoPE', 'Architecture'],
    url: GH('LLM_FROM_SCRATCH_Gemma_3_270')
  },
  {
    title: 'Essay Reviewer — Local LM',
    badge: 'Fine-Tuning · Deployment',
    cluster: 'arch',
    desc:
      'A pipeline end to end: LoRA fine-tune of LFM2.5-230M, weight merge, GGUF conversion, llama.cpp inference on a plain CPU. Small models, shipped to real hardware.',
    tags: ['LoRA', 'GGUF', 'llama.cpp'],
    url: GH('essay_reviewer_locall_LM')
  },

  /* ── AI for science ───────────────────────────────────────── */
  {
    title: 'iGEM 2026 — Software & Modeling',
    badge: 'Synthetic Biology',
    cluster: 'sci',
    desc:
      'The modeling and tooling layer for our iGEM team: computational biology pipelines and web tools that shorten the design–build–test cycle.',
    tags: ['Computational Biology', 'Python', 'Pipelines'],
    url: GH('Igem2026SoftwareAndModeling')
  },
  {
    title: 'E. coli Virtual Cell',
    badge: 'Systems Biology',
    cluster: 'sci',
    desc:
      'A cell modelled in silico — genetic circuits and metabolism you can interrogate before anyone touches the wet lab.',
    tags: ['Simulation', 'Metabolism', 'Virtual Cell'],
    url: GH('Ecoli-VirtualCell')
  },
  {
    title: 'Coastal Erosion PINN',
    badge: 'AI for Climate',
    cluster: 'sci',
    desc:
      'Satellite, oceanographic and bathymetric data fused per transect, then handed to a physics-informed network that forecasts how a coastline retreats.',
    tags: ['PINN', 'Geospatial', 'Forecasting'],
    url: GH('coastal_pinn_research')
  }
];

export const MILESTONES = [
  {
    year: '2023',
    title: 'Learn the machine first',
    body:
      'ALX. C, the shell, data structures, sorting, a hand-written printf, a simple shell of my own. I learned the machine before the abstractions — which is why nothing stacked on top of it feels like magic now.'
  },
  {
    year: '2024',
    title: 'Ship real software',
    body:
      'Higher-level programming, system engineering, devops. Full-stack work until I could take an idea to something deployed in the same week, and until tests and types stopped being someone else’s job.'
  },
  {
    year: '2025',
    title: 'Open the models up',
    body:
      'LLMs from scratch. Google’s AI Agents intensive. Products shipped in TypeScript alongside it. The question changed from “can I build this?” to “what is this thing actually doing?”'
  },
  {
    year: 'Early 2026',
    title: 'Learn them by building them',
    body:
      'Gemma 3 270M. The Vision Transformer, modernised. World Models. PlaNet. Dreamer. Months of taking architectures apart until a latent dynamics model stopped being a diagram and started reading like a machine.'
  },
  {
    year: 'Now — 2026',
    title: 'Put it in a body',
    body:
      'Mechatronics is the other half of the degree, and it is where this is going: planning and navigation, controllers that learn their own physics, JEPA representations that could ground them. Alongside it — iGEM tooling, a virtual E. coli, a physics-informed coastal forecast, and DeepDive in production.'
  }
];

export const LANG_COLORS = {
  Python: '#3572A5',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  'Jupyter Notebook': '#DA5B0B',
  C: '#8d8d8d',
  'C++': '#f34b7d',
  Shell: '#89e051',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Rust: '#dea584',
  Go: '#00ADD8'
};
