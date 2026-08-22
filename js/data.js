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
    detail:
      'The repo leads with three documents before any code — a requirements file '+
      'of non-negotiable principles, an architecture file of invariants, and a '+
      'build sequence. Strict ESM TypeScript across a Vitest-covered monorepo. '+
      'The premise is that a learning path only counts if a test can verify you '+
      'walked it.',
    url: GH('DeepDive')
  },
  {
    title: 'Vendorlize — Phasion Sense',
    badge: 'Product · Full-Stack',
    cluster: 'swe',
    desc:
      'A virtual try-on studio and digital catalogue for local merchants: customers scan their silhouette, simulate a fit, and order direct. Runs end to end with no API keys or external services.',
    tags: ['TypeScript', 'Node', 'Product'],
    detail:
      'A merchant-facing catalogue with a silhouette scan and a try-on simulation '+
      'in front of it, so a customer can see a fit and order it directly. It runs '+
      'end to end on a clean machine with no API keys and no external '+
      'configuration — a deliberate constraint, because a demo nobody can run is '+
      'not a demo.',
    url: GH('vendorlize')
  },
  {
    title: 'Local AI Workshop',
    badge: 'Teaching · Web',
    cluster: 'swe',
    desc:
      'The site and materials I built for a workshop on building, fine-tuning and running small language models entirely on your own machine.',
    tags: ['TypeScript', 'Workshop', 'Docs'],
    detail:
      'Written for people who assume running a language model requires a '+
      'datacentre. The material walks from a base model to a fine-tune to '+
      'inference on the laptop in front of them.',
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
    detail:
      'PlaNet learns a recurrent state space model from pixels — a deterministic '+
      'path for memory and a stochastic one for uncertainty — then plans in that '+
      'latent space with the Cross-Entropy Method, re-solving at every step and '+
      'executing only the first action. No policy network, no value function: the '+
      'planner is the controller. This is the paper behind the demo further down '+
      'this page.',
    url: GH('Planet_world_model_paper')
  },
  {
    title: 'Dreamer V1',
    badge: 'From the Paper',
    cluster: 'control',
    desc:
      'Learning behaviours by backpropagating value gradients through an imagined trajectory — the successor to PlaNet, taken apart the same way. A controller that learned its own physics.',
    tags: ['Actor-Critic', 'Imagination', 'PyTorch'],
    detail:
      'Where PlaNet searches for actions at every step, Dreamer learns a policy '+
      'by backpropagating analytic gradients of a learned value through '+
      'trajectories imagined inside the model. It is the moment planning stops '+
      'being a search and becomes something the network has internalised.',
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
    detail:
      'Three parts, deliberately small: a VAE that compresses each frame into a '+
      'latent vector, an MDN-RNN that predicts the next latent, and a controller '+
      'so tiny it can be evolved with CMA-ES rather than trained by gradients. '+
      'The famous result is that the controller can be trained entirely inside '+
      'the model — the agent learns to drive in its own dream.',
    url: GH('world_model')
  },
  {
    title: 'LM-JEPA for Symbolic Regression',
    badge: 'Representation Learning',
    cluster: 'wm',
    desc:
      'JEPA applied to symbolic regression — tabular data encoded at IEEE-754 bit level, decoded into RPN formulas, constrained by unit dimensionality. Written as my Google Summer of Code proposal to ML4SCI.',
    tags: ['JEPA', 'Self-Supervised', 'PyTorch'],
    detail:
      'Symbolic regression asks for the equation behind the data, not just a fit. '+
      'The idea here is to treat it as a representation problem: encode the '+
      'numbers at IEEE-754 bit level, predict in embedding space the way JEPA '+
      'does rather than reconstructing tokens, and decode into reverse Polish '+
      'notation with unit dimensionality as a hard constraint on what counts as a '+
      'valid formula.',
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
    detail:
      'The 2020 architecture with six years of hindsight applied: 2D rotary '+
      'position embeddings instead of learned ones, RMSNorm instead of LayerNorm, '+
      'a SwiGLU feed-forward block, and scaled dot-product attention. Rebuilding '+
      'it this way makes it obvious which parts of a transformer are load-bearing '+
      'and which are historical accident.',
    url: GH('Modern_VIT_implentation')
  },
  {
    title: 'Gemma 3 270M, From Scratch',
    badge: 'From the Paper',
    cluster: 'arch',
    desc:
      'A faithful re-implementation in PyTorch: grouped-query attention, rotary embeddings, RMSNorm, SwiGLU, tokenizer wired end to end.',
    tags: ['GQA', 'RoPE', 'Architecture'],
    detail:
      'Small enough to hold in your head, complete enough to be real: '+
      'grouped-query attention, rotary embeddings, RMSNorm, SwiGLU, and the '+
      'tokenizer wired in. A 270M model is the right size to learn an '+
      'architecture on, because nothing is hidden behind scale.',
    url: GH('LLM_FROM_SCRATCH_Gemma_3_270')
  },
  {
    title: 'Essay Reviewer — Local LM',
    badge: 'Fine-Tuning · Deployment',
    cluster: 'arch',
    desc:
      'A pipeline end to end: LoRA fine-tune of LFM2.5-230M, weight merge, GGUF conversion, llama.cpp inference on a plain CPU. Small models, shipped to real hardware.',
    tags: ['LoRA', 'GGUF', 'llama.cpp'],
    detail:
      'The whole path from a base model to something a person can actually use: '+
      'LoRA fine-tune, merge the adapter back into the weights, convert to GGUF, '+
      'run it under llama.cpp on a CPU. Most of the difficulty in small-model '+
      'work lives in those last three steps, not the training.',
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
    detail:
      'The software half of a wet-lab competition. Modelling and tooling that let '+
      'the team reject a design before anyone spends a week building it.',
    url: GH('Igem2026SoftwareAndModeling')
  },
  {
    title: 'E. coli Virtual Cell',
    badge: 'Systems Biology',
    cluster: 'sci',
    desc:
      'A cell modelled in silico — genetic circuits and metabolism you can interrogate before anyone touches the wet lab.',
    tags: ['Simulation', 'Metabolism', 'Virtual Cell'],
    detail:
      'A whole-cell model is the ambitious end of computational biology: simulate '+
      'the genetic circuits and metabolism accurately enough that an experiment '+
      'can be run in software before it is run on a bench.',
    url: GH('Ecoli-VirtualCell')
  },
  {
    title: 'Coastal Erosion PINN',
    badge: 'AI for Climate',
    cluster: 'sci',
    desc:
      'Satellite, oceanographic and bathymetric data fused per transect, then handed to a physics-informed network that forecasts how a coastline retreats.',
    tags: ['PINN', 'Geospatial', 'Forecasting'],
    detail:
      'The data problem comes first — satellite imagery, oceanographic records '+
      'and bathymetry fused into per-transect tables. A physics-informed network '+
      'then has to respect the governing equations as well as the observations, '+
      'which is what makes a forecast defensible where measurements are sparse.',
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
