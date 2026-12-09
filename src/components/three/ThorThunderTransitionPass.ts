import * as THREE from 'three';

export const THOR_THUNDER_LAND_IMAGE_PATH =
  '/assets/aistudio/Gemini_Generated_Image_rnhzk3rnhzk3rnhz_0df0726a.jpeg';

/**
 * ============================================================================
 * THOR THUNDER SKY-TO-LAND STRIKE & UPWARD REVEAL — POST-PROCESSING PASS
 * ============================================================================
 * Transitions from Section 2 ("My Skills" — tSceneSkills) to Section 3
 * ("My Projects" — tSceneProjects) using a 2-phase procedural GLSL shader
 * paired with the reference image (/assets/aistudio/Gemini_Generated_Image_rnhzk3rnhzk3rnhz_0df0726a.jpeg):
 *
 *   - Phase 1 (uProgress 0.0 -> 0.50):
 *     From the storm clouds in the sky, multiple forked "Thor Thunder" lightning
 *     bolts strike downward into the mountain & fjord land, triggering fiery
 *     golden-amber ground impact explosions, flying sparks, and storm-lit terrain.
 *
 *   - Phase 2 (uProgress 0.50 -> 1.00):
 *     The electric Thor Thunder & Lightning energy wave surges UPWARD from the
 *     land toward the sky (bottom -> top), revealing the MY PROJECTS section
 *     underneath as the thunder moves upward.
 * ============================================================================
 */
export class ThorThunderTransitionPass {
  public readonly rtSceneSkills: THREE.WebGLRenderTarget;
  public readonly rtSceneProjects: THREE.WebGLRenderTarget;
  public readonly postScene: THREE.Scene;
  public readonly postCamera: THREE.OrthographicCamera;
  public readonly material: THREE.ShaderMaterial;
  private readonly quadMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly thunderLandTex: THREE.Texture;

  constructor(width: number, height: number, pixelRatio: number) {
    const rtWidth = Math.max(1, Math.floor(width * pixelRatio));
    const rtHeight = Math.max(1, Math.floor(height * pixelRatio));

    const rtParams: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      colorSpace: THREE.SRGBColorSpace,
      depthBuffer: true,
      stencilBuffer: false,
    };

