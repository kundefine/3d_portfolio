import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft, Move3d, Pause, Play, Sparkles } from 'lucide-react';
import { CinematicState, DirectorOverrides } from '../types/cinematic';
import { SKILLS_CATALOG, SkillCatalogItem } from '../data/skillsCatalog';
import { cosmicAudio } from '../utils/cosmicAudio';

interface SkillsSectionOverlayProps {
  cinematicStateRef: React.MutableRefObject<CinematicState>;
  overridesRef: React.MutableRefObject<DirectorOverrides>;
  onSeekToProgress: (ratio: number) => void;
  onExploreWork?: () => void;
  onContactClick?: () => void;
}

/**
 * Renders true multi-layered 3D Extruded Text for each skill name
 * using stacked 3D depth layers + metallic bevel shadows + themed neon rim glow.
 */
const Extruded3DSkillTitle: React.FC<{
  text: string;
  themeColor: string;
  extrudeSideColor: string;
  isActive: boolean;
}> = ({ text, themeColor, extrudeSideColor, isActive }) => {
  const upper = text.toUpperCase();
  const extrudeShadow = [
    `1px 1px 0px ${extrudeSideColor}`,
    `2px 2px 0px ${extrudeSideColor}`,
    `3px 3px 0px ${extrudeSideColor}`,
    `4px 4px 0px ${extrudeSideColor}`,
    `5px 5px 0px #060a14`,
    `6px 6px 10px rgba(0, 0, 0, 0.85)`,
    `0px 0px ${isActive ? '22px' : '12px'} ${themeColor}`,
  ].join(', ');

  return (
    <div
      className="relative inline-block select-none"
      style={{
        transformStyle: 'preserve-3d',
        transform: isActive
          ? 'perspective(500px) rotateX(10deg) rotateY(-8deg) translateZ(8px)'
          : 'perspective(500px) rotateX(8deg) rotateY(-6deg)',
        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      {/* Back 3D Depth Layer */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 font-display font-black tracking-wider text-lg sm:text-xl whitespace-nowrap"
        style={{
          color: extrudeSideColor,
          transform: 'translate3d(3px, 3px, -6px)',
          opacity: 0.85,
        }}
      >
        {upper}
      </span>

      {/* Front Beveled 3D Extruded Face */}
      <span
        className="relative block font-display font-black tracking-wider text-lg sm:text-xl whitespace-nowrap"
        style={{
          color: '#FFFFFF',
          textShadow: extrudeShadow,
          WebkitTextStroke: `0.6px ${themeColor}`,
        }}
      >
        {upper}
      </span>
    </div>
  );
};

/**
 * MY SKILLS Section Overlay (#skills):
 * - Upper/Center viewport showcases the 3D Deep-Space Galaxy, 3D Orbiting Extruded Skill Monuments,
 *   and the 3D Holographic Hypersonic Space Aircraft (mouse movement & drag controlled).
 * - Lower viewport features a smooth, infinite Continuous Skill Slider where each skill card has:
 *   1. A transparent background in that skill's signature theme color (Yellow for JavaScript, Orange/Red for Laravel, Indigo for PHP, etc.)
 *   2. The official Skill Logo Image floating in 3D perspective
 *   3. Multi-layered 3D Extruded Text of the skill name
 */
export const SkillsSectionOverlay: React.FC<SkillsSectionOverlayProps> = ({
  cinematicStateRef,
  onSeekToProgress,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const replayTweenRef = useRef<gsap.core.Tween | null>(null);

  const [activeSkillIndex, setActiveSkillIndex] = useState<number>(-1);
  const [isSliderPaused, setIsSliderPaused] = useState<boolean>(false);
  const isHoveringSliderRef = useRef<boolean>(false);
  const scrollOffsetRef = useRef<number>(0);

  // Sync visibility & Reality Stone clip-path with 3D scroll state
  useEffect(() => {
    let rafId = 0;

    const syncFrom3DState = () => {
      const state = cinematicStateRef.current;
      const reveal = Math.max(0, Math.min(1, state.skillsRevealProgress || 0));
      const projectsReveal = Math.max(
        0,
        Math.min(1, state.projectsRevealProgress || 0)
      );
      const effectiveOpacity = reveal * (1.0 - projectsReveal);

      if (rootRef.current) {
        const isVisible = effectiveOpacity > 0.02;
        rootRef.current.style.visibility = isVisible ? 'visible' : 'hidden';
        rootRef.current.style.opacity = effectiveOpacity.toFixed(3);

        if (projectsReveal > 0.01 && projectsReveal < 0.99) {
          // Dissolve #skills from the bottom UPWARD as the Thor Thunder surges upward
          const bottomClipPct = Math.min(
            100,
            Math.max(0, projectsReveal * 108)
          );
          rootRef.current.style.clipPath = `inset(0px 0px ${bottomClipPct.toFixed(1)}% 0px)`;
        } else if (reveal > 0.01 && reveal < 0.99) {
          const rightClipPct = Math.min(
            100,
            Math.max(0, (1.0 - reveal * 1.15) * 100)
          );
          rootRef.current.style.clipPath = `inset(0px ${rightClipPct.toFixed(1)}% 0px 0px)`;
        } else {
          rootRef.current.style.clipPath = 'none';
        }
      }

      rafId = requestAnimationFrame(syncFrom3DState);
    };

    rafId = requestAnimationFrame(syncFrom3DState);
    return () => {
      cancelAnimationFrame(rafId);
      if (replayTweenRef.current) {
        replayTweenRef.current.kill();
      }
    };
  }, [cinematicStateRef]);

  // Continuous 60fps Infinite Slider Animation Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const animateContinuousSlider = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const trackEl = trackRef.current;
      const reveal = cinematicStateRef.current.skillsRevealProgress || 0;

      if (trackEl && reveal > 0.02) {
        // Slow down smoothly on hover, or pause if user clicked Pause
        const speedMultiplier = isSliderPaused
          ? 0
          : isHoveringSliderRef.current
            ? 0.25
            : 1.0;

        // 68 px/sec continuous glide
        scrollOffsetRef.current += 68 * dt * speedMultiplier;

        // Track contains 2 identical sets of SKILLS_CATALOG for a seamless infinite loop
        const halfWidth = trackEl.scrollWidth / 2;
        if (halfWidth > 0 && scrollOffsetRef.current >= halfWidth) {
          scrollOffsetRef.current -= halfWidth;
        }

        trackEl.style.transform = `translate3d(${-scrollOffsetRef.current.toFixed(2)}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(animateContinuousSlider);
    };

    rafId = requestAnimationFrame(animateContinuousSlider);
    return () => cancelAnimationFrame(rafId);
  }, [cinematicStateRef, isSliderPaused]);

  const handleSelectSkill = (idx: number) => {
    const nextIdx = activeSkillIndex === idx ? -1 : idx;
    setActiveSkillIndex(nextIdx);
    cinematicStateRef.current.activeSkillStoneIndex = nextIdx;
    cosmicAudio.playClickSound();
  };

  const handleHoverSkill = (idx: number) => {
    setActiveSkillIndex(idx);
    cinematicStateRef.current.activeSkillStoneIndex = idx;
    cosmicAudio.playHoverSound();
  };

  const handleReplayRealityWipe = () => {
    if (replayTweenRef.current) {
      replayTweenRef.current.kill();
    }
    cosmicAudio.playHomeTransitionSound();

    const state = cinematicStateRef.current;
    state.aboutRevealProgress = 1.0;
    state.skillsRevealProgress = 0.0;
    state.skillsTransitionProgress = 0.0;

    replayTweenRef.current = gsap.to(state, {
      skillsRevealProgress: 1.0,
      skillsTransitionProgress: 1.0,
      duration: 2.2,
      ease: 'power2.inOut',
      onComplete: () => {
        state.aboutRevealProgress = 0.0;
      },
    });
  };

  // Duplicate catalog twice for seamless infinite loop
  const infiniteSliderItems: Array<{ skill: SkillCatalogItem; index: number; key: string }> = [
    ...SKILLS_CATALOG.map((skill, index) => ({
      skill,
      index,
      key: `setA-${skill.id}`,
    })),
    ...SKILLS_CATALOG.map((skill, index) => ({
      skill,
      index,
      key: `setB-${skill.id}`,
    })),
  ];

  const activeSkill =
    activeSkillIndex >= 0 && activeSkillIndex < SKILLS_CATALOG.length
      ? SKILLS_CATALOG[activeSkillIndex]
      : null;

  return (
    <div
      id="skills"
      ref={rootRef}
      style={{ visibility: 'hidden', opacity: 0 }}
      className="fixed inset-0 z-25 pointer-events-none flex flex-col justify-between pt-16 pb-11 select-none overflow-hidden"
    >
      {/* Top Header Bar */}
      <div className="relative z-20 pointer-events-auto flex flex-wrap items-center justify-between gap-3 px-5 sm:px-10 lg:px-14">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 text-xs font-mono tracking-wider uppercase text-[#cbd5e1]">
            <span
              className="w-2.5 h-2.5 rounded-full transition-colors duration-300"
              style={{
                backgroundColor: activeSkill ? activeSkill.themeColor : '#00e5ff',
                boxShadow: `0 0 14px ${activeSkill ? activeSkill.themeColor : '#00e5ff'}`,
              }}
            />
            <span className="text-white font-semibold">MY SKILLS</span>
          </div>

          {activeSkill && (
            <div
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-lg border text-xs font-mono transition-all duration-300"
              style={{
                backgroundColor: activeSkill.transparentBg,
                borderColor: activeSkill.borderColor,
                color: '#ffffff',
                boxShadow: `0 0 18px ${activeSkill.glowColor}`,
              }}
            >
              <img
                src={activeSkill.iconDataUri}
                alt={activeSkill.name}
                className="w-4 h-4 object-contain"
              />
              <span className="font-bold" style={{ color: activeSkill.themeColor }}>
                {activeSkill.name}
              </span>
              <span className="text-white/75">· {activeSkill.category}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] font-mono text-[#cbd5e1]">
            <Move3d className="w-3.5 h-3.5 text-[#00f2fe]" />
            <span>Move or Drag Mouse in Space to Rotate 3D Aircraft</span>
          </div>

          <button
            type="button"
            onClick={handleReplayRealityWipe}
            className="px-3 py-1 rounded-lg bg-[#ef4444]/20 hover:bg-[#ef4444]/35 border border-[#ef4444]/50 text-xs font-medium text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Test the procedural GLSL Reality Stone environment wipe transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#f87171]" />
            <span>Replay Reality Stone Wipe</span>
          </button>

          <button
            type="button"
            onClick={() => onSeekToProgress(0.62)}
            className="px-3 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-medium text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>Back · About</span>
          </button>
        </div>
      </div>

      {/* Bottom Continuous 3D Skill Slider Dock */}
      <div className="relative z-20 pointer-events-auto w-full mt-auto">
        {/* Slider Controls Sub-Header */}
        <div className="flex items-center justify-between px-5 sm:px-10 lg:px-14 mb-2.5">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-slate-300/90">
            <span className="text-[#38bdf8]">3D SKILL MATRIX</span>
            <span className="text-white/30">·</span>
            <span>Hover or Click Any Skill to Sync 3D Hologram & Aura</span>
          </div>

          <button
            type="button"
            onClick={() => setIsSliderPaused((prev) => !prev)}
            className="px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-[11px] font-mono text-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {isSliderPaused ? (
              <>
                <Play className="w-3 h-3 text-[#4ade80]" />
                <span>Resume Slider</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3 text-[#38bdf8]" />
                <span>Pause Slider</span>
              </>
            )}
          </button>
        </div>

        {/* Continuous Marquee Viewport */}
        <div
          className="relative w-full overflow-hidden py-3"
          onMouseEnter={() => {
            isHoveringSliderRef.current = true;
          }}
          onMouseLeave={() => {
            isHoveringSliderRef.current = false;
          }}
        >
          {/* Left & Right Soft Edge Masks */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 sm:w-24 bg-gradient-to-r from-[#03050c] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 sm:w-24 bg-gradient-to-l from-[#03050c] to-transparent" />

          {/* Moving Track */}
          <div
            ref={trackRef}
            className="flex items-stretch gap-4 sm:gap-5 w-max px-4 will-change-transform"
          >
            {infiniteSliderItems.map(({ skill, index, key }) => {
              const isSelected = activeSkillIndex === index;

              return (
                <button
                  key={key}
                  type="button"
                  onMouseEnter={() => handleHoverSkill(index)}
                  onClick={() => handleSelectSkill(index)}
                  className="group relative flex items-center gap-4 px-5 py-3.5 rounded-2xl backdrop-blur-md transition-all duration-300 cursor-pointer text-left shrink-0"
                  style={{
                    backgroundColor: isSelected
                      ? skill.transparentBgHover
                      : skill.transparentBg,
                    border: `1.5px solid ${
                      isSelected ? skill.themeColor : skill.borderColor
                    }`,
                    boxShadow: isSelected
                      ? `0 12px 32px -4px ${skill.glowColor}, inset 0 1px 1px rgba(255,255,255,0.35)`
                      : `0 8px 24px -6px ${skill.glowColor}, inset 0 1px 0 rgba(255,255,255,0.18)`,
                    transform: isSelected
                      ? 'translateY(-6px) scale(1.04)'
                      : 'translateY(0px) scale(1)',
                  }}
                >
                  {/* Ambient Radial Theme Glow Inside Transparent Card */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-6 -left-6 w-28 h-28 rounded-full blur-2xl opacity-60 group-hover:opacity-95 transition-opacity"
                    style={{ backgroundColor: skill.themeColor }}
                  />

                  {/* 3D Floating Skill Image Emblem */}
                  <div
                    className="relative z-10 w-13 h-13 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center p-2 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 shrink-0"
                    style={{
                      backgroundColor: 'rgba(6, 11, 25, 0.48)',
                      border: `1px solid ${skill.borderColor}`,
                      boxShadow: `0 0 16px ${skill.glowColor}`,
                    }}
                  >
                    <img
                      src={skill.iconDataUri}
                      alt={skill.name}
                      className="w-10 h-10 sm:w-11 sm:h-11 object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
                      draggable={false}
                    />
                  </div>

                  {/* 3D Extruded Skill Name Text + Category & Proficiency Bar */}
                  <div className="relative z-10 flex flex-col justify-center min-w-[148px] sm:min-w-[168px]">
                    <Extruded3DSkillTitle
                      text={skill.name}
                      themeColor={skill.themeColor}
                      extrudeSideColor={skill.extrudeSideColor}
                      isActive={isSelected}
                    />

                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-white/85 truncate">
                        {skill.category}
                      </span>
                      <span
                        className="font-bold px-1.5 py-0.5 rounded text-[10px]"
                        style={{
                          backgroundColor: 'rgba(5, 10, 22, 0.55)',
                          color: skill.themeColor,
                          border: `1px solid ${skill.borderColor}`,
                        }}
                      >
                        {skill.level}
                      </span>
                    </div>

                    {/* Themed Neon Progress Accent Line */}
                    <div className="mt-2 w-full h-1.5 rounded-full bg-black/40 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: skill.level,
                          backgroundColor: skill.themeColor,
                          boxShadow: `0 0 10px ${skill.themeColor}`,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
