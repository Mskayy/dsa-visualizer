# DSA Lab — Interactive Data Structures & Algorithms Visualizer

An interactive developer lab for learning Data Structures and Algorithms with **C++17** implementations and synchronized step-by-step visualizations.

## Running locally

```bash
npm install
npm run dev
```

Other scripts:

- `npm run build` — typecheck (`tsc -b`) and build production bundle to `dist/`
- `npm run preview` — serve the built bundle locally
- `npm test` — run unit tests (`vitest run`)
- `npm run typecheck` — strict TypeScript check

## Folder structure

```text
src/
  algorithms/        Pure trace generators and Vitest unit tests
  components/
    code-panel/      C++17 tokenizer and synchronized code viewer
    controls/        Shared form fields, segmented controls, and transport
    explanation/     Status line, metrics, legend, and study notes
    layout/          Header, topic switcher, settings popover, error boundary
    particles/       WebGL / Canvas 2D particle engine and shockwave FX layer
    topic-selector/  Home page, topic rows, and SVG glyphs
    visualizer/      Workspace shell, array cells, sorting bars, pointer tags
  data/
    cpp/             Marked C++17 source programs for every topic
    study.ts         Beginner-friendly explanations and complexity tables
    topics.ts        Topic metadata and per-topic particle palettes
  hooks/             Execution engine, structure ops, shortcuts, transitions
  lib/               C++ mark parser, input validators, router, settings store
  styles/            Design tokens and base stylesheet
  types/             Shared TypeScript contracts
  visualizers/       Lazy-loaded visualizers for all 10 topics
```

## Notes on implementation

- **C++17 execution model:** The browser does **not** compile or run C++ directly. Each algorithm has a pure TypeScript trace generator that mirrors the displayed C++17 source line by line using `//@mark` anchors in `src/data/cpp/`.
- **Particle background:** No external Particleify export was present in this workspace, so the background uses a custom WebGL renderer (`src/components/particles/WebGLRenderer.ts`) with an automatic Canvas 2D fallback (`Canvas2DRenderer.ts`) and a 2D effects overlay (`FxLayer.ts`) for cursor trails, fast-move ripples, and topic-selection shockwaves.
