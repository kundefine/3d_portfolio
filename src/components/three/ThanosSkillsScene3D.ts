import * as THREE from 'three';
import { CinematicState, DirectorOverrides } from '../../types/cinematic';
import { SKILLS_CATALOG, SkillCatalogItem } from '../../data/skillsCatalog';
import captainAmericaCosmicUrl from '../../assets/images/captain_america_cosmic_1796830111520.jpg';

export const THANOS_THRONE_IMAGE_PATH =
  '/assets/aistudio/Thanos-Chair-Throne_8d611bb4.jpg';

export const CAPTAIN_AMERICA_COSMIC_URL: string = captainAmericaCosmicUrl;

interface AsteroidOrbiterData {
  angle: number;
  radiusX: number;
  radiusZ: number;
  yOffset: number;
  orbitSpeed: number;
  scale: number;
  rotAxis: THREE.Vector3;
  rotSpeed: number;
}

interface Skill3DBeaconNode {
  skill: SkillCatalogItem;
  rootGroup: THREE.Group;
  frameEdgeMat: THREE.LineBasicMaterial;
  frontMat: THREE.MeshBasicMaterial;
  extrudeBackMat: THREE.MeshBasicMaterial;
  orbitAngle: number;
  verticalPhase: number;
}

const _dummyObj = new THREE.Object3D();
const _stoneColorTarget = new THREE.Color('#00e5ff');

function fract(x: number): number {
  return x - Math.floor(x);
}

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return fract(n);
}

/**
 * Lofted cross-section profile station for the futuristic hypersonic stealth aircraft
 * matching /assets/aistudio/aircarft_6ac567d8.png
 */
interface FuselageStation {
  z: number;
  halfWidth: number;
  topY: number;
  chineY: number;
  bottomY: number;
  ridgeWidthFactor?: number;
}

