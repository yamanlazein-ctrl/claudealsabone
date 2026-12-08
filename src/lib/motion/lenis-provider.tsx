import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import Lenis from 'lenis';
import { gsap, registerGsapPlugins, ScrollTrigger } from './gsap-registry';

export type ScrollTarget = string | number | HTMLElement;

export type LenisContextValue = {
  scrollTo: (target: ScrollTarget, options?: { offset?: number; immediate?: boolean }) => void;
  lock: () => void;
  unlock: () => void;
  refreshScrollTriggers: () => void;
};

const noop = () => undefined;

const LenisContext = createContext<LenisContextValue>({
  scrollTo: noop,
  lock: noop,
  unlock: noop,
  refreshScrollTriggers: noop,
});

function hasOpenModalDialog(): boolean {
  if (typeof document === 'undefined') return false;
  if (document.documentElement.classList.contains('book-open-lock')) return true;
  return document.querySelector('dialog[open]') !== null;
}

export function LenisProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const manualLocksRef = useRef(0);

  const syncLockState = useCallback(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (manualLocksRef.current > 0 || hasOpenModalDialog()) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, []);

  useEffect(() => {
    registerGsapPlugins();
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseTouch = window.matchMedia('(pointer: coarse) and (max-width: 1023px)');

    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    function destroyLenis() {
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
        tickerCallback = null;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      lenisRef.current = null;
    }

    function initLenis() {
      destroyLenis();

      // Respect reduced motion and leave coarse touch devices on native momentum
      // so mobile touch scrolling avoids frame jitter while keeping ScrollTrigger synced.
      if (reducedQuery.matches || coarseTouch.matches) {
        ScrollTrigger.refresh();
        return;
      }

      const instance = new Lenis({
        duration: 1.08,
        easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 0.92,
        touchMultiplier: 1.15,
        autoRaf: false,
      });

      instance.on('scroll', ScrollTrigger.update);
      tickerCallback = (time: number) => {
        instance.raf(time * 1000);
      };

      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);

      lenis = instance;
      lenisRef.current = instance;
      syncLockState();
      ScrollTrigger.refresh();
    }

    initLenis();

    const modalObserver = new MutationObserver(() => {
      syncLockState();
    });
    modalObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'open'],
      subtree: true,
    });

    function handleAnchorClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;

      event.preventDefault();
      if (window.location.hash !== href) {
        window.history.pushState(null, '', href);
      }

      if (lenisRef.current && !reducedQuery.matches) {
        lenisRef.current.scrollTo(target, { duration: 1.05 });
      } else {
        target.scrollIntoView({ behavior: reducedQuery.matches ? 'auto' : 'smooth', block: 'start' });
      }
    }

    document.addEventListener('click', handleAnchorClick);
    reducedQuery.addEventListener('change', initLenis);
    coarseTouch.addEventListener('change', initLenis);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      reducedQuery.removeEventListener('change', initLenis);
      coarseTouch.removeEventListener('change', initLenis);
      modalObserver.disconnect();
      destroyLenis();
    };
  }, [syncLockState]);

  const scrollTo = useCallback(
    (target: ScrollTarget, options?: { offset?: number; immediate?: boolean }) => {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const immediate = Boolean(options?.immediate || reduced);

      if (lenisRef.current && !immediate) {
        lenisRef.current.scrollTo(target, {
          offset: options?.offset ?? 0,
          immediate: false,
        });
        return;
      }

      if (typeof target === 'number') {
        window.scrollTo({ top: target + (options?.offset ?? 0), behavior: immediate ? 'auto' : 'smooth' });
        return;
      }

      const el =
        typeof target === 'string'
          ? document.querySelector<HTMLElement>(target)
          : target;
      if (el) {
        el.scrollIntoView({ behavior: immediate ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [],
  );

  const lock = useCallback(() => {
    manualLocksRef.current += 1;
    syncLockState();
  }, [syncLockState]);

  const unlock = useCallback(() => {
    manualLocksRef.current = Math.max(0, manualLocksRef.current - 1);
    syncLockState();
  }, [syncLockState]);

  const refreshScrollTriggers = useCallback(() => {
    ScrollTrigger.refresh();
  }, []);

  const value = useMemo<LenisContextValue>(
    () => ({ scrollTo, lock, unlock, refreshScrollTriggers }),
    [scrollTo, lock, unlock, refreshScrollTriggers],
  );

  return <LenisContext.Provider value={value}>{children}</LenisContext.Provider>;
}

export function useLenis(): LenisContextValue {
  return useContext(LenisContext);
}
