import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  X,
  Zap,
} from 'lucide-react';
import { CinematicState, DirectorOverrides } from '../types/cinematic';
import {
  PORTFOLIO_PROJECTS,
  PROJECT_DOMAIN_FILTERS,
  PortfolioProjectItem,
  ProjectDomainFilter,
} from '../data/projectsCatalog';
import { cosmicAudio } from '../utils/cosmicAudio';
import { BlipDustCanvas } from './BlipDustCanvas';
import { getBlipMaskFrames } from '../utils/blipMaskFrames';

interface ProjectsSectionOverlayProps {
  cinematicStateRef: React.MutableRefObject<CinematicState>;
  overridesRef: React.MutableRefObject<DirectorOverrides>;
  onSeekToProgress: (ratio: number) => void;
  onExploreWork?: () => void;
  onContactClick?: () => void;
}

/**
 * Resilient project screenshot frame following the Zero-Broken-Image Policy.
 */
const ProjectPreviewMedia: React.FC<{
  project: PortfolioProjectItem;
  className?: string;
  imgClassName?: string;
}> = ({ project, className = '', imgClassName = '' }) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [project.image]);

  if (hasError) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-transparent p-4 text-center ${className}`}
      >
        <Zap className="w-7 h-7 text-[#38bdf8] mb-1.5 opacity-85" />
        <span className="font-display font-bold text-sm text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
          {project.name}
        </span>
        <span className="mt-0.5 text-[11px] font-mono text-slate-200 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
          {project.tag}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-transparent ${className}`}>
      <img
        src={project.image}
        alt={`${project.name} platform screenshot`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover object-top transition-transform duration-500 ${imgClassName}`}
      />
    </div>
  );
};

/**
 * Triggers a synchronized lightning bolt strike in the 3D storm mountain background.
 */
function dispatchStormStrike(boltIndex: number) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('thor-thunder-strike', {
        detail: { boltIndex },
      })
    );
  }
}

/**
 * Screen 4 (MY PROJECTS Section Overlay — #projects):
 * - Single horizontal row of fully transparent project cards so the animated
 *   storm clouds, sky thunderbolts, and crater lightning flashes remain clearly visible.
 */
export const ProjectsSectionOverlay: React.FC<ProjectsSectionOverlayProps> = ({
  cinematicStateRef,
  onSeekToProgress,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rowRef = useRef<HTMLDivElement | null>(null);
  const blipCacheRef = useRef<Array<{
    el: HTMLElement;
    delay: number;
    isOffscreen: boolean;
  }> | null>(null);
  const replayTweenRef = useRef<gsap.core.Tween | null>(null);

  const [domainFilter, setDomainFilter] = useState<ProjectDomainFilter>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    PORTFOLIO_PROJECTS[0].id
  );
  const [lightboxProject, setLightboxProject] =
    useState<PortfolioProjectItem | null>(null);

  const filteredProjects = useMemo(() => {
    if (domainFilter === 'all') return PORTFOLIO_PROJECTS;
    return PORTFOLIO_PROJECTS.filter((p) => p.domain === domainFilter);
  }, [domainFilter]);

  useEffect(() => {
    if (!filteredProjects.some((p) => p.id === selectedProjectId)) {
      if (filteredProjects.length > 0) {
        setSelectedProjectId(filteredProjects[0].id);
      }
    }
  }, [filteredProjects, selectedProjectId]);

  useEffect(() => {
    blipCacheRef.current = null;
  }, [filteredProjects]);

  // Sync visibility, upward Thor Thunder clip reveal, and one-by-one sky vanishing
  useEffect(() => {
    let rafId = 0;

    const maskFrames = getBlipMaskFrames();

    const resetBlipStyles = () => {
      if (!blipCacheRef.current) return;
      blipCacheRef.current.forEach(({ el }) => {
        delete el.dataset.blipDelay;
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
      });
      blipCacheRef.current = null;
    };

    const syncFrom3DState = () => {
      const state = cinematicStateRef.current;
      const reveal = Math.max(0, Math.min(1, state.projectsRevealProgress || 0));
      const vanish = Math.max(0, Math.min(1, state.itemsVanishProgress || 0));
      const isTransitionFinished = reveal >= 0.99 && vanish < 0.02;

      if (rootRef.current) {
        const isVisible = reveal > 0.02 && vanish < 0.985;
        rootRef.current.style.visibility = isVisible ? 'visible' : 'hidden';
        rootRef.current.style.opacity = Math.min(1, reveal * 1.15).toFixed(3);

        if (reveal > 0.01 && reveal < 0.99 && vanish < 0.01) {
          const topClipPct = Math.min(
            100,
            Math.max(0, (1.0 - reveal * 1.08) * 100)
          );
          rootRef.current.style.clipPath = `inset(${topClipPct.toFixed(1)}% 0px 0px 0px)`;
          rootRef.current.style.filter =
            'drop-shadow(0px -10px 24px rgba(56, 189, 248, 0.75))';
        } else {
          rootRef.current.style.clipPath = 'none';
          rootRef.current.style.filter = 'none';
        }
      }

      // One-by-one / random order granular binary particle disintegration (NO smooth fade)
      if (vanish > 0.004) {
        if (!blipCacheRef.current && rootRef.current) {
          const vw = Math.max(1, window.innerWidth);
          const vh = Math.max(1, window.innerHeight);
          const allNodes = Array.from(
            rootRef.current.querySelectorAll<HTMLElement>('[data-blip-item]')
          );

          const visibleIndices: number[] = [];
          const offscreenSet = new Set<number>();

          allNodes.forEach((el, idx) => {
            const r = el.getBoundingClientRect();
            const inView =
              r.width > 1 &&
              r.height > 1 &&
              r.right > 0 &&
              r.left < vw &&
              r.bottom > 0 &&
              r.top < vh;
            if (inView) {
              visibleIndices.push(idx);
            } else {
              offscreenSet.add(idx);
            }
          });

          // Deterministic Fisher-Yates shuffle so cards & buttons vanish randomly one by one
          const shuffled = [...visibleIndices];
          let seed = 42;
          for (let i = shuffled.length - 1; i > 0; i--) {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            const j = seed % (i + 1);
            const tmp = shuffled[i];
            shuffled[i] = shuffled[j];
            shuffled[j] = tmp;
          }

          const rankMap = new Map<number, number>();
          shuffled.forEach((nodeIdx, rank) => {
            rankMap.set(nodeIdx, rank);
          });

          const totalVisible = Math.max(1, shuffled.length);
          blipCacheRef.current = allNodes.map((el, idx) => {
            if (offscreenSet.has(idx)) {
              return { el, delay: 0, isOffscreen: true };
            }
            const rank = rankMap.get(idx) ?? 0;
            // Spread one-by-one start delays across [0.00 .. 0.64]
            const delay = (rank / totalVisible) * 0.64;
            el.dataset.blipDelay = delay.toFixed(4);
            return { el, delay, isOffscreen: false };
          });
        }

        const maxFrame = Math.max(0, maskFrames.length - 1);
        blipCacheRef.current?.forEach(({ el, delay, isOffscreen }) => {
          if (isOffscreen) {
            el.style.visibility = 'hidden';
            return;
          }
          const localP = Math.max(0, Math.min(1, (vanish - delay) / 0.28));
          if (localP <= 0.001) {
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
          } else if (localP >= 0.99 || maxFrame === 0) {
            el.style.visibility = 'hidden';
          } else {
            const frameIdx = Math.min(
              maxFrame,
              Math.max(1, Math.round(localP * maxFrame))
            );
            const maskUrl = maskFrames[frameIdx];
            el.style.visibility = 'visible';
            el.style.opacity = '1';
            el.style.webkitMaskImage = maskUrl;
            el.style.maskImage = maskUrl;
            el.style.webkitMaskSize = '100% 100%';
            el.style.maskSize = '100% 100%';
            el.style.webkitMaskRepeat = 'no-repeat';
            el.style.maskRepeat = 'no-repeat';
            el.style.filter = `sepia(${(localP * 0.72).toFixed(2)}) contrast(${(
              1 +
              localP * 0.25
            ).toFixed(2)})`;
            el.style.transform = `translate3d(0, ${(-localP * 14).toFixed(1)}px, 0)`;
          }
        });
      } else if (blipCacheRef.current) {
        resetBlipStyles();
      }

      // Only allow sliding/interacting with project items AFTER the transition completes
      if (rowRef.current) {
        rowRef.current.style.pointerEvents = isTransitionFinished ? 'auto' : 'none';
        if (isTransitionFinished) {
          rowRef.current.setAttribute('data-scrollable-overlay', 'true');
        } else {
          rowRef.current.removeAttribute('data-scrollable-overlay');
        }
      }

      rafId = requestAnimationFrame(syncFrom3DState);
    };

    rafId = requestAnimationFrame(syncFrom3DState);
    return () => {
      cancelAnimationFrame(rafId);
      resetBlipStyles();
      if (replayTweenRef.current) {
        replayTweenRef.current.kill();
      }
    };
  }, [cinematicStateRef]);

  const handleSelectProject = useCallback((project: PortfolioProjectItem) => {
    setSelectedProjectId(project.id);
    cosmicAudio.playClickSound();
    dispatchStormStrike(project.boltColumnIndex);
  }, []);

  const handleScrollRow = useCallback(
    (direction: -1 | 1) => {
      if ((cinematicStateRef.current.projectsRevealProgress || 0) < 0.99) {
        return;
      }
      if (!rowRef.current) return;
      rowRef.current.scrollBy({
        left: direction * 340,
        behavior: 'smooth',
      });
      cosmicAudio.playClickSound();
    },
    [cinematicStateRef]
  );

  // Translate vertical wheel over the single project row into smooth horizontal scroll
  // strictly after the transition to MY PROJECTS has completed
  const handleRowWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if ((cinematicStateRef.current.projectsRevealProgress || 0) < 0.99) {
        return;
      }
      const el = rowRef.current;
      if (!el) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        el.scrollLeft += e.deltaY;
      }
    },
    [cinematicStateRef]
  );

  // Close Lightbox on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const reveal = cinematicStateRef.current.projectsRevealProgress || 0;
      if (reveal < 0.4) return;

      if (e.key === 'Escape' && lightboxProject) {
        e.preventDefault();
        setLightboxProject(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cinematicStateRef, lightboxProject]);

  const handleReplayThorThunder = () => {
    if (replayTweenRef.current) {
      replayTweenRef.current.kill();
    }
    cosmicAudio.playThorThunderTransitionSound();

    const state = cinematicStateRef.current;
    state.skillsRevealProgress = 1.0;
    state.projectsTransitionProgress = 0.0;
    state.projectsRevealProgress = 0.0;

    const tl = gsap.timeline();
    tl.to(state, {
      projectsTransitionProgress: 0.5,
      duration: 1.25,
      ease: 'power2.in',
    });
    tl.to(state, {
      projectsTransitionProgress: 1.0,
      projectsRevealProgress: 1.0,
      duration: 1.45,
      ease: 'power2.out',
    });

    replayTweenRef.current = tl as unknown as gsap.core.Tween;
  };

  return (
    <>
      {/* Scroll-Scrubbable 2D Swirling Brown Ash & Dust Particle System */}
      <BlipDustCanvas
        cinematicStateRef={cinematicStateRef}
        containerRef={rootRef}
      />

      <div
        id="projects"
        ref={rootRef}
        style={{ visibility: 'hidden', opacity: 0 }}
        className="fixed inset-0 z-26 pointer-events-none flex flex-col justify-between px-4 sm:px-8 lg:px-12 pt-16 pb-10 select-none overflow-hidden"
      >
        {/* Minimal Transparent Top Command Row */}
        <div className="relative z-20 pointer-events-auto max-w-[1360px] w-full mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <div data-blip-item="true" className="flex items-center gap-2">
              <Zap
                className="w-4 h-4 text-[#38bdf8] drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]"
                aria-hidden="true"
              />
              <h2 className="font-display font-bold text-base sm:text-lg tracking-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
                My Projects
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-200 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                · {filteredProjects.length} Works
              </span>
            </div>

            {/* Transparent Domain Filter Controls */}
            <div
              role="tablist"
              aria-label="Filter projects by domain"
              className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-transparent border border-white/20"
            >
              {PROJECT_DOMAIN_FILTERS.map((tab) => {
                const isActive = domainFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    data-blip-item="true"
                    data-blip-role="button"
                    aria-selected={isActive}
                    onClick={() => {
                      setDomainFilter(tab.id);
                      cosmicAudio.playClickSound();
                      dispatchStormStrike(tab.id === 'aviation-logistics' ? 4 : 1);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] ${
                      isActive
                        ? 'bg-[#38bdf8]/20 text-white border border-[#38bdf8]/65 shadow-[0_0_16px_rgba(56,189,248,0.3)]'
                        : 'text-slate-200 hover:text-white border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-blip-item="true"
              data-blip-role="button"
              onClick={handleReplayThorThunder}
              className="px-3 py-2 rounded-lg bg-transparent hover:bg-[#38bdf8]/15 border border-[#38bdf8]/55 text-xs font-medium text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.95)] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
            >
              <Zap className="w-3.5 h-3.5 text-[#7dd3fc]" />
              <span>Replay Transition</span>
            </button>

            <button
              type="button"
              data-blip-item="true"
              data-blip-role="button"
              onClick={() => onSeekToProgress(0.72)}
              className="px-3 py-2 rounded-lg bg-transparent hover:bg-white/10 border border-white/25 text-xs font-medium text-white [text-shadow:0_2px_8px_rgba(0,0,0,0.95)] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span>Back to Skills</span>
            </button>
          </div>
        </div>

        {/* Center Storm Sky & Animated Lightning Field Left Open */}

        {/* Bottom Single-Row Transparent Projects Strip */}
        <div className="relative z-20 max-w-[1360px] w-full mx-auto mt-auto flex flex-col gap-2.5">
          {/* Subtle Single-Row Navigation Header */}
          <div className="pointer-events-auto flex items-center justify-between gap-3">
            <span
              data-blip-item="true"
              className="text-xs font-mono text-slate-200 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]"
            >
              Click any project to strike thunder or inspect full showcase
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-blip-item="true"
                data-blip-role="button"
                aria-label="Scroll projects left"
                onClick={() => handleScrollRow(-1)}
                className="w-8 h-8 rounded-lg bg-transparent hover:bg-[#38bdf8]/15 border border-white/25 hover:border-[#38bdf8]/65 flex items-center justify-center text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-blip-item="true"
                data-blip-role="button"
                aria-label="Scroll projects right"
                onClick={() => handleScrollRow(1)}
                className="w-8 h-8 rounded-lg bg-transparent hover:bg-[#38bdf8]/15 border border-white/25 hover:border-[#38bdf8]/65 flex items-center justify-center text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Single Horizontal Row — Fully Transparent Cards with Animated Neon Borders */}
          <div
            ref={rowRef}
            onWheel={handleRowWheel}
            style={{ pointerEvents: 'none' }}
            className="flex flex-nowrap items-stretch gap-4 overflow-x-auto pt-1.5 pb-2.5 px-1"
          >
            {filteredProjects.map((project, idx) => {
              const isSelected = project.id === selectedProjectId;
              const spinDelay = `-${(idx * 0.45).toFixed(2)}s`;
              const neonSweepGradient = `conic-gradient(from 0deg, transparent 0deg, ${project.accentHex} 42deg, #f0f9ff 68deg, #38bdf8 92deg, transparent 155deg, #60a5fa 215deg, #e0f2fe 246deg, ${project.accentHex} 274deg, transparent 332deg)`;

              return (
                <article
                  key={project.id}
                  data-blip-item="true"
                  onClick={() => {
                    handleSelectProject(project);
                    setLightboxProject(project);
                  }}
                  style={{ backgroundColor: 'transparent' }}
                  className={`group relative w-[265px] sm:w-[295px] shrink-0 rounded-2xl bg-transparent transition-transform duration-200 cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'neon-border-active -translate-y-1 shadow-[0_0_28px_rgba(56,189,248,0.34)]'
                      : 'hover:-translate-y-0.5 hover:shadow-[0_0_24px_rgba(56,189,248,0.28)]'
                  }`}
                >
                  {/* Soft Glowing Neon Border Aura (Transparent Interior via Mask Exclude) */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-[1px] z-20 rounded-2xl overflow-hidden neon-border-mask blur-[3px] transition-opacity duration-300 ${
                      isSelected
                        ? 'opacity-95'
                        : 'opacity-55 group-hover:opacity-95'
                    }`}
                  >
                    <div
                      className="neon-border-spinner absolute -inset-[65%]"
                      style={{
                        background: neonSweepGradient,
                        animationDelay: spinDelay,
                      }}
                    />
                  </div>

                  {/* Razor-Sharp Animated Neon Perimeter Border (Transparent Interior via Mask Exclude) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 rounded-2xl overflow-hidden neon-border-mask"
                  >
                    <div
                      className="neon-border-spinner absolute -inset-[65%]"
                      style={{
                        background: neonSweepGradient,
                        animationDelay: spinDelay,
                      }}
                    />
                  </div>

                  {/* Inner Clipped Content Wrapper */}
                  <div className="relative z-10 rounded-2xl overflow-hidden flex flex-col justify-between flex-1 bg-transparent">
                    {/* Electric Storm Conduit Hairline Across Card Top */}
                    <svg
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-0 left-0 z-10 w-full h-2.5 transition-opacity duration-200 ${
                        isSelected ? 'opacity-100' : 'opacity-45 group-hover:opacity-95'
                      }`}
                      preserveAspectRatio="none"
                      viewBox="0 0 300 10"
                    >
                      <path
                        d="M0 2 L110 2 L124 8 L138 2 L300 2"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.5"
                      />
                    </svg>

                    <div>
                      <ProjectPreviewMedia
                        project={project}
                        className="w-full h-36 border-b border-white/20"
                        imgClassName="group-hover:scale-105 opacity-90 group-hover:opacity-100"
                      />

                      <div className="p-4 bg-transparent">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#7dd3fc] [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                          <span className="tabular-nums font-semibold">
                            {project.indexNumber} · {project.tag}
                          </span>
                          <span className="text-slate-200">
                            {project.visibilityNote}
                          </span>
                        </div>

                        <h3 className="mt-1.5 font-display font-bold text-base text-white group-hover:text-[#bae6fd] transition-colors truncate [text-shadow:0_2px_10px_rgba(0,0,0,0.98)]">
                          {project.name}
                        </h3>

                        <p className="mt-1 text-xs leading-relaxed text-slate-100 line-clamp-2 [text-shadow:0_2px_10px_rgba(0,0,0,0.98)]">
                          {project.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-3.5 pt-2.5 border-t border-white/15 bg-transparent flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-slate-200 truncate [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                        {project.stack.slice(0, 3).join(' · ')}
                      </span>

                      {project.hasPublicUrl ? (
                        <a
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectProject(project);
                          }}
                          className="text-xs font-semibold text-[#7dd3fc] hover:text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]"
                        >
                          <span>Live</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs font-semibold text-slate-100 group-hover:text-[#7dd3fc] inline-flex items-center gap-1 whitespace-nowrap shrink-0 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                          <span>Inspect</span>
                          <Expand className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

      {/* Fullscreen Lightbox Detail Modal */}
      {lightboxProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${lightboxProject.name} showcase details`}
          onClick={() => setLightboxProject(null)}
          className="fixed inset-0 z-50 pointer-events-auto bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            data-scrollable-overlay="true"
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-2xl bg-[#050a16]/90 border border-[#38bdf8]/45 shadow-[0_28px_90px_rgba(0,0,0,0.9)]"
          >
            <button
              type="button"
              aria-label="Close project preview"
              onClick={() => setLightboxProject(null)}
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-lg bg-black/65 hover:bg-[#38bdf8]/25 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8]"
            >
              <X className="w-4 h-4" />
            </button>

            <ProjectPreviewMedia
              project={lightboxProject}
              className="w-full h-64 sm:h-80 border-b border-white/15"
            />

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#7dd3fc]">
                <span className="tabular-nums">
                  Project {lightboxProject.indexNumber}
                </span>
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span>{lightboxProject.tag}</span>
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span className="text-slate-300">
                  {lightboxProject.visibilityNote}
                </span>
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span className="text-slate-300">{lightboxProject.role}</span>
              </div>

              <h3 className="mt-2 font-display font-bold text-2xl sm:text-3xl text-white">
                {lightboxProject.name}
              </h3>

              <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-200">
                {lightboxProject.description}
              </p>

              <div className="mt-5 pt-4 border-t border-white/15">
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2.5">
                  Engineering Highlights
                </h4>
                <ul className="space-y-2 text-sm text-slate-200">
                  {lightboxProject.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Zap
                        aria-hidden="true"
                        className="w-3.5 h-3.5 text-[#38bdf8] mt-1 shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs font-mono text-slate-300">
                  <span className="text-slate-400">Tech Stack:</span>{' '}
                  {lightboxProject.stack.join(' · ')}
                </p>

                <div className="flex items-center gap-3">
                  {lightboxProject.hasPublicUrl && (
                    <a
                      href={lightboxProject.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-lg bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#040914] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>Open Live URL</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxProject(null)}
                    className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
};
