import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  TubeGeometry,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import { buildCity, END, PITCH, RouteKind, routePoints, START, ZONES } from './city-plan';

// Scène 3D légère (environ 12 appels de dessin, aucune texture ni modèle à télécharger).
// Ce fichier est chargé à la demande : voir city-scene.ts.

const CYAN = new Vector3(0.23, 0.84, 1);
const RED = new Vector3(1, 0.31, 0.39);
const GREEN = new Vector3(0.07, 0.72, 0.42);

const GLSL_COMMON = /* glsl */ `
  uniform vec3 uZones[2];
  uniform float uTime;
  uniform float uScan;
  const vec3 BG = vec3(0.020, 0.043, 0.102);
  const vec3 CYAN = vec3(0.23, 0.84, 1.0);
  const vec3 BLUE = vec3(0.145, 0.388, 1.0);
  const vec3 RED = vec3(1.0, 0.31, 0.39);
  float risk(vec2 p) {
    float k = 0.0;
    for (int i = 0; i < 2; i++) {
      k = max(k, 1.0 - smoothstep(uZones[i].z * 0.75, uZones[i].z * 1.15, distance(p, uZones[i].xy)));
    }
    return k;
  }
  float scan(vec2 p) {
    float d = (length(p - vec2(-12.0, 8.0)) - uScan) / 1.6;
    return exp(-d * d) * (1.0 - smoothstep(30.0, 46.0, uScan));
  }
`;

const BUILDING_VERTEX = /* glsl */ `
  attribute float aSeed;
  uniform float uRise;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vScale;
  varying vec2 vUv;
  varying vec2 vCenter;
  varying float vSeed;
  void main() {
    vScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vCenter = instanceMatrix[3].xz;
    float g = clamp((uRise - length(vCenter) / 28.0 * 0.6) / 0.4, 0.0, 1.0);
    g = 1.0 - pow(1.0 - g, 3.0);
    vec4 world = instanceMatrix * vec4(position, 1.0);
    world.y *= g;
    vWorld = world.xyz;
    vNormalW = normal;
    vUv = uv;
    vSeed = aSeed;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const BUILDING_FRAGMENT = /* glsl */ `
  ${GLSL_COMMON}
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec3 vScale;
  varying vec2 vUv;
  varying vec2 vCenter;
  varying float vSeed;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    vec3 n = abs(vNormalW);
    vec2 dims = n.y > 0.5 ? vScale.xz : (n.x > 0.5 ? vScale.zy : vScale.xy);
    vec2 p = vUv * dims;
    float shade = n.y > 0.5 ? 1.25 : (n.x > 0.5 ? 0.55 : 0.8);
    vec3 color = mix(vec3(0.027, 0.067, 0.155), vec3(0.075, 0.16, 0.34), clamp(vWorld.y / 6.0, 0.0, 1.0)) * shade;

    float k = risk(vCenter);
    vec3 accent = mix(mix(BLUE, CYAN, clamp(vWorld.y / 5.0, 0.0, 1.0)), RED, k);

    if (n.y < 0.5) {
      vec2 cell = vec2(0.27, 0.36);
      vec2 grid = p / cell;
      vec2 f = fract(grid);
      float detail = 1.0 - smoothstep(0.25, 0.75, max(fwidth(grid.x), fwidth(grid.y)));
      float lit = step(0.74, hash(floor(grid) + vSeed * 91.0 + n.x * 7.0));
      float win = lit * step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.75);
      color += accent * win * 0.55 * detail;
    }

    vec2 e = min(p, dims - p);
    float edgeDist = min(e.x, e.y);
    float w = fwidth(edgeDist);
    float edge = 1.0 - smoothstep(0.012, 0.012 + w * 1.5, edgeDist);
    color += accent * edge * (n.y > 0.5 ? 0.55 : 0.22);
    color += CYAN * scan(vWorld.xz) * (0.12 + edge * 0.5);

    float fade = smoothstep(12.0, 24.0, length(vCenter));
    gl_FragColor = vec4(mix(color, BG, fade), 1.0);
  }
