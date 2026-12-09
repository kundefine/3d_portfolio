import * as THREE from 'three';
import { CinematicState, DirectorOverrides } from '../../types/cinematic';
import { THOR_THUNDER_LAND_IMAGE_PATH } from './ThorThunderTransitionPass';
import { cosmicAudio } from '../../utils/cosmicAudio';

interface BoltColumnConfig {
  x: number;
  skyY: number;
  landY: number;
  width: number;
  isMajor: boolean;
}

interface BoltColumnRuntime {
  nextStrikeTime: number;
  strikeStartTime: number;
  duration: number;
  currentIntensity: number;
  currentTipProgress: number;
  impactIntensity: number;
}

interface StormSparkParticle {
  baseX: number;
  baseY: number;
  baseZ: number;
  velY: number;
  velX: number;
  phase: number;
  isImpactEmber: boolean; // true = golden ember near craters, false = cyan sky ion / rain glint
}

// Exact coordinates of the 6 lightning bolts & impact craters in
// /public/assets/aistudio/Gemini_Generated_Image_rnhzk3rnhzk3rnhz_0df0726a.jpeg
// (WebGL UV space: x 0=left..1=right, y 0=bottom..1=top)
const IMAGE_BOLT_COLUMNS: readonly BoltColumnConfig[] = [
  { x: 0.115, skyY: 0.68, landY: 0.43, width: 0.065, isMajor: false }, // 0: Far-left ridge bolt
  { x: 0.268, skyY: 0.81, landY: 0.37, width: 0.115, isMajor: true },  // 1: Major left foreground bolt + explosion
  { x: 0.415, skyY: 0.60, landY: 0.42, width: 0.065, isMajor: false }, // 2: Mid-left valley bolt
  { x: 0.585, skyY: 0.53, landY: 0.43, width: 0.055, isMajor: false }, // 3: Distant fjord center-right bolt
  { x: 0.722, skyY: 0.86, landY: 0.25, width: 0.135, isMajor: true },  // 4: Major right foreground bolt + explosion
  { x: 0.875, skyY: 0.67, landY: 0.42, width: 0.070, isMajor: false }, // 5: Far-right ridge bolt
];

function fract(x: number): number {
  return x - Math.floor(x);
}

function hash3(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return fract(n);
}

/**
 * Screen 4 (MY PROJECTS Section — Scene C):
 * Uses /assets/aistudio/Gemini_Generated_Image_rnhzk3rnhzk3rnhz_0df0726a.jpeg as a 3D
 * depth-curved storm mountain & fjord landscape dome where the 6 Thor thunderbolts,
 * storm clouds, fiery ground impact craters, falling rain, and 3D embers in the
 * given image are dynamically animated in real time.
 */
export class ThorProjectsScene3DSystem {
  public readonly group: THREE.Group;
  public readonly stormDomeGroup: THREE.Group;

  private stormLandMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private stormLandMat: THREE.ShaderMaterial;
  private stormLandTex: THREE.Texture;

  private stormSparksPoints: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private stormSparksMat: THREE.ShaderMaterial;
  private sparkParticles: StormSparkParticle[] = [];

  private thunderSkyLight: THREE.PointLight;
  private leftCraterLight: THREE.PointLight;
  private rightCraterLight: THREE.PointLight;

  private boltRuntimes: BoltColumnRuntime[];
  private prevElapsed = 0;
  private pendingManualStrikes: number[] = [];
  private handleManualStrikeEvent = (event: Event) => {
    const customEvent = event as CustomEvent<{ boltIndex?: number }>;
    const rawIdx = customEvent.detail?.boltIndex;
    const boltIdx =
      typeof rawIdx === 'number' && rawIdx >= 0 && rawIdx < IMAGE_BOLT_COLUMNS.length
        ? rawIdx
        : Math.random() < 0.5
          ? 1
          : 4;
    this.pendingManualStrikes.push(boltIdx);
  };

