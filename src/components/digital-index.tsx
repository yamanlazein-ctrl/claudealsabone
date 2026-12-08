import { useImperativeHandle, useRef, type CSSProperties, type Ref } from 'react';
import Image from 'next/image';
import {
  computeIndexRowReveal,
  digitalIndexRows,
  type DigitalIndexRow,
} from '../lib/digital-index';
import {
  gsap,
  registerGsapPlugins,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { setScrollProperty } from '../lib/scroll-progress';
import { Icon } from './icon';

export type DigitalIndexFrame = Record<string, never>;

export function DigitalIndexSection({ ref }: { ref: Ref<DigitalIndexFrame> }) {
  const sectionRef = useRef<HTMLElement>(null);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const mediaRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useImperativeHandle(ref, () => ({}), []);

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    if (!sectionRef.current) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isReduced } = context.conditions ?? {};

        digitalIndexRows.forEach((_, index) => {
          const row = rowRefs.current[index];
          const mediaEl = mediaRefs.current[index] ?? row;
          if (!row || !mediaEl) return;

          if (isReduced) {
            setScrollProperty(row, '--open', '1');
            setScrollProperty(row, '--focus', '1');
            return;
          }

          const syncFromProgress = (progress: number) => {
            const viewport = window.innerHeight || 1;
            const height = mediaEl.offsetHeight || row.offsetHeight || 240;
            const rectTop = viewport - progress * (viewport + height);
            const state = computeIndexRowReveal(rectTop, height, viewport, false);
            setScrollProperty(row, '--open', state.open.toFixed(4));
            setScrollProperty(row, '--focus', state.focus.toFixed(4));
          };

          const proxy = { p: 0 };
          gsap.to(proxy, {
            p: 1,
            ease: 'none',
            onUpdate: () => {
              syncFromProgress(proxy.p);
            },
            scrollTrigger: {
              trigger: mediaEl,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
              onRefresh: (self) => {
                proxy.p = self.progress;
                syncFromProgress(self.progress);
              },
              onLeaveBack: () => {
                setScrollProperty(row, '--open', '0');
                setScrollProperty(row, '--focus', '0.45');
              },
            },
          });
        });
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  let lastGroup: string | null = null;

  return (
    <section
      id="digital-index"
      ref={sectionRef}
      dir="rtl"
      lang="ar"
      className="digital-index"
      aria-labelledby="digital-index-title"
    >
      <div className="digital-index-shell">
        <header className="digital-index-header">
          <p className="digital-index-eyebrow">دليل التصفّح السريع</p>
          <h2 id="digital-index-title">الفهرس الرقمي</h2>
        </header>

        <nav aria-label="فهرس الموقع">
          <ol className="digital-index-list">
            {digitalIndexRows.map((row, index) => {
              const showGroup = row.group !== lastGroup;
              lastGroup = row.group;
              return (
                <li
                  key={row.id}
                  ref={(node) => {
                    rowRefs.current[index] = node;
                  }}
                  className="digital-index-row"
                  style={{ '--row-index': index } as CSSProperties}
                >
                  {showGroup && <p className="digital-index-group">{row.group}</p>}
                  <a className="digital-index-link" href={row.href}>
                    <span className="digital-index-copy">
                      <span className="digital-index-kicker">
                        <span className="digital-index-num">{row.number}</span>
                        <span className="digital-index-label">{row.shortLabel}</span>
                      </span>
                      <h3 className="digital-index-title">{row.title}</h3>
                      <span className="digital-index-cue" aria-hidden="true">
                        <span>الانتقال إلى القسم</span>
                        <Icon name="arrow" />
                      </span>
                    </span>
                    <span
                      ref={(node) => {
                        mediaRefs.current[index] = node;
                      }}
                      className="digital-index-media"
                    >
                      <span className="digital-index-frame">
                        <IndexPhoto row={row} />
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}

function IndexPhoto({ row }: { row: DigitalIndexRow }) {
  return (
    <Image
      className="digital-index-photo"
      src={row.image}
      alt={row.imageAlt}
      fill
      sizes="(max-width: 767px) 92vw, 48vw"
      style={row.objectPosition ? { objectPosition: row.objectPosition } : undefined}
    />
  );
}