`;

const GROUND_VERTEX = /* glsl */ `
  varying vec2 vP;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vP = world.xz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const GROUND_FRAGMENT = /* glsl */ `
  ${GLSL_COMMON}
  uniform vec4 uAvenue;
  varying vec2 vP;
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
  }
  void main() {
    vec2 g = abs(fract(vP / ${PITCH.toFixed(1)} + 0.5) - 0.5) * ${PITCH.toFixed(1)};
    float street = min(min(g.x, g.y), segment(vP, uAvenue.xy, uAvenue.zw));
    float w = fwidth(street);
    float road = 1.0 - smoothstep(0.42, 0.5 + w, street);
    float curb = 1.0 - smoothstep(0.02, 0.04 + w * 1.5, abs(street - 0.46));
    vec3 color = mix(BG * 1.25, vec3(0.04, 0.085, 0.19), road);
    color += BLUE * curb * 0.28;

    for (int i = 0; i < 2; i++) {
      float d = distance(vP, uZones[i].xy) / uZones[i].z;
      float inside = 1.0 - smoothstep(0.96, 1.0, d);
      float pulse = fract(uTime * 0.28 + float(i) * 0.5);
      float ring = exp(-pow((d - pulse) * 14.0, 2.0)) * (1.0 - pulse);
      float border = exp(-pow((d - 1.0) * 26.0, 2.0));
      color += RED * (inside * (0.1 + 0.14 * d) + ring * 0.5 + border * 0.75);
    }
    color += CYAN * scan(vP) * (0.16 + curb * 0.6);

    float alpha = 1.0 - smoothstep(13.0, 26.0, length(vP));
    gl_FragColor = vec4(color, alpha);
  }
`;

const ROUTE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ROUTE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float flow = pow(0.5 + 0.5 * sin(vUv.x * 70.0 - uTime * 4.0), 6.0);
    gl_FragColor = vec4(uColor * (0.85 + flow * 0.6), uOpacity);
  }
`;

const WALL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float a = pow(1.0 - vUv.y, 2.2) * (0.3 + 0.08 * sin(uTime * 1.8));
    gl_FragColor = vec4(1.0, 0.31, 0.39, a);
  }
`;

