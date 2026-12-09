import * as THREE from 'three';
import { CinematicState, DirectorOverrides } from '../../types/cinematic';

export const ENDGAME_GAUNTLET_WALLPAPER_PATH =
  '/assets/aistudio/wp6650243-avengers-endgame-thanos-wallpapers_04bf29a3.jpg';

interface StoneColorConfig {
  uvX: number;
  uvY: number;
  color: THREE.Color;
  phase: number;
}

// Coordinates & colors of the 6 Infinity Stones painted on the Endgame Gauntlet wallpaper
const GAUNTLET_STONES: readonly StoneColorConfig[] = [
  { uvX: 0.275, uvY: 0.56, color: new THREE.Color('#fb923c'), phase: 0.0 }, // Soul (Orange)
  { uvX: 0.375, uvY: 0.57, color: new THREE.Color('#ef4444'), phase: 1.1 }, // Reality (Red)
  { uvX: 0.502, uvY: 0.58, color: new THREE.Color('#38bdf8'), phase: 2.2 }, // Space (Blue)
  { uvX: 0.635, uvY: 0.56, color: new THREE.Color('#ec4899'), phase: 3.3 }, // Power (Magenta/Violet)
  { uvX: 0.770, uvY: 0.53, color: new THREE.Color('#22c55e'), phase: 4.4 }, // Time (Emerald)
  { uvX: 0.455, uvY: 0.28, color: new THREE.Color('#facc15'), phase: 5.5 }, // Mind (Gold)
];

function fract(x: number): number {
  return x - Math.floor(x);
}

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return fract(n);
}

/**
 * Screen 5 (END SECTION — Scene D):
 * Presents /assets/aistudio/wp6650243-avengers-endgame-thanos-wallpapers_04bf29a3.jpg
 * as an interactive 3D depth-curved Infinity Gauntlet monument with breathing 6-stone
 * harmonic energy ripples, floating paint-splatter cosmic embers, and smooth mouse parallax.
 */
export class EndgameGauntletScene3DSystem {
  public readonly group: THREE.Group;
  public readonly monumentGroup: THREE.Group;

  private wallpaperMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private wallpaperMat: THREE.ShaderMaterial;
  private wallpaperTex: THREE.Texture;

  private embersPoints: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private embersMat: THREE.ShaderMaterial;

  private mindLight: THREE.PointLight;
  private spaceLight: THREE.PointLight;
  private powerLight: THREE.PointLight;

