export interface ParticleRenderer {
  readonly kind: 'webgl' | 'canvas2d';
  resize(width: number, height: number, dpr: number): void;
  render(
    count: number,
    x: Float32Array,
    y: Float32Array,
    size: Float32Array,
    r: Float32Array,
    g: Float32Array,
    b: Float32Array,
    alpha: Float32Array,
  ): void;
  destroy(): void;
}

const VERT_SRC = `
attribute vec2 a_pos;
attribute float a_size;
attribute vec4 a_color;

uniform vec2 u_res;
uniform float u_dpr;

varying vec4 v_color;

void main() {
  vec2 clip = (a_pos / u_res * 2.0 - 1.0) * vec2(1.0, -1.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = max(1.5, a_size * u_dpr * 2.2);
  v_color = a_color;
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec4 v_color;

void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  float soft = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(v_color.rgb, v_color.a * soft);
}
`;

const FLOATS_PER_VERTEX = 7;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export class WebGLRenderer implements ParticleRenderer {
  readonly kind = 'webgl' as const;
  private gl: WebGLRenderingContext;
  private program: WebGLProgram;
  private buffer: WebGLBuffer;
  private uRes: WebGLUniformLocation | null;
  private uDpr: WebGLUniformLocation | null;
  private data: Float32Array = new Float32Array(0);
  private width = 1;
  private height = 1;
  private dpr = 1;

  private constructor(
    gl: WebGLRenderingContext,
    program: WebGLProgram,
    buffer: WebGLBuffer,
  ) {
    this.gl = gl;
    this.program = program;
    this.buffer = buffer;
    this.uRes = gl.getUniformLocation(program, 'u_res');
    this.uDpr = gl.getUniformLocation(program, 'u_dpr');
  }

  static create(canvas: HTMLCanvasElement): WebGLRenderer | null {
    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
        depth: false,
        stencil: false,
      });
    } catch {
      return null;
    }
    if (!gl) return null;

    const vert = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const frag = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      return null;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      return null;
    }

    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    gl.deleteShader(vert);
    gl.deleteShader(frag);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      return null;
    }

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    const stride = FLOATS_PER_VERTEX * 4;
    const posLoc = gl.getAttribLocation(program, 'a_pos');
    const sizeLoc = gl.getAttribLocation(program, 'a_size');
    const colorLoc = gl.getAttribLocation(program, 'a_color');

    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, stride, 0);

    gl.enableVertexAttribArray(sizeLoc);
    gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, stride, 8);

    gl.enableVertexAttribArray(colorLoc);
    gl.vertexAttribPointer(colorLoc, 4, gl.FLOAT, false, stride, 12);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.clearColor(0, 0, 0, 0);

    return new WebGLRenderer(gl, program, buffer);
  }

  resize(width: number, height: number, dpr: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = dpr;
    const gl = this.gl;
    gl.viewport(0, 0, Math.round(this.width * dpr), Math.round(this.height * dpr));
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
    const gl = this.gl;
    if (gl.isContextLost()) return;

    const needed = count * FLOATS_PER_VERTEX;
    if (this.data.length < needed) {
      this.data = new Float32Array(needed);
    }

    const buf = this.data;
    for (let i = 0; i < count; i++) {
      const o = i * FLOATS_PER_VERTEX;
      buf[o] = x[i];
      buf[o + 1] = y[i];
      buf[o + 2] = size[i];
      buf[o + 3] = r[i] / 255;
      buf[o + 4] = g[i] / 255;
      buf[o + 5] = b[i] / 255;
      buf[o + 6] = alpha[i];
    }

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    if (this.uRes) gl.uniform2f(this.uRes, this.width, this.height);
    if (this.uDpr) gl.uniform1f(this.uDpr, this.dpr);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      needed === buf.length ? buf : buf.subarray(0, needed),
      gl.DYNAMIC_DRAW,
    );
    gl.drawArrays(gl.POINTS, 0, count);
  }

  destroy(): void {
    const gl = this.gl;
    gl.deleteBuffer(this.buffer);
    gl.deleteProgram(this.program);
  }
}