const GLOW_VERTEX = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  uniform float uScale;
  varying vec3 vColor;
  void main() {
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

// Circulation : chaque point avance seul le long de sa rue, calculé par la carte graphique
const TRAFFIC_VERTEX = /* glsl */ `
  attribute vec4 aLane; // x, z, direction x, direction z
  attribute vec2 aMove; // vitesse, décalage
  uniform float uScale;
  uniform float uTime;
  varying vec3 vColor;
  void main() {
    float t = mod(aMove.y + uTime * aMove.x, 40.0) - 20.0;
    vec3 p = vec3(aLane.x + aLane.z * t, 0.12, aLane.y + aLane.w * t);
    float fade = 1.0 - smoothstep(10.0, 19.0, length(p.xz));
    vColor = mix(vec3(0.55, 0.8, 1.0), vec3(0.35, 0.5, 1.0), step(1.7, aMove.x)) * fade * 0.8;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = 0.42 * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(max(0.0, 1.0 - d), 2.0) + 0.8 * (1.0 - smoothstep(0.18, 0.3, d));
    gl_FragColor = vec4(vColor * a, a);
  }
`;

interface RouteView {
  curve: CatmullRomCurve3;
  geometry: TubeGeometry;
  materials: ShaderMaterial[];
  progress: number;
  strength: number;
  delay: number;
}

const TUBE_SEGMENTS = 220;
const TUBE_SIDES = 6;

export class CityEngine {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 1, 120);
  private readonly shared = {
    uTime: { value: 0 },
    uRise: { value: 0 },
    uScan: { value: 60 },
    uScale: { value: 800 },
    uZones: { value: ZONES.map((zone) => new Vector3(zone.x, zone.z, zone.r)) },
  };
  private readonly routes: Record<RouteKind, RouteView>;
  private readonly glow: BufferGeometry;
  private readonly pin: Mesh;
  private readonly pointer = new Vector2();
  private readonly pointerTarget = new Vector2();

  private active: RouteKind = 'safe';
  private frame = 0;
  private last = 0;
  private elapsed = 0;
  private travel = 0;
  private ratio = 1;
  private slowFrames = 0;
  private shift = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.ratio = Math.min(devicePixelRatio || 1, 1.5);

    this.addGround();
    this.addBuildings();
    this.addZones();
    this.addTraffic();
    this.routes = { direct: this.addRoute('direct', 1.3), safe: this.addRoute('safe', 2.3) };
    this.pin = this.addPin();
    this.glow = this.addGlow();
  }

  setRoute(kind: RouteKind): void {
    if (kind === this.active) {
      return;
    }
    this.active = kind;
    this.travel = 0;
    this.routes[kind].progress = 0;
    this.routes[kind].delay = 0;
    if (kind === 'safe') {
      this.shared.uScan.value = 0; // l'analyse repart du point de départ
    }
  }

  setPointer(x: number, y: number): void {
    this.pointerTarget.set(x, y);
  }

  // shift : décalage horizontal de la ville, en fraction de la largeur
  resize(width: number, height: number, shift: number): void {
    if (!width || !height) {
      return;
    }
    this.shift = shift;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.setViewOffset(width, height, -width * shift, 0, width, height);
    this.camera.updateProjectionMatrix();
    this.shared.uScale.value =
      (height * this.ratio) / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
  }

  start(): void {
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }
  }

  stop(): void {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  dispose(): void {
    this.stop();
    this.scene.traverse((object) => {
      const mesh = object as Partial<Mesh>;
      mesh.geometry?.dispose();
      for (const material of [mesh.material ?? []].flat()) {
        material.dispose();
      }
      if (object instanceof InstancedMesh) {
        object.dispose();
      }
    });
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  private readonly tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick);
    const raw = (now - this.last) / 1000;
    this.last = now;
    this.adaptQuality(raw);
    this.update(Math.min(raw, 0.05));
    this.renderer.render(this.scene, this.camera);
  };

  // Machine lente : on baisse la résolution plutôt que de saccader
  private adaptQuality(delta: number): void {
    this.slowFrames =
      delta > 0.034 && delta < 0.5 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 2);
    if (this.slowFrames > 40 && this.ratio > 0.75) {
      this.ratio = Math.max(0.75, this.ratio - 0.25);
      this.slowFrames = 0;
      this.resize(this.canvas.clientWidth, this.canvas.clientHeight, this.shift);
    }
  }

  private update(delta: number): void {
    this.elapsed += delta;
    const time = this.elapsed;
    this.shared.uTime.value = time;
    this.shared.uRise.value = Math.min(1, time / 1.8);
    this.shared.uScan.value = Math.min(60, this.shared.uScan.value + delta * 16);
    if (time >= 1.9 && time - delta < 1.9) {
      this.shared.uScan.value = 0;
    }

    for (const kind of ['direct', 'safe'] as const) {
      const route = this.routes[kind];
      route.delay -= delta;
      if (route.delay <= 0) {
        route.progress = Math.min(1, route.progress + delta / 1.6);
      }
      const eased = 1 - Math.pow(1 - route.progress, 2);
      route.geometry.setDrawRange(0, Math.floor(eased * TUBE_SEGMENTS) * TUBE_SIDES * 6);
      const target = kind === this.active ? 1 : 0.16;
      route.strength += (target - route.strength) * Math.min(1, delta * 5);
      route.materials[0].uniforms['uOpacity'].value = route.strength;
      route.materials[1].uniforms['uOpacity'].value = route.strength * 0.28;
    }

    this.moveTraveler(delta);
    this.pin.rotation.y = time * 0.7;
    this.pin.position.y = 2.1 + Math.sin(time * 1.8) * 0.16;

    this.pointer.lerp(this.pointerTarget, Math.min(1, delta * 3));
    const angle = -0.2 + Math.sin(time * 0.12) * 0.07 + this.pointer.x * 0.09;
    this.camera.position.set(Math.sin(angle) * 50, 33 - this.pointer.y * 2.4, Math.cos(angle) * 50);
    this.camera.lookAt(0, 0, 0.5);
  }

  private moveTraveler(delta: number): void {
    const route = this.routes[this.active];
    const position = this.glow.getAttribute('position');
    if (route.progress < 1) {
      this.travel = 0;
      position.setY(0, -50); // caché sous la ville
    } else {
      this.travel = (this.travel + delta / 9) % 1;
      const point = route.curve.getPointAt(this.travel);
      position.setXYZ(0, point.x, 0.35, point.z);
      const color = this.active === 'safe' ? CYAN : RED;
      this.glow.getAttribute('aColor').setXYZ(0, color.x, color.y, color.z);
      this.glow.getAttribute('aColor').needsUpdate = true;
    }
    position.needsUpdate = true;
  }

  private addGround(): void {
    const geometry = new PlaneGeometry(60, 60);
    geometry.rotateX(-Math.PI / 2);
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        vertexShader: GROUND_VERTEX,
        fragmentShader: GROUND_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          ...this.shared,
          uAvenue: { value: new Vector4(START.x, START.z, END.x, END.z) },
        },
      }),
    );
    mesh.renderOrder = -1;
    this.scene.add(mesh);
  }

  private addBuildings(): void {
    const city = buildCity();
    const geometry = new BoxGeometry(1, 1, 1);
    geometry.translate(0, 0.5, 0);
    const mesh = new InstancedMesh(
      geometry,
      new ShaderMaterial({
        vertexShader: BUILDING_VERTEX,
        fragmentShader: BUILDING_FRAGMENT,
        uniforms: { ...this.shared },
      }),
      city.length,
    );
    const matrix = new Matrix4();
    const seeds = new Float32Array(city.length);
    city.forEach((building, index) => {
      matrix.makeScale(building.w, building.h, building.d);
      matrix.setPosition(building.x, 0, building.z);
      mesh.setMatrixAt(index, matrix);
      seeds[index] = building.seed;
    });
    geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 1));
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  private addZones(): void {
    const material = new ShaderMaterial({
      vertexShader: ROUTE_VERTEX,
      fragmentShader: WALL_FRAGMENT,
      uniforms: { uTime: this.shared.uTime },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
    });
    for (const zone of ZONES) {
      const wall = new Mesh(new CylinderGeometry(zone.r, zone.r, 2.6, 48, 1, true), material);
      wall.position.set(zone.x, 1.3, zone.z);
      this.scene.add(wall);
    }
  }

  private addTraffic(): void {
    const lanes: number[] = [];
    const moves: number[] = [];
    for (let i = 0; i < 72; i++) {
      const street = ((i % 9) - 4) * PITCH;
      const sign = i % 2 ? 1 : -1;
      const offset = street + sign * 0.2;
      lanes.push(...(i % 4 < 2 ? [offset, 0, 0, sign] : [0, offset, sign, 0]));
      moves.push(0.8 + ((i * 37) % 11) / 8, (i * 13.7) % 40);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(72 * 3), 3));
    geometry.setAttribute('aLane', new Float32BufferAttribute(lanes, 4));
    geometry.setAttribute('aMove', new Float32BufferAttribute(moves, 2));
    this.addPoints(geometry, TRAFFIC_VERTEX);
  }

  private addRoute(kind: RouteKind, delay: number): RouteView {
    const height = kind === 'safe' ? 0.2 : 0.16;
    const curve = new CatmullRomCurve3(
      routePoints(kind).map((point) => new Vector3(point.x, height, point.z)),
      false,
      'centripetal',
    );
    curve.arcLengthDivisions = 400;
    const geometry = new TubeGeometry(curve, TUBE_SEGMENTS, 0.15, TUBE_SIDES);
    geometry.setDrawRange(0, 0);

    const material = (seeThrough: boolean): ShaderMaterial =>
      new ShaderMaterial({
        vertexShader: ROUTE_VERTEX,
        fragmentShader: ROUTE_FRAGMENT,
        uniforms: {
          uTime: this.shared.uTime,
          uColor: { value: kind === 'safe' ? CYAN : RED },
          uOpacity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        depthTest: !seeThrough,
      });
    // Deux passes : le trait normal, et une version discrète visible à travers les immeubles
    const materials = [material(false), material(true)];
    for (const item of materials) {
      const mesh = new Mesh(geometry, item);
      mesh.renderOrder = 2;
      this.scene.add(mesh);
    }
    return { curve, geometry, materials, progress: 0, strength: 0, delay };
  }

  // Arrivée : l'hexagone vert du logo SafeRoute
  private addPin(): Mesh {
    const mesh = new Mesh(
      new CylinderGeometry(0.95, 0.95, 0.34, 6),
      new ShaderMaterial({
        vertexShader: /* glsl */ `
          varying vec3 vN;
          void main() {
            vN = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vN;
          void main() {
            float light = 0.72 + 0.45 * max(0.0, dot(vN, normalize(vec3(0.4, 0.8, 0.5))));
            gl_FragColor = vec4(vec3(0.07, 0.72, 0.42) * light, 1.0);
          }
        `,
      }),
    );
    mesh.geometry.rotateX(Math.PI / 2);
    mesh.position.set(END.x, 2.1, END.z);
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    return mesh;
  }

  // Points lumineux : voyageur, départ, arrivée
  private addGlow(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute([0, -50, 0, START.x, 0.3, START.z, END.x, 0.3, END.z], 3),
    );
    geometry.setAttribute(
      'aColor',
      new Float32BufferAttribute([...CYAN.toArray(), 1, 1, 1, ...GREEN.toArray()], 3),
    );
    geometry.setAttribute('aSize', new Float32BufferAttribute([2.6, 1.7, 3], 1));
    this.addPoints(geometry, GLOW_VERTEX).renderOrder = 4;
    return geometry;
  }

  private addPoints(geometry: BufferGeometry, vertexShader: string): Points {
    const points = new Points(
      geometry,
      new ShaderMaterial({
        vertexShader,
        fragmentShader: GLOW_FRAGMENT,
        uniforms: { uScale: this.shared.uScale, uTime: this.shared.uTime },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    points.frustumCulled = false;
    this.scene.add(points);
    return points;
  }
}
