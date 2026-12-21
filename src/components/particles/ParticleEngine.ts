import type { ParticleDensity } from '../../lib/settings';
import type { ParticlePalette, RGB } from '../../types/topics';
import { NEUTRAL_PALETTE } from '../../data/topics';
import { Canvas2DRenderer } from './Canvas2DRenderer';
import { FxLayer } from './FxLayer';
import type { RippleVisual, ShockwaveVisual, TrailPoint } from './FxLayer';
import { WebGLRenderer } from './WebGLRenderer';
import type { ParticleRenderer } from './WebGLRenderer';

export type ParticleMode = 'home' | 'workspace';

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  strength: number;
  start: number;
  duration: number;
}

interface ActiveShockwave {
  x: number;
  y: number;
  maxDist: number;
  start: number;
  duration: number;
  palette: ParticlePalette;
}

const MAX_TRAIL_POINTS = 24;
const RIPPLE_COOLDOWN_MS = 110;
const RIPPLE_DURATION_MS = 650;
const SHOCKWAVE_DURATION_MS = 1100;
const COLOR_LERP_MS = 700;

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function pickCount(width: number, height: number, density: ParticleDensity): number {
  if (density === 'off') return 0;
  const isMobile =
    width < 768 ||
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches);
  const areaCount = Math.round((width * height) / 1100);
  const base = isMobile ? clamp(areaCount, 180, 420) : clamp(areaCount, 500, 1600);
  return density === 'subtle' ? Math.round(base * 0.6) : base;
}

function pickDpr(width: number): number {
  const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return Math.min(raw, width < 768 ? 1.5 : 2);
}

export class ParticleEngine {
  private mainCanvas: HTMLCanvasElement;
  private fxLayer: FxLayer;
  private renderer: ParticleRenderer | null;
  private onContextLost?: () => void;

  private width = 1;
  private height = 1;

  private count = 0;
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private vx = new Float32Array(0);
  private vy = new Float32Array(0);
  private homeNX = new Float32Array(0);
  private homeNY = new Float32Array(0);
  private homeX = new Float32Array(0);
  private homeY = new Float32Array(0);
  private phase = new Float32Array(0);
  private depth = new Float32Array(0);
  private size = new Float32Array(0);
  private r = new Float32Array(0);
  private g = new Float32Array(0);
  private b = new Float32Array(0);
  private fromR = new Float32Array(0);
  private fromG = new Float32Array(0);
  private fromB = new Float32Array(0);
  private toR = new Float32Array(0);
  private toG = new Float32Array(0);
  private toB = new Float32Array(0);
  private colorStart = new Float32Array(0);
  private colorDelay = new Float32Array(0);
  private flash = new Float32Array(0);
  private alpha = new Float32Array(0);
  private slot = new Uint8Array(0);
  private hit = new Uint8Array(0);

  private palette: ParticlePalette = NEUTRAL_PALETTE;
  private hoverTint: RGB | null = null;
  private mode: ParticleMode = 'home';
  private modeDim = 1;
  private density: ParticleDensity = 'full';
  private reducedMotion = false;

  private pointerX = -9999;
  private pointerY = -9999;
  private pointerActive = false;
  private pointerNormX = 0.5;
  private pointerNormY = 0.5;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private lastPointerT = 0;
  private trail: TrailPoint[] = [];

  private ripples: Ripple[] = [];
  private lastRippleT = 0;
  private shockwaveState: ActiveShockwave | null = null;

  private rafId: number | null = null;
  private lastFrameT = 0;
  private resizeRafId: number | null = null;
  private running = false;
  private destroyed = false;
  private staticDirty = true;
  private lastStaticDrawT = 0;
  private hasActiveColorLerp = false;

