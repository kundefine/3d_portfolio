import * as THREE from 'three';

/**
 * Dual-RenderTarget Transition Pass from MY PROJECTS (projectsScene) to
 * END SECTION (endScene): golden Infinity Dust & 6-stone prism shockwave
 * dissolving the storm into the Endgame Infinity Gauntlet monument.
 */
export class EndgameTransitionPass {
  public readonly rtSceneProjects: THREE.WebGLRenderTarget;
  public readonly rtSceneEnd: THREE.WebGLRenderTarget;
  public readonly postScene: THREE.Scene;
  public readonly postCamera: THREE.OrthographicCamera;
  public readonly material: THREE.ShaderMaterial;
  private readonly quadMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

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

    this.rtSceneProjects = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtParams);
    this.rtSceneEnd = new THREE.WebGLRenderTarget(rtWidth, rtHeight, rtParams);

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        tSceneProjects: { value: this.rtSceneProjects.texture },
        tSceneEnd: { value: this.rtSceneEnd.texture },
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
        uniform sampler2D tSceneProjects;
        uniform sampler2D tSceneEnd;
        uniform float uProgress;
        uniform float uTime;
        uniform vec2 uResolution;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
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

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * valueNoise(p);
            p *= 2.08;
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          float aspect = uResolution.x / max(1.0, uResolution.y);
          vec2 aspectUv = vec2(vUv.x * aspect, vUv.y);

          // Wind-blown turbulent ash curl flowing upward and slightly right (0:07-0:11 Groot snap)
          vec2 windDrift = vec2(-0.18, -0.26) * uProgress;
          float coarseNoise = fbm(aspectUv * 3.4 + windDrift * 1.4);
          float fineGrain = valueNoise(aspectUv * 34.0 + windDrift * 4.5);
          float microAsh = hash21(floor(aspectUv * 135.0 + windDrift * 18.0));

          // Directional fracture sweep from right/bottom toward top/left with organic noise
          float spatialBias = (1.0 - vUv.x) * 0.24 + vUv.y * 0.16;
          float field = spatialBias + coarseNoise * 0.48 + fineGrain * 0.18;

          float waveFront = mix(-0.18, 1.26, uProgress);
          float activeEnv = smoothstep(0.0, 0.06, uProgress) * (1.0 - smoothstep(0.92, 1.0, uProgress));

          // 0 = intact Projects storm scene, 1 = fully eroded into End scene
          float dissolveMask = smoothstep(waveFront - 0.12, waveFront + 0.14, field);
          float endReveal = 1.0 - dissolveMask;

          // Swirling brown dust/ash trail drifting upward-right behind the wave front
          float trailBand = smoothstep(waveFront - 0.36, waveFront - 0.02, field) *
                            (1.0 - smoothstep(waveFront + 0.01, waveFront + 0.16, field)) * activeEnv;

          float ashCluster = fbm(aspectUv * 14.0 + vec2(-uProgress * 1.8, -uProgress * 2.4) + vec2(sin(vUv.y * 12.0 + uTime * 1.5) * 0.08, 0.0));
          float dustParticles = smoothstep(0.46, 0.86, ashCluster * 0.65 + fineGrain * 0.35);
          float ashFlakes = step(0.68, microAsh) * smoothstep(0.32, 0.8, ashCluster);

          // Sample Projects with subtle crumbling distortion near the fracture line
          float edgeCrumble = exp(-abs(field - waveFront) * 14.0) * activeEnv;
          vec2 crumbleOffset = vec2(fineGrain - 0.5, coarseNoise - 0.5) * edgeCrumble * 0.028;
          vec3 colProjects = texture2D(tSceneProjects, clamp(vUv + crumbleOffset, 0.001, 0.999)).rgb;

          // Desaturate and tint Projects toward warm brown charcoal ash as it fractures
          float projLuma = dot(colProjects, vec3(0.299, 0.587, 0.114));
          vec3 ashTintProj = mix(colProjects, vec3(0.42, 0.30, 0.19) * (projLuma * 1.2 + 0.12), edgeCrumble * 0.82);

          vec3 colEnd = texture2D(tSceneEnd, vUv).rgb;
          vec3 baseMix = mix(ashTintProj, colEnd, smoothstep(0.15, 0.95, endReveal));

          // Swirling brown/umber/bark ash particles (0:07-0:11 Blip dust palette)
          vec3 darkUmber = vec3(0.18, 0.12, 0.07);
          vec3 barkBrown = vec3(0.46, 0.32, 0.20);
          vec3 warmAsh   = vec3(0.68, 0.50, 0.32);

          vec3 particleCol = mix(darkUmber, barkBrown, fineGrain);
          particleCol = mix(particleCol, warmAsh, ashFlakes * 0.72);

          float dustAlpha = clamp((dustParticles * 0.85 + ashFlakes * 0.55) * trailBand * 1.45, 0.0, 0.92);
          vec3 finalCol = mix(baseMix, particleCol, dustAlpha);

          gl_FragColor = vec4(finalCol, 1.0);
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
    this.rtSceneProjects.setSize(rtWidth, rtHeight);
    this.rtSceneEnd.setSize(rtWidth, rtHeight);
    this.material.uniforms.uResolution.value.set(rtWidth, rtHeight);
  }

  public renderTransition(
    renderer: THREE.WebGLRenderer,
    projectsScene: THREE.Scene,
    endScene: THREE.Scene,
    sharedCamera: THREE.Camera,
    progress: number,
    elapsedTime: number
  ) {
    this.material.uniforms.uProgress.value = THREE.MathUtils.clamp(progress, 0, 1);
    this.material.uniforms.uTime.value = elapsedTime;

    renderer.setRenderTarget(this.rtSceneProjects);
    renderer.clear();
    renderer.render(projectsScene, sharedCamera);

    renderer.setRenderTarget(this.rtSceneEnd);
    renderer.clear();
    renderer.render(endScene, sharedCamera);

    renderer.setRenderTarget(null);
    renderer.render(this.postScene, this.postCamera);
  }

  public dispose() {
    this.rtSceneProjects.dispose();
    this.rtSceneEnd.dispose();
    this.material.dispose();
    this.quadMesh.geometry.dispose();
  }
}
