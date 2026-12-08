import { useEffect, useState } from 'react';
import { heroNews } from '../lib/hero-news';

const ROTATE_MS = 4500;

export function NewsTicker() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const item = heroNews[index] ?? heroNews[0];

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (paused || reduced || heroNews.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % heroNews.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduced]);

  return (
    <div
      className="ticker entrance-settle"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      <span className="ticker-label"><span className="diamond" aria-hidden="true" />آخر الأخبار</span>
      <span className="ticker-viewport" aria-live="polite">
        <a key={item.href + item.title} className="ticker-story" href={item.href}>{item.title}</a>
      </span>
    </div>
  );
}
