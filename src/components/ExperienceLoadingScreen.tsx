import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { PORTFOLIO_PROJECTS } from '../data/projectsCatalog';
import { cosmicAudio } from '../utils/cosmicAudio';
import { LoadingSpaceParticles3D } from './LoadingSpaceParticles3D';
import captainAmericaCosmicUrl from '../assets/images/captain_america_cosmic_1796830111520.jpg';

interface ExperienceLoadingScreenProps {
  onEnterExperience: (soundEnabled: boolean) => void;
}

const THREE_D_TEXTURE_URLS: string[] = [
  '/assets/aistudio/first-look-at-galactus-in-the-fantastic-four-first-steps-v0-k2lqh6l63k1f1_5d9ca92d.jpg',
  '/assets/aistudio/ironman_shape_8d198236.jpg',
  '/assets/aistudio/ironman_3d_outline_bf810b8d.webp',
  '/assets/aistudio/ironman_blue_neon_57f7be01.jpg',
  '/assets/aistudio/aircarft_6ac567d8.png',
  '/assets/aistudio/Gemini_Generated_Image_rnhzk3rnhzk3rnhz_0df0726a.jpeg',
  '/assets/aistudio/thor-640_dec75443.jpg',
  '/assets/aistudio/wp6650243-avengers-endgame-thanos-wallpapers_04bf29a3.jpg',
  captainAmericaCosmicUrl,
];

function preloadImageAsset(url: string): Promise<void> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    const img = new Image();
    img.onload = finish;
    img.onerror = finish;
    img.src = url;

    // Guarantee loading never stalls on a slow or offline image
    window.setTimeout(finish, 4500);
  });
}

export const ExperienceLoadingScreen: React.FC<ExperienceLoadingScreenProps> = ({
  onEnterExperience,
}) => {
  const [loadedCount, setLoadedCount] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const hasEnteredRef = useRef(false);

  const totalAssets =
    THREE_D_TEXTURE_URLS.length + PORTFOLIO_PROJECTS.length + 4 + 1;

  const progressPct = isReady
    ? 100
    : Math.min(99, Math.round((loadedCount / totalAssets) * 100));

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.loadingLocked = 'true';
    }

    let cancelled = false;

    const bumpProgress = () => {
      if (cancelled) return;
      setLoadedCount((prev) => Math.min(totalAssets, prev + 1));
    };

    const loadEverything = async () => {
      const texturesPromise = Promise.all(
        THREE_D_TEXTURE_URLS.map((url) =>
          preloadImageAsset(url).then(bumpProgress)
        )
      );

      const projectsPromise = Promise.all(
        PORTFOLIO_PROJECTS.map((proj) =>
          preloadImageAsset(proj.image).then(bumpProgress)
        )
      );

      const audioPromise = cosmicAudio.preloadAllAudioAssets(bumpProgress);

      const fontsAndGlPromise = Promise.all([
        document.fonts?.ready ?? Promise.resolve(),
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
      ]).then(bumpProgress);

      await Promise.all([
        texturesPromise,
        projectsPromise,
        audioPromise,
        fontsAndGlPromise,
      ]);

      if (!cancelled) {
        setLoadedCount(totalAssets);
        setIsReady(true);
      }
    };

    loadEverything();

    return () => {
      cancelled = true;
      if (typeof document !== 'undefined') {
        delete document.body.dataset.loadingLocked;
      }
    };
  }, [totalAssets]);

  const handleEnter = (enableSound: boolean) => {
    if (!isReady || hasEnteredRef.current) return;
    hasEnteredRef.current = true;

    if (typeof document !== 'undefined') {
      delete document.body.dataset.loadingLocked;
    }

    if (enableSound) {
      cosmicAudio.setMuted(false);
      cosmicAudio.playClickSound();
    } else {
      cosmicAudio.setMuted(true);
    }

    setIsExiting(true);
    window.setTimeout(() => {
      onEnterExperience(enableSound);
    }, 450);
  };

  useEffect(() => {
    if (!isReady) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleEnter(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Loading assets"
      className={`fixed inset-0 z-[60] flex items-center justify-center px-6 bg-[#060e20] text-[#dee5ff] transition-opacity duration-500 ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* 3D Particle Field Background (kundefine.github.io/portfolio) */}
      <LoadingSpaceParticles3D />

      <div className="relative z-10 w-full max-w-sm flex flex-col items-center justify-center gap-5 text-center">
        {/* Centered Gray Loading Bar with Black Fill (No Radius, No Border) */}
        <div className="w-full flex flex-col items-center gap-2">
          <div className="w-full h-2.5 bg-[#9ca3af] overflow-hidden">
            <div
              className="h-full bg-black transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono tabular-nums text-xs text-[#acb8d9]">
            {progressPct}%
          </span>
        </div>

        {/* Scroll Guidance Text */}
        <p className="text-xs sm:text-sm font-medium tracking-wide text-[#dee5ff]">
          Please scroll slowly to better experience
        </p>

        {/* Centered Sound / Enter Buttons */}
        <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
          <button
            type="button"
            disabled={!isReady}
            data-audio-toggle="true"
            onClick={() => handleEnter(true)}
            className={`flex-1 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff5ff] ${
              isReady
                ? 'bg-[#8ff5ff] hover:bg-[#b8f9ff] text-[#060e20] cursor-pointer shadow-[0_0_24px_rgba(143,245,255,0.3)]'
                : 'bg-[#141f38] text-[#acb8d9] cursor-not-allowed'
            }`}
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>
              {isReady ? 'Enable Sound & Enter' : `Loading ${progressPct}%`}
            </span>
          </button>

          {isReady && (
            <button
              type="button"
              data-audio-toggle="true"
              onClick={() => handleEnter(false)}
              className="px-4 py-2.5 rounded-xl border border-[#dee5ff]/20 bg-[#091328] hover:bg-[#141f38] text-xs sm:text-sm font-medium text-[#dee5ff] hover:text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ff5ff]"
            >
              <VolumeX className="w-4 h-4 shrink-0" />
              <span>Muted</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
