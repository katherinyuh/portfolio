import type { FluidGL } from "./webgl";

export function compileShader(gl: FluidGL, type: number, source: string, keywords?: string[]): WebGLShader {
  const withKeywords = keywords ? keywords.map((k) => `#define ${k}\n`).join("") + source : source;
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, withKeywords);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

export class Program {
  gl: FluidGL;
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation> = {};

  constructor(gl: FluidGL, vertexShader: WebGLShader, fragmentShader: WebGLShader) {
    this.gl = gl;
    this.program = gl.createProgram()!;
    gl.attachShader(this.program, vertexShader);
    gl.attachShader(this.program, fragmentShader);
    gl.linkProgram(this.program);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(this.program));
    }
    const count = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(this.program, i)!;
      this.uniforms[info.name] = gl.getUniformLocation(this.program, info.name)!;
    }
  }

  bind() {
    this.gl.useProgram(this.program);
  }
}
