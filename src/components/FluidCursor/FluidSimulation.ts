import { FLUID_CONFIG } from "./config";
import { createDoubleFBO, createFBO, type DoubleFBO, type FBO } from "./fbo";
import { compileShader, Program } from "./program";
import {
  advectionShader,
  baseVertexShader,
  clearShader,
  copyShader,
  curlShader,
  displayShader,
  divergenceShader,
  gradientSubtractShader,
  pressureShader,
  splatShader,
  vorticityShader,
} from "./shaders";
import { getResolution, getWebGLContext, type FluidExt, type FluidGL } from "./webgl";

/**
 * Owns the GPU side of the fluid: all framebuffers and shader programs, the per-frame step() (curl → vorticity
 * → divergence → pressure solve → gradient subtraction → advection) and render() passes, and splat() for
 * injecting velocity + dye. One instance per canvas; call dispose() when the component unmounts.
 */
export class FluidSimulation {
  private gl: FluidGL;
  private ext: FluidExt;
  private canvas: HTMLCanvasElement;
  private dyeResolution: number;

  private copyProgram: Program;
  private clearProgram: Program;
  private splatProgram: Program;
  private advectionProgram: Program;
  private divergenceProgram: Program;
  private curlProgram: Program;
  private vorticityProgram: Program;
  private pressureProgram: Program;
  private gradientSubtractProgram: Program;
  private displayProgram: Program;

  private dye!: DoubleFBO;
  private velocity!: DoubleFBO;
  private divergence!: FBO;
  private curl!: FBO;
  private pressure!: DoubleFBO;

  constructor(canvas: HTMLCanvasElement, dyeResolution: number) {
    this.canvas = canvas;
    this.dyeResolution = dyeResolution;
    const ctx = getWebGLContext(canvas);
    if (!ctx) throw new Error("WebGL unavailable");
    this.gl = ctx.gl;
    this.ext = ctx.ext;

    const gl = this.gl;
    const vert = compileShader(gl, gl.VERTEX_SHADER, baseVertexShader);
    const frag = (source: string, keywords?: string[]) => compileShader(gl, gl.FRAGMENT_SHADER, source, keywords);

    this.copyProgram = new Program(gl, vert, frag(copyShader));
    this.clearProgram = new Program(gl, vert, frag(clearShader));
    this.splatProgram = new Program(gl, vert, frag(splatShader));
    this.advectionProgram = new Program(gl, vert, frag(advectionShader, this.ext.supportLinearFiltering ? undefined : ["MANUAL_FILTERING"]));
    this.divergenceProgram = new Program(gl, vert, frag(divergenceShader));
    this.curlProgram = new Program(gl, vert, frag(curlShader));
    this.vorticityProgram = new Program(gl, vert, frag(vorticityShader));
    this.pressureProgram = new Program(gl, vert, frag(pressureShader));
    this.gradientSubtractProgram = new Program(gl, vert, frag(gradientSubtractShader));
    // As in the reference: shading needs linear filtering of the dye texture, so it's off where that's unsupported.
    const shading = FLUID_CONFIG.SHADING && this.ext.supportLinearFiltering;
    this.displayProgram = new Program(gl, vert, frag(displayShader, shading ? ["SHADING"] : undefined));

    this.initFramebuffers();
  }

