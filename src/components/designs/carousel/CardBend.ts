import * as THREE from "three";

// ---- Tuning ----
const BEND_STRENGTH = 2.6; // how far the cards are dragged out of shape for a given speed
const MAX_BEND = 0.22; // the furthest a card's middle is dragged, as a share of its width - past this it gets hard to read
const BLUR_STRENGTH = 0.18; // how far the motion blur smears for a given speed
const MAX_BLUR = 0.06; // the most it smears, as a share of the card's width
const SPRING = 90; // stiffness of the spring that eases the cards back to flat
const SPRING_DAMPING = 0.7; // under 1, it settles with the slightest give
const VELOCITY_SMOOTHING = 0.2; // per frame
// The bent copies take over once the bend is this strong (as a share of a card's width) - too slight to see the
// switch - and hand back to the real cards once it has eased back under REST.
const TAKE_OVER = 0.01;
const REST = 0.002;

const VERTEX = /* glsl */ `
uniform float uBend;
varying vec2 vUv;
const float PI = 3.14159265;

void main() {
  vUv = uv;
  vec3 p = position;
  // The card's middle is dragged along the way it's moving while its top and bottom corners trail behind, pulling
  // it into a crescent. The strip moves left when uBend > 0.
  p.x -= uBend * sin(PI * uv.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform sampler2D uTex;
uniform float uBlur;
varying vec2 vUv;

void main() {
  // Smeared along the way the strip is moving, and not at all at rest.
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    sum += texture2D(uTex, vec2(clamp(vUv.x + (float(i) / 6.0 - 0.5) * uBlur, 0.0, 1.0), vUv.y)).rgb;
  }
  gl_FragColor = vec4(sum / 7.0, 1.0);
}`;

/** Where a card is drawn: which card of the set it is, its centre's offset from the middle of the strip (and how
 * far towards the viewer), how far it's turned, and its size - all in CSS pixels, as the page draws it. */
export type Placement = { item: number; x: number; z: number; angle: number; width: number; height: number };

/**
 * The cards bending like paper as the strip moves: the faster it goes, the further each card's middle is dragged
 * ahead of its corners, and the more it blurs. The bent copies are drawn in WebGL over the strip, from pictures of the
 * cards, and only while they're bent at all - at rest the real cards show.
 */
export class CardBend {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  private geometry = new THREE.PlaneGeometry(1, 1, 32, 32);
  private shared = {
    uBend: { value: 0 },
    uBlur: { value: 0 },
  };
  private materials: THREE.ShaderMaterial[] = [];
  private textures: THREE.CanvasTexture[] = [];
  private meshes: THREE.Mesh[] = [];
  private velocity = 0;
  private bend = 0;
  private bendSpeed = 0;
  /** Whether the bent copies are showing. */
  active = false;

  constructor(host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.canvas = this.renderer.domElement;
    host.appendChild(this.canvas);
  }

  /** Sets the picture card `item` of the set is drawn from. */
  setArt(item: number, art: HTMLCanvasElement) {
    const texture = this.textures[item];
    if (texture && texture.image === art) {
      texture.needsUpdate = true;
      return;
    }
    texture?.dispose();
    const next = new THREE.CanvasTexture(art);
    next.colorSpace = THREE.NoColorSpace; // drawn as is, so the colours match the page's exactly
    this.textures[item] = next;
    if (this.materials[item]) this.materials[item].uniforms.uTex.value = next;
  }

  /** Sizes the drawing to `width` x `height` CSS pixels, seen from `perspective` px away like the page's CSS. */
  resize(width: number, height: number, perspective: number) {
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.fov = (2 * Math.atan(height / 2 / perspective) * 180) / Math.PI;
    this.camera.position.z = perspective;
    this.camera.updateProjectionMatrix();
  }

  /** Moves the bend on by `dt` seconds, with the strip moving `speed` cards per 60th of a second. Returns whether
   * the bent copies should show, and whether they've only just taken over. */
  step(dt: number, speed: number) {
    const frames = dt * 60;
    this.velocity += (speed - this.velocity) * (1 - Math.pow(1 - VELOCITY_SMOOTHING, frames));
    const want = Math.max(-MAX_BEND, Math.min(MAX_BEND, this.velocity * BEND_STRENGTH));
    this.bendSpeed += ((want - this.bend) * SPRING - this.bendSpeed * 2 * SPRING_DAMPING * Math.sqrt(SPRING)) * dt;
    this.bend += this.bendSpeed * dt;
    const blur = Math.min(MAX_BLUR, Math.abs(this.velocity) * BLUR_STRENGTH);
    this.shared.uBend.value = this.bend;
    this.shared.uBlur.value = blur;

    const ready = this.textures.length > 0;
    const was = this.active;
    if (!was && ready && Math.abs(this.bend) > TAKE_OVER) this.active = true;
    if (was && Math.abs(this.bend) < REST && blur < REST) this.active = false;
    if (was && !this.active) this.renderer.clear();
    return { active: this.active, started: this.active && !was };
  }

  /** Draws the bent cards where the page has them. */
  draw(placements: Placement[]) {
    placements.forEach((p, k) => {
      const mesh = this.meshes[k] ?? this.addMesh(k);
      const material = this.materialFor(p.item);
      if (!material) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      mesh.material = material;
      mesh.scale.set(p.width, p.height, 1);
      mesh.position.set(p.x, 0, p.z);
      mesh.rotation.y = -p.angle;
    });
    this.meshes.slice(placements.length).forEach((mesh) => (mesh.visible = false));
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geometry.dispose();
    this.materials.forEach((material) => material?.dispose());
    this.textures.forEach((texture) => texture?.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }

  private addMesh(k: number) {
    const mesh = new THREE.Mesh(this.geometry);
    this.meshes[k] = mesh;
    this.scene.add(mesh);
    return mesh;
  }

  private materialFor(item: number) {
    if (!this.textures[item]) return null;
    this.materials[item] ??= new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { ...this.shared, uTex: { value: this.textures[item] } },
    });
    return this.materials[item];
  }
}
