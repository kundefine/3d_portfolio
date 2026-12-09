import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronsDown } from 'lucide-react';
import {
  CinematicState,
  DirectorOverrides,
  INITIAL_CINEMATIC_STATE,
  SCENE_CHAPTERS,
  SceneStage,
} from '../types/cinematic';
import { GalactusScene } from './three/GalactusScene';
import { ScrollAnimationController } from './ScrollAnimationController';
import { IntroductionText } from './IntroductionText';
import { AboutSectionOverlay } from './AboutSectionOverlay';
import { SkillsSectionOverlay } from './SkillsSectionOverlay';
import { ProjectsSectionOverlay } from './ProjectsSectionOverlay';
import { EndSectionOverlay } from './EndSectionOverlay';
import { cosmicAudio } from '../utils/cosmicAudio';
import { getBlipMaskFrames } from '../utils/blipMaskFrames';

interface HeroSectionProps {
  onExploreWork: () => void;
  onContactClick: () => void;
  externalJumpSceneRef?: React.MutableRefObject<((stage: SceneStage) => void) | null>;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreWork,
  onContactClick,
  externalJumpSceneRef,
}) => {
  const heroPinRef = useRef<HTMLElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const revealCurtainRef = useRef<HTMLDivElement | null>(null);
  const scrollButtonRef = useRef<HTMLButtonElement | null>(null);
  const cinematicStateRef = useRef<CinematicState>({ ...INITIAL_CINEMATIC_STATE });
  const seekToProgressRef = useRef<((targetRatio: number) => void) | null>(null);
  const prevStageRef = useRef<SceneStage>(1);

  const [overrides] = useState<DirectorOverrides>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return {
      reliefMultiplier: 1.0,
      beamBrightness: 1.0,
      particleDensity: 1.0,
      autoPlayDemo: false,
      reducedMotion: Boolean(prefersReduced),
      showWireframeOverlay: false,
    };
  });

  const overridesRef = useRef<DirectorOverrides>(overrides);
  useEffect(() => {
    overridesRef.current = overrides;
  }, [overrides]);

  const [activeStage, setActiveStage] = useState<SceneStage>(1);
  const [scrollProgressPct, setScrollProgressPct] = useState<number>(0);

  const handleStageChange = useCallback((stage: SceneStage, progress: number) => {
    if (stage !== prevStageRef.current) {
      prevStageRef.current = stage;
      cosmicAudio.playStageChime(stage);
    }
    setActiveStage(stage);
    setScrollProgressPct(Math.round(progress * 100));
  }, []);

  const seekToProgress = useCallback((ratio: number) => {
    if (seekToProgressRef.current) {
      seekToProgressRef.current(ratio);
    }
  }, []);

  const jumpToScene = useCallback((stage: SceneStage) => {
    const chapter = SCENE_CHAPTERS.find((c) => c.stage === stage);
    if (!chapter) return;
    if (seekToProgressRef.current) {
      seekToProgressRef.current(chapter.scrollTargetRatio);
    }
  }, []);

  useEffect(() => {
    if (externalJumpSceneRef) {
      externalJumpSceneRef.current = jumpToScene;
    }
  }, [externalJumpSceneRef, jumpToScene]);

  // Apply matching Blip/Snap binary granular ash disintegration to HUD buttons
  useEffect(() => {
    let rafId = 0;
    const maskFrames = getBlipMaskFrames();
    const maxFrame = Math.max(0, maskFrames.length - 1);

    const clearEl = (el: HTMLElement | null) => {
      if (!el) return;
      el.style.maskImage = '';
      el.style.webkitMaskImage = '';
      el.style.maskSize = '';
      el.style.webkitMaskSize = '';
      el.style.maskRepeat = '';
      el.style.webkitMaskRepeat = '';
      el.style.filter = '';
      el.style.transform = '';
      el.style.opacity = '';
      el.style.visibility = '';
    };

    const syncHudBlip = () => {
      const state = cinematicStateRef.current;
      const vanish = Math.max(0, Math.min(1, state.itemsVanishProgress || 0));
      const endReveal = Math.max(0, Math.min(1, state.endRevealProgress || 0));

      const els = [scrollButtonRef.current];
      if (endReveal > 0.1) {
        const comeBack = Math.min(1, (endReveal - 0.1) / 0.65);
        els.forEach((el) => {
          if (!el) return;
          el.style.visibility = 'visible';
          el.style.maskImage = '';
          el.style.webkitMaskImage = '';
          el.style.maskSize = '';
          el.style.webkitMaskSize = '';
          el.style.filter = '';
          el.style.transform = '';
          el.style.opacity = comeBack.toFixed(3);
        });
      } else if (vanish > 0.004) {
        const localP = Math.max(0, Math.min(1, (vanish - 0.45) / 0.28));
        if (localP <= 0.001) {
          els.forEach(clearEl);
        } else if (localP >= 0.99 || maxFrame === 0) {
          els.forEach((el) => {
            if (el) el.style.visibility = 'hidden';
          });
        } else {
          const frameIdx = Math.min(
            maxFrame,
            Math.max(1, Math.round(localP * maxFrame))
          );
          const maskUrl = maskFrames[frameIdx];
          const filterStr = `sepia(${(localP * 0.72).toFixed(2)}) contrast(${(
            1 +
            localP * 0.25
          ).toFixed(2)})`;

          els.forEach((el) => {
            if (!el) return;
            el.style.visibility = 'visible';
            el.style.opacity = '1';
            el.style.webkitMaskImage = maskUrl;
            el.style.maskImage = maskUrl;
            el.style.webkitMaskSize = '100% 100%';
            el.style.maskSize = '100% 100%';
            el.style.webkitMaskRepeat = 'no-repeat';
            el.style.maskRepeat = 'no-repeat';
            el.style.filter = filterStr;
          });
        }
      } else {
        els.forEach(clearEl);
      }

      rafId = requestAnimationFrame(syncHudBlip);
    };

    rafId = requestAnimationFrame(syncHudBlip);
    return () => {
      cancelAnimationFrame(rafId);
      clearEl(scrollButtonRef.current);
    };
  }, []);

  // 1.5-second GSAP cinematic entrance animation on initial mount
  useEffect(() => {
    if (overridesRef.current.reducedMotion) return;

    const ctx = gsap.context(() => {
      const entranceTl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      });

      // Scale and reveal the main 3D hero content over 1.5 seconds
      if (heroStageRef.current) {
        entranceTl.fromTo(
          heroStageRef.current,
          { scale: 1.08, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 1.5,
            clearProps: 'transform',
          },
          0
        );
      }

      // Fade out deep-space entrance aperture curtain
      if (revealCurtainRef.current) {
        entranceTl.fromTo(
          revealCurtainRef.current,
          { opacity: 1 },
          {
            opacity: 0,
            duration: 1.35,
            ease: 'power2.inOut',
          },
          0
        );
      }

    }, heroPinRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={heroPinRef}
      id="hero-experience"
      className="relative w-full h-screen overflow-hidden bg-[#040208]"
    >
      {/* Virtual-Scroll GSAP Timeline Controller */}
      <ScrollAnimationController
        cinematicStateRef={cinematicStateRef}
        overridesRef={overridesRef}
        seekToProgressRef={seekToProgressRef}
        onStageChange={handleStageChange}
      />

      {/* Main Hero Content Wrapper (Scaled & Revealed over 1.5s on mount) */}
      <div ref={heroStageRef} className="absolute inset-0 z-0 origin-center">
        {/* Full-Viewport 3D Three.js Galactus Scene (100% unobstructed center) */}
        <div className="absolute inset-0 z-0">
          <GalactusScene
            cinematicStateRef={cinematicStateRef}
            overridesRef={overridesRef}
          />
        </div>

        {/* Screen 1: SVG Outline Wireframe Text Animation ("Hi, My name is Md Kajal Mia") */}
        <IntroductionText
          cinematicStateRef={cinematicStateRef}
          overridesRef={overridesRef}
          onScrollToAbout={() => jumpToScene(7)}
          onExploreWork={onExploreWork}
          onContactClick={onContactClick}
        />

        {/* Screen 2: About Section Editorial Typography & 3D Perspective Slider in the same 3D space */}
        <AboutSectionOverlay
          cinematicStateRef={cinematicStateRef}
          overridesRef={overridesRef}
          onSeekToProgress={seekToProgress}
          onExploreWork={onExploreWork}
          onContactClick={onContactClick}
        />

        {/* Screen 3: MY SKILLS Section — Reality Stone Transition + 3D Space Aircraft & Continuous 3D Skill Slider */}
        <SkillsSectionOverlay
          cinematicStateRef={cinematicStateRef}
          overridesRef={overridesRef}
          onSeekToProgress={seekToProgress}
          onExploreWork={onExploreWork}
          onContactClick={onContactClick}
        />

        {/* Screen 4: MY PROJECTS Section — Thor Thunder Sky-to-Land Strike & Upward Reveal */}
        <ProjectsSectionOverlay
          cinematicStateRef={cinematicStateRef}
          overridesRef={overridesRef}
          onSeekToProgress={seekToProgress}
          onExploreWork={onExploreWork}
          onContactClick={onContactClick}
        />

        {/* Screen 5: END SECTION — Painted Avengers Endgame Infinity Gauntlet Finale */}
        <EndSectionOverlay
          cinematicStateRef={cinematicStateRef}
          overridesRef={overridesRef}
          onSeekToProgress={seekToProgress}
          onContactClick={onContactClick}
        />
      </div>

      {/* Cinematic Entrance Reveal Vignette Curtain */}
      <div
        ref={revealCurtainRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-[#040208] opacity-0"
      />

      {/* Compact Scroll Info Indicator on Bottom-Right alongside the Sound Indicator */}
      <button
        ref={scrollButtonRef}
        type="button"
        data-blip-item="true"
        data-blip-role="button"
        data-blip-delay="0.45"
        onClick={() => {
          const nextStage = (activeStage < 10 ? activeStage + 1 : 1) as SceneStage;
          jumpToScene(nextStage);
        }}
        title="Scroll with mouse wheel, touch, or arrow keys — or click to advance to the next 3D stage"
        className="fixed bottom-16 right-4 sm:bottom-4 sm:right-[9.75rem] z-40 group flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#0b0518]/95 hover:bg-[#130928] backdrop-blur-xl border border-white/15 hover:border-[#00f2fe]/60 shadow-2xl transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
      >
        {/* Animated Mouse Wheel Shell */}
        <span className="relative flex flex-col items-center justify-start w-3 h-5 rounded-full border-[1.5px] border-[#00f2fe]/85 pt-0.5 shrink-0">
          <span className="w-0.5 h-1 rounded-full bg-[#00f2fe] animate-bounce" />
        </span>

        {/* Concise Info Part Only */}
        <span className="text-[11px] font-mono text-[#e9d5ff] group-hover:text-white transition-colors tabular-nums">
          {scrollProgressPct === 0
            ? 'Scroll · 0%'
            : `${String(activeStage).padStart(2, '0')}/10 · ${scrollProgressPct}%`}
        </span>

        {/* Animated Cascading Downward Chevrons */}
        <ChevronsDown className="w-3 h-3 text-[#ec4899] animate-bounce shrink-0" />
      </button>
    </section>
  );
};