function buildLoftedTriangulatedGeometry(
  stations: FuselageStation[],
  radialSegments = 14
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const numStations = stations.length;
  const ringVerts = radialSegments;

  for (let s = 0; s < numStations; s++) {
    const st = stations[s];
    const u = s / Math.max(1, numStations - 1);
    const ridgeFactor = st.ridgeWidthFactor ?? 0.52;

    for (let r = 0; r < ringVerts; r++) {
      const theta = (r / ringVerts) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const absSin = Math.abs(sinT);
      const signX = sinT >= 0 ? 1 : -1;

      let x = signX * Math.pow(absSin, 0.82) * st.halfWidth;
      let y = 0;

      if (cosT >= 0) {
        const crown = Math.pow(cosT, 0.75 + (1.0 - ridgeFactor) * 0.6);
        y = THREE.MathUtils.lerp(st.chineY, st.topY, crown);
        if (cosT > 0.65) {
          x *= 0.85 + ridgeFactor * 0.15;
        }
      } else {
        const belly = Math.pow(-cosT, 0.72);
        y = THREE.MathUtils.lerp(st.chineY, st.bottomY, belly);
      }

      positions.push(x, y, st.z);
      uvs.push(u, r / ringVerts);
    }
  }

  for (let s = 0; s < numStations - 1; s++) {
    const rowA = s * ringVerts;
    const rowB = (s + 1) * ringVerts;

    for (let r = 0; r < ringVerts; r++) {
      const nextR = (r + 1) % ringVerts;
      const a0 = rowA + r;
      const a1 = rowA + nextR;
      const b0 = rowB + r;
      const b1 = rowB + nextR;

      if (r < ringVerts / 2) {
        indices.push(a0, b0, b1);
        indices.push(a0, b1, a1);
      } else {
        indices.push(a0, b0, a1);
        indices.push(a1, b0, b1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildTriangulatedAirfoilWing(
  rootLeadingZ: number,
  rootTrailingZ: number,
  rootX: number,
  rootY: number,
  rootThickness: number,
  tipLeadingZ: number,
  tipTrailingZ: number,
  tipX: number,
  tipY: number,
  tipThickness: number,
  spanSteps = 6,
  chordSteps = 5
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const ringCols = chordSteps * 2;

  for (let i = 0; i <= spanSteps; i++) {
    const s = i / spanSteps;
    const leadZ = THREE.MathUtils.lerp(rootLeadingZ, tipLeadingZ, s);
    const trailZ = THREE.MathUtils.lerp(rootTrailingZ, tipTrailingZ, s);
    const x = THREE.MathUtils.lerp(rootX, tipX, s);
    const baseY = THREE.MathUtils.lerp(rootY, tipY, s);
    const thick = THREE.MathUtils.lerp(rootThickness, tipThickness, s);

    for (let j = 0; j < ringCols; j++) {
      const angle = (j / ringCols) * Math.PI * 2;
      const c = 0.5 - 0.5 * Math.cos(angle);
      const z = THREE.MathUtils.lerp(leadZ, trailZ, c);
      const camberEnv = Math.sin(Math.PI * Math.pow(c, 0.72));
      const yOffset = Math.sin(angle) * thick * 0.5 * camberEnv;

      positions.push(x, baseY + yOffset, z);
    }
  }

  for (let i = 0; i < spanSteps; i++) {
    const rowA = i * ringCols;
    const rowB = (i + 1) * ringCols;

    for (let j = 0; j < ringCols; j++) {
      const nextJ = (j + 1) % ringCols;
      const a0 = rowA + j;
      const a1 = rowA + nextJ;
      const b0 = rowB + j;
      const b1 = rowB + nextJ;

      indices.push(a0, b0, b1);
      indices.push(a0, b1, a1);
    }
  }

  const tipStart = spanSteps * ringCols;
  for (let j = 1; j < chordSteps - 1; j++) {
    const topIdx = tipStart + j;
    const nextTopIdx = tipStart + j + 1;
    const botIdx = tipStart + (ringCols - j);
    indices.push(tipStart, topIdx, nextTopIdx);
    indices.push(tipStart, nextTopIdx, botIdx);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Screen 3 (MY SKILLS Section):
 * 1. 3D Panoramic Deep-Space Galaxy Dome (extracted from Thanos-Chair-Throne_8d611bb4.jpg).
 * 2. 3D Holographic Blue-Neon Wireframe Hypersonic Space Aircraft (aircarft_6ac567d8.png)
 *    with mouse-controlled 3D rotation.
 * 3. 3D Volumetric Orbiting Skill Text & Icon Ring in 3D space displaying all skills
 *    with extruded 3D text, skill logo images, and transparent themed backgrounds.
 */
export class ThanosSkillsScene3DSystem {
  public readonly group: THREE.Group;
  public readonly galaxyDomeGroup: THREE.Group;
  public readonly spacecraftFlightGroup: THREE.Group;
  public readonly spacecraftRotationGroup: THREE.Group;
  public readonly skills3DRingGroup: THREE.Group;

  // 1. 3D Background Galaxy Sky Dome & Blended Cosmic Captain America Centerpiece
  private galaxySkyMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private galaxySkyMat: THREE.ShaderMaterial;
  private captainHeroMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private captainHeroMat: THREE.ShaderMaterial;
  private captainHeroTex: THREE.Texture;

  // 2. 3D Holographic Wireframe Space Aircraft Materials (matching aircarft_6ac567d8.png)
  private holoHullMat!: THREE.ShaderMaterial;
  private holoWireMat!: THREE.LineBasicMaterial;
  private holoFeatureLineMat!: THREE.LineBasicMaterial;
  private holoNodePointsMat!: THREE.ShaderMaterial;
  private thrusterPlumeMat!: THREE.ShaderMaterial;
  private engineGlowLight!: THREE.PointLight;
  private cockpitRimLight!: THREE.PointLight;

  // 3. 3D Volumetric Extruded Skill Text & Icon Beacons in 3D Space
  private skill3DBeacons: Skill3DBeaconNode[] = [];
  private skillTextures: THREE.Texture[] = [];

  // 4. 3D Orbiting Cosmic Asteroid Belt in the Galaxy Background
  private asteroidInstancedMesh: THREE.InstancedMesh;
  private asteroidMat: THREE.MeshStandardMaterial;
  private asteroidData: AsteroidOrbiterData[] = [];
  private readonly asteroidCount: number;

  // Texture & Damped Rotation State
  private galaxyOnlyTex: THREE.Texture;
  private dampedRotY = -0.62;
  private dampedRotX = 0.24;
  private dampedRollZ = -0.08;
  private disposed = false;

  constructor(isSoftwareGl: boolean) {
    this.group = new THREE.Group();
    this.group.visible = false;

    this.galaxyDomeGroup = new THREE.Group();
    this.group.add(this.galaxyDomeGroup);

    // Outer group handles autonomous 3D space flight trajectory (positioned comfortably in upper-center)
    this.spacecraftFlightGroup = new THREE.Group();
    this.spacecraftFlightGroup.position.set(0, 0.35, 2.35);
    this.group.add(this.spacecraftFlightGroup);

    // Inner pivot group handles mouse-controlled 3D rotation (Yaw, Pitch, Bank Roll)
    this.spacecraftRotationGroup = new THREE.Group();
    this.spacecraftFlightGroup.add(this.spacecraftRotationGroup);

    // 3D Orbiting Ring of Extruded Skill Text & Logo Holograms
    this.skills3DRingGroup = new THREE.Group();
    this.skills3DRingGroup.position.set(0, 0.35, 1.45);
    this.group.add(this.skills3DRingGroup);

    this.galaxyOnlyTex = this.createPlaceholderGalaxyTexture();

    // =========================================================================
    // 1. 3D PANORAMIC GALAXY BACKGROUND DOME (ONLY THE GALAXY PART)
    // =========================================================================
    this.galaxySkyMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uGalaxyMap: { value: this.galaxyOnlyTex },
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
        uStoneAccent: { value: new THREE.Color('#ef4444') },
        uStoneBlend: { value: 0.0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        void main() {
          vUv = uv;
          vec3 pos = position;
          float nx = (uv.x - 0.5) * 2.0;
          float ny = (uv.y - 0.5) * 2.0;
          pos.z -= (1.0 - (nx * nx * 0.65 + ny * ny * 0.35)) * 3.6;
          pos.z += sin(uv.x * 6.0 + uTime * 0.35) * 0.18;

          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vWorldPos = worldPos.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uGalaxyMap;
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uStoneAccent;
        uniform float uStoneBlend;

        varying vec2 vUv;

        void main() {
          if (uOpacity < 0.01) discard;

          vec2 driftedUv = vUv + vec2(
            sin(vUv.y * 8.0 + uTime * 0.22) * 0.004,
            cos(vUv.x * 8.0 + uTime * 0.18) * 0.004
          );
          vec4 galCol = texture2D(uGalaxyMap, clamp(driftedUv, 0.01, 0.99));

          float starLuma = max(galCol.r, max(galCol.g, galCol.b));
          float twinkle = 0.85 + 0.35 * sin(uTime * 3.8 + vUv.x * 140.0 + vUv.y * 95.0);
          vec3 nebCol = galCol.rgb * (1.0 + smoothstep(0.65, 0.95, starLuma) * twinkle * 0.5);

          nebCol = mix(nebCol, nebCol * (0.65 + uStoneAccent * 0.85), uStoneBlend * 0.42);

          vec2 d = (vUv - 0.5) * 2.0;
          float vig = 1.0 - smoothstep(0.65, 1.15, length(d * vec2(0.85, 0.95)));

          gl_FragColor = vec4(nebCol * vig * 1.15, uOpacity);
        }
      `,
    });

    const galaxyDomeGeo = new THREE.PlaneGeometry(29.0, 17.5, 48, 32);
    this.galaxySkyMesh = new THREE.Mesh(galaxyDomeGeo, this.galaxySkyMat);
    this.galaxySkyMesh.position.set(0, 0.15, -4.6);
    this.galaxyDomeGroup.add(this.galaxySkyMesh);

    // 1b. Cosmic Captain America Centerpiece Blended Seamlessly with the My Skills Galaxy Theme
    const capTexLoader = new THREE.TextureLoader();
    this.captainHeroTex = capTexLoader.load(CAPTAIN_AMERICA_COSMIC_URL);
    this.captainHeroTex.colorSpace = THREE.SRGBColorSpace;
    this.captainHeroTex.minFilter = THREE.LinearFilter;
    this.captainHeroTex.magFilter = THREE.LinearFilter;

    this.captainHeroMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uCaptainMap: { value: this.captainHeroTex },
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
        uStoneAccent: { value: new THREE.Color('#00e5ff') },
        uStoneBlend: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.z += sin(uTime * 0.72 + uv.y * 2.2) * 0.045;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uCaptainMap;
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uStoneAccent;
        uniform float uStoneBlend;

        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          if (uOpacity < 0.01) discard;

          vec2 uv = clamp(vUv, 0.002, 0.998);
          vec3 origCol = texture2D(uCaptainMap, uv).rgb;

          // Swirling cosmic nebula mist mask so outer rectangular borders completely dissolve
          float nebA = valueNoise(vec2(uv.x * 5.8 - uTime * 0.06, uv.y * 7.2 + uTime * 0.05));
          float nebB = valueNoise(vec2(uv.x * 11.5 + uTime * 0.09, uv.y * 13.0));
          float nebPerturb = (nebA * 0.65 + nebB * 0.35 - 0.5) * 0.14;

          float dx = abs(uv.x - 0.5) * 2.0;
          float horizMask = 1.0 - smoothstep(0.24, 0.90, dx + nebPerturb);
          float topMask = 1.0 - smoothstep(0.72, 0.99, uv.y + nebPerturb * 0.5);
          float bottomMask = smoothstep(0.04, 0.34, uv.y + nebPerturb * 0.5);
          float radialMask = clamp(horizMask * topMask * bottomMask, 0.0, 1.0);

          float luma = dot(origCol, vec3(0.299, 0.587, 0.114));
          float maxCh = max(origCol.r, max(origCol.g, origCol.b));
          float minCh = min(origCol.r, min(origCol.g, origCol.b));
          float chroma = maxCh - minCh;

          // Keep Captain America, shield & glowing nebula wisps vivid while letting dark outer void turn transparent
          float centerWeight = smoothstep(0.72, 0.14, length((uv - vec2(0.5, 0.50)) * vec2(1.22, 0.88)));
          float featureMask = clamp(
            centerWeight * 0.74 +
            smoothstep(0.14, 0.52, luma) * 0.65 +
            smoothstep(0.06, 0.28, chroma) * 0.45,
            0.0,
            1.0
          );

          // Harmonize cosmic glow with the active selected Skill Stone color while preserving skin & shield
          float isCyanGlow = smoothstep(0.08, 0.30, origCol.b - origCol.r) * smoothstep(0.25, 0.85, luma);
          vec3 themedRim = mix(origCol, origCol * (0.65 + uStoneAccent * 0.95), uStoneBlend * 0.42 * (0.4 + isCyanGlow * 0.6));

          // Gentle vibranium shield energy shimmer & cosmic starlight sparkle
          float shieldPulse = 0.88 + 0.22 * sin(uTime * 2.6 + uv.y * 8.0);
          vec3 shieldEnergy = mix(vec3(0.15, 0.85, 1.0), uStoneAccent, uStoneBlend * 0.65);
          vec3 finalCol = themedRim + shieldEnergy * isCyanGlow * 0.16 * shieldPulse;

          float finalAlpha = radialMask * mix(0.12, 0.95, featureMask) * uOpacity;
          gl_FragColor = vec4(finalCol, finalAlpha);
        }
      `,
    });

    // 3:4 aspect ratio centered inside the cosmic galaxy behind the orbiting 3D skill beacons & aircraft
    const captainGeo = new THREE.PlaneGeometry(5.1, 6.8, 20, 24);
    this.captainHeroMesh = new THREE.Mesh(captainGeo, this.captainHeroMat);
    this.captainHeroMesh.position.set(0.0, 0.48, -2.15);
    this.captainHeroMesh.renderOrder = 1;
    this.galaxyDomeGroup.add(this.captainHeroMesh);

    // =========================================================================
    // 2. BUILD 3D HYPERSONIC HOLOGRAPHIC WIREFRAME SPACE AIRCRAFT
    // =========================================================================
    this.buildHypersonicWireframeAircraft();

    // =========================================================================
    // 3. BUILD 3D VOLUMETRIC EXTRUDED SKILL TEXT & ICON RING IN 3D SPACE
    // =========================================================================
    this.build3DSkillTextRing();

    // =========================================================================
    // 4. 3D FLOATING ASTEROID BELT IN THE GALAXY BACKGROUND
    // =========================================================================
    this.asteroidCount = isSoftwareGl ? 90 : 180;
    const astGeo = new THREE.DodecahedronGeometry(0.11, 0);
    this.asteroidMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#271c2b'),
      roughness: 0.78,
      metalness: 0.25,
      flatShading: true,
    });

    this.asteroidInstancedMesh = new THREE.InstancedMesh(
      astGeo,
      this.asteroidMat,
      this.asteroidCount
    );
    this.asteroidInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    for (let i = 0; i < this.asteroidCount; i++) {
      const angle = (i / this.asteroidCount) * Math.PI * 2;
      const radiusX = 4.2 + hash3(i, 1.2, 3.4) * 5.8;
      const radiusZ = 2.2 + hash3(i, 5.6, 7.8) * 3.8;
      const yOffset = (hash3(i, 9.1, 2.3) - 0.5) * 5.6;
      const scale = 0.45 + Math.pow(hash3(i, 4.5, 6.7), 2.0) * 2.1;

      this.asteroidData.push({
        angle,
        radiusX,
        radiusZ,
        yOffset,
        orbitSpeed: 0.04 + hash3(i, 3.1, 8.2) * 0.06,
        scale,
        rotAxis: new THREE.Vector3(
          hash3(i, 2.1, 5.4) - 0.5,
          hash3(i, 7.2, 1.9) - 0.5,
          hash3(i, 4.8, 6.3) - 0.5
        ).normalize(),
        rotSpeed: 0.35 + hash3(i, 8.4, 2.7) * 0.9,
      });
    }
    this.group.add(this.asteroidInstancedMesh);

    this.loadGalaxyBackgroundOnly();
  }

  /**
   * Builds a 3D Orbital Ring of volumetric 3D extruded skill text monuments around the
   * 3D Space Aircraft. Each 3D node features:
   * - Themed transparent glass background (yellow for JavaScript, orange/red for Laravel, etc.)
   * - Official skill logo image rendered onto the 3D hologram
   * - Multi-layered 3D extruded text slices of the skill name floating in 3D space
   */
  private build3DSkillTextRing() {
    const planeW = 1.48;
    const planeH = 0.54;
    const sliceGeo = new THREE.PlaneGeometry(planeW, planeH);
    const frameBoxGeo = new THREE.BoxGeometry(planeW + 0.05, planeH + 0.05, 0.09);
    const frameEdgesGeo = new THREE.EdgesGeometry(frameBoxGeo);

    SKILLS_CATALOG.forEach((skill, idx) => {
      const { frontTex, extrudeTex } = this.create3DSkillBannerTextures(skill);
      this.skillTextures.push(frontTex, extrudeTex);

      const rootGroup = new THREE.Group();

      const frontMat = new THREE.MeshBasicMaterial({
        map: frontTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const extrudeBackMat = new THREE.MeshBasicMaterial({
        map: extrudeTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      // Stack 5 volumetric 3D depth slices along Z so the skill text has true 3D extrusion thickness in WebGL
      const depthOffsets = [-0.048, -0.036, -0.024, -0.012];
      depthOffsets.forEach((zOff) => {
        const depthSlice = new THREE.Mesh(sliceGeo, extrudeBackMat);
        depthSlice.position.z = zOff;
        rootGroup.add(depthSlice);
      });

      // Front primary face with crisp 3D beveled text, themed transparent background & logo
      const frontMesh = new THREE.Mesh(sliceGeo, frontMat);
      frontMesh.position.z = 0.005;
      rootGroup.add(frontMesh);

      // 3D wireframe box frame around the extruded skill text monument
      const frameEdgeMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(skill.themeColor),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
      });
      const frameLines = new THREE.LineSegments(frameEdgesGeo, frameEdgeMat);
      frameLines.position.z = -0.02;
      rootGroup.add(frameLines);

      const orbitAngle = (idx / SKILLS_CATALOG.length) * Math.PI * 2;
      this.skills3DRingGroup.add(rootGroup);

      this.skill3DBeacons.push({
        skill,
        rootGroup,
        frameEdgeMat,
        frontMat,
        extrudeBackMat,
        orbitAngle,
        verticalPhase: idx * 0.9,
      });
    });
  }

  /**
   * Renders a high-DPI 3D extruded text + logo + themed transparent glass texture
   * for a skill, and asynchronously draws the SVG skill icon when loaded.
   */
  private create3DSkillBannerTextures(skill: SkillCatalogItem): {
    frontTex: THREE.CanvasTexture;
    extrudeTex: THREE.CanvasTexture;
  } {
    const w = 512;
    const h = 192;

    const frontCanvas = document.createElement('canvas');
    frontCanvas.width = w;
    frontCanvas.height = h;
    const fCtx = frontCanvas.getContext('2d')!;

    const extrudeCanvas = document.createElement('canvas');
    extrudeCanvas.width = w;
    extrudeCanvas.height = h;
    const eCtx = extrudeCanvas.getContext('2d')!;

    const frontTex = new THREE.CanvasTexture(frontCanvas);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.minFilter = THREE.LinearFilter;
    frontTex.magFilter = THREE.LinearFilter;

    const extrudeTex = new THREE.CanvasTexture(extrudeCanvas);
    extrudeTex.colorSpace = THREE.SRGBColorSpace;
    extrudeTex.minFilter = THREE.LinearFilter;
    extrudeTex.magFilter = THREE.LinearFilter;

    const drawBanner = (iconImg?: HTMLImageElement) => {
      // 1. Draw Front Canvas (Transparent Themed Glass Background + Logo + 3D Extruded Text)
      fCtx.clearRect(0, 0, w, h);

      // Rounded transparent themed background (e.g., yellow for JS, orange/red for Laravel)
      fCtx.save();
      fCtx.beginPath();
      fCtx.roundRect(8, 8, w - 16, h - 16, 26);
      fCtx.fillStyle = skill.transparentBgHover;
      fCtx.fill();

      // Subtle radial theme glow inside the transparent plate
      const grad = fCtx.createRadialGradient(95, h / 2, 10, 180, h / 2, 280);
      grad.addColorStop(0, skill.glowColor);
      grad.addColorStop(1, 'rgba(5, 10, 24, 0.15)');
      fCtx.fillStyle = grad;
      fCtx.fill();

      fCtx.lineWidth = 4;
      fCtx.strokeStyle = skill.themeColor;
      fCtx.stroke();
      fCtx.restore();

      // Draw Skill Logo Image on Left
      if (iconImg) {
        fCtx.save();
        fCtx.shadowColor = skill.themeColor;
        fCtx.shadowBlur = 18;
        fCtx.drawImage(iconImg, 28, 34, 124, 124);
        fCtx.restore();
      } else {
        // Fallback badge while SVG decodes
        fCtx.save();
        fCtx.beginPath();
        fCtx.roundRect(30, 36, 120, 120, 22);
        fCtx.fillStyle = skill.themeColor;
        fCtx.fill();
        fCtx.fillStyle = '#090D16';
        fCtx.font = '900 44px "Space Grotesk", Arial Black, sans-serif';
        fCtx.textAlign = 'center';
        fCtx.textBaseline = 'middle';
        fCtx.fillText(skill.shortCode, 90, 98);
        fCtx.restore();
      }

      // Draw Multi-Layer 3D Extruded Skill Name Text on Right
      const textX = 174;
      const textY = 98;
      const upperName = skill.name.toUpperCase();
      const fontSize = upperName.length > 10 ? 44 : 52;
      fCtx.font = `900 ${fontSize}px "Space Grotesk", "Arial Black", sans-serif`;
      fCtx.textAlign = 'left';
      fCtx.textBaseline = 'middle';

      // 3D depth extrusion layers (8 steps from back-right to front-left)
      for (let d = 8; d >= 1; d--) {
        fCtx.fillStyle = d > 4 ? '#090e1a' : skill.extrudeSideColor;
        fCtx.fillText(upperName, textX + d * 1.4, textY + d * 1.6);
      }

      // Glowing 3D Front Bevel Face
      fCtx.save();
      fCtx.shadowColor = skill.themeColor;
      fCtx.shadowBlur = 16;
      const textGrad = fCtx.createLinearGradient(textX, textY - 28, textX, textY + 28);
      textGrad.addColorStop(0, '#FFFFFF');
      textGrad.addColorStop(0.55, '#F8FAFC');
      textGrad.addColorStop(1, skill.themeColor);
      fCtx.fillStyle = textGrad;
      fCtx.fillText(upperName, textX, textY);
      fCtx.lineWidth = 1.5;
      fCtx.strokeStyle = skill.themeColor;
      fCtx.strokeText(upperName, textX, textY);
      fCtx.restore();

      // Category & Proficiency Sub-Label
      fCtx.font = '700 20px "JetBrains Mono", monospace';
      fCtx.fillStyle = skill.themeColor;
      fCtx.fillText(`${skill.category} · ${skill.level}`, textX + 2, 146);

      // 2. Draw Extrude Slice Canvas (Pure 3D Side-Wall Silhouette for WebGL Z-Stack)
      eCtx.clearRect(0, 0, w, h);
      eCtx.font = `900 ${fontSize}px "Space Grotesk", "Arial Black", sans-serif`;
      eCtx.textAlign = 'left';
      eCtx.textBaseline = 'middle';
      eCtx.fillStyle = skill.extrudeSideColor;
      eCtx.fillText(upperName, textX + 4, textY + 4);
      eCtx.lineWidth = 3;
      eCtx.strokeStyle = skill.themeColor;
      eCtx.strokeText(upperName, textX + 4, textY + 4);

      if (iconImg) {
        eCtx.globalAlpha = 0.55;
        eCtx.drawImage(iconImg, 28, 34, 124, 124);
        eCtx.globalAlpha = 1.0;
      }

      frontTex.needsUpdate = true;
      extrudeTex.needsUpdate = true;
    };

    // Initial synchronous draw
    drawBanner();

    // Load crisp SVG Data URI image and re-render canvas texture
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.disposed) {
        drawBanner(img);
      }
    };
    img.src = skill.iconDataUri;

    return { frontTex, extrudeTex };
  }

  /**
   * Builds the exact futuristic hypersonic stealth aircraft from aircarft_6ac567d8.png
   */
  private buildHypersonicWireframeAircraft() {
    this.holoHullMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uCoreColor: { value: new THREE.Color('#031528') },
        uMidColor: { value: new THREE.Color('#06365e') },
        uRimColor: { value: new THREE.Color('#00e5ff') },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        void main() {
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uCoreColor;
        uniform vec3 uMidColor;
        uniform vec3 uRimColor;

        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        void main() {
          vec3 n = normalize(vNormal);
          vec3 v = normalize(vViewDir);
          float ndotv = abs(dot(n, v));
          float fresnel = pow(1.0 - ndotv, 1.85);

          float scanWave = 0.5 + 0.5 * sin(vLocalPos.z * 2.2 - uTime * 3.2);
          float highlight = smoothstep(0.65, 1.0, scanWave) * 0.25;

          vec3 col = mix(uCoreColor, uMidColor, 0.45 + highlight);
          col = mix(col, uRimColor, fresnel * 0.72 + highlight * 0.35);

          float alpha = 0.88 + fresnel * 0.10;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.holoWireMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#14d8ff'),
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
    });

    this.holoFeatureLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#80f5ff'),
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
    });

    this.holoNodePointsMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#7cf7ff') },
      },
      vertexShader: `
        uniform float uTime;
        varying float vPulse;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vPulse = 0.65 + 0.35 * sin(uTime * 4.5 + position.z * 3.7 + position.x * 5.1);
          gl_PointSize = clamp(18.0 / -mvPos.z, 1.8, 4.2);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        varying float vPulse;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 1.8);
          gl_FragColor = vec4(uColor, glow * vPulse * 0.85);
        }
      `,
    });

    this.thrusterPlumeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uThrust: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uThrust;
        varying vec2 vUv;

        void main() {
          float radial = 1.0 - abs(vUv.x - 0.5) * 2.0;
          float core = pow(max(0.0, radial), 1.8) * pow(vUv.y, 0.8);
          float pulse = 0.85 + 0.25 * sin(uTime * 26.0 - vUv.y * 16.0);
          vec3 col = mix(vec3(0.0, 0.58, 1.0), vec3(0.85, 0.98, 1.0), pow(core, 1.4));
          float alpha = core * pulse * uThrust * 0.88;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const craft = new THREE.Group();
    this.spacecraftRotationGroup.add(craft);

    const nodePositions: number[] = [];
    const registerHolographicMesh = (
      geo: THREE.BufferGeometry,
      collectNodes = true
    ) => {
      const mesh = new THREE.Mesh(geo, this.holoHullMat);
      craft.add(mesh);

      const wireGeo = new THREE.WireframeGeometry(geo);
      const wireLines = new THREE.LineSegments(wireGeo, this.holoWireMat);
      craft.add(wireLines);

      const edgeGeo = new THREE.EdgesGeometry(geo, 22);
      const edgeLines = new THREE.LineSegments(edgeGeo, this.holoFeatureLineMat);
      craft.add(edgeLines);

      if (collectNodes) {
        const posAttr = geo.getAttribute('position');
        for (let i = 0; i < posAttr.count; i++) {
          nodePositions.push(
            posAttr.getX(i),
            posAttr.getY(i),
            posAttr.getZ(i)
          );
        }
      }
    };

    const fuselageStations: FuselageStation[] = [
      { z: 3.35, halfWidth: 0.004, topY: -0.14, chineY: -0.14, bottomY: -0.14 },
      { z: 3.05, halfWidth: 0.11, topY: -0.07, chineY: -0.12, bottomY: -0.15 },
      { z: 2.68, halfWidth: 0.22, topY: 0.03, chineY: -0.09, bottomY: -0.15 },
      { z: 2.25, halfWidth: 0.30, topY: 0.13, chineY: -0.06, bottomY: -0.15 },
      { z: 1.75, halfWidth: 0.34, topY: 0.16, chineY: -0.04, bottomY: -0.14 },
      { z: 1.25, halfWidth: 0.35, topY: 0.17, chineY: -0.03, bottomY: -0.14 },
      { z: 0.72, halfWidth: 0.35, topY: 0.18, chineY: -0.02, bottomY: -0.13 },
      { z: 0.20, halfWidth: 0.37, topY: 0.19, chineY: -0.01, bottomY: -0.12 },
      { z: -0.30, halfWidth: 0.56, topY: 0.23, chineY: 0.01, bottomY: -0.11, ridgeWidthFactor: 0.45 },
      { z: -0.78, halfWidth: 0.92, topY: 0.28, chineY: 0.03, bottomY: -0.11, ridgeWidthFactor: 0.38 },
      { z: -1.28, halfWidth: 1.08, topY: 0.30, chineY: 0.04, bottomY: -0.11, ridgeWidthFactor: 0.36 },
      { z: -1.78, halfWidth: 0.95, topY: 0.25, chineY: 0.03, bottomY: -0.10, ridgeWidthFactor: 0.42 },
      { z: -2.20, halfWidth: 0.62, topY: 0.16, chineY: 0.02, bottomY: -0.08, ridgeWidthFactor: 0.50 },
      { z: -2.48, halfWidth: 0.24, topY: 0.06, chineY: 0.01, bottomY: -0.03, ridgeWidthFactor: 0.55 },
    ];
    const fuselageGeo = buildLoftedTriangulatedGeometry(fuselageStations, 16);
    registerHolographicMesh(fuselageGeo, true);

    const rightCanardGeo = buildTriangulatedAirfoilWing(
      1.06, 0.52, 0.32, -0.05, 0.045,
      0.84, 0.48, 0.72, -0.07, 0.018,
      3, 3
    );
    registerHolographicMesh(rightCanardGeo, true);

    const leftCanardGeo = buildTriangulatedAirfoilWing(
      1.06, 0.52, -0.32, -0.05, 0.045,
      0.84, 0.48, -0.72, -0.07, 0.018,
      3, 3
    );
    registerHolographicMesh(leftCanardGeo, true);

    const buildEngineNacelleGeo = (sideSign: number): THREE.BufferGeometry => {
      const nacelleStations: FuselageStation[] = [
        { z: -0.52, halfWidth: 0.14, topY: 0.12, chineY: 0.03, bottomY: -0.06 },
        { z: -0.82, halfWidth: 0.27, topY: 0.22, chineY: 0.04, bottomY: -0.14 },
        { z: -1.25, halfWidth: 0.31, topY: 0.25, chineY: 0.04, bottomY: -0.16 },
        { z: -1.72, halfWidth: 0.30, topY: 0.23, chineY: 0.03, bottomY: -0.15 },
        { z: -2.15, halfWidth: 0.24, topY: 0.17, chineY: 0.02, bottomY: -0.11 },
        { z: -2.38, halfWidth: 0.18, topY: 0.12, chineY: 0.01, bottomY: -0.08 },
      ];
      const geo = buildLoftedTriangulatedGeometry(nacelleStations, 12);
      geo.translate(sideSign * 1.16, 0.02, 0);
      return geo;
    };

    registerHolographicMesh(buildEngineNacelleGeo(1), true);
    registerHolographicMesh(buildEngineNacelleGeo(-1), true);

    const buildDorsalIntakeHump = (sideSign: number): THREE.BufferGeometry => {
      const humpStations: FuselageStation[] = [
        { z: -0.35, halfWidth: 0.10, topY: 0.24, chineY: 0.18, bottomY: 0.15 },
        { z: -0.75, halfWidth: 0.20, topY: 0.36, chineY: 0.22, bottomY: 0.16 },
        { z: -1.22, halfWidth: 0.22, topY: 0.37, chineY: 0.22, bottomY: 0.16 },
        { z: -1.65, halfWidth: 0.12, topY: 0.25, chineY: 0.17, bottomY: 0.14 },
      ];
      const geo = buildLoftedTriangulatedGeometry(humpStations, 10);
      geo.translate(sideSign * 0.46, 0, 0);
      return geo;
    };

    registerHolographicMesh(buildDorsalIntakeHump(1), false);
    registerHolographicMesh(buildDorsalIntakeHump(-1), false);

    const rightOuterWingGeo = buildTriangulatedAirfoilWing(
      -0.95, -2.08, 1.35, 0.04, 0.12,
      -2.18, -2.62, 2.88, -0.06, 0.032,
      6, 4
    );
    registerHolographicMesh(rightOuterWingGeo, true);

    const leftOuterWingGeo = buildTriangulatedAirfoilWing(
      -0.95, -2.08, -1.35, 0.04, 0.12,
      -2.18, -2.62, -2.88, -0.06, 0.032,
      6, 4
    );
    registerHolographicMesh(leftOuterWingGeo, true);

    const buildVerticalTailFin = (sideSign: number): THREE.BufferGeometry => {
      const positions: number[] = [];
      const indices: number[] = [];
      const spanSteps = 5;
      const ringCols = 8;

      for (let i = 0; i <= spanSteps; i++) {
        const s = i / spanSteps;
        const leadZ = THREE.MathUtils.lerp(-1.12, -1.88, s);
        const trailZ = THREE.MathUtils.lerp(-2.12, -2.34, s);
        const y = THREE.MathUtils.lerp(0.20, 1.24, s);
        const xCenter = sideSign * THREE.MathUtils.lerp(1.14, 1.54, s);
        const halfThick = THREE.MathUtils.lerp(0.048, 0.014, s);

        for (let j = 0; j < ringCols; j++) {
          const angle = (j / ringCols) * Math.PI * 2;
          const c = 0.5 - 0.5 * Math.cos(angle);
          const z = THREE.MathUtils.lerp(leadZ, trailZ, c);
          const camber = Math.sin(Math.PI * Math.pow(c, 0.75));
          const xOffset = Math.sin(angle) * halfThick * camber;
          positions.push(xCenter + xOffset, y, z);
        }
      }

      for (let i = 0; i < spanSteps; i++) {
        const rowA = i * ringCols;
        const rowB = (i + 1) * ringCols;
        for (let j = 0; j < ringCols; j++) {
          const nextJ = (j + 1) % ringCols;
          indices.push(rowA + j, rowB + j, rowB + nextJ);
          indices.push(rowA + j, rowB + nextJ, rowA + nextJ);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    registerHolographicMesh(buildVerticalTailFin(1), true);
    registerHolographicMesh(buildVerticalTailFin(-1), true);

    const buildVentralStrakeFin = (sideSign: number): THREE.BufferGeometry => {
      const positions: number[] = [];
      const indices: number[] = [];
      const spanSteps = 4;
      const ringCols = 6;

      for (let i = 0; i <= spanSteps; i++) {
        const s = i / spanSteps;
        const leadZ = THREE.MathUtils.lerp(-0.98, -1.52, s);
        const trailZ = THREE.MathUtils.lerp(-1.92, -2.06, s);
        const y = THREE.MathUtils.lerp(-0.10, -0.74, s);
        const xCenter = sideSign * THREE.MathUtils.lerp(0.76, 1.06, s);
        const halfThick = THREE.MathUtils.lerp(0.036, 0.012, s);

        for (let j = 0; j < ringCols; j++) {
          const angle = (j / ringCols) * Math.PI * 2;
          const c = 0.5 - 0.5 * Math.cos(angle);
          const z = THREE.MathUtils.lerp(leadZ, trailZ, c);
          const camber = Math.sin(Math.PI * Math.pow(c, 0.75));
          const xOffset = Math.sin(angle) * halfThick * camber;
          positions.push(xCenter + xOffset, y, z);
        }
      }

      for (let i = 0; i < spanSteps; i++) {
        const rowA = i * ringCols;
        const rowB = (i + 1) * ringCols;
        for (let j = 0; j < ringCols; j++) {
          const nextJ = (j + 1) % ringCols;
          indices.push(rowA + j, rowB + j, rowB + nextJ);
          indices.push(rowA + j, rowB + nextJ, rowA + nextJ);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    registerHolographicMesh(buildVentralStrakeFin(1), true);
    registerHolographicMesh(buildVentralStrakeFin(-1), true);

    const detailVerts: number[] = [];
    const addQuadFrame = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number]
    ) => {
      detailVerts.push(...p0, ...p1, ...p1, ...p2, ...p2, ...p3, ...p3, ...p0);
    };

    addQuadFrame(
      [-0.045, 0.015, 2.66],
      [0.045, 0.015, 2.66],
      [0.075, 0.115, 2.32],
      [-0.075, 0.115, 2.32]
    );
    for (const s of [1, -1]) {
      addQuadFrame(
        [s * 0.055, 0.01, 2.64],
        [s * 0.155, -0.035, 2.52],
        [s * 0.21, 0.055, 2.24],
        [s * 0.085, 0.11, 2.31]
      );
      addQuadFrame(
        [s * 0.10, 0.105, 2.26],
        [s * 0.23, 0.045, 2.20],
        [s * 0.255, 0.055, 1.98],
        [s * 0.115, 0.125, 2.02]
      );

      for (let w = 0; w < 3; w++) {
        const zFront = 1.82 - w * 0.18;
        const zBack = zFront - 0.11;
        addQuadFrame(
          [s * 0.26, 0.055, zFront],
          [s * 0.31, 0.005, zFront],
          [s * 0.315, 0.01, zBack],
          [s * 0.265, 0.06, zBack]
        );
      }

      addQuadFrame(
        [s * 1.04, 0.245, -0.86],
        [s * 1.28, 0.245, -0.86],
        [s * 1.28, 0.26, -1.18],
        [s * 1.04, 0.26, -1.18]
      );
      for (let slat = 1; slat <= 4; slat++) {
        const zSlat = THREE.MathUtils.lerp(-0.86, -1.18, slat / 5);
        detailVerts.push(s * 1.04, 0.255, zSlat, s * 1.28, 0.255, zSlat);
      }
    }

    const detailGeo = new THREE.BufferGeometry();
    detailGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(detailVerts, 3)
    );
    const detailLines = new THREE.LineSegments(
      detailGeo,
      this.holoFeatureLineMat
    );
    craft.add(detailLines);

    const nodesGeo = new THREE.BufferGeometry();
    nodesGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(nodePositions, 3)
    );
    const nodesPoints = new THREE.Points(nodesGeo, this.holoNodePointsMat);
    craft.add(nodesPoints);

    const nozzleGeo = new THREE.CylinderGeometry(0.18, 0.15, 0.24, 12, 1, true);
    nozzleGeo.rotateX(Math.PI / 2);
    const nozzleWireGeo = new THREE.WireframeGeometry(nozzleGeo);

    const plumeGeo = new THREE.PlaneGeometry(0.42, 1.55);
    plumeGeo.rotateX(Math.PI / 2);

    const enginePositions = [
      { x: 1.16, y: 0.02, z: -2.42 },
      { x: -1.16, y: 0.02, z: -2.42 },
    ];

    enginePositions.forEach((ep) => {
      const nozzleLines = new THREE.LineSegments(
        nozzleWireGeo,
        this.holoFeatureLineMat
      );
      nozzleLines.position.set(ep.x, ep.y, ep.z);
      craft.add(nozzleLines);

      const plumeH = new THREE.Mesh(plumeGeo, this.thrusterPlumeMat);
      plumeH.position.set(ep.x, ep.y, ep.z - 0.78);
      craft.add(plumeH);

      const plumeV = new THREE.Mesh(plumeGeo, this.thrusterPlumeMat);
      plumeV.position.set(ep.x, ep.y, ep.z - 0.78);
      plumeV.rotation.z = Math.PI / 2;
      craft.add(plumeV);
    });

    this.engineGlowLight = new THREE.PointLight('#00e5ff', 5.0, 9.0);
    this.engineGlowLight.position.set(0, 0.1, -2.4);
    craft.add(this.engineGlowLight);

    this.cockpitRimLight = new THREE.PointLight('#38bdf8', 3.5, 7.0);
    this.cockpitRimLight.position.set(0, 0.9, 1.8);
    craft.add(this.cockpitRimLight);
  }

  private createPlaceholderGalaxyTexture(): THREE.Texture {
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 128;
    gCanvas.height = 128;
    const gCtx = gCanvas.getContext('2d')!;
    const grad = gCtx.createRadialGradient(64, 64, 5, 64, 64, 64);
    grad.addColorStop(0, '#4c0519');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#040208');
    gCtx.fillStyle = grad;
    gCtx.fillRect(0, 0, 128, 128);
    const galaxyTex = new THREE.CanvasTexture(gCanvas);
    galaxyTex.colorSpace = THREE.SRGBColorSpace;
    return galaxyTex;
  }

  private loadGalaxyBackgroundOnly() {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.disposed) return;

      const galW = 1024;
      const galH = 576;
      const srcGalCanvas = document.createElement('canvas');
      srcGalCanvas.width = galW;
      srcGalCanvas.height = galH;
      const srcGalCtx = srcGalCanvas.getContext('2d', {
        willReadFrequently: true,
      })!;
      srcGalCtx.drawImage(img, 0, 0, galW, galH);

      const galData = srcGalCtx.getImageData(0, 0, galW, galH);
      const gPx = galData.data;

      const outGalCanvas = document.createElement('canvas');
      outGalCanvas.width = galW;
      outGalCanvas.height = galH;
      const outGalCtx = outGalCanvas.getContext('2d')!;
      const outGalData = outGalCtx.createImageData(galW, galH);
      const gOut = outGalData.data;

      for (let y = 0; y < galH; y++) {
        const ny = y / galH;
        for (let x = 0; x < galW; x++) {
          const nx = x / galW;
          const idx = (y * galW + x) * 4;

          const centerDist = Math.abs(nx - 0.5) / 0.23;
          const inpaintWeight =
            1.0 - THREE.MathUtils.smoothstep(centerDist, 0.55, 1.0);

          if (inpaintWeight <= 0.001) {
            gOut[idx] = gPx[idx];
            gOut[idx + 1] = gPx[idx + 1];
            gOut[idx + 2] = gPx[idx + 2];
            gOut[idx + 3] = 255;
          } else {
            const t = (nx - 0.27) / 0.46;
            const leftSampleX = Math.min(
              galW - 1,
              Math.max(0, Math.floor((0.05 + (1.0 - t) * 0.21) * galW))
            );
            const rightSampleX = Math.min(
              galW - 1,
              Math.max(0, Math.floor((0.74 + t * 0.21) * galW))
            );
            const sampleY = Math.min(
              galH - 1,
              Math.max(
                0,
                Math.floor(
                  (ny + Math.sin(nx * 12.0 + ny * 6.0) * 0.025) * galH
                )
              )
            );

            const lIdx = (sampleY * galW + leftSampleX) * 4;
            const rIdx = (sampleY * galW + rightSampleX) * 4;

            const blendR = gPx[lIdx] * (1.0 - t) + gPx[rIdx] * t;
            const blendG = gPx[lIdx + 1] * (1.0 - t) + gPx[rIdx + 1] * t;
            const blendB = gPx[lIdx + 2] * (1.0 - t) + gPx[rIdx + 2] * t;

            gOut[idx] = Math.round(
              gPx[idx] * (1.0 - inpaintWeight) + blendR * inpaintWeight
            );
            gOut[idx + 1] = Math.round(
              gPx[idx + 1] * (1.0 - inpaintWeight) + blendG * inpaintWeight
            );
            gOut[idx + 2] = Math.round(
              gPx[idx + 2] * (1.0 - inpaintWeight) + blendB * inpaintWeight
            );
            gOut[idx + 3] = 255;
          }
        }
      }

      outGalCtx.putImageData(outGalData, 0, 0);
      const newGalaxyTex = new THREE.CanvasTexture(outGalCanvas);
      newGalaxyTex.colorSpace = THREE.SRGBColorSpace;
      newGalaxyTex.minFilter = THREE.LinearFilter;
      newGalaxyTex.magFilter = THREE.LinearFilter;
      this.galaxyOnlyTex.dispose();
      this.galaxyOnlyTex = newGalaxyTex;
      this.galaxySkyMat.uniforms.uGalaxyMap.value = newGalaxyTex;
    };

    img.src = THANOS_THRONE_IMAGE_PATH;
  }

  public update(
    elapsedTime: number,
    state: CinematicState,
    overrides: DirectorOverrides,
    pointerX: number,
    pointerY: number,
    isPortrait: boolean
  ) {
    const wipeProgress = THREE.MathUtils.clamp(
      Math.max(state.skillsRevealProgress, state.skillsTransitionProgress),
      0,
      1
    );

    this.group.visible = wipeProgress > 0.001;
    if (!this.group.visible) return;

    const entryGlide = 1.0 - THREE.MathUtils.smoothstep(wipeProgress, 0.0, 0.85);

    // 1. Update 3D Panoramic Galaxy Background Dome & Cosmic Captain America Centerpiece
    this.galaxySkyMat.uniforms.uTime.value = elapsedTime;
    this.galaxySkyMat.uniforms.uOpacity.value = 1.0;

    this.captainHeroMat.uniforms.uTime.value = elapsedTime;
    this.captainHeroMat.uniforms.uOpacity.value = THREE.MathUtils.smoothstep(
      wipeProgress,
      0.14,
      0.88
    );

    const activeIdx = state.activeSkillStoneIndex;
    if (activeIdx >= 0 && activeIdx < SKILLS_CATALOG.length) {
      _stoneColorTarget.set(SKILLS_CATALOG[activeIdx].themeColor);
      this.galaxySkyMat.uniforms.uStoneAccent.value.lerp(_stoneColorTarget, 0.14);
      this.galaxySkyMat.uniforms.uStoneBlend.value = THREE.MathUtils.lerp(
        this.galaxySkyMat.uniforms.uStoneBlend.value,
        1.0,
        0.12
      );
      this.holoHullMat.uniforms.uRimColor.value.lerp(_stoneColorTarget, 0.12);
    } else {
      _stoneColorTarget.set('#00e5ff');
      this.holoHullMat.uniforms.uRimColor.value.lerp(_stoneColorTarget, 0.1);
      this.galaxySkyMat.uniforms.uStoneBlend.value = THREE.MathUtils.lerp(
        this.galaxySkyMat.uniforms.uStoneBlend.value,
        0.0,
        0.1
      );
    }

    this.captainHeroMat.uniforms.uStoneAccent.value.copy(
      this.galaxySkyMat.uniforms.uStoneAccent.value
    );
    this.captainHeroMat.uniforms.uStoneBlend.value =
      this.galaxySkyMat.uniforms.uStoneBlend.value;

    this.galaxyDomeGroup.position.set(-pointerX * 0.45, -pointerY * 0.28, 0);
    this.galaxyDomeGroup.rotation.y = pointerX * 0.05;
    this.captainHeroMesh.position.set(
      -pointerX * 0.16,
      (isPortrait ? 0.56 : 0.48) - pointerY * 0.09,
      -2.15
    );
    this.captainHeroMesh.scale.setScalar(isPortrait ? 0.78 : 1.0);

    // 2. Update 3D Hypersonic Wireframe Aircraft Flight Path & Mouse-Controlled 3D Rotation
    const flightMotion = overrides.reducedMotion ? 0.1 : 1.0;

    const flightX =
      Math.sin(elapsedTime * 0.75 * flightMotion) * 0.85 + pointerX * 0.42;
    const flightY =
      0.38 +
      Math.sin(elapsedTime * 1.5 * flightMotion) * 0.26 +
      pointerY * 0.25 -
      entryGlide * 0.45;
    const flightZ =
      (isPortrait ? 1.35 : 2.35) +
      Math.cos(elapsedTime * 0.75 * flightMotion) * 0.48 -
      entryGlide * 2.0;

    this.spacecraftFlightGroup.position.set(flightX, flightY, flightZ);

    const craftScale =
      (isPortrait ? 0.54 : 0.72) * (0.85 + (1.0 - entryGlide) * 0.15);
    this.spacecraftFlightGroup.scale.setScalar(craftScale);

    const targetRotY =
      -0.62 +
      pointerX * 1.15 +
      state.throneUserYaw +
      Math.cos(elapsedTime * 0.75 * flightMotion) * 0.18;

    const targetRotX =
      0.24 -
      pointerY * 0.75 +
      state.throneUserPitch +
      Math.cos(elapsedTime * 1.5 * flightMotion) * 0.07;

    const turnDeltaY = targetRotY - this.dampedRotY;
    const targetRollZ =
      -0.08 -
      pointerX * 0.52 -
      turnDeltaY * 1.65 -
      Math.cos(elapsedTime * 0.75 * flightMotion) * 0.22;

    this.dampedRotY = THREE.MathUtils.lerp(this.dampedRotY, targetRotY, 0.12);
    this.dampedRotX = THREE.MathUtils.lerp(this.dampedRotX, targetRotX, 0.12);
    this.dampedRollZ = THREE.MathUtils.lerp(this.dampedRollZ, targetRollZ, 0.12);

    this.spacecraftRotationGroup.rotation.set(
      this.dampedRotX,
      this.dampedRotY,
      this.dampedRollZ
    );

    this.holoHullMat.uniforms.uTime.value = elapsedTime;
    this.holoNodePointsMat.uniforms.uTime.value = elapsedTime;

    const maneuverBoost = Math.min(1.2, Math.abs(turnDeltaY) * 4.5);
    const thrustIntensity =
      1.0 + maneuverBoost + Math.sin(elapsedTime * 8.0) * 0.15;
    this.thrusterPlumeMat.uniforms.uTime.value = elapsedTime;
    this.thrusterPlumeMat.uniforms.uThrust.value = thrustIntensity;
    this.engineGlowLight.intensity = 5.0 * thrustIntensity;

    // 3. Update 3D Volumetric Extruded Skill Text Ring Orbiting in Deep Space
    const orbitSpeed = 0.18 * flightMotion;
    const ringRadiusX = isPortrait ? 2.65 : 4.35;
    const ringRadiusZ = isPortrait ? 1.55 : 2.25;

    for (let i = 0; i < this.skill3DBeacons.length; i++) {
      const node = this.skill3DBeacons[i];
      const angle =
        node.orbitAngle -
        elapsedTime * orbitSpeed +
        state.throneUserYaw * 0.35 +
        pointerX * 0.22;

      const bx = Math.sin(angle) * ringRadiusX;
      const bz = Math.cos(angle) * ringRadiusZ - 0.85;
      const by =
        0.55 +
        Math.sin(angle * 2.0 + elapsedTime * 0.9 + node.verticalPhase) * 0.42 -
        pointerY * 0.18;

      node.rootGroup.position.set(bx, by, bz);

      // Gentle 3D tilt so the 3D extruded depth slices are clearly visible as they orbit
      node.rootGroup.rotation.y = Math.sin(angle) * 0.38;
      node.rootGroup.rotation.x = Math.cos(angle) * 0.08;

      const isHighlighted = activeIdx === i;
      const depthFactor = THREE.MathUtils.smoothstep(bz, -3.5, 2.2);
      const baseScale = isPortrait ? 0.56 : 0.74;
      const targetScale =
        baseScale *
        (0.72 + depthFactor * 0.42) *
        (isHighlighted ? 1.28 : 1.0);

      node.rootGroup.scale.setScalar(targetScale);
      node.frontMat.opacity =
        (0.45 + depthFactor * 0.55) * (isHighlighted ? 1.0 : 0.9);
      node.frameEdgeMat.opacity = isHighlighted
        ? 1.0
        : 0.35 + depthFactor * 0.45;
    }

    // 4. Update 3D Orbiting Cosmic Asteroid Belt
    const motionMult = overrides.reducedMotion ? 0.05 : 1.0;
    for (let i = 0; i < this.asteroidCount; i++) {
      const a = this.asteroidData[i];
      const curAngle = a.angle + elapsedTime * a.orbitSpeed * motionMult;

      const ax = Math.cos(curAngle) * a.radiusX + pointerX * 0.15;
      const ay =
        a.yOffset +
        Math.sin(elapsedTime * 0.9 + i) * 0.18 +
        pointerY * 0.12;
      const az = -1.2 + Math.sin(curAngle) * a.radiusZ;

      _dummyObj.position.set(ax, ay, az);
      _dummyObj.scale.setScalar(a.scale);
      _dummyObj.quaternion.setFromAxisAngle(
        a.rotAxis,
        elapsedTime * a.rotSpeed * motionMult + i
      );
      _dummyObj.updateMatrix();
      this.asteroidInstancedMesh.setMatrixAt(i, _dummyObj.matrix);
    }
    this.asteroidInstancedMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose() {
    this.disposed = true;
    this.galaxySkyMat.dispose();
    this.captainHeroMat.dispose();
    this.captainHeroTex.dispose();
    this.holoHullMat.dispose();
    this.holoWireMat.dispose();
    this.holoFeatureLineMat.dispose();
    this.holoNodePointsMat.dispose();
    this.thrusterPlumeMat.dispose();
    this.asteroidMat.dispose();
    this.galaxyOnlyTex.dispose();

    this.skillTextures.forEach((tex) => tex.dispose());
    this.skill3DBeacons.forEach((b) => {
      b.frontMat.dispose();
      b.extrudeBackMat.dispose();
      b.frameEdgeMat.dispose();
    });

    this.group.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.LineSegments ||
        obj instanceof THREE.Points
      ) {
        obj.geometry.dispose();
      }
    });
  }
}
