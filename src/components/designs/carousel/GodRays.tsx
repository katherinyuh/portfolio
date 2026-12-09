"use client";

import { useEffect, useRef } from "react";

// Paper Shaders' God Rays, with the "Flowers" preset from Framer University's God Rays component: soft rays of
// gold, red and blue pouring up from below a black background, slowly turning. Ported here rather than installed,
// since the package's current shader no longer looks like this.
const FLOWERS = {
  colors: [
    [255, 212, 100],
    [238, 34, 51],
    [95, 134, 250],
  ],
  frequency: 0.5,
  spotty: 1.9,
  midSize: 0,
  midIntensity: 0.23,
  density: 1,
  speed: 2,
  offsetX: -0.55,
  offsetY: 2,
};
// The rays are soft anyway, so they're drawn at a fraction of the screen's resolution and scaled up.
const RESOLUTION = 0.5;

const VERTEX = `#version 300 es
layout(location = 0) in vec4 a_position;
uniform vec2 u_resolution;
uniform vec2 u_offset;
out vec2 v_objectUV;
void main() {
  gl_Position = a_position;
  // A square box the size of the shorter side, centred, shifted by the offset.
  v_objectUV = a_position.xy * .5 * u_resolution / min(u_resolution.x, u_resolution.y) + vec2(-u_offset.x, u_offset.y);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
uniform float u_time;
uniform vec4 u_colors[3];
uniform float u_frequency;
uniform float u_spotty;
uniform float u_midSize;
uniform float u_midIntensity;
uniform float u_density;
in vec2 v_objectUV;
out vec4 fragColor;
#define TWO_PI 6.28318530718

float random(vec2 st) { return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123); }
vec2 rotate(vec2 uv, float th) { return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv; }
float hash(float n) { return fract(sin(n * 43758.5453123) * 43758.5453123); }
float valueNoise(vec2 uv) {
  vec2 i = floor(uv);
  vec2 f = fract(uv);
  float a = random(i);
  float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0));
  float d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float raysShape(vec2 uv, float r, float freq, float density) {
  float a = atan(uv.y, uv.x);
  float n_left = pow(valueNoise(vec2(a * freq, r)), density);
  float n_right = pow(valueNoise(vec2(mod(a, TWO_PI) * freq, r)), density);
  return mix(n_right, n_left, smoothstep(-.15, .15, uv.x));
}

void main() {
  vec2 uv = v_objectUV;
  float t = .2 * u_time;
  float radius = length(uv);
  float spots = 5. * abs(u_spotty);
  float density = 4. - 3. * clamp(u_density, 0., 1.);
  float middleShape = pow(u_midIntensity, .3) * smoothstep(abs(u_midSize), 0.02 * abs(u_midSize), 3.0 * radius);
  middleShape = pow(middleShape, 5.0);

  // The rays add up, each colour on top of the last.
  vec3 color = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    vec2 rotatedUV = rotate(uv, float(i) + 1.0);
    float r1 = radius * (1.0 + 0.4 * float(i)) - 3.0 * t;
    float r2 = 0.5 * radius * (1.0 + spots) - 2.0 * t;
    float f = mix(1.0, 3.0 + 0.5 * float(i), hash(float(i) + 10.0)) * u_frequency;
    float ray = raysShape(rotatedUV, r1, 5.0 * f, density);
    ray *= raysShape(rotatedUV, r2, 4.0 * f, density);
    ray += (1. + 4. * ray) * middleShape;
    ray = clamp(ray, 0.0, 1.0);
    color += u_colors[i].rgb * u_colors[i].a * ray;
  }
  color = clamp(color, 0.0, 1.0);
  color += 1. / 256. * (fract(sin(dot(.014 * gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453123) - .5);
  fragColor = vec4(color, 1.0);
}`;

/** The rays, filling their parent. They hold still for visitors who prefer less motion, and only run while on screen. */
export function GodRays({ still = false, className }: { still?: boolean; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    // The last frame is kept, so the carousel can take a picture of the rays when its cards bend.
    const gl = canvas?.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
    if (!canvas || !gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const at = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform4fv(at("u_colors"), FLOWERS.colors.flatMap(([r, g, b]) => [r / 255, g / 255, b / 255, 1]));
    gl.uniform1f(at("u_frequency"), FLOWERS.frequency);
    gl.uniform1f(at("u_spotty"), FLOWERS.spotty);
    gl.uniform1f(at("u_midSize"), FLOWERS.midSize);
    gl.uniform1f(at("u_midIntensity"), FLOWERS.midIntensity);
    gl.uniform1f(at("u_density"), FLOWERS.density);
    gl.uniform2f(at("u_offset"), FLOWERS.offsetX, FLOWERS.offsetY);
    const resolution = at("u_resolution");
    const time = at("u_time");

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 2) * RESOLUTION;
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolution, canvas.width, canvas.height);
    };
    const draw = (seconds: number) => {
      gl.uniform1f(time, seconds * FLOWERS.speed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    let frame = 0;
    let visible = true;
    const start = performance.now();
    const loop = (now: number) => {
      draw((now - start) / 1000);
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (still) draw(0);
      else if (visible) frame = requestAnimationFrame(loop);
    };

    // Redrawn straight away: resizing clears the canvas, and on the carousel's opening the card resizes every frame.
    const sizer = new ResizeObserver(() => {
      resize();
      draw(still ? 0 : (performance.now() - start) / 1000);
    });
    sizer.observe(canvas);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    watcher.observe(canvas);
    resize();
    run();

    return () => {
      cancelAnimationFrame(frame);
      sizer.disconnect();
      watcher.disconnect();
      // Free what was built but keep the context: a canvas only ever has the one, so losing it would leave
      // nothing to draw with if the effect runs again on the same canvas.
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [still]);

  return <canvas ref={canvasRef} aria-hidden className={className} />;
}
