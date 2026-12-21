import { describe, expect, it } from 'vitest';
import { Canvas2DRenderer } from '../../components/particles/Canvas2DRenderer';
import { FxLayer } from '../../components/particles/FxLayer';

function createMockCtx() {
  const arcRadii: number[] = [];
  const gradRadii: number[] = [];

  const ctx = {
    globalCompositeOperation: 'source-over',
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    setTransform() {},
    clearRect() {},
    fillRect() {},
    beginPath() {},
    fill() {},
    stroke() {},
    drawImage() {},
    arc(_x: number, _y: number, radius: number) {
      if (!Number.isFinite(radius) || radius < 0) {
        throw new Error(`Invalid arc radius: ${radius}`);
      }
      arcRadii.push(radius);
    },
    createRadialGradient(_x0: number, _y0: number, r0: number, _x1: number, _y1: number, r1: number) {
      if (!Number.isFinite(r0) || r0 < 0 || !Number.isFinite(r1) || r1 < 0) {
        throw new Error(`Invalid gradient radius: ${r0}, ${r1}`);
      }
      gradRadii.push(r0, r1);
      return { addColorStop() {} };
    },
  };

  return { ctx, arcRadii, gradRadii };
}

function createMockCanvas(mockCtx: ReturnType<typeof createMockCtx>['ctx']) {
  return {
    width: 800,
    height: 600,
    getContext: () => mockCtx,
  } as unknown as HTMLCanvasElement;
}

describe('Canvas 2D particle renderers radius safety', () => {
  it('FxLayer ignores negative, tiny, NaN, and Infinity radii without throwing', () => {
    const { ctx, arcRadii, gradRadii } = createMockCtx();
    const prevDocument = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = {
      createElement: () => createMockCanvas(ctx),
    };
    const fx = new FxLayer(createMockCanvas(ctx));
    fx.resize(800, 600, 1);

    try {
      expect(() =>
        fx.render(
          1000,
          [{ x: 100, y: 100, t: 950 }],
          [
            { x: 200, y: 200, radius: -24.6491, maxRadius: 170, alpha: 0.8 },
            { x: 200, y: 200, radius: 0, maxRadius: 170, alpha: 0.8 },
            { x: 200, y: 200, radius: 0.005, maxRadius: 170, alpha: 0.8 },
            { x: 200, y: 200, radius: Number.NaN, maxRadius: 170, alpha: 0.8 },
            { x: 200, y: 200, radius: Number.POSITIVE_INFINITY, maxRadius: 170, alpha: 0.8 },
            { x: 250, y: 250, radius: 42, maxRadius: 170, alpha: 0.6 },
          ],
          {
            x: 300,
            y: 300,
            radius: -15,
            maxDist: 1000,
            progress: -0.2,
            bloomAlpha: 0.9,
            color: [59, 167, 255],
          },
          [59, 167, 255],
          1,
        ),
      ).not.toThrow();
    } finally {
      if (prevDocument === undefined) {
        delete (globalThis as { document?: unknown }).document;
      } else {
        (globalThis as { document?: unknown }).document = prevDocument;
      }
    }

    expect(arcRadii.every((r) => Number.isFinite(r) && r > 0.01)).toBe(true);
    expect(arcRadii).toContain(42);
    expect(gradRadii.every((r) => Number.isFinite(r) && r >= 0)).toBe(true);
  });

  it('Canvas2DRenderer skips negative, zero, NaN, and Infinity particle sizes', () => {
    const { ctx, arcRadii } = createMockCtx();
    const renderer = Canvas2DRenderer.create(createMockCanvas(ctx));
    expect(renderer).not.toBeNull();
    renderer!.resize(800, 600, 1);

    const sizes = new Float32Array([-24.6491, 0, 0.005, Number.NaN, Number.POSITIVE_INFINITY, 2]);
    const x = new Float32Array([10, 20, 30, 40, 50, 60]);
    const y = new Float32Array([10, 20, 30, 40, 50, 60]);
    const r = new Float32Array([255, 255, 255, 255, 255, 255]);
    const g = new Float32Array([255, 255, 255, 255, 255, 255]);
    const b = new Float32Array([255, 255, 255, 255, 255, 255]);
    const a = new Float32Array([0.8, 0.8, 0.8, 0.8, 0.8, 0.8]);

    expect(() => renderer!.render(6, x, y, sizes, r, g, b, a)).not.toThrow();
    expect(arcRadii).toHaveLength(1);
    expect(arcRadii[0]).toBeCloseTo(2.3, 4);
  });
});