  constructor(isSoftwareGl: boolean) {
    this.group = new THREE.Group();
    this.group.visible = false;

    this.stormDomeGroup = new THREE.Group();
    this.group.add(this.stormDomeGroup);

    if (typeof window !== 'undefined') {
      window.addEventListener('thor-thunder-strike', this.handleManualStrikeEvent);
    }

    // Initialize staggered thunder strike timers for the 6 bolts in the image
    this.boltRuntimes = IMAGE_BOLT_COLUMNS.map((_, idx) => ({
      nextStrikeTime: idx === 1 ? 0.15 : idx === 4 ? 0.55 : 0.9 + idx * 0.45,
      strikeStartTime: -10,
      duration: 0.85,
      currentIntensity: 0,
      currentTipProgress: 0,
      impactIntensity: 0,
    }));

    const loader = new THREE.TextureLoader();
    this.stormLandTex = loader.load(THOR_THUNDER_LAND_IMAGE_PATH);
    this.stormLandTex.colorSpace = THREE.SRGBColorSpace;
    this.stormLandTex.minFilter = THREE.LinearFilter;
    this.stormLandTex.magFilter = THREE.LinearFilter;

    // 1. 3D Depth-Curved Storm Mountain & Fjord Amphitheater Dome with Animated Image Thunder
    this.stormLandMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uStormMap: { value: this.stormLandTex },
        uTime: { value: 0 },
        uOpacity: { value: 1.0 },
        uGlobalFlash: { value: 0.0 },
        // vec4(intensity, tipProgress, impactIntensity, unused) for each of the 6 image bolts
        uBolt0: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBolt1: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBolt2: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBolt3: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBolt4: { value: new THREE.Vector4(0, 0, 0, 0) },
        uBolt5: { value: new THREE.Vector4(0, 0, 0, 0) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec3 pos = position;

          // Curve into a wide 3D cosmic storm amphitheater
          float nx = (uv.x - 0.5) * 2.0;
          float ny = (uv.y - 0.5) * 2.0;
          pos.z -= (1.0 - (nx * nx * 0.62 + ny * ny * 0.35)) * 3.1;

          // Bring foreground mossy rocks & pine ridges closer in +Z for deep 3D parallax
          float foregroundRelief = smoothstep(0.42, 0.0, uv.y);
          pos.z += foregroundRelief * 1.35;

          // Subtle storm cloud undulation in the upper sky
          float cloudSwell = smoothstep(0.55, 1.0, uv.y);
          pos.z += sin(uv.x * 5.0 + uTime * 0.4) * 0.14 * cloudSwell;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uStormMap;
        uniform float uTime;
        uniform float uOpacity;
        uniform float uGlobalFlash;
        uniform vec4 uBolt0;
        uniform vec4 uBolt1;
        uniform vec4 uBolt2;
        uniform vec4 uBolt3;
        uniform vec4 uBolt4;
        uniform vec4 uBolt5;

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

        /**
         * Evaluates animated thunder activation for one of the 6 exact lightning columns
         * inside Gemini_Generated_Image_rnhzk3rnhzk3rnhz_0df0726a.jpeg.
         */
        void applyImageBoltAnimation(
          vec2 uv,
          vec3 origCol,
          float bx,
          float skyY,
          float landY,
          float colWidth,
          vec4 boltState,
          inout float boltDimMask,
          inout float blastDimMask,
          inout vec3 addGlow
        ) {
          float intensity = boltState.x;
          float tipProg = boltState.y;
          float impact = boltState.z;

          float dx = abs(uv.x - bx);
          // Region covering the image bolt trunk + side branches
          float horizMask = exp(-pow(dx / colWidth, 2.0) * 1.4);
          float inBoltSpan = smoothstep(landY - 0.04, landY + 0.05, uv.y) *
                             (1.0 - smoothstep(skyY - 0.02, skyY + 0.10, uv.y));
          float regionMask = horizMask * inBoltSpan;

          // Sky-to-land descent front: sweeps from skyY down to landY
          float currentTipY = mix(skyY + 0.03, landY - 0.02, clamp(tipProg, 0.0, 1.0));
          float descended = smoothstep(currentTipY - 0.045, currentTipY + 0.03, uv.y);

          // Active brightness of this bolt's real pixels in the image (0.14 dormant -> 1.0 active)
          float activeLevel = intensity * descended;
          boltDimMask = max(boltDimMask, regionMask * (1.0 - activeLevel));

          // Ground crater impact region around (bx, landY)
          vec2 craterDelta = (uv - vec2(bx, landY)) * vec2(1.0, 1.65);
          float craterDist = length(craterDelta);
          float craterRegion = exp(-pow(craterDist / (colWidth * 1.15), 2.0) * 1.8);
          blastDimMask = max(blastDimMask, craterRegion * (1.0 - impact));

          // 1. Live animated electric surge along the image bolt's own cyan/white channels
          float luma = dot(origCol, vec3(0.299, 0.587, 0.114));
          float isBoltPixel = smoothstep(0.55, 0.92, luma) * regionMask;
          float electricRipple = 0.85 + 0.35 * sin(uv.y * 45.0 + uTime * 36.0 + bx * 20.0);

          addGlow += vec3(0.70, 0.94, 1.0) * isBoltPixel * activeLevel * electricRipple * 1.65;
          addGlow += vec3(0.18, 0.72, 1.0) * regionMask * activeLevel * 0.42;

          // Upper storm cloud flash where the bolt erupts from the sky
          vec2 cloudDelta = (uv - vec2(bx, skyY)) * vec2(0.85, 1.9);
          float cloudFlash = exp(-length(cloudDelta) * 5.2) * intensity;
          addGlow += vec3(0.45, 0.82, 1.0) * cloudFlash * 0.95;

          // 2. Fiery golden-orange ground explosion & flying sparks flare at (bx, landY)
          float isWarmBlast = smoothstep(0.12, 0.42, origCol.r - origCol.b) *
                              smoothstep(0.42, 0.82, luma) * craterRegion;
          float blastPulse = 0.88 + 0.25 * sin(uTime * 22.0 + bx * 30.0);
          addGlow += vec3(1.0, 0.58, 0.18) * isWarmBlast * impact * blastPulse * 1.75;
          addGlow += vec3(1.0, 0.42, 0.08) * craterRegion * impact * 0.48;
        }

        void main() {
          vec2 uv = clamp(vUv, 0.004, 0.996);
          vec3 origCol = texture2D(uStormMap, uv).rgb;
          vec3 baseCol = origCol;

          float boltDimMask = 0.0;
          float blastDimMask = 0.0;
          vec3 addGlow = vec3(0.0);

          applyImageBoltAnimation(uv, origCol, 0.115, 0.68, 0.43, 0.065, uBolt0, boltDimMask, blastDimMask, addGlow);
          applyImageBoltAnimation(uv, origCol, 0.268, 0.81, 0.37, 0.115, uBolt1, boltDimMask, blastDimMask, addGlow);
          applyImageBoltAnimation(uv, origCol, 0.415, 0.60, 0.42, 0.065, uBolt2, boltDimMask, blastDimMask, addGlow);
          applyImageBoltAnimation(uv, origCol, 0.585, 0.53, 0.43, 0.055, uBolt3, boltDimMask, blastDimMask, addGlow);
          applyImageBoltAnimation(uv, origCol, 0.722, 0.86, 0.25, 0.135, uBolt4, boltDimMask, blastDimMask, addGlow);
          applyImageBoltAnimation(uv, origCol, 0.875, 0.67, 0.42, 0.070, uBolt5, boltDimMask, blastDimMask, addGlow);

          // Dim dormant lightning & blast pixels between strikes so thunder visibly comes IN and goes OUT in the image
          float luma = dot(origCol, vec3(0.299, 0.587, 0.114));
          float brightBoltFactor = smoothstep(0.56, 0.94, luma);
          float warmBlastFactor = smoothstep(0.10, 0.38, origCol.r - origCol.b) * smoothstep(0.38, 0.80, luma);

          // When boltDimMask is high, pull bright bolt pixels down toward surrounding stormy slate cloud/rock tones
          vec3 stormAmbientTone = vec3(0.16, 0.21, 0.27);
          baseCol = mix(baseCol, stormAmbientTone, clamp(boltDimMask * brightBoltFactor * 0.78, 0.0, 0.82));

          vec3 rockAmbientTone = vec3(0.14, 0.13, 0.11);
          baseCol = mix(baseCol, rockAmbientTone, clamp(blastDimMask * warmBlastFactor * 0.72, 0.0, 0.76));

          // Animated storm rain streaks slanting down across the fjord & sky
          vec2 rainUv = vec2(uv.x * 95.0 + uv.y * 14.0, uv.y * 18.0 + uTime * 9.5);
          float rainStreak = smoothstep(0.84, 0.99, valueNoise(rainUv)) *
                             smoothstep(0.15, 0.75, uv.y) *
                             (0.055 + uGlobalFlash * 0.09);

          // Subtle drifting foreground valley mist at lower-left
          float mistZone = (1.0 - smoothstep(0.0, 0.45, uv.x)) * (1.0 - smoothstep(0.0, 0.35, uv.y));
          float mistDrift = valueNoise(vec2(uv.x * 5.0 - uTime * 0.12, uv.y * 4.0 + uTime * 0.05));
          vec3 mistGlow = vec3(0.35, 0.42, 0.48) * mistZone * mistDrift * 0.16;

          // Sky-wide thunder illumination flash
          float skySheet = smoothstep(0.35, 1.0, uv.y) * uGlobalFlash * 0.26;
          vec3 skyFlashTint = vec3(0.32, 0.72, 1.0) * skySheet;

          vec3 finalCol = baseCol + addGlow + mistGlow + skyFlashTint + vec3(0.68, 0.82, 0.95) * rainStreak;

          gl_FragColor = vec4(finalCol, uOpacity);
        }
      `,
    });

    const domeGeo = new THREE.PlaneGeometry(28.5, 17.0, 48, 32);
    this.stormLandMesh = new THREE.Mesh(domeGeo, this.stormLandMat);
    this.stormLandMesh.position.set(0, 0.1, -4.2);
    this.stormDomeGroup.add(this.stormLandMesh);

    // 2. Dynamic PointLights synced with sky thunder flashes & ground impact craters
    this.thunderSkyLight = new THREE.PointLight('#7dd3fc', 0.0, 26.0);
    this.thunderSkyLight.position.set(0, 5.0, 1.5);
    this.group.add(this.thunderSkyLight);

    this.leftCraterLight = new THREE.PointLight('#fb923c', 0.0, 12.0);
    this.leftCraterLight.position.set(-4.5, -1.2, 0.5);
    this.group.add(this.leftCraterLight);

    this.rightCraterLight = new THREE.PointLight('#fb923c', 0.0, 12.0);
    this.rightCraterLight.position.set(4.5, -2.0, 0.8);
    this.group.add(this.rightCraterLight);

    // 3. 3D Rising Sparks & Impact Embers erupting from the two main ground blast craters
    const sparkCount = isSoftwareGl ? 130 : 260;
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkPhases = new Float32Array(sparkCount);
    const sparkTypes = new Float32Array(sparkCount);

    for (let i = 0; i < sparkCount; i++) {
      const isEmber = i % 2 === 0;
      let bx = (hash3(i, 1.1, 2.2) - 0.5) * 16.0;
      let by = (hash3(i, 3.3, 4.4) - 0.5) * 9.0;

      if (isEmber) {
        // Cluster embers around the left (x≈0.268) and right (x≈0.722) ground explosions
        const useLeftCrater = i % 4 === 0;
        bx = (useLeftCrater ? -4.8 : 4.6) + (hash3(i, 1.7, 9.1) - 0.5) * 3.4;
        by = (useLeftCrater ? -1.4 : -2.6) + hash3(i, 2.3, 5.7) * 2.5;
      }

      sparkPositions[i * 3] = bx;
      sparkPositions[i * 3 + 1] = by;
      sparkPositions[i * 3 + 2] = -2.2 + hash3(i, 5.5, 6.6) * 4.8;
      sparkPhases[i] = hash3(i, 7.7, 8.8) * Math.PI * 2;
      sparkTypes[i] = isEmber ? 1.0 : 0.0;

      this.sparkParticles.push({
        baseX: bx,
        baseY: by,
        baseZ: sparkPositions[i * 3 + 2],
        velY: isEmber ? 0.85 : 0.45,
        velX: (hash3(i, 4.1, 8.2) - 0.5) * 0.4,
        phase: sparkPhases[i],
        isImpactEmber: isEmber,
      });
    }

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    sparkGeo.setAttribute('aPhase', new THREE.BufferAttribute(sparkPhases, 1));
    sparkGeo.setAttribute('aType', new THREE.BufferAttribute(sparkTypes, 1));

    this.stormSparksMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uLeftBlast: { value: 0 },
        uRightBlast: { value: 0 },
        uSkyFlash: { value: 0 },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        attribute float aType;
        uniform float uTime;
        varying float vType;
        varying float vAlpha;

        void main() {
          vType = aType;
          vec3 pos = position;

          float life = fract(uTime * (0.45 + aType * 0.35) + aPhase * 0.15915);
          pos.y += life * (1.8 + aType * 1.4);
          pos.x += sin(uTime * 2.6 + aPhase) * 0.25 + (aType * (life - 0.3) * 0.65);

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vAlpha = sin(life * 3.14159) * (0.55 + 0.45 * sin(uTime * 11.0 + aPhase));
          gl_PointSize = clamp((20.0 + aType * 12.0) / -mvPos.z, 2.0, 6.2);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uLeftBlast;
        uniform float uRightBlast;
        uniform float uSkyFlash;
        varying float vType;
        varying float vAlpha;

        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 1.8);
          vec3 cyanIon = vec3(0.32, 0.86, 1.0) * (0.45 + uSkyFlash * 0.9);
          vec3 amberEmber = vec3(1.0, 0.58, 0.16) * (0.35 + max(uLeftBlast, uRightBlast) * 1.15);
          vec3 col = mix(cyanIon, amberEmber, vType);
          gl_FragColor = vec4(col, glow * vAlpha * 0.9);
        }
      `,
    });

