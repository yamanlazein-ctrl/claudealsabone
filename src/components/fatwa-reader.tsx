import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { getRelatedFatwas, type FatwaEntry } from '../lib/fatwas';
import { FatwaQuran } from './fatwa-quran';
import { Icon } from './icon';

const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

function lockScrollWithoutShift() {
  const savedY = window.scrollY;
  const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
  const beforeRect = document.body.getBoundingClientRect();
  document.documentElement.classList.add('book-open-lock');

  if (scrollbarWidth > 0) {
    const afterRect = document.body.getBoundingClientRect();
    const shiftedLeft = beforeRect.left - afterRect.left;
    if (shiftedLeft > 1) {
      document.documentElement.style.setProperty('--scrollbar-comp-left', `${scrollbarWidth}px`);
      document.documentElement.style.setProperty('--scrollbar-comp-right', '0px');
    } else {
      document.documentElement.style.setProperty('--scrollbar-comp-right', `${scrollbarWidth}px`);
      document.documentElement.style.setProperty('--scrollbar-comp-left', '0px');
    }
  }
  return savedY;
}

function unlockScrollWithoutShift(savedY: number) {
  document.documentElement.classList.remove('book-open-lock');
  document.documentElement.style.removeProperty('--scrollbar-comp-right');
  document.documentElement.style.removeProperty('--scrollbar-comp-left');
  if (Math.abs(window.scrollY - savedY) > 1) {
    window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
  }
}

