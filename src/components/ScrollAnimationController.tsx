import React, { useEffect } from 'react';
import gsap from 'gsap';
import {
  CinematicState,
  DirectorOverrides,
  INITIAL_CINEMATIC_STATE,
  SceneStage,
} from '../types/cinematic';
import { cosmicAudio } from '../utils/cosmicAudio';

interface ScrollAnimationControllerProps {
  cinematicStateRef: React.MutableRefObject<CinematicState>;
  overridesRef: React.MutableRefObject<DirectorOverrides>;
  seekToProgressRef: React.MutableRefObject<((targetRatio: number) => void) | null>;
  onStageChange: (stage: SceneStage, progress: number) => void;
}

const VIRTUAL_SCROLL_DISTANCE = 4000;
const MAX_EVENT_DELTA_PX = 120;

interface TransitionZone {
  start: number;
  end: number;
  maxSpeedPerSec: number;
}

const TRANSITION_ZONES: TransitionZone[] = [
  // Transition 1: Hero (Galactus) <-> About (3D Iron Man Hologram)
  { start: 0.435, end: 0.515, maxSpeedPerSec: 0.095 },
  // Transition 2: About <-> My Skills (Reality Stone Wipe)
  { start: 0.625, end: 0.712, maxSpeedPerSec: 0.095 },
  // Transition 3: My Skills <-> My Projects (Thor Thunder Strike & Upward Surge)
  { start: 0.805, end: 0.912, maxSpeedPerSec: 0.105 },
  // Transition 4A: My Projects Blip Dust Particle Disintegration
  { start: 0.930, end: 0.972, maxSpeedPerSec: 0.048 },
  // Transition 4B: Storm Sky <-> End Section (Endgame Gauntlet Wipe)
  { start: 0.969, end: 0.992, maxSpeedPerSec: 0.036 },
];

function isInsideOrNearTransition(p: number): boolean {
  for (let i = 0; i < TRANSITION_ZONES.length; i++) {
    const z = TRANSITION_ZONES[i];
    if (p >= z.start - 0.015 && p <= z.end + 0.015) {
      return true;
    }
  }
  return false;
}

function getSpeedLimitForSegment(fromP: number, toP: number): number {
  const minP = Math.min(fromP, toP);
  const maxP = Math.max(fromP, toP);
  let limit = maxP >= 0.905 ? 0.22 : minP >= 0.51 ? 0.30 : 0.42;

  for (let i = 0; i < TRANSITION_ZONES.length; i++) {
    const z = TRANSITION_ZONES[i];
    if (maxP >= z.start && minP <= z.end) {
      limit = Math.min(limit, z.maxSpeedPerSec);
    }
  }
  return limit;
}