    this.stormSparksPoints = new THREE.Points(sparkGeo, this.stormSparksMat);
    this.group.add(this.stormSparksPoints);
  }

  public update(
    elapsedTime: number,
    state: CinematicState,
    overrides: DirectorOverrides,
    pointerX: number,
    pointerY: number
  ) {
    const activeProgress = Math.max(
      state.projectsTransitionProgress || 0,
      state.projectsRevealProgress || 0
    );

    this.group.visible = activeProgress > 0.001;
    if (!this.group.visible) {
      this.prevElapsed = elapsedTime;
      return;
    }

    const dt = Math.min(0.1, Math.max(0.001, elapsedTime - this.prevElapsed));
    this.prevElapsed = elapsedTime;

    // Consume any user-triggered project thunder strike events immediately
    while (this.pendingManualStrikes.length > 0) {
      const idx = this.pendingManualStrikes.shift()!;
      if (idx >= 0 && idx < this.boltRuntimes.length) {
        this.boltRuntimes[idx].nextStrikeTime = elapsedTime;
      }
    }

    let maxFlash = 0;

    // Update each of the 6 exact thunderbolt columns in the background image
    for (let i = 0; i < IMAGE_BOLT_COLUMNS.length; i++) {
      const cfg = IMAGE_BOLT_COLUMNS[i];
      const rt = this.boltRuntimes[i];

      if (elapsedTime >= rt.nextStrikeTime) {
        rt.strikeStartTime = elapsedTime;
        rt.duration = cfg.isMajor
          ? 0.95 + Math.random() * 0.45
          : 0.65 + Math.random() * 0.45;
        // Stagger random strikes so bolts fire independently and naturally
        rt.nextStrikeTime =
          elapsedTime +
          (cfg.isMajor ? 1.4 + Math.random() * 1.8 : 1.1 + Math.random() * 2.4);

        // Trigger spatialized thunderclap synced to this bolt's X position when MY PROJECTS is active
        if (!overrides.reducedMotion && (state.projectsRevealProgress || 0) >= 0.35) {
          const stereoPan = (cfg.x - 0.5) * 1.5;
          cosmicAudio.playThunderStrike(cfg.isMajor, stereoPan);
        }
      }

      const age = elapsedTime - rt.strikeStartTime;
      let targetBolt = 0;
      let targetTip = 0;
      let targetImpact = 0;

      if (age >= 0 && age <= rt.duration && !overrides.reducedMotion) {
        const norm = age / rt.duration;
        // Rapid descent from cloud top (0) to mountain crater (1)
        targetTip = Math.min(1.0, norm * 3.8);

        // Multi-strobe lightning flicker envelope (initial strike + second re-strike + decay)
        const rise = THREE.MathUtils.smoothstep(norm, 0.0, 0.06);
        const strike1 = Math.exp(-norm * 4.5);
        const restrike2 = Math.exp(-Math.pow((norm - 0.34) * 10.5, 2.0)) * 0.88;
        const restrike3 = Math.exp(-Math.pow((norm - 0.58) * 14.0, 2.0)) * 0.52;
        const fadeOut = 1.0 - THREE.MathUtils.smoothstep(norm, 0.72, 1.0);

        targetBolt = Math.min(
          1.2,
          rise * (strike1 + restrike2 + restrike3) * fadeOut * 1.25
        );

        // Ground explosion crater flares up as the downward bolt reaches landY
        const hitGate = THREE.MathUtils.smoothstep(targetTip, 0.68, 1.0);
        targetImpact = Math.min(1.25, targetBolt * hitGate * 1.18);
      } else if (overrides.reducedMotion) {
        targetBolt = 0.75;
        targetTip = 1.0;
        targetImpact = 0.75;
      }

      const smooth = 1.0 - Math.exp(-24.0 * dt);
      rt.currentIntensity = THREE.MathUtils.lerp(
        rt.currentIntensity,
        targetBolt,
        smooth
      );
      rt.currentTipProgress = THREE.MathUtils.lerp(
        rt.currentTipProgress,
        targetTip,
        smooth
      );
      rt.impactIntensity = THREE.MathUtils.lerp(
        rt.impactIntensity,
        targetImpact,
        smooth * 0.85
      );

      maxFlash = Math.max(
        maxFlash,
        rt.currentIntensity * (cfg.isMajor ? 1.0 : 0.55)
      );
    }

    const boltUniforms = [
      this.stormLandMat.uniforms.uBolt0,
      this.stormLandMat.uniforms.uBolt1,
      this.stormLandMat.uniforms.uBolt2,
      this.stormLandMat.uniforms.uBolt3,
      this.stormLandMat.uniforms.uBolt4,
      this.stormLandMat.uniforms.uBolt5,
    ];

    for (let i = 0; i < 6; i++) {
      const rt = this.boltRuntimes[i];
      boltUniforms[i].value.set(
        rt.currentIntensity,
        rt.currentTipProgress,
        rt.impactIntensity,
        0
      );
    }

    this.stormLandMat.uniforms.uTime.value = elapsedTime;
    this.stormLandMat.uniforms.uGlobalFlash.value = maxFlash;

    // 3D pointer parallax on the storm mountain & fjord amphitheater
    this.stormDomeGroup.position.set(-pointerX * 0.48, -pointerY * 0.28, 0);
    this.stormDomeGroup.rotation.y = pointerX * 0.045;
    this.stormDomeGroup.rotation.x = -pointerY * 0.025;

    // Sync Dynamic PointLights & 3D Impact Sparks with the animated thunder in the image
    const leftBlast = this.boltRuntimes[1].impactIntensity;
    const rightBlast = this.boltRuntimes[4].impactIntensity;

    this.thunderSkyLight.intensity = maxFlash * 8.0;
    this.leftCraterLight.intensity = leftBlast * 7.5;
    this.rightCraterLight.intensity = rightBlast * 8.5;

    this.stormSparksMat.uniforms.uTime.value = elapsedTime;
    this.stormSparksMat.uniforms.uLeftBlast.value = leftBlast;
    this.stormSparksMat.uniforms.uRightBlast.value = rightBlast;
    this.stormSparksMat.uniforms.uSkyFlash.value = maxFlash;
  }

  public dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('thor-thunder-strike', this.handleManualStrikeEvent);
    }
    this.stormLandMat.dispose();
    this.stormLandTex.dispose();
    this.stormSparksMat.dispose();
    this.stormLandMesh.geometry.dispose();
    this.stormSparksPoints.geometry.dispose();
  }
}