function computePanelTravel(triggerEl: HTMLElement | null, panelEl: HTMLElement) {
  if (!triggerEl || !triggerEl.isConnected) {
    return 'translate3d(0, 20px, 0) scale(0.97)';
  }
  const triggerRect = triggerEl.getBoundingClientRect();
  const panelRect = panelEl.getBoundingClientRect();
  if (!triggerRect.width || !panelRect.width) {
    return 'translate3d(0, 20px, 0) scale(0.97)';
  }
  const rawDx = triggerRect.left + triggerRect.width / 2 - (panelRect.left + panelRect.width / 2);
  const rawDy = triggerRect.top + triggerRect.height / 2 - (panelRect.top + panelRect.height / 2);
  const dx = Math.max(-72, Math.min(72, rawDx * 0.24));
  const dy = Math.max(-96, Math.min(96, rawDy * 0.28));
  return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.965)`;
}

export type OpenFatwa = {
  entry: FatwaEntry;
  trigger: HTMLElement | null;
};

export function FatwaReader({
  active,
  onSelectRelated,
  onClose,
  onBusyChange,
}: {
  active: OpenFatwa | null;
  onSelectRelated(entry: FatwaEntry): void;
  onClose(): void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const phase = useRef<'idle' | 'opening' | 'open' | 'closing'>('idle');
  const pendingClose = useRef(false);
  const animations = useRef<Animation[]>([]);
  const timers = useRef<number[]>([]);
  const savedScroll = useRef(0);
  const scrollLocked = useRef(false);
  const currentRef = useRef<OpenFatwa | null>(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [manualCopy, setManualCopy] = useState(false);

  const entry = active?.entry ?? null;
  const related = entry ? getRelatedFatwas(entry, 3) : [];

  useEffect(() => {
    setCopyStatus('');
    setManualCopy(false);
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [entry?.id]);

  function clearAsync() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
    for (const anim of animations.current) {
      anim.onfinish = null;
      anim.oncancel = null;
      anim.cancel();
    }
    animations.current = [];
  }

  function clearWillChange() {
    if (panelRef.current) panelRef.current.style.willChange = '';
    if (scrimRef.current) scrimRef.current.style.willChange = '';
  }

  function schedule(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  }

  useEffect(() => () => {
    clearAsync();
    clearWillChange();
    if (scrollLocked.current) {
      scrollLocked.current = false;
      unlockScrollWithoutShift(savedScroll.current);
    }
  }, []);

  function finishClose(jumpToHash?: string) {
    const dialog = dialogRef.current;
    const triggerEl = currentRef.current?.trigger ?? null;
    clearAsync();
    clearWillChange();

    if (dialog?.open) {
      dialog.close();
    }
    if (scrollLocked.current) {
      scrollLocked.current = false;
      unlockScrollWithoutShift(savedScroll.current);
    }

    phase.current = 'idle';
    pendingClose.current = false;
    currentRef.current = null;
    setBookOpen(false);
    onBusyChange?.(false);
    onClose();

    if (jumpToHash) {
      window.requestAnimationFrame(() => {
        const target = document.getElementById(jumpToHash);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      window.requestAnimationFrame(() => {
        triggerEl?.focus({ preventScroll: true });
      });
    }
  }

  function close(jumpToHash?: string) {
    const dialog = dialogRef.current;
    if (!dialog?.open || phase.current === 'closing' || phase.current === 'idle') return;
    if (phase.current === 'opening') {
      pendingClose.current = true;
      return;
    }

    phase.current = 'closing';
    pendingClose.current = false;
    onBusyChange?.(true);
    clearAsync();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !panelRef.current || !scrimRef.current) {
      dialog.dataset.phase = 'closing-copy';
      setBookOpen(false);
      if (reduced) {
        const fade = dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 150,
          easing: EASE_OUT_EXPO,
          fill: 'forwards',
        });
        animations.current.push(fade);
        fade.onfinish = () => finishClose(jumpToHash);
        schedule(() => finishClose(jumpToHash), 190);
      } else {
        finishClose(jumpToHash);
      }
      return;
    }

    // Step 1: fade reading copy out first (~150ms) while scrim stays calm
    dialog.dataset.phase = 'closing-copy';

    schedule(() => {
      const panelEl = panelRef.current;
      const scrimEl = scrimRef.current;
      if (!panelEl || !scrimEl || !dialog.open) {
        finishClose(jumpToHash);
        return;
      }

      // Step 2: recompute live trigger rect at close time and reverse panel + book hinge smoothly
      const liveTrigger =
        currentRef.current?.trigger?.isConnected
          ? currentRef.current.trigger
          : currentRef.current?.entry
            ? document.getElementById(`fatwa-trigger-${currentRef.current.entry.id}`)
            : null;
      const isMobile = window.innerWidth < 768;
      const closeDuration = isMobile ? 380 : 480;
      const targetTransform = isMobile
        ? 'translate3d(0, 28px, 0)'
        : computePanelTravel(liveTrigger, panelEl);

      setBookOpen(false);
      dialog.dataset.phase = 'closing-flight';
      panelEl.style.willChange = 'transform, opacity, clip-path';
      scrimEl.style.willChange = 'opacity';

      const panelAnim = panelEl.animate(
        [
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 20px)' },
          { transform: targetTransform, opacity: 0, clipPath: 'inset(6% 0% 6% 0% round 20px)' },
        ],
        { duration: closeDuration, easing: EASE_OUT_EXPO, fill: 'forwards' },
      );

      const scrimAnim = scrimEl.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: Math.round(closeDuration * 0.85), easing: EASE_OUT_EXPO, fill: 'forwards' },
      );

      animations.current.push(panelAnim, scrimAnim);

      let completed = false;
      function complete() {
        if (completed) return;
        completed = true;
        finishClose(jumpToHash);
      }

      panelAnim.onfinish = complete;
      schedule(complete, closeDuration + 60);
    }, 150);
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !active || !panelRef.current || !scrimRef.current) return;

    currentRef.current = active;
    if (dialog.open) return;

    pendingClose.current = false;
    clearAsync();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    savedScroll.current = lockScrollWithoutShift();
    scrollLocked.current = true;

    phase.current = 'opening';
    onBusyChange?.(true);
    dialog.dataset.phase = reduced ? 'open' : 'opening';
    dialog.dataset.reduced = reduced ? 'true' : 'false';
    dialog.showModal();

    if (reduced) {
      setBookOpen(true);
      const fade = dialog.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 150,
        easing: EASE_OUT_EXPO,
      });
      animations.current.push(fade);
      fade.onfinish = () => {
        phase.current = 'open';
        onBusyChange?.(false);
        if (pendingClose.current) close();
        else closeBtnRef.current?.focus({ preventScroll: true });
      };
      return;
    }

    const openDuration = isMobile ? 460 : 580;
    const startTransform = isMobile
      ? 'translate3d(0, 28px, 0)'
      : computePanelTravel(active.trigger, panelRef.current);

    panelRef.current.style.willChange = 'transform, opacity, clip-path';
    scrimRef.current.style.willChange = 'opacity';

    // Calm hinge cover lift begins immediately in sync with panel reveal
    window.requestAnimationFrame(() => setBookOpen(true));

    const scrimAnim = scrimRef.current.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 360, easing: EASE_OUT_EXPO, fill: 'forwards' },
    );

    const panelAnim = panelRef.current.animate(
      [
        { transform: startTransform, opacity: 0, clipPath: 'inset(6% 0% 6% 0% round 20px)' },
        { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 20px)' },
      ],
      { duration: openDuration, easing: EASE_OUT_EXPO },
    );

    animations.current.push(scrimAnim, panelAnim);

    let finished = false;
    function finishOpen() {
      if (finished || phase.current !== 'opening') return;
      finished = true;
      phase.current = 'open';
      if (dialog) dialog.dataset.phase = 'open';
      clearAsync();
      clearWillChange();
      onBusyChange?.(false);
      if (pendingClose.current) close();
      else closeBtnRef.current?.focus({ preventScroll: true });
    }

    panelAnim.onfinish = finishOpen;
    schedule(finishOpen, openDuration + 60);
  }, [active, onBusyChange]);

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab' || !dialogRef.current) return;
    const focusables = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  let message = '';
  let whatsapp = '';
  if (entry && typeof window !== 'undefined') {
    const { source } = entry;
    const link = new URL(window.location.pathname, window.location.origin);
    link.searchParams.set('fatwa', entry.id);
    link.hash = 'fatwas';
    const citation = [
      'محمد علي الصابوني',
      source.book,
      source.section,
      source.volume && `ج ${source.volume}`,
      source.pages && `ص ${source.pages}`,
    ].filter(Boolean).join('، ');
    message = [entry.title, entry.answer, `خلاصة من: ${citation}`, source.url, link.href].join('\n\n');
    whatsapp = `https://wa.me/?text=${encodeURIComponent(message)}`;
  }

  async function copy() {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setManualCopy(false);
      setCopyStatus('تم نسخ الجواب ومصدره.');
    } catch {
      setManualCopy(true);
      setCopyStatus('تعذّر النسخ تلقائياً. يمكنك نسخ نص المشاركة أدناه.');
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="fatwa-reader-dialog"
      aria-labelledby="fatwa-reader-title"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="fatwa-reader-scrim" ref={scrimRef} onClick={() => close()} aria-hidden="true" />
      {entry && (
        <div
          className="fatwa-reader-viewport"
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <article className="fatwa-reader-panel" ref={panelRef}>
            <header className="fatwa-reader-topbar">
              <div className="fatwa-reader-brand">
                <FatwaQuran open={bookOpen} size="md" />
                <div className="fatwa-reader-eyebrow">
                  <span className="fatwa-source-badge">كتاب</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.topic}</span>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="fatwa-reader-close"
                onClick={() => close()}
                aria-label="إغلاق الجواب"
              >
                <Icon name="close" />
              </button>
            </header>

            <div className="fatwa-reader-body">
              <h2 id="fatwa-reader-title" className="fatwa-reader-reveal" style={{ '--reader-index': 0 } as CSSProperties}>
                {entry.title}
              </h2>

              {entry.preview && (
                <div className="fatwa-reader-summary fatwa-reader-reveal" style={{ '--reader-index': 1 } as CSSProperties}>
                  <span className="fatwa-reader-section-label">خلاصة المسألة</span>
                  <p>{entry.preview}</p>
                </div>
              )}

              <div className="fatwa-reader-answer fatwa-reader-reveal" style={{ '--reader-index': 2 } as CSSProperties}>
                <span className="fatwa-reader-section-label">جواب الشيخ من المصدر</span>
                <p>{entry.answer}</p>
              </div>

              <section className="fatwa-citation fatwa-reader-reveal" style={{ '--reader-index': 3 } as CSSProperties} aria-labelledby="fatwa-source-title">
                <div className="fatwa-citation-head">
                  <h3 id="fatwa-source-title">التوثيق والمصدر</h3>
                  <span className="fatwa-source-badge">كتاب</span>
                </div>
                <p className="fatwa-citation-note">نص موثّق من مؤلفات الشيخ محمد علي الصابوني — بلا إضافات أو توليد آلي.</p>
                <dl className="fatwa-sources">
                  <div>
                    <dt>العنوان</dt>
                    <dd>{entry.source.book}</dd>
                  </div>
                  <div>
                    <dt>الموضع</dt>
                    <dd>{entry.source.section}</dd>
                  </div>
                  {entry.source.volume && (
                    <div>
                      <dt>الجزء</dt>
                      <dd>{entry.source.volume}</dd>
                    </div>
                  )}
                  {entry.source.pages && (
                    <div>
                      <dt>الصفحة</dt>
                      <dd>{entry.source.pages}</dd>
                    </div>
                  )}
                  {entry.source.edition && (
                    <div>
                      <dt>الطبعة</dt>
                      <dd>{entry.source.edition}</dd>
                    </div>
                  )}
                </dl>
                <div className="fatwa-source-links">
                  <a className="fatwa-source-link fatwa-source-link--primary" href={entry.source.url} target="_blank" rel="noopener noreferrer">
                    اقرأ النص في المصدر
                    <Icon name="external" />
                  </a>
                  <button
                    type="button"
                    className="fatwa-source-link"
                    onClick={() => close('library')}
                  >
                    افتح في المكتبة
                    <Icon name="left" />
                  </button>
                </div>
              </section>

              <div className="fatwa-reader-actions fatwa-reader-reveal" style={{ '--reader-index': 4 } as CSSProperties}>
                <button type="button" className="fatwa-action-primary" onClick={copy}>
                  نسخ الجواب والمصدر
                </button>
                <a className="fatwa-action-secondary" href={whatsapp} target="_blank" rel="noopener noreferrer">
                  مشاركة عبر واتساب
                  <Icon name="external" />
                </a>
              </div>

              {copyStatus && <p className="fatwa-copy-status" role="status">{copyStatus}</p>}
              {manualCopy && (
                <textarea
                  readOnly
                  value={message}
                  aria-label="نص المشاركة"
                  rows={4}
                  onFocus={(event) => event.currentTarget.select()}
                />
              )}

              {related.length > 0 && (
                <section className="fatwa-related fatwa-reader-reveal" style={{ '--reader-index': 5 } as CSSProperties} aria-labelledby="fatwa-related-title">
                  <h3 id="fatwa-related-title">فتاوى ذات صلة</h3>
                  <ul className="fatwa-related-list">
                    {related.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="fatwa-related-item"
                          onClick={() => onSelectRelated(item)}
                        >
                          <span className="fatwa-related-copy">
                            <strong>{item.title}</strong>
                            <small>{item.topic} · {item.source.book}</small>
                          </span>
                          <Icon name="left" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </article>
        </div>
      )}
    </dialog>
  );
}
