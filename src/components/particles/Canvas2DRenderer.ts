import type { ParticleRenderer } from './WebGLRenderer';

export class Canvas2DRenderer implements ParticleRenderer {
  readonly kind = 'canvas2d' as const;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private dpr = 1;

  private constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  static create(canvas: HTMLCanvasElement): Canvas2DRenderer | null {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    return new Canvas2DRenderer(ctx);
  }

  resize(width: number, height: number, dpr: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(
    count: number,
    x: Float32Array,
    y: Float32Array,
    size: Float32Array,
    r: Float32Array,
    g: Float32Array,
    b: Float32Array,
    alpha: Float32Array,
  ): void {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < count; i++) {
      const a = alpha[i];
      if (!Number.isFinite(a) || a <= 0.005) continue;
      const radius = Number.isFinite(size[i]) ? Math.max(0, size[i] * 1.15) : 0;
      if (radius <= 0.01 || !Number.isFinite(x[i]) || !Number.isFinite(y[i])) continue;
      ctx.fillStyle = `rgba(${r[i] | 0},${g[i] | 0},${b[i] | 0},${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x[i], y[i], radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalCompositeOperation = 'source-over';
  }

  destroy(): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
  }
}
