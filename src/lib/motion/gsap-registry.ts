import { useEffect, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { clamp01, linearProgress } from '../scroll-progress';

let registered = false;

export const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function registerGsapPlugins(): boolean {
  if (typeof window === 'undefined') return false;
  if (!registered) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    registered = true;
  }
  return true;
}

export type WordLightingState = {
  opacity: number;
  current: boolean;
};

/**
 * Pure deterministic calculation for About section word-by-word reading light.
 * Avoids layout queries inside scroll callbacks and snaps cleanly when reduced motion is active.
 */
export function computeAboutWordLighting(
  readProgress: number,
  wordIndex: number,
  totalWords: number,
  reduced: boolean,
): WordLightingState {
  if (reduced) {
    return { opacity: 1, current: false };
  }
  const safeTotal = Math.max(1, totalWords - 1);
  const clampedProgress = clamp01(readProgress);
  const wordPos = clamp01(wordIndex / safeTotal);
  const lit = linearProgress(clampedProgress, wordPos - 0.06, wordPos + 0.045);
  const opacity = Math.round((0.62 + lit * 0.38) * 1000) / 1000;
  const current =
    clampedProgress > 0.015 &&
    clampedProgress < 0.985 &&
    Math.abs(clampedProgress - wordPos) <= 0.05;
  return { opacity, current };
}

export type HeroExitFrame = {
  shadeOpacity: number;
  photoScale: number;
  photoOpacity: number;
  portraitYvh: number;
  portraitOpacity: number;
  copyYvh: number;
  copyOpacity: number;
};

/**
 * Pure Hero scroll-exit interpolation using compositor-only transform/opacity properties.
 */
export function computeHeroExitFrame(exitRatio: number, reduced: boolean): HeroExitFrame {
  if (reduced) {
    return {
      shadeOpacity: 0,
      photoScale: 1,
      photoOpacity: 1,
      portraitYvh: 0,
      portraitOpacity: 1,
      copyYvh: 0,
      copyOpacity: 1,
    };
  }
  const exit = clamp01(exitRatio);
  return {
    shadeOpacity: clamp01((exit - 0.18) / 0.62),
    photoScale: 1 + exit * 0.04,
    photoOpacity: 1 - exit * 0.52,
    portraitYvh: exit === 0 ? 0 : exit * -12,
    portraitOpacity: Math.max(0, 1 - exit * 0.72),
    copyYvh: exit === 0 ? 0 : exit * -16,
    copyOpacity: Math.max(0, 1 - exit * 1.15),
  };
}

export { gsap, ScrollTrigger };