  constructor(
    mainCanvas: HTMLCanvasElement,
    fxCanvas: HTMLCanvasElement,
    options?: {
      forceCanvas2D?: boolean;
      density?: ParticleDensity;
      reducedMotion?: boolean;
      palette?: ParticlePalette;
      mode?: ParticleMode;
      onContextLost?: () => void;
    },
  ) {
    this.mainCanvas = mainCanvas;
    this.fxLayer = new FxLayer(fxCanvas);
    this.density = options?.density ?? 'full';
    this.reducedMotion = options?.reducedMotion ?? false;
    this.palette = options?.palette ?? NEUTRAL_PALETTE;
    this.mode = options?.mode ?? 'home';
    this.modeDim = this.mode === 'home' ? 1 : 0.42;
    this.onContextLost = options?.onContextLost;

    if (!options?.forceCanvas2D) {
      this.renderer = WebGLRenderer.create(mainCanvas) ?? Canvas2DRenderer.create(mainCanvas);
    } else {
      this.renderer = Canvas2DRenderer.create(mainCanvas);
    }

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.handleVisibility = this.handleVisibility.bind(this);
    this.handleResizeEvent = this.handleResizeEvent.bind(this);
    this.handleContextLost = this.handleContextLost.bind(this);
    this.tick = this.tick.bind(this);

    this.mainCanvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.fxLayer.clear();
    this.applyDimensions(true);
    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    window.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', this.handlePointerUp, { passive: true });
    document.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);
    window.addEventListener('resize', this.handleResizeEvent, { passive: true });
    window.addEventListener('orientationchange', this.handleResizeEvent, { passive: true });
  }

  private unbindEvents(): void {
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    document.removeEventListener('pointerleave', this.handlePointerLeave);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    window.removeEventListener('resize', this.handleResizeEvent);
    window.removeEventListener('orientationchange', this.handleResizeEvent);
    this.mainCanvas.removeEventListener('webglcontextlost', this.handleContextLost, false);
  }

  private handleContextLost(e: Event): void {
    e.preventDefault();
    this.stop();
    this.onContextLost?.();
  }

  private handleVisibility(): void {
    if (this.destroyed) return;
    if (document.hidden) {
      this.stop();
    } else if (this.density !== 'off') {
      this.start();
    }
  }

  private handleResizeEvent(): void {
    if (this.resizeRafId !== null) return;
    this.resizeRafId = window.requestAnimationFrame(() => {
      this.resizeRafId = null;
      this.applyDimensions(false);
    });
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.reducedMotion || this.density === 'off') return;
    const now = performance.now();
    const px = e.clientX;
    const py = e.clientY;

    if (this.pointerActive && now > this.lastPointerT) {
      const dx = px - this.lastPointerX;
      const dy = py - this.lastPointerY;
      const dt = now - this.lastPointerT;
      const speed = Math.hypot(dx, dy) / Math.max(dt, 1);

      if (speed > 1.4 && now - this.lastRippleT > RIPPLE_COOLDOWN_MS) {
        this.ripples.push({
          x: px,
          y: py,
          radius: 8,
          maxRadius: 170,
          strength: Math.min(speed * 0.9, 3),
          start: now,
          duration: RIPPLE_DURATION_MS,
        });
        this.lastRippleT = now;
      }
    }

    this.pointerX = px;
    this.pointerY = py;
    this.pointerActive = true;
    this.pointerNormX = clamp(px / Math.max(1, this.width), 0, 1);
    this.pointerNormY = clamp(py / Math.max(1, this.height), 0, 1);
    this.lastPointerX = px;
    this.lastPointerY = py;
    this.lastPointerT = now;

    this.trail.push({ x: px, y: py, t: now });
    if (this.trail.length > MAX_TRAIL_POINTS) {
      this.trail.shift();
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    if (this.reducedMotion || this.density === 'off') return;
    const now = performance.now();
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
    this.pointerActive = true;
    this.ripples.push({
      x: e.clientX,
      y: e.clientY,
      radius: 10,
      maxRadius: 150,
      strength: 1.6,
      start: now,
      duration: 560,
    });
  }

  private handlePointerLeave(): void {
    this.pointerActive = false;
    this.pointerNormX = 0.5;
    this.pointerNormY = 0.5;
  }

  private handlePointerUp(e: PointerEvent): void {
    if (e.pointerType === 'touch') {
      this.pointerActive = false;
      this.pointerNormX = 0.5;
      this.pointerNormY = 0.5;
    }
  }

  private applyDimensions(forceInit: boolean): void {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const dpr = pickDpr(width);

    this.width = width;
    this.height = height;

    const pixelW = Math.round(width * dpr);
    const pixelH = Math.round(height * dpr);

    this.mainCanvas.width = pixelW;
    this.mainCanvas.height = pixelH;

    const fxCanvas = this.mainCanvas.parentElement?.querySelector<HTMLCanvasElement>('[data-particle-fx]');
    if (fxCanvas) {
      fxCanvas.width = pixelW;
      fxCanvas.height = pixelH;
    }

    this.renderer?.resize(width, height, dpr);
    this.fxLayer.resize(width, height, dpr);

    const desiredCount = pickCount(width, height, this.density);
    const ratio = this.count > 0 ? Math.abs(desiredCount - this.count) / this.count : 1;

    if (forceInit || this.count === 0 || ratio > 0.25) {
      this.initParticles(desiredCount);
    } else {
      for (let i = 0; i < this.count; i++) {
        this.homeX[i] = this.homeNX[i] * width;
        this.homeY[i] = this.homeNY[i] * height;
      }
    }

    this.staticDirty = true;
  }

  private initParticles(count: number): void {
    this.count = count;
    if (count === 0) {
      this.renderer?.render(0, this.x, this.y, this.size, this.r, this.g, this.b, this.alpha);
      this.fxLayer.clear();
      return;
    }

    this.x = new Float32Array(count);
    this.y = new Float32Array(count);
    this.vx = new Float32Array(count);
    this.vy = new Float32Array(count);
    this.homeNX = new Float32Array(count);
    this.homeNY = new Float32Array(count);
    this.homeX = new Float32Array(count);
    this.homeY = new Float32Array(count);
    this.phase = new Float32Array(count);
    this.depth = new Float32Array(count);
    this.size = new Float32Array(count);
    this.r = new Float32Array(count);
    this.g = new Float32Array(count);
    this.b = new Float32Array(count);
    this.fromR = new Float32Array(count);
    this.fromG = new Float32Array(count);
    this.fromB = new Float32Array(count);
    this.toR = new Float32Array(count);
    this.toG = new Float32Array(count);
    this.toB = new Float32Array(count);
    this.colorStart = new Float32Array(count);
    this.colorDelay = new Float32Array(count);
    this.flash = new Float32Array(count);
    this.alpha = new Float32Array(count);
    this.slot = new Uint8Array(count);
    this.hit = new Uint8Array(count);

    const aspect = this.width / Math.max(1, this.height);
    const cols = Math.max(1, Math.round(Math.sqrt(count * aspect)));
    const rows = Math.max(1, Math.ceil(count / cols));

    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const jx = (Math.random() - 0.5) * 0.92;
      const jy = (Math.random() - 0.5) * 0.92;
      const nx = clamp((col + 0.5 + jx) / cols, 0.01, 0.99);
      const ny = clamp((row + 0.5 + jy) / rows, 0.01, 0.99);

      this.homeNX[i] = nx;
      this.homeNY[i] = ny;
      this.homeX[i] = nx * this.width;
      this.homeY[i] = ny * this.height;
      this.x[i] = this.homeX[i];
      this.y[i] = this.homeY[i];
      this.phase[i] = Math.random() * Math.PI * 2;
      this.depth[i] = 0.3 + Math.random() * 0.7;
      this.size[i] = 0.8 + this.depth[i] * 1.55;

      const slotRoll = Math.random();
      const s = slotRoll < 0.5 ? 0 : slotRoll < 0.8 ? 1 : 2;
      this.slot[i] = s;
      const c = this.palette[s];
      this.r[i] = c[0];
      this.g[i] = c[1];
      this.b[i] = c[2];
      this.fromR[i] = c[0];
      this.fromG[i] = c[1];
      this.fromB[i] = c[2];
      this.toR[i] = c[0];
      this.toG[i] = c[1];
      this.toB[i] = c[2];
    }
    this.staticDirty = true;
  }

  getRendererKind(): 'webgl' | 'canvas2d' | 'none' {
    return this.renderer?.kind ?? 'none';
  }

  setPalette(palette: ParticlePalette, options?: { immediate?: boolean }): void {
    this.palette = palette;
    const now = performance.now();
    const immediate = options?.immediate ?? false;

    for (let i = 0; i < this.count; i++) {
      const target = palette[this.slot[i]];
      if (immediate) {
        this.r[i] = target[0];
        this.g[i] = target[1];
        this.b[i] = target[2];
        this.fromR[i] = target[0];
        this.fromG[i] = target[1];
        this.fromB[i] = target[2];
        this.toR[i] = target[0];
        this.toG[i] = target[1];
        this.toB[i] = target[2];
        this.colorStart[i] = 0;
        this.colorDelay[i] = 0;
      } else {
        this.fromR[i] = this.r[i];
        this.fromG[i] = this.g[i];
        this.fromB[i] = this.b[i];
        this.toR[i] = target[0];
        this.toG[i] = target[1];
        this.toB[i] = target[2];
        this.colorStart[i] = now;
        this.colorDelay[i] = this.reducedMotion ? 0 : Math.random() * 500;
      }
    }

    this.hasActiveColorLerp = !immediate;
    this.staticDirty = true;
  }

  setTint(rgb: RGB | null): void {
    this.hoverTint = rgb;
  }

  setMode(mode: ParticleMode): void {
    this.mode = mode;
    this.staticDirty = true;
  }

  setDensity(density: ParticleDensity): void {
    if (this.density === density) return;
    this.density = density;
    if (density === 'off') {
      this.stop();
      this.count = 0;
      this.renderer?.render(0, this.x, this.y, this.size, this.r, this.g, this.b, this.alpha);
      this.fxLayer.clear();
      return;
    }
    this.applyDimensions(true);
    if (!document.hidden) this.start();
  }

  setReducedMotion(reduced: boolean): void {
    if (this.reducedMotion === reduced) return;
    this.reducedMotion = reduced;
    if (reduced) {
      this.ripples.length = 0;
      this.trail.length = 0;
      this.shockwaveState = null;
      this.fxLayer.clear();
      for (let i = 0; i < this.count; i++) {
        this.x[i] = this.homeX[i];
        this.y[i] = this.homeY[i];
        this.vx[i] = 0;
        this.vy[i] = 0;
        this.flash[i] = 0;
      }
    }
    this.staticDirty = true;
  }

  shockwave(ox: number, oy: number, palette: ParticlePalette): void {
    this.palette = palette;
    if (this.density === 'off') return;

    if (this.reducedMotion) {
      this.setPalette(palette, { immediate: false });
      return;
    }

    const dx1 = ox;
    const dx2 = this.width - ox;
    const dy1 = oy;
    const dy2 = this.height - oy;
    const maxDist = Math.hypot(Math.max(dx1, dx2), Math.max(dy1, dy2)) + 20;

    for (let i = 0; i < this.count; i++) {
      this.hit[i] = 0;
    }

    this.shockwaveState = {
      x: ox,
      y: oy,
      maxDist,
      start: performance.now(),
      duration: SHOCKWAVE_DURATION_MS,
      palette,
    };
  }

  start(): void {
    if (this.destroyed || this.running || this.density === 'off' || document.hidden) return;
    this.running = true;
    const now = performance.now();
    this.lastFrameT = now;
    // Prune stale effects accumulated while paused or hidden.
    while (this.trail.length > 0 && now - this.trail[0].t > 450) {
      this.trail.shift();
    }
    for (let k = this.ripples.length - 1; k >= 0; k--) {
      if (now - this.ripples[k].start >= this.ripples[k].duration) {
        this.ripples.splice(k, 1);
      }
    }
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.stop();
    if (this.resizeRafId !== null) {
      window.cancelAnimationFrame(this.resizeRafId);
      this.resizeRafId = null;
    }
    this.unbindEvents();
    this.renderer?.destroy();
    this.fxLayer.destroy();
  }

  private tick(now: number): void {
    if (!this.running || this.destroyed) return;
    this.rafId = window.requestAnimationFrame(this.tick);

    try {
      const rawDt = (now - this.lastFrameT) / 1000;
      this.lastFrameT = now;
      const dt = Number.isFinite(rawDt) ? clamp(rawDt, 0.001, 0.05) : 1 / 60;

      // Reduced-motion path: low-frequency static update only when dirty
      if (this.reducedMotion) {
        if (!this.staticDirty && !this.hasActiveColorLerp) return;
        if (!this.staticDirty && now - this.lastStaticDrawT < 16) return;
        this.lastStaticDrawT = now;
        this.stepColorsOnly(now);
        this.modeDim = this.mode === 'home' ? 1 : 0.42;
        for (let i = 0; i < this.count; i++) {
          this.x[i] = this.homeX[i];
          this.y[i] = this.homeY[i];
          this.alpha[i] = (0.14 + this.depth[i] * 0.42) * this.modeDim;
        }
        this.renderer?.render(
          this.count,
          this.x,
          this.y,
          this.size,
          this.r,
          this.g,
          this.b,
          this.alpha,
        );
        this.staticDirty = false;
        return;
      }

      const step60 = dt * 60;
      const targetModeDim = this.mode === 'home' ? 1 : 0.42;
      this.modeDim += (targetModeDim - this.modeDim) * Math.min(1, dt * 3.5);

      const repelR = this.mode === 'home' ? 120 : 85;
      const repelRSq = repelR * repelR;
      const parallaxScale = this.mode === 'home' ? 14 : 6;
      const pxOff = (this.pointerNormX - 0.5) * parallaxScale;
      const pyOff = (this.pointerNormY - 0.5) * parallaxScale;

      // Update shockwave front
      let shockwaveVisual: ShockwaveVisual | null = null;
      let swFront = -1;
      let swActive = false;
      const sw = this.shockwaveState;
      if (sw) {
        const elapsed = Math.max(0, now - sw.start);
        const progress = clamp(elapsed / sw.duration, 0, 1);
        swFront = Math.max(0, sw.maxDist * easeOutCubic(progress));
        swActive = true;
        const bloomAlpha = clamp(1 - elapsed / 600, 0, 1);
        shockwaveVisual = {
          x: sw.x,
          y: sw.y,
          radius: swFront,
          maxDist: sw.maxDist,
          progress,
          bloomAlpha,
          color: sw.palette[0],
        };
        if (progress >= 1) {
          this.shockwaveState = null;
        }
      }

      // Prune expired trail points before rendering
      while (this.trail.length > 0 && now - this.trail[0].t > 450) {
        this.trail.shift();
      }

      // Update fast-move ripples (clamp progress because rAF timestamp can precede performance.now())
      const rippleVisuals: RippleVisual[] = [];
      for (let k = this.ripples.length - 1; k >= 0; k--) {
        const rp = this.ripples[k];
        const rawProgress = (now - rp.start) / rp.duration;
        if (!Number.isFinite(rawProgress) || rawProgress >= 1) {
          this.ripples.splice(k, 1);
          continue;
        }
        const progress = clamp(rawProgress, 0, 1);
        rp.radius = Math.max(0, 8 + rp.maxRadius * easeOutCubic(progress));
        const alpha = 1 - progress;
        if (rp.radius > 0.01 && alpha > 0.004) {
          rippleVisuals.push({
            x: rp.x,
            y: rp.y,
            radius: rp.radius,
            maxRadius: rp.maxRadius,
            alpha,
          });
        }
      }

      const tSec = now * 0.001;
      const damp = Math.pow(0.88, step60);
      const springK = 0.045 * step60;
      const flashDecay = 2.5 * dt;
      let stillLerping = false;

      for (let i = 0; i < this.count; i++) {
        const d = this.depth[i];
        const ph = this.phase[i];
        const driftAmp = 4 + d * 5;
        const driftFreq = 0.35 + d * 0.25;

        const tx = this.homeX[i] + Math.sin(tSec * driftFreq + ph) * driftAmp + pxOff * d;
        const ty = this.homeY[i] + Math.cos(tSec * driftFreq * 0.85 + ph) * driftAmp + pyOff * d;

        let vx = this.vx[i] + (tx - this.x[i]) * springK;
        let vy = this.vy[i] + (ty - this.y[i]) * springK;

        // Cursor repel
        if (this.pointerActive) {
          const dx = this.x[i] - this.pointerX;
          const dy = this.y[i] - this.pointerY;
          const distSq = dx * dx + dy * dy;
          if (distSq < repelRSq && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const norm = 1 - dist / repelR;
            const force = norm * norm * 1.8 * step60;
            vx += (dx / dist) * force;
            vy += (dy / dist) * force;
          }
        }

        // Ripple push
        for (let k = 0; k < this.ripples.length; k++) {
          const rp = this.ripples[k];
          const dx = this.x[i] - rp.x;
          const dy = this.y[i] - rp.y;
          const dist = Math.hypot(dx, dy);
          const band = Math.abs(dist - rp.radius);
          if (band < 26 && dist > 0.001) {
            const progress = clamp((now - rp.start) / rp.duration, 0, 1);
            const falloff = (1 - band / 26) * (1 - progress);
            const push = falloff * rp.strength * 1.35 * step60;
            vx += (dx / dist) * push;
            vy += (dy / dist) * push;
          }
        }

        // Shockwave impulse + color trigger
        if (swActive && sw && this.hit[i] === 0) {
          const dx = this.x[i] - sw.x;
          const dy = this.y[i] - sw.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= swFront) {
            this.hit[i] = 1;
            const inv = dist > 0.001 ? 1 / dist : 0;
            const impulse = 22 * (1 - 0.5 * (dist / sw.maxDist));
            vx += (inv ? dx * inv : Math.cos(ph)) * impulse;
            vy += (inv ? dy * inv : Math.sin(ph)) * impulse;
            this.flash[i] = 1;

            const target = sw.palette[this.slot[i]];
            this.fromR[i] = this.r[i];
            this.fromG[i] = this.g[i];
            this.fromB[i] = this.b[i];
            this.toR[i] = target[0];
            this.toG[i] = target[1];
            this.toB[i] = target[2];
            this.colorStart[i] = now;
            this.colorDelay[i] = 0;
            this.hasActiveColorLerp = true;
          }
        }

        vx *= damp;
        vy *= damp;

        this.vx[i] = vx;
        this.vy[i] = vy;
        this.x[i] += vx * step60;
        this.y[i] += vy * step60;

        // Color lerp
        const cs = this.colorStart[i];
        if (cs > 0) {
          const elapsed = now - cs - this.colorDelay[i];
          if (elapsed <= 0) {
            stillLerping = true;
          } else if (elapsed < COLOR_LERP_MS) {
            const e = easeInOut(elapsed / COLOR_LERP_MS);
            this.r[i] = this.fromR[i] + (this.toR[i] - this.fromR[i]) * e;
            this.g[i] = this.fromG[i] + (this.toG[i] - this.fromG[i]) * e;
            this.b[i] = this.fromB[i] + (this.toB[i] - this.fromB[i]) * e;
            stillLerping = true;
          } else {
            this.r[i] = this.toR[i];
            this.g[i] = this.toG[i];
            this.b[i] = this.toB[i];
            this.colorStart[i] = 0;
          }
        }

        // Flash decay
        let fl = this.flash[i];
        if (fl > 0) {
          fl = Math.max(0, fl - flashDecay);
          this.flash[i] = fl;
        }

        const baseA = 0.14 + d * 0.42;
        this.alpha[i] = clamp(baseA * this.modeDim * (1 + fl * 1.5), 0, 0.95);
      }

      this.hasActiveColorLerp = stillLerping;

      this.renderer?.render(
        this.count,
        this.x,
        this.y,
        this.size,
        this.r,
        this.g,
        this.b,
        this.alpha,
      );

      const activeTint = this.hoverTint ?? this.palette[0];
      this.fxLayer.render(
        now,
        this.trail,
        rippleVisuals,
        shockwaveVisual,
        activeTint,
        this.modeDim,
      );
    } catch {
      // Clear transient effects so a single bad frame never kills the animation loop.
      this.ripples.length = 0;
      this.shockwaveState = null;
      this.trail.length = 0;
      this.fxLayer.clear();
    }
  }

  private stepColorsOnly(now: number): void {
    let stillLerping = false;
    const dur = 300;
    for (let i = 0; i < this.count; i++) {
      const cs = this.colorStart[i];
      if (cs > 0) {
        const elapsed = now - cs;
        if (elapsed < dur) {
          const e = easeInOut(elapsed / dur);
          this.r[i] = this.fromR[i] + (this.toR[i] - this.fromR[i]) * e;
          this.g[i] = this.fromG[i] + (this.toG[i] - this.fromG[i]) * e;
          this.b[i] = this.fromB[i] + (this.toB[i] - this.fromB[i]) * e;
          stillLerping = true;
        } else {
          this.r[i] = this.toR[i];
          this.g[i] = this.toG[i];
          this.b[i] = this.toB[i];
          this.colorStart[i] = 0;
        }
      }
    }
    this.hasActiveColorLerp = stillLerping;
  }
}