    this.rtSceneSkills = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtParams);
    this.rtSceneProjects = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtParams);

    const loader = new THREE.TextureLoader();
    this.thunderLandTex = loader.load(THOR_THUNDER_LAND_IMAGE_PATH);
    this.thunderLandTex.colorSpace = THREE.SRGBColorSpace;
    this.thunderLandTex.minFilter = THREE.LinearFilter;
    this.thunderLandTex.magFilter = THREE.LinearFilter;

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        tSceneSkills: { value: this.rtSceneSkills.texture },
        tSceneProjects: { value: this.rtSceneProjects.texture },
        tThunderLand: { value: this.thunderLandTex },
        uProgress: { value: 0.0 },
        uTime: { value: 0.0 },
        uResolution: { value: new THREE.Vector2(rtWidth, rtHeight) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tSceneSkills;
        uniform sampler2D tSceneProjects;
        uniform sampler2D tThunderLand;
        uniform float uProgress;
        uniform float uTime;
        uniform vec2 uResolution;

        varying vec2 vUv;

        // 2D Simplex Noise + FBM for jagged lightning bolts & storm clouds
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

        float snoise(vec2 v) {
          const vec4 C = vec4(
            0.211324865405187,
            0.366025403784439,
           -0.577350269189626,
            0.024390243902439
          );
          vec2 i  = floor(v + dot(v, C.yy));
          vec2 x0 = v - i + dot(i, C.xx);
          vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
          vec4 x12 = x0.xyxy + C.xxzz;
          x12.xy -= i1;
          i = mod289(i);
          vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
          vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
          m = m * m;
          m = m * m;
          vec3 x = 2.0 * fract(p * C.www) - 1.0;
          vec3 h = abs(x) - 0.5;
          vec3 ox = floor(x + 0.5);
          vec3 a0 = x - ox;
          m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
          vec3 g;
          g.x  = a0.x  * x0.x  + h.x  * x0.y;
          g.yz = a0.yz * x12.xz + h.yz * x12.yw;
          return 130.0 * dot(m, g);
        }

        float fbm(vec2 p) {
          float value = 0.0;
          float amp = 0.55;
          float freq = 1.0;
          for (int i = 0; i < 4; i++) {
            value += amp * snoise(p * freq);
            freq *= 2.25;
            amp *= 0.47;
          }
          return value;
        }

        /**
         * Procedural multi-branched Thor lightning bolt striking from skyY down to landY
         * at horizontal position boltX, plus fiery ground impact explosion at (boltX, landY).
         */
        vec3 evalThorBolt(
          vec2 uv,
          float boltX,
          float skyY,
          float landY,
          float strikeDown,
          float seed,
          out float impactHeat
        ) {
          // Current descending tip of the lightning bolt (moves from skyY down to landY)
          float currentTipY = mix(skyY, landY, clamp(strikeDown * 1.18, 0.0, 1.0));

          // Vertical mask: bolt exists between currentTipY and skyY
          float vertMask =
            smoothstep(currentTipY - 0.03, currentTipY + 0.02, uv.y) *
            (1.0 - smoothstep(skyY - 0.04, skyY + 0.06, uv.y));

          // Jagged horizontal displacement along the bolt trunk
          float trunkNoise =
            fbm(vec2(uv.y * 5.8 + seed * 7.3, uTime * 3.8 + seed)) * 0.048 +
            snoise(vec2(uv.y * 22.0 - uTime * 9.0, seed * 13.0)) * 0.014;

          float trunkX = boltX + trunkNoise;
          float dx = abs(uv.x - trunkX);

          // Main white-hot core + cyan-blue electric plasma aura
          float core = exp(-dx * 220.0) * vertMask;
          float aura = exp(-dx * 42.0) * vertMask;
          float wideBloom = exp(-dx * 12.0) * vertMask;

          // Forked side branches splitting off the main trunk
          float branchY = fract(uv.y * 4.5 + seed * 1.7);
          float branchDir = sign(sin(uv.y * 12.0 + seed * 5.0));
          float branchX = trunkX + branchDir * (1.0 - branchY) * 0.095;
          float branchNoise = snoise(vec2(uv.y * 18.0 + seed, uv.x * 18.0)) * 0.015;
          float branchDist = abs(uv.x - (branchX + branchNoise));
          float branchMask = vertMask * smoothstep(0.15, 0.85, uv.y);
          float branchCore = exp(-branchDist * 160.0) * branchMask * 0.65;
          float branchAura = exp(-branchDist * 38.0) * branchMask * 0.48;

          float flicker = 0.85 + 0.25 * sin(uTime * 34.0 + seed * 19.0);

          vec3 boltColor =
            vec3(0.95, 0.99, 1.0) * (core + branchCore) * 2.8 * flicker +
            vec3(0.15, 0.78, 1.0) * (aura + branchAura) * 2.1 * flicker +
            vec3(0.38, 0.45, 0.98) * wideBloom * 0.85;

          // Ground impact explosion at (boltX, landY) once the bolt hits the land
          float hitProgress = smoothstep(0.55, 0.95, strikeDown);
          vec2 impactPos = vec2(boltX + trunkNoise * 0.35, landY);
          vec2 impactDelta = (uv - impactPos) * vec2(1.4, 2.2);
          float impactDist = length(impactDelta);

          float craterFlash = exp(-impactDist * 14.0) * hitProgress;
          float sparkNoise = snoise(vec2(uv.x * 38.0 + seed * 4.0, uv.y * 38.0 - uTime * 8.0));
          float flyingSparks =
            smoothstep(0.55, 0.88, sparkNoise) *
            exp(-impactDist * 7.5) *
            hitProgress *
            step(landY - 0.04, uv.y);

          // Fiery golden-amber & white impact explosion matching the reference image
          boltColor +=
            vec3(1.0, 0.92, 0.75) * pow(craterFlash, 1.8) * 2.6 +
            vec3(1.0, 0.48, 0.10) * craterFlash * 2.2 +
            vec3(1.0, 0.65, 0.20) * flyingSparks * 2.4;

          impactHeat = craterFlash;
          return boltColor;
        }

        void main() {
          float aspect = uResolution.x / max(1.0, uResolution.y);
          vec2 aspectUv = vec2(vUv.x * aspect, vUv.y);

          // Phase 1 (0.0 -> 0.50): Sky-to-Land Thor Thunder Strike
          float strikeDown = clamp(uProgress * 2.0, 0.0, 1.0);
          // Phase 2 (0.50 -> 1.00): Thunder Surges Upward to Reveal MY PROJECTS
          float riseUp = clamp((uProgress - 0.5) * 2.0, 0.0, 1.0);

          float activeEnv =
            smoothstep(0.0, 0.03, uProgress) *
            (1.0 - smoothstep(0.97, 1.0, uProgress));

          // Sample Scene B (My Skills), Reference Storm/Thunder Land Image, and Scene C (My Projects)
          vec3 colSkills = texture2D(tSceneSkills, vUv).rgb;
          vec3 colThunderLand = texture2D(tThunderLand, vUv).rgb;
          vec3 colProjects = texture2D(tSceneProjects, vUv).rgb;

          // -------------------------------------------------------------------
          // PHASE 1: LOTS OF THOR THUNDER STRIKES FROM THE SKY INTO THE LAND
          // -------------------------------------------------------------------
          vec3 totalLightning = vec3(0.0);
          float totalImpactHeat = 0.0;
          float h1, h2, h3, h4, h5, h6;

          // 6 Thor thunder columns aligned with the dramatic bolts in the reference image
          totalLightning += evalThorBolt(vUv, 0.115, 0.86, 0.46, strikeDown, 1.1, h1);
          totalLightning += evalThorBolt(vUv, 0.268, 0.92, 0.34, strikeDown, 2.4, h2);
          totalLightning += evalThorBolt(vUv, 0.415, 0.78, 0.44, strikeDown, 3.7, h3);
          totalLightning += evalThorBolt(vUv, 0.582, 0.66, 0.43, strikeDown, 4.9, h4);
          totalLightning += evalThorBolt(vUv, 0.722, 0.94, 0.25, strikeDown, 6.2, h5);
          totalLightning += evalThorBolt(vUv, 0.875, 0.82, 0.45, strikeDown, 7.5, h6);
          totalImpactHeat = h1 + h2 + h3 + h4 + h5 + h6;

          // Reveal the storm-lit mountain & thunder landscape as the bolts strike down from the sky
          float skyToLandSweepY = mix(1.15, -0.15, strikeDown);
          float stormNoise = fbm(vec2(aspectUv.x * 3.0, aspectUv.y * 3.0 - uTime * 0.6)) * 0.12;
          float stormLandReveal = smoothstep(skyToLandSweepY - 0.18, skyToLandSweepY + 0.12, vUv.y + stormNoise);
          stormLandReveal = clamp(stormLandReveal * smoothstep(0.0, 0.25, strikeDown), 0.0, 1.0);

          // Enhance the reference image's natural lightning & ground explosions during Phase 1
          float refLuma = dot(colThunderLand, vec3(0.299, 0.587, 0.114));
          vec3 boostedThunderLand =
            colThunderLand * (1.1 + smoothstep(0.55, 0.95, refLuma) * 0.95) +
            totalLightning * (1.0 - riseUp * 0.45);

          // Pre-upward composite: My Skills morphs into the Thor Thunder Sky-to-Land Storm
          vec3 phase1Color = mix(
            colSkills + totalLightning * 0.85,
            boostedThunderLand,
            stormLandReveal
          );

          // -------------------------------------------------------------------
          // PHASE 2: NEXT SECTION (MY PROJECTS) APPEARS AS THUNDER MOVES UPWARD
          // -------------------------------------------------------------------
          // Rising horizontal thunder front sweeping from bottom (vUv.y = 0.0) to top (vUv.y = 1.0)
          float nUp1 = fbm(vec2(aspectUv.x * 3.6 + uTime * 0.7, aspectUv.y * 2.5 - uTime * 1.4));
          float nUp2 = snoise(vec2(aspectUv.x * 14.0 - uTime * 3.5, aspectUv.y * 9.0 + uTime * 2.2));
          float upwardJaggedOffset = nUp1 * 0.11 + nUp2 * 0.035;

          float riseThreshold = mix(-0.22, 1.22, riseUp);
          // distY < 0.0 => below the rising thunder wave (MY PROJECTS revealed!)
          // distY > 0.0 => above the rising thunder wave (Thor Thunder Storm land)
          float distY = (vUv.y + upwardJaggedOffset) - riseThreshold;

          float riseEnv =
            smoothstep(0.0, 0.04, riseUp) *
            (1.0 - smoothstep(0.96, 1.0, riseUp));

          // Electric heat refraction along the upward-moving thunder wave
          float shockBand = exp(-abs(distY) * 20.0) * riseEnv;
          vec2 projectsUv = clamp(
            vUv + vec2(nUp2 * 0.025, -nUp1 * 0.03) * shockBand,
            0.001,
            0.999
          );
          vec3 refractedProjects = texture2D(tSceneProjects, projectsUv).rgb;

          // Blend from Phase 1 (Thor Thunder Storm Land) to Scene C (MY PROJECTS) below the rising seam
          float revealMix = 1.0 - smoothstep(-0.02, 0.02, distY);
          vec3 combinedColor = mix(phase1Color, refractedProjects, revealMix);

          // Blazing Upward Thor Lightning Seam along distY == 0.0
          float seamCore = (1.0 - smoothstep(0.0, 0.022, abs(distY))) * riseEnv;
          float seamInner = (1.0 - smoothstep(0.0, 0.075, abs(distY))) * riseEnv;
          float seamBloom = exp(-abs(distY) * 9.5) * riseEnv;

          // Upward-shooting secondary lightning arcs trailing from the rising seam
          float upwardArcNoise = snoise(vec2(aspectUv.x * 28.0, aspectUv.y * 16.0 - uTime * 12.0));
          float upwardArcs =
            smoothstep(0.58, 0.92, upwardArcNoise) *
            exp(-abs(distY) * 14.0) *
            riseEnv *
            2.4;

          vec3 upwardThunderEmission =
            vec3(0.96, 0.99, 1.0) * pow(seamCore, 1.8) * 3.2 +
            vec3(0.12, 0.76, 1.0) * pow(seamInner, 1.3) * 2.6 +
            vec3(0.35, 0.45, 0.98) * seamBloom * 1.4 +
            vec3(1.0, 0.65, 0.22) * upwardArcs;

          vec3 finalColor = combinedColor + upwardThunderEmission * activeEnv;

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
    });

    const quadGeo = new THREE.PlaneGeometry(2, 2);
    this.quadMesh = new THREE.Mesh(quadGeo, this.material);
    this.quadMesh.frustumCulled = false;
    this.postScene.add(this.quadMesh);
  }

  public setSize(width: number, height: number, pixelRatio: number) {
    const rtWidth = Math.max(1, Math.floor(width * pixelRatio));
    const rtHeight = Math.max(1, Math.floor(height * pixelRatio));
    this.rtSceneSkills.setSize(rtWidth, rtHeight);
    this.rtSceneProjects.setSize(rtWidth, rtHeight);
    this.material.uniforms.uResolution.value.set(rtWidth, rtHeight);
  }

  public renderTransition(
    renderer: THREE.WebGLRenderer,
    skillsScene: THREE.Scene,
    projectsScene: THREE.Scene,
    sharedCamera: THREE.Camera,
    progress: number,
    elapsedTime: number
  ) {
    this.material.uniforms.uProgress.value = THREE.MathUtils.clamp(progress, 0, 1);
    this.material.uniforms.uTime.value = elapsedTime;

    // 1. Render Skills Scene into rtSceneSkills
    renderer.setRenderTarget(this.rtSceneSkills);
    renderer.clear();
    renderer.render(skillsScene, sharedCamera);

    // 2. Render Projects Scene into rtSceneProjects
    renderer.setRenderTarget(this.rtSceneProjects);
    renderer.clear();
    renderer.render(projectsScene, sharedCamera);

    // 3. Composite via the 2-Phase Thor Thunder Sky-to-Land & Upward Reveal Shader
    renderer.setRenderTarget(null);
    renderer.render(this.postScene, this.postCamera);
  }

  public dispose() {
    this.rtSceneSkills.dispose();
    this.rtSceneProjects.dispose();
    this.thunderLandTex.dispose();
    this.material.dispose();
    this.quadMesh.geometry.dispose();
  }
}
