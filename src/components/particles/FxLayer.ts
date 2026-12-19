import type { RGB } from '../../types/topics';

export interface TrailPoint {
  x: number;
  y: number;
  t: number;
}

export interface RippleVisual {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface ShockwaveVisual {
  x: number;
  y: number;
  radius: number;
  maxDist: number;
  progress: number;
  bloomAlpha: number;
  color: RGB;
}

const TRAIL_LIFETIME_MS = 450;

export class FxLayer {
  private ctx: CanvasRenderingContext2D | null;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private spriteCache = new Map<string, HTMLCanvasElement>();

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d');
  }

  resize(width: number, height: number, dpr: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = dpr;
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  private getGlowSprite(color: RGB): HTMLCanvasElement {
    const key = `${color[0]},${color[1]},${color[2]}`;
    const existing = this.spriteCache.get(key);
    if (existing) return existing;

    const size = 64;
    const off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    const octx = off.getContext('2d');
    if (octx) {
      const grad = octx.createRadialGradient(
        size / 2,
        size / 2,
        0,
        size / 2,
        size / 2,
        size / 2,
      );
      grad.addColorStop(0, `rgba(${color[0]},${color[1]},${color[2]},0.9)`);
      grad.addColorStop(0.45, `rgba(${color[0]},${color[1]},${color[2]},0.28)`);
      grad.addColorStop(1, `rgba(${color[0]},${color[1]},${color[2]},0)`);
      octx.fillStyle = grad;
      octx.fillRect(0, 0, size, size);
    }

    if (this.spriteCache.size > 16) {
      const firstKey = this.spriteCache.keys().next().value;
      if (firstKey !== undefined) this.spriteCache.delete(firstKey);
    }
    this.spriteCache.set(key, off);
    return off;
  }

  clear(): void {
    if (!this.ctx) return;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  render(
    now: number,
    trail: TrailPoint[],
    ripples: RippleVisual[],
    shockwave: ShockwaveVisual | null,
    tint: RGB,
    modeDim: number,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // Cursor glowing trail
    if (trail.length > 0) {
      const sprite = this.getGlowSprite(tint);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < trail.length; i++) {
        const pt = trail[i];
        const age = now - pt.t;
        if (age > TRAIL_LIFETIME_MS || age < 0) continue;
        const life = 1 - age / TRAIL_LIFETIME_MS;
        const radius = 4 + life * 12;
        ctx.globalAlpha = life * 0.2 * (0.55 + 0.45 * modeDim);
        ctx.drawImage(sprite, pt.x - radius, pt.y - radius, radius * 2, radius * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // Fast-move ripples
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      if (rp.alpha <= 0.004) continue;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${tint[0]},${tint[1]},${tint[2]},${(rp.alpha * 0.12).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Topic transition shockwave ring + origin bloom
    if (shockwave) {
      const [cr, cg, cb] = shockwave.color;
      ctx.globalCompositeOperation = 'lighter';

      if (shockwave.bloomAlpha > 0.005) {
        const bloomR = 40 + shockwave.progress * 260;
        const grad = ctx.createRadialGradient(
          shockwave.x,
          shockwave.y,
          0,
          shockwave.x,
          shockwave.y,
          bloomR,
        );
        grad.addColorStop(0, `rgba(${cr},${cg},${cb},${(shockwave.bloomAlpha * 0.35).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(${cr},${cg},${cb},${(shockwave.bloomAlpha * 0.1).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(shockwave.x, shockwave.y, bloomR, 0, Math.PI * 2);
        ctx.fill();
      }

      const ringAlpha = (1 - shockwave.progress) * 0.35;
      if (ringAlpha > 0.004 && shockwave.radius > 1) {
        const ringWidth = 14 + (1 - shockwave.progress) * 26;
        ctx.beginPath();
        ctx.arc(shockwave.x, shockwave.y, shockwave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${cr},${cg},${cb},${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = ringWidth;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(shockwave.x, shockwave.y, shockwave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${cr},${cg},${cb},${Math.min(0.55, ringAlpha * 1.4).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.globalCompositeOperation = 'source-over';
    }
  }

  destroy(): void {
    this.spriteCache.clear();
    this.clear();
  }
}
