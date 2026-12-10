import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
} from 'lucide-react';
import { CinematicState, DirectorOverrides } from '../types/cinematic';
import { cosmicAudio } from '../utils/cosmicAudio';

interface EndSectionOverlayProps {
  cinematicStateRef: React.MutableRefObject<CinematicState>;
  overridesRef: React.MutableRefObject<DirectorOverrides>;
  onSeekToProgress: (ratio: number) => void;
  onContactClick?: () => void;
}

const CONTACT_EMAIL = 'kajalmia01677309766@gmail.com';

/**
 * Screen 5 (END SECTION Overlay — #end-section):
 * - Frames the 3D animated Endgame Infinity Gauntlet wallpaper without covering the
 *   central Gauntlet & 6 Infinity Stone energy streaks.
 * - Provides direct contact email, copy-email action, GitHub/LinkedIn links,
 *   Contact overlay trigger, and smooth navigation back to My Projects or Home.
 */
export const EndSectionOverlay: React.FC<EndSectionOverlayProps> = ({
  cinematicStateRef,
  onSeekToProgress,
  onContactClick,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const topBarRef = useRef<HTMLDivElement | null>(null);
  const bottomFooterRef = useRef<HTMLDivElement | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const syncFrom3DState = () => {
      const state = cinematicStateRef.current;
      const reveal = Math.max(0, Math.min(1, state.endRevealProgress || 0));

      if (rootRef.current) {
        const isVisible = reveal > 0.02;
        const isInteractive = reveal > 0.35;
        rootRef.current.style.visibility = isVisible ? 'visible' : 'hidden';
        rootRef.current.style.opacity = Math.min(1, reveal * 1.15).toFixed(3);
        if (topBarRef.current) {
          topBarRef.current.style.pointerEvents = isInteractive ? 'auto' : 'none';
        }
        if (bottomFooterRef.current) {
          bottomFooterRef.current.style.pointerEvents = isInteractive ? 'auto' : 'none';
        }
      }

      rafId = requestAnimationFrame(syncFrom3DState);
    };

    rafId = requestAnimationFrame(syncFrom3DState);
    return () => cancelAnimationFrame(rafId);
  }, [cinematicStateRef]);

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(CONTACT_EMAIL).catch(() => {});
    setCopiedEmail(true);
    cosmicAudio.playClickSound();
    window.setTimeout(() => setCopiedEmail(false), 2200);
  };

  return (
    <div
      id="end-section"
      ref={rootRef}
      style={{ visibility: 'hidden', opacity: 0 }}
      className="fixed inset-0 z-28 pointer-events-none flex flex-col justify-between px-5 sm:px-10 lg:px-14 pt-16 pb-10 select-none overflow-hidden"
    >
      {/* Top Minimal Bar */}
      <div
        ref={topBarRef}
        style={{ pointerEvents: 'none' }}
        className="relative z-20 max-w-[1320px] w-full mx-auto flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <h2 className="font-display font-bold text-base sm:text-lg tracking-tight text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
            End · Finale
          </h2>
          <span className="text-xs font-mono text-slate-300 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
            · Md. Kajal Mia
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSeekToProgress(0.91)}
            className="px-3 py-2 rounded-lg bg-black/45 hover:bg-black/65 border border-white/20 text-xs font-medium text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>Back to Projects</span>
          </button>

          <button
            type="button"
            onClick={() => onSeekToProgress(0)}
            className="px-3 py-2 rounded-lg bg-black/45 hover:bg-black/65 border border-[#facc15]/45 hover:border-[#facc15] text-xs font-medium text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#facc15]" />
            <span>Return to Start</span>
          </button>
        </div>
      </div>

      {/* Center 100% Unobstructed for the Endgame Infinity Gauntlet Wallpaper */}

      {/* Bottom Clean Closing Footer & Contact Actions (Left-Aligned) */}
      <div
        ref={bottomFooterRef}
        style={{ pointerEvents: 'none' }}
        className="relative z-20 max-w-[1320px] w-full mx-auto mt-auto flex flex-col items-start gap-4"
      >
        <div className="max-w-lg">
          <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white [text-wrap:balance] [text-shadow:0_2px_14px_rgba(0,0,0,0.98)]">
            Let&apos;s build something scalable and built to last.
          </h3>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-2 text-[#fde047] hover:text-white transition-colors font-mono [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>{CONTACT_EMAIL}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="px-2.5 py-1 rounded-md bg-black/50 hover:bg-black/70 border border-white/20 text-xs font-mono text-slate-200 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <p className="mt-2.5 text-xs font-mono text-slate-300 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
            © Md. Kajal Mia · Senior Software Engineer · Full-Stack &amp; Distributed Systems
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-start gap-2.5">
          <a
            href="https://github.com/kundefine/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-black/50 hover:bg-black/75 border border-white/20 hover:border-white/45 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-300" />
          </a>

          <a
            href="https://www.linkedin.com/in/md-kajal-mia-922043132/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-black/50 hover:bg-black/75 border border-white/20 hover:border-[#38bdf8]/65 text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>LinkedIn</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#38bdf8]" />
          </a>

          {onContactClick && (
            <button
              type="button"
              onClick={onContactClick}
              className="px-4 py-2 rounded-lg bg-[#facc15] hover:bg-[#fde047] text-[#040208] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-[0_0_24px_rgba(250,204,21,0.35)]"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Send Message</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