export const ScrollAnimationController: React.FC<ScrollAnimationControllerProps> = ({
  cinematicStateRef,
  overridesRef,
  seekToProgressRef,
  onStageChange,
}) => {
  useEffect(() => {
    Object.assign(cinematicStateRef.current, INITIAL_CINEMATIC_STATE);
    const state = cinematicStateRef.current;

    let lastReportedStage: SceneStage = 1;
    let lastReportedPct = -1;
    let wasInAboutZone = false;
    let wasInSkillsZone = false;
    let wasInProjectsZone = false;
    let wasInEndZone = false;

    const computeStageFromProgress = (p: number): SceneStage => {
      if (p < 0.08) return 1;
      if (p < 0.16) return 2;
      if (p < 0.23) return 3;
      if (p < 0.33) return 4;
      if (p < 0.40) return 5;
      if (p < 0.45) return 6;
      if (p < 0.67) return 7;
      if (p < 0.86) return 8;
      if (p < 0.968) return 9;
      return 10;
    };

    // Paused 100-unit master GSAP timeline driven by virtual wheel/touch progress
    // Screen 1 (0 -> 45): Galactus Hero Stage
    // Transition 1 (44 -> 51): Galactus dissolves in 3D space & 3D Iron Man Blue Neon Hologram emerges
    // Screen 2 (51 -> 74): About Section 3D Iron Man Hologram + 3D Text Slider
    // Transition 2 (74 -> 82): Reality Stone Crimson Wave (about_to_skills_animation.mp4)
    // Screen 3 (82 -> 100): MY SKILLS Section (3D Galaxy + 3D Hovering Thanos Chair Throne)
    const tl = gsap.timeline({ paused: true });

    // =========================================================================
    // STAGE 1 & 2 (0 -> 14): Galactus stands comfortably back in deep space.
    // Only his HEAD rotates from facing toward the right (+0.78 rad) to facing
    // directly front (0.0 rad) on scroll, while the body and shoulders stay still.
    // =========================================================================
    tl.fromTo(
      state,
      {
        galactusYaw: 0.78, // Head faces strongly toward the right (~45 deg)
        cameraLookX: 0.22,
        cameraZ: 11.5,
        cameraY: 0.15,
        cameraLookY: 0.08,
        cameraFov: 44,
        galactusZ: -0.75,
        galactusScale: 0.82,
        galactusPitch: 0.02,
        depthRelief: 0.75,
        rimLightIntensity: 1.25,
        atmosphereIntensity: 0.40,
        particleWarpSpeed: 0.2,
        eyeGlowIntensity: 0.12,
        galactusOpacity: 1.0,
        heroTextExitProgress: 0.0,
        holoTransitionProgress: 0.0,
        galactusHoloDissolve: 0.0,
        aboutRevealProgress: 0.0,
        aboutChapterProgress: 0.0,
        skillsTransitionProgress: 0.0,
        skillsRevealProgress: 0.0,
        projectsTransitionProgress: 0.0,
        projectsRevealProgress: 0.0,
        itemsVanishProgress: 0.0,
        endTransitionProgress: 0.0,
        endRevealProgress: 0.0,
      },
      {
        galactusYaw: 0.0, // Head smoothly turns to face directly forward
        cameraLookX: 0.0,
        cameraZ: 10.65,
        cameraY: 0.15,
        cameraLookY: 0.08,
        cameraFov: 43,
        galactusZ: -0.45,
        galactusScale: 0.86,
        galactusPitch: 0.0,
        depthRelief: 0.85,
        rimLightIntensity: 1.45,
        atmosphereIntensity: 0.55,
        particleWarpSpeed: 0.4,
        eyeGlowIntensity: 0.24,
        duration: 14,
        ease: 'power2.inOut',
      },
      0
    );

    // =========================================================================
    // STAGE 3 (12 -> 19): Comfortable Eye Glow & Multicolor Line Laser Barrage
    // =========================================================================
    tl.to(
      state,
      {
        eyeGlowIntensity: 0.42,
        eyeFlareScale: 0.45,
        rimLightIntensity: 1.65,
        duration: 5.5,
        ease: 'power2.in',
      },
      12
    );

    tl.to(
      state,
      {
        beamIntensity: 1.05,
        beamProgress: 1.0,
        beamWidth: 0.95,
        laserSpread: 0.35,
        pedestalGlowIntensity: 0.42,
        duration: 5.5,
        ease: 'power2.out',
      },
      13.5
    );

    // =========================================================================
    // STAGE 4 & 5 (18 -> 39): Continuous Wireframe Outline Laser Tracing of
    // "Hi, My name is Md Kajal Mia"
    // =========================================================================
    tl.to(
      state,
      {
        introRevealProgress: 1.0,
        pedestalGlowIntensity: 0.85,
        laserTrailIntensity: 0.9,
        laserDropProgress: 1.0,
        cameraZ: 10.45,
        cameraLookY: -0.1,
        characterDimming: 0.88,
        duration: 21,
        ease: 'none',
      },
      18
    );

    // =========================================================================
    // STAGE 6 (38 -> 44): Reveal Subtitle & Hold Final 3D Hero Composition
    // =========================================================================
    tl.to(
      state,
      {
        subtitleRevealProgress: 1.0,
        beamIntensity: 0.42,
        eyeGlowIntensity: 0.30,
        eyeFlareScale: 0.30,
        pedestalGlowIntensity: 0.72,
        duration: 5,
        ease: 'power2.out',
      },
      38
    );

    // =========================================================================
    // TRANSITION 1 (44 -> 51): Hero (Galactus) -> About (3D Iron Man Hologram)
    // =========================================================================
    tl.to(
      state,
      {
        holoTransitionProgress: 1.0,
        heroTextExitProgress: 1.0,
        beamIntensity: 0.0,
        eyeGlowIntensity: 0.0,
        eyeFlareScale: 0.0,
        pedestalGlowIntensity: 0.0,
        laserTrailIntensity: 0.0,
        particleWarpSpeed: 2.35,
        duration: 3.5,
        ease: 'power2.inOut',
      },
      44
    );

    tl.to(
      state,
      {
        galactusHoloDissolve: 1.0,
        galactusOpacity: 0.0,
        galactusZ: -7.5,
        galactusScale: 0.46,
        characterDimming: 0.0,
        cameraZ: 10.2,
        cameraY: 0.05,
        cameraLookX: 0.15,
        cameraLookY: 0.02,
        duration: 6,
        ease: 'power2.inOut',
      },
      44.5
    );

    tl.to(
      state,
      {
        aboutRevealProgress: 1.0,
        particleWarpSpeed: 0.32,
        rimLightIntensity: 1.35,
        duration: 5.5,
        ease: 'power3.out',
      },
      46
    );

    tl.to(
      state,
      {
        holoTransitionProgress: 0.0,
        duration: 3.5,
        ease: 'power2.out',
      },
      48
    );

    // =========================================================================
    // STAGE 7 (51 -> 63): Screen 2 — About Section 3D Iron Man Blue Neon Hologram
    // =========================================================================
    tl.to(
      state,
      {
        aboutChapterProgress: 2.0,
        cameraZ: 9.85,
        cameraLookX: 0.22,
        duration: 12,
        ease: 'none',
      },
      51
    );

    // Pre-transition: Iron Man's 3D Holographic Arm raises & Reality Stone glows crimson
    tl.to(
      state,
      {
        ironManHandRaise: 1.0,
        realityStoneGlow: 1.0,
        duration: 4.5,
        ease: 'power2.inOut',
      },
      59.5
    );

    // =========================================================================
    // TRANSITION 2 (63 -> 71): About (Scene A) -> MY SKILLS (Scene B)
    // Driven by the Dual-RenderTarget Reality Stone Procedural GLSL Wipe Shader!
    // =========================================================================
    tl.to(
      state,
      {
        skillsTransitionProgress: 1.0,
        skillsRevealProgress: 1.0,
        cameraZ: 10.05,
        cameraY: 0.06,
        cameraLookX: 0.0,
        cameraLookY: 0.04,
        particleWarpSpeed: 1.45,
        duration: 8,
        ease: 'none',
      },
      63
    );

    tl.to(
      state,
      {
        aboutRevealProgress: 0.0,
        particleWarpSpeed: 0.28,
        duration: 1.2,
        ease: 'power2.out',
      },
      69.8
    );

    // =========================================================================
    // STAGE 8 (71 -> 81): Screen 3 — MY SKILLS Section (3D Galaxy, 3D Aircraft & 3D Skill Ring)
    // =========================================================================
    tl.to(
      state,
      {
        cameraZ: 9.65,
        cameraLookX: 0.0,
        cameraLookY: 0.05,
        duration: 10,
        ease: 'none',
      },
      71
    );

    // =========================================================================
    // TRANSITION 3 (81 -> 91): MY SKILLS (Scene B) -> MY PROJECTS (Scene C)
    // Phase 1 (81 -> 86): Thor Thunder strikes down from the sky into the land
    // Phase 2 (86 -> 91): Thor Thunder surges UPWARD from the land to reveal MY PROJECTS
    // =========================================================================
    tl.to(
      state,
      {
        projectsTransitionProgress: 0.5,
        cameraZ: 9.85,
        cameraY: 0.08,
        duration: 5,
        ease: 'none',
      },
      81
    );

    tl.to(
      state,
      {
        projectsTransitionProgress: 1.0,
        projectsRevealProgress: 1.0,
        cameraZ: 9.55,
        cameraY: 0.04,
        duration: 5,
        ease: 'none',
      },
      86
    );

    // =========================================================================
    // STAGE 9 (91 -> 93.2): Screen 4 — MY PROJECTS Section (3D Thor Thunder Fjord & Projects)
    // =========================================================================
    tl.to(
      state,
      {
        cameraZ: 9.4,
        cameraLookX: 0.0,
        cameraLookY: 0.04,
        duration: 2.2,
        ease: 'none',
      },
      91
    );

    // =========================================================================
    // TRANSITION 4 PHASE A (93.2 -> 97.2): Project Items & Buttons Vanish Into Sky
    // Each project item & button breaks apart one-by-one / randomly into swirling
    // brown dust rising up into the storm sky until the sky is clear.
    // =========================================================================
    tl.to(
      state,
      {
        itemsVanishProgress: 1.0,
        cameraZ: 9.3,
        cameraY: 0.02,
        duration: 4.0,
        ease: 'none',
      },
      93.2
    );

    // =========================================================================
    // TRANSITION 4 PHASE B (97.0 -> 99.0): Storm Sky -> END SECTION (Scene D)
    // Only after project items have vanished into the sky does the Endgame Gauntlet appear.
    // =========================================================================
    tl.to(
      state,
      {
        endTransitionProgress: 1.0,
        cameraZ: 9.15,
        cameraY: 0.0,
        cameraLookX: 0.0,
        cameraLookY: 0.0,
        duration: 2.0,
        ease: 'none',
      },
      97.0
    );

    tl.to(
      state,
      {
        endRevealProgress: 1.0,
        duration: 1.5,
        ease: 'power2.out',
      },
      98.2
    );

    // =========================================================================
    // STAGE 10 (99.0 -> 100): Screen 5 — END SECTION (3D Endgame Infinity Gauntlet)
    // =========================================================================
    tl.to(
      state,
      {
        cameraZ: 9.0,
        cameraLookX: 0.0,
        cameraLookY: 0.0,
        duration: 1.0,
        ease: 'none',
      },
      99.0
    );

    // Virtual scroll state (0.0 -> 1.0)
    let targetProgress = 0;
    let smoothedProgress = 0;
    let touchStartY = 0;
    let rafId = 0;
    let lastTime = performance.now();
    let expressSeekActive = false;

    // Cooldowns to prevent rapid audio retriggering when jiggling across boundaries
    let lastHomeAudioAt = -1000;
    let lastSkillsAudioAt = -1000;
    let lastProjectsAudioAt = -1000;
    let lastEndAudioAt = -1000;
    const AUDIO_COOLDOWN_MS = 380;

    const syncAudioZoneFlags = (p: number) => {
      wasInAboutZone = p >= 0.445;
      wasInSkillsZone = p >= 0.632;
      wasInProjectsZone = p >= 0.812;
      wasInEndZone = p >= 0.934;
    };

    const applyManualDelta = (rawDeltaPx: number) => {
      expressSeekActive = false;
      const clampedPx = Math.max(
        -MAX_EVENT_DELTA_PX,
        Math.min(MAX_EVENT_DELTA_PX, rawDeltaPx)
      );
      const deltaProgress = clampedPx / VIRTUAL_SCROLL_DISTANCE;
      const maxLead =
        isInsideOrNearTransition(smoothedProgress) ||
        isInsideOrNearTransition(targetProgress)
          ? 0.075
          : 0.135;

      const nextTarget = targetProgress + deltaProgress;
      const minAllowed = Math.max(0, smoothedProgress - maxLead);
      const maxAllowed = Math.min(1, smoothedProgress + maxLead);
      targetProgress = Math.max(minAllowed, Math.min(maxAllowed, nextTarget));
    };

    // Expose programmatic seek handler for scene chapter buttons & navigation links
    seekToProgressRef.current = (ratio: number) => {
      const clampedRatio = Math.max(0, Math.min(1, ratio));
      targetProgress = clampedRatio;
      if (overridesRef.current.reducedMotion) {
        smoothedProgress = targetProgress;
        expressSeekActive = false;
        syncAudioZoneFlags(smoothedProgress);
      } else {
        expressSeekActive = Math.abs(clampedRatio - smoothedProgress) > 0.28;
      }
    };

    const canScrollableOverlayHandleWheel = (
      e: WheelEvent | TouchEvent,
      deltaYHint: number
    ): boolean => {
      if (!(e.target instanceof Element)) return false;
      const scrollableOverlay = e.target.closest(
        '[data-scrollable-overlay="true"]'
      ) as HTMLElement | null;

      if (!scrollableOverlay) return false;

      const isInsideProjects = Boolean(scrollableOverlay.closest('#projects'));
      const projectsReady =
        (state.projectsRevealProgress || 0) >= 0.99 &&
        (state.itemsVanishProgress || 0) < 0.02;

      if (isInsideProjects && !projectsReady) {
        return false;
      }

      const isHorizontalRow =
        scrollableOverlay.scrollWidth > scrollableOverlay.clientWidth + 2 &&
        scrollableOverlay.scrollHeight <= scrollableOverlay.clientHeight + 2;

      if (!isHorizontalRow) {
        return true;
      }

      const atLeftEdgeScrollingUp =
        scrollableOverlay.scrollLeft <= 1 && deltaYHint < 0;
      const atRightEdgeScrollingDown =
        scrollableOverlay.scrollLeft + scrollableOverlay.clientWidth >=
          scrollableOverlay.scrollWidth - 2 && deltaYHint > 0;

      if (e instanceof WheelEvent) {
        const mostlyVertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
        if (mostlyVertical && (atLeftEdgeScrollingUp || atRightEdgeScrollingDown)) {
          return false;
        }
      } else if (atLeftEdgeScrollingUp || atRightEdgeScrollingDown) {
        return false;
      }

      return true;
    };

    const handleWheel = (e: WheelEvent) => {
      if (document.body.dataset.loadingLocked === 'true') {
        e.preventDefault();
        return;
      }
      if (canScrollableOverlayHandleWheel(e, e.deltaY)) {
        return;
      }
      e.preventDefault();
      // Normalize wheel delta across mouse wheels and trackpads
      const rawDelta =
        e.deltaMode === 1 ? e.deltaY * 36 : e.deltaMode === 2 ? e.deltaY * 360 : e.deltaY;

      applyManualDelta(rawDelta);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (document.body.dataset.loadingLocked === 'true') {
        return;
      }
      if (e.touches.length === 0) return;
      const currentY = e.touches[0].clientY;
      const deltaY = (touchStartY - currentY) * 2.6;
      touchStartY = currentY;

      if (canScrollableOverlayHandleWheel(e, deltaY)) {
        return;
      }

      applyManualDelta(deltaY);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.body.dataset.loadingLocked === 'true') {
        return;
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        expressSeekActive = false;
        const step = e.key === 'ArrowDown' ? 0.055 : 0.12;
        const maxLead = isInsideOrNearTransition(smoothedProgress) ? 0.085 : 0.14;
        targetProgress = Math.max(
          0,
          Math.min(1, Math.min(smoothedProgress + maxLead, targetProgress + step))
        );
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        expressSeekActive = false;
        const step = e.key === 'ArrowUp' ? 0.055 : 0.12;
        const maxLead = isInsideOrNearTransition(smoothedProgress) ? 0.085 : 0.14;
        targetProgress = Math.max(
          0,
          Math.min(1, Math.max(smoothedProgress - maxLead, targetProgress - step))
        );
      } else if (e.key === 'Home') {
        e.preventDefault();
        seekToProgressRef.current?.(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        seekToProgressRef.current?.(1);
      }
    };

    const updateVirtualScroll = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      // Auto-Scroll tour mode advances targetProgress smoothly and loops
      if (overridesRef.current.autoPlayDemo) {
        expressSeekActive = false;
        if (targetProgress >= 0.998) {
          targetProgress = 0;
          smoothedProgress = 0;
          syncAudioZoneFlags(0);
        } else {
          targetProgress = Math.min(1, targetProgress + dt * 0.075);
        }
      }

      if (overridesRef.current.reducedMotion) {
        smoothedProgress = targetProgress;
        expressSeekActive = false;
      } else {
        const diff = targetProgress - smoothedProgress;
        if (Math.abs(diff) < 0.00005) {
          smoothedProgress = targetProgress;
          expressSeekActive = false;
        } else {
          const lerpFactor = 1.0 - Math.exp(-12.0 * dt);
          let step = diff * lerpFactor;

          if (expressSeekActive) {
            // Fast, smooth glide across skipped middle chapters without strobing audio
            const dist = Math.abs(diff);
            const expressSpeed = dist > 0.12 ? 1.55 : 0.45;
            const maxStep = expressSpeed * dt;
            if (Math.abs(step) > maxStep) {
              step = Math.sign(step) * maxStep;
            }
            if (dist <= 0.05) {
              expressSeekActive = false;
            }
          } else {
            // Strictly pace transitions so fast scrolling never skips or tears a wipe
            const predictedNext = smoothedProgress + step;
            const speedLimit = getSpeedLimitForSegment(
              smoothedProgress,
              predictedNext
            );
            const maxStep = speedLimit * dt;
            if (Math.abs(step) > maxStep) {
              step = Math.sign(step) * maxStep;
            }
          }

          smoothedProgress = Math.max(0, Math.min(1, smoothedProgress + step));
        }
      }

      if (expressSeekActive) {
        syncAudioZoneFlags(smoothedProgress);
      } else {
        // Transition 1 audio (Home <-> About)
        if (!wasInAboutZone && smoothedProgress >= 0.445) {
          wasInAboutZone = true;
          if (now - lastHomeAudioAt > AUDIO_COOLDOWN_MS) {
            lastHomeAudioAt = now;
            cosmicAudio.playHomeTransitionSound();
          }
        } else if (wasInAboutZone && smoothedProgress <= 0.495) {
          wasInAboutZone = false;
          if (now - lastHomeAudioAt > AUDIO_COOLDOWN_MS) {
            lastHomeAudioAt = now;
            cosmicAudio.playHomeTransitionSound();
          }
        }

        // Transition 2 audio (About <-> My Skills Reality Stone wipe)
        if (!wasInSkillsZone && smoothedProgress >= 0.632) {
          wasInSkillsZone = true;
          if (now - lastSkillsAudioAt > AUDIO_COOLDOWN_MS) {
            lastSkillsAudioAt = now;
            cosmicAudio.playHomeTransitionSound();
          }
        } else if (wasInSkillsZone && smoothedProgress <= 0.702) {
          wasInSkillsZone = false;
          if (now - lastSkillsAudioAt > AUDIO_COOLDOWN_MS) {
            lastSkillsAudioAt = now;
            cosmicAudio.playHomeTransitionSound();
          }
        }

        // Transition 3 audio (My Skills <-> My Projects Thor Thunder)
        if (!wasInProjectsZone && smoothedProgress >= 0.812) {
          wasInProjectsZone = true;
          if (now - lastProjectsAudioAt > AUDIO_COOLDOWN_MS) {
            lastProjectsAudioAt = now;
            cosmicAudio.playThorThunderTransitionSound();
          }
        } else if (wasInProjectsZone && smoothedProgress <= 0.902) {
          wasInProjectsZone = false;
          if (now - lastProjectsAudioAt > AUDIO_COOLDOWN_MS) {
            lastProjectsAudioAt = now;
            cosmicAudio.playThorThunderTransitionSound();
          }
        }

        // Transition 4A audio (Blip/Snap ash disintegration)
        if (!wasInEndZone && smoothedProgress >= 0.934) {
          wasInEndZone = true;
          if (now - lastEndAudioAt > AUDIO_COOLDOWN_MS) {
            lastEndAudioAt = now;
            cosmicAudio.playBlipDisintegrationSound();
          }
        } else if (wasInEndZone && smoothedProgress <= 0.968) {
          wasInEndZone = false;
          if (now - lastEndAudioAt > AUDIO_COOLDOWN_MS) {
            lastEndAudioAt = now;
            cosmicAudio.playBlipDisintegrationSound();
          }
        }
      }

      // Scrub the GSAP master timeline to smoothedProgress
      tl.progress(smoothedProgress);
      state.progress = smoothedProgress;

      const currentStage = computeStageFromProgress(smoothedProgress);
      state.sceneStage = currentStage;

      const pct = Math.round(smoothedProgress * 100);
      if (currentStage !== lastReportedStage || Math.abs(pct - lastReportedPct) >= 1) {
        lastReportedStage = currentStage;
        lastReportedPct = pct;
        onStageChange(currentStage, smoothedProgress);
      }

      rafId = requestAnimationFrame(updateVirtualScroll);
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    rafId = requestAnimationFrame(updateVirtualScroll);

    return () => {
      seekToProgressRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      tl.kill();
    };
  }, [cinematicStateRef, overridesRef, seekToProgressRef, onStageChange]);

  return null;
};