  private blit(target: FBO | null) {
    const gl = this.gl;
    if (target === null) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } else {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    }
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }

  private initFramebuffers() {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const simRes = getResolution(gl, FLUID_CONFIG.SIM_RESOLUTION);
    // Without linear filtering the advection does its own (slower) bilinear filter, so the reference caps the dye at 256.
    const dyeRes = getResolution(gl, this.ext.supportLinearFiltering ? this.dyeResolution : Math.min(this.dyeResolution, 256));
    const texType = this.ext.halfFloatTexType;
    const rgba = this.ext.formatRGBA!;
    const rg = this.ext.formatRG!;
    const r = this.ext.formatR!;
    const filtering = this.ext.supportLinearFiltering ? gl.LINEAR : gl.NEAREST;

    gl.disable(gl.BLEND);

    this.dye = createDoubleFBO(gl, dyeRes.width, dyeRes.height, rgba.internalFormat, rgba.format, texType, filtering);
    this.velocity = createDoubleFBO(gl, simRes.width, simRes.height, rg.internalFormat, rg.format, texType, filtering);
    this.divergence = createFBO(gl, simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
    this.curl = createFBO(gl, simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
    this.pressure = createDoubleFBO(gl, simRes.width, simRes.height, r.internalFormat, r.format, texType, gl.NEAREST);
  }

  /** Call after the canvas's own width/height attributes change. Rebuilds every framebuffer at the new size. */
  resize() {
    this.initFramebuffers();
  }

  private correctRadius(radius: number) {
    const aspectRatio = this.canvas.width / this.canvas.height;
    return aspectRatio > 1 ? radius * aspectRatio : radius;
  }

  /** `radiusScale` shrinks or grows this one splat relative to SPLAT_RADIUS (1 = the normal cursor splat). */
  splat(x: number, y: number, dx: number, dy: number, color: [number, number, number], radiusScale = 1) {
    const gl = this.gl;
    const aspectRatio = this.canvas.width / this.canvas.height;

    this.splatProgram.bind();
    gl.uniform1i(this.splatProgram.uniforms.uTarget, this.velocity.read.attach(0));
    gl.uniform1f(this.splatProgram.uniforms.aspectRatio, aspectRatio);
    gl.uniform2f(this.splatProgram.uniforms.point, x, y);
    gl.uniform3f(this.splatProgram.uniforms.color, dx, dy, 0);
    gl.uniform1f(this.splatProgram.uniforms.radius, this.correctRadius((FLUID_CONFIG.SPLAT_RADIUS / 100) * radiusScale));
    this.blit(this.velocity.write);
    this.velocity.swap();

    gl.uniform1i(this.splatProgram.uniforms.uTarget, this.dye.read.attach(0));
    gl.uniform3f(this.splatProgram.uniforms.color, color[0], color[1], color[2]);
    this.blit(this.dye.write);
    this.dye.swap();
  }

  step(dt: number) {
    const gl = this.gl;
    gl.disable(gl.BLEND);

    this.curlProgram.bind();
    gl.uniform2f(this.curlProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.curlProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    this.blit(this.curl);

    this.vorticityProgram.bind();
    gl.uniform2f(this.vorticityProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.vorticityProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.vorticityProgram.uniforms.uCurl, this.curl.attach(1));
    gl.uniform1f(this.vorticityProgram.uniforms.curl, FLUID_CONFIG.CURL);
    gl.uniform1f(this.vorticityProgram.uniforms.dt, dt);
    this.blit(this.velocity.write);
    this.velocity.swap();

    this.divergenceProgram.bind();
    gl.uniform2f(this.divergenceProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.divergenceProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    this.blit(this.divergence);

    this.clearProgram.bind();
    gl.uniform1i(this.clearProgram.uniforms.uTexture, this.pressure.read.attach(0));
    gl.uniform1f(this.clearProgram.uniforms.value, FLUID_CONFIG.PRESSURE);
    this.blit(this.pressure.write);
    this.pressure.swap();

    this.pressureProgram.bind();
    gl.uniform2f(this.pressureProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.pressureProgram.uniforms.uDivergence, this.divergence.attach(0));
    for (let i = 0; i < FLUID_CONFIG.PRESSURE_ITERATIONS; i++) {
      gl.uniform1i(this.pressureProgram.uniforms.uPressure, this.pressure.read.attach(1));
      this.blit(this.pressure.write);
      this.pressure.swap();
    }

    this.gradientSubtractProgram.bind();
    gl.uniform2f(this.gradientSubtractProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    gl.uniform1i(this.gradientSubtractProgram.uniforms.uPressure, this.pressure.read.attach(0));
    gl.uniform1i(this.gradientSubtractProgram.uniforms.uVelocity, this.velocity.read.attach(1));
    this.blit(this.velocity.write);
    this.velocity.swap();

    this.advectionProgram.bind();
    gl.uniform2f(this.advectionProgram.uniforms.texelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    if (!this.ext.supportLinearFiltering) {
      gl.uniform2f(this.advectionProgram.uniforms.dyeTexelSize, this.velocity.texelSizeX, this.velocity.texelSizeY);
    }
    const velocityId = this.velocity.read.attach(0);
    gl.uniform1i(this.advectionProgram.uniforms.uVelocity, velocityId);
    gl.uniform1i(this.advectionProgram.uniforms.uSource, velocityId);
    gl.uniform1f(this.advectionProgram.uniforms.dt, dt);
    gl.uniform1f(this.advectionProgram.uniforms.dissipation, FLUID_CONFIG.VELOCITY_DISSIPATION);
    this.blit(this.velocity.write);
    this.velocity.swap();

    if (!this.ext.supportLinearFiltering) {
      gl.uniform2f(this.advectionProgram.uniforms.dyeTexelSize, this.dye.texelSizeX, this.dye.texelSizeY);
    }
    gl.uniform1i(this.advectionProgram.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.advectionProgram.uniforms.uSource, this.dye.read.attach(1));
    gl.uniform1f(this.advectionProgram.uniforms.dissipation, FLUID_CONFIG.DENSITY_DISSIPATION);
    this.blit(this.dye.write);
    this.dye.swap();
  }

  render() {
    const gl = this.gl;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.BLEND);

    this.displayProgram.bind();
    gl.uniform2f(this.displayProgram.uniforms.texelSize, 1 / gl.drawingBufferWidth, 1 / gl.drawingBufferHeight);
    gl.uniform1i(this.displayProgram.uniforms.uTexture, this.dye.read.attach(0));
    this.blit(null);
  }

  dispose() {
    // Deliberately not forcing WEBGL_lose_context here - React's dev-mode double-invoke can fire this
    // cleanup while a second mount is already drawing to the same context.
  }
}
