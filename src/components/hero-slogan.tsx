import { useEffect, useMemo, useRef, useState } from 'react';

export const HERO_SLOGAN = 'خادم كتاب الله وسنة رسوله';

type HeroSloganProps = {
  text?: string;
  initialDelay?: number;
  onComplete?: () => void;
};

export function HeroSlogan({ text = HERO_SLOGAN, initialDelay = 700, onComplete }: HeroSloganProps) {
  const chars = useMemo(() => Array.from(text), [text]);
  const [visibleCount, setVisibleCount] = useState(0);
  const [phase, setPhase] = useState<'waiting' | 'typing' | 'done'>('waiting');
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer = 0;
    let cancelled = false;

    function finishImmediately() {
      window.clearTimeout(timer);
      setVisibleCount(chars.length);
      setPhase('done');
      onCompleteRef.current?.();
    }

    if (media.matches) {
      finishImmediately();
      return;
    }

    let index = 0;

    function step() {
      if (cancelled) return;
      index += 1;
      setVisibleCount(index);

      if (index >= chars.length) {
        setPhase('done');
        onCompleteRef.current?.();
        return;
      }

      const nextChar = chars[index];
      const jitter = Math.round((Math.random() * 2 - 1) * 16);
      const spacePause = nextChar === ' ' ? 36 : 0;
      const delay = Math.max(76, 102 + jitter + spacePause);
      timer = window.setTimeout(step, delay);
    }

    timer = window.setTimeout(() => {
      if (cancelled) return;
      setPhase('typing');
      step();
    }, initialDelay);

    function handleMotionChange(event: MediaQueryListEvent) {
      if (event.matches) finishImmediately();
    }

    media.addEventListener('change', handleMotionChange);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      media.removeEventListener('change', handleMotionChange);
    };
  }, [chars, initialDelay]);

  const typedText = chars.slice(0, visibleCount).join('');

  return (
    <p className="hero-slogan" aria-label={text}>
      <span className="hero-slogan-reserve" aria-hidden="true">{text}</span>
      <span className="hero-slogan-live" aria-hidden="true">
        {typedText}
        <span
          className={`hero-slogan-caret${phase === 'typing' ? ' is-typing' : ''}${phase === 'done' ? ' is-done' : ''}`}
        />
      </span>
    </p>
  );
}