  constructor(isSoftwareGl: boolean) {
    this.group = new THREE.Group();
    this.group.visible = false;

    this.monumentGroup = new THREE.Group();
    this.group.add(this.monumentGroup);

    const loader = new THREE.TextureLoader();
    this.wallpaperTex = loader.load(ENDGAME_GAUNTLET_WALLPAPER_PATH);
    this.wallpaperTex.colorSpace = THREE.SRGBColorSpace;
    this.wallpaperTex.minFilter = THREE.LinearFilter;
    this.wallpaperTex.magFilter = THREE.LinearFilter;

    // 1. 3D Depth-Sculpted Endgame Gauntlet Backdrop with Animated 6-Stone Energy Pulses
    this.wallpaperMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: this.wallpaperTex },
        uTime: { value: 0 },
        uOpacity: { value: 1.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;

          // Gentle amphitheater curvature around the camera
          float nx = (uv.x - 0.5) * 2.0;
          float ny = (uv.y - 0.5) * 2.0;
          pos.z -= (1.0 - (nx * nx * 0.45 + ny * ny * 0.25)) * 1.4;

          // Subtle raised gauntleted silhouette relief toward center
          float centerDome = exp(-((nx * nx) * 1.4 + (ny * ny) * 1.2));
          pos.z += centerDome * 0.85;
          pos.z += sin(uTime * 0.8 + nx * 2.5) * 0.04 * centerDome;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;

        vec3 stonePulse(vec2 uv, vec2 center, vec3 col, float phase) {
          vec2 d = (uv - center) * vec2(1.15, 0.72);
          float dist = length(d);
          float aura = exp(-dist * 11.5);
          float ripple = 0.75 + 0.35 * sin(uTime * 2.3 + phase - dist * 22.0);
          return col * aura * ripple;
        }

        void main() {
          vec2 uv = clamp(vUv, 0.002, 0.998);
          vec3 texCol = texture2D(uMap, uv).rgb;

          // Harmonic stone shimmer aligned with the 6 Infinity Stones in the wallpaper
          vec3 energy = vec3(0.0);
          energy += stonePulse(uv, vec2(0.275, 0.56), vec3(1.0, 0.55, 0.16), 0.0) * 0.24;
          energy += stonePulse(uv, vec2(0.375, 0.57), vec3(1.0, 0.22, 0.22), 1.1) * 0.24;
          energy += stonePulse(uv, vec2(0.502, 0.58), vec3(0.22, 0.72, 1.0), 2.2) * 0.26;
          energy += stonePulse(uv, vec2(0.635, 0.56), vec3(0.95, 0.25, 0.65), 3.3) * 0.24;
          energy += stonePulse(uv, vec2(0.770, 0.53), vec3(0.20, 0.92, 0.45), 4.4) * 0.24;
          energy += stonePulse(uv, vec2(0.455, 0.28), vec3(1.0, 0.82, 0.18), 5.5) * 0.30;

          // Subtle luminance boost on metallic gold knuckles during pulse peaks
          float luma = dot(texCol, vec3(0.299, 0.587, 0.114));
          float shimmer = 1.0 + 0.08 * sin(uTime * 1.4 + uv.x * 4.0) * smoothstep(0.35, 0.9, luma);

          vec3 finalCol = texCol * shimmer + energy;
          gl_FragColor = vec4(finalCol, uOpacity);
        }
      `,
    });

    const planeGeo = new THREE.PlaneGeometry(24.5, 14.5, 40, 26);
    this.wallpaperMesh = new THREE.Mesh(planeGeo, this.wallpaperMat);
    this.wallpaperMesh.position.set(0, 0.05, -3.2);
    this.monumentGroup.add(this.wallpaperMesh);

    // 2. Dynamic Accent PointLights echoing the Gauntlet's Mind, Space, and Power stones
    this.mindLight = new THREE.PointLight('#facc15', 2.2, 16);
    this.mindLight.position.set(-0.5, -1.5, 1.2);
    this.group.add(this.mindLight);

    this.spaceLight = new THREE.PointLight('#38bdf8', 1.8, 16);
    this.spaceLight.position.set(0.1, 1.4, 1.2);
    this.group.add(this.spaceLight);

    this.powerLight = new THREE.PointLight('#ec4899', 1.6, 16);
    this.powerLight.position.set(2.4, 0.8, 1.2);
    this.group.add(this.powerLight);

    // 3. Floating 6-Color Cosmic Paint-Splatter & Gold Dust Motes
    const moteCount = isSoftwareGl ? 120 : 240;
    const positions = new Float32Array(moteCount * 3);
    const colors = new Float32Array(moteCount * 3);
    const phases = new Float32Array(moteCount);

    for (let i = 0; i < moteCount; i++) {
      const stone = GAUNTLET_STONES[i % GAUNTLET_STONES.length];
      const spreadX = (hash3(i, 1.2, 3.4) - 0.5) * 16.0;
      const spreadY = (hash3(i, 5.6, 7.8) - 0.5) * 9.5;
      positions[i * 3] = spreadX;
      positions[i * 3 + 1] = spreadY;
      positions[i * 3 + 2] = -2.2 + hash3(i, 9.1, 2.3) * 4.5;

      colors[i * 3] = stone.color.r;
      colors[i * 3 + 1] = stone.color.g;
      colors[i * 3 + 2] = stone.color.b;
      phases[i] = hash3(i, 4.5, 6.7) * Math.PI * 2;
    }

    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    moteGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    moteGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.embersMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aPhase;
        uniform float uTime;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = aColor;
          vec3 pos = position;
          float life = fract(uTime * 0.14 + aPhase * 0.15915);
          pos.y += (life - 0.5) * 2.2;
          pos.x += sin(uTime * 0.9 + aPhase) * 0.35;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vAlpha = sin(life * 3.14159) * (0.45 + 0.45 * sin(uTime * 3.2 + aPhase));
          gl_PointSize = clamp(24.0 / -mvPos.z, 2.0, 5.6);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.0);
          gl_FragColor = vec4(vColor, glow * vAlpha * 0.85);
        }
      `,
    });

    this.embersPoints = new THREE.Points(moteGeo, this.embersMat);
    this.group.add(this.embersPoints);
  }

  public update(
    elapsedTime: number,
    state: CinematicState,
    overrides: DirectorOverrides,
    pointerX: number,
    pointerY: number
  ) {
    const activeProgress = Math.max(
      state.endTransitionProgress || 0,
      state.endRevealProgress || 0
    );

    this.group.visible = activeProgress > 0.001;
    if (!this.group.visible) return;

    this.wallpaperMat.uniforms.uTime.value = overrides.reducedMotion
      ? 0
      : elapsedTime;
    this.embersMat.uniforms.uTime.value = overrides.reducedMotion
      ? 0
      : elapsedTime;

    if (!overrides.reducedMotion) {
      this.monumentGroup.position.set(-pointerX * 0.42, -pointerY * 0.24, 0);
      this.monumentGroup.rotation.y = pointerX * 0.042;
      this.monumentGroup.rotation.x = -pointerY * 0.024;

      this.mindLight.intensity = 1.8 + Math.sin(elapsedTime * 2.2) * 0.65;
      this.spaceLight.intensity = 1.5 + Math.cos(elapsedTime * 2.5) * 0.55;
      this.powerLight.intensity = 1.4 + Math.sin(elapsedTime * 2.8 + 1.4) * 0.55;
    }
  }

  public dispose() {
    this.wallpaperMat.dispose();
    this.wallpaperTex.dispose();
    this.embersMat.dispose();
    this.wallpaperMesh.geometry.dispose();
    this.embersPoints.geometry.dispose();
  }
}
