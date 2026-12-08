import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MediaPlayback } from '../lib/media-playback';
import {
  getVideoEmbedUrl,
  getVideoWatchUrl,
  IS_YOUTUBE_CHANNEL_CONFIGURED,
  YOUTUBE_CHANNEL_URL,
} from '../lib/video-config';
import {
  formatVideoDate,
  formatVideoDuration,
  getRelatedVideos,
  type VideoItem,
} from '../lib/videos';
import { Icon } from './icon';

type ViewerPhase = 'closed' | 'opening' | 'open' | 'closing-copy' | 'closing-travel';

type VideoViewerProps = {
  video: VideoItem | null;
  originRect: DOMRect | null;
  originElement: HTMLElement | null;
  playback: MediaPlayback;
  onSelectRelated: (video: VideoItem) => void;
  onCloseComplete: () => void;
};

function acquireScrollLock() {
  const docEl = document.documentElement;
  const scrollbarWidth = Math.max(0, window.innerWidth - docEl.clientWidth);
  docEl.style.setProperty('--scrollbar-comp-right', '0px');
  docEl.style.setProperty('--scrollbar-comp-left', '0px');
  if (scrollbarWidth > 0) {
    // In RTL documents, scrollbar is typically on the left in Chrome/Firefox or right in Safari.
    const isRtl = getComputedStyle(docEl).direction === 'rtl';
    if (isRtl) {
      docEl.style.setProperty('--scrollbar-comp-left', `${scrollbarWidth}px`);
    } else {
      docEl.style.setProperty('--scrollbar-comp-right', `${scrollbarWidth}px`);
    }
  }
  docEl.classList.add('book-open-lock');
}

function releaseScrollLock() {
  const docEl = document.documentElement;
  docEl.classList.remove('book-open-lock');
  docEl.style.removeProperty('--scrollbar-comp-right');
  docEl.style.removeProperty('--scrollbar-comp-left');
}

function findLiveOriginRect(videoId: string, fallback: DOMRect | null): DOMRect | null {
  const selector = `[data-video-thumb="${CSS.escape(videoId)}"]`;
  const thumb = document.querySelector<HTMLElement>(selector);
  if (thumb) {
    const rect = thumb.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
      return rect;
    }
  }
  return fallback;
}

export function VideoViewer({
  video,
  originRect,
  originElement,
  playback,
  onSelectRelated,
  onCloseComplete,
}: VideoViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const phaseRef = useRef<ViewerPhase>('closed');
  const timersRef = useRef<number[]>([]);
  const [phase, setPhase] = useState<ViewerPhase>('closed');
  const [playerActive, setPlayerActive] = useState(false);

  const related = useMemo(() => (video ? getRelatedVideos(video, 4) : []), [video]);
  const watchUrl = video ? getVideoWatchUrl(video.id, video.isDemo) : null;
  const duration = video ? formatVideoDuration(video.durationSec) : '';
  const published = video ? formatVideoDate(video.publishedAt) : '';
  const description = video?.description?.trim();
  const hasVideo = Boolean(video);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const setViewerPhase = useCallback((next: ViewerPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const suspendVideo = useCallback(() => {
    setPlayerActive(false);
  }, []);

  // Open animation (FLIP from originating card thumbnail rect)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!hasVideo || !dialog) return;

    clearTimers();
    acquireScrollLock();
    if (!dialog.open) dialog.showModal();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const panel = panelRef.current;

    if (reduced || !panel) {
      if (panel) {
        panel.style.transition = '';
        panel.style.transform = '';
        panel.style.opacity = '';
      }
      setViewerPhase('open');
      closeButtonRef.current?.focus({ preventScroll: true });
      return;
    }

    setViewerPhase('opening');

    // Measure final centered panel box and invert from clicked card rect
    panel.style.transition = 'none';
    panel.style.transform = 'none';
    const targetRect = panel.getBoundingClientRect();

    if (originRect && targetRect.width > 0 && targetRect.height > 0) {
      const originCx = originRect.left + originRect.width / 2;
      const originCy = originRect.top + originRect.height / 2;
      const targetCx = targetRect.left + targetRect.width / 2;
      const targetCy = targetRect.top + targetRect.height / 2;
      const dx = originCx - targetCx;
      const dy = originCy - targetCy;
      const sx = Math.max(0.32, Math.min(0.95, originRect.width / targetRect.width));
      const sy = Math.max(0.28, Math.min(0.95, originRect.height / targetRect.height));
      panel.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
      panel.style.opacity = '0.72';
    } else {
      panel.style.transform = 'translate3d(0, 26px, 0) scale(0.96)';
      panel.style.opacity = '0';
    }

    // Force layout flush before transitioning to final resting state
    panel.getBoundingClientRect();

    const rafId = window.requestAnimationFrame(() => {
      panel.style.transition =
        'transform 580ms cubic-bezier(0.16, 1, 0.3, 1), opacity 380ms cubic-bezier(0.16, 1, 0.3, 1)';
      panel.style.transform = 'translate3d(0, 0, 0) scale(1)';
      panel.style.opacity = '1';
      setViewerPhase('open');
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    const settleId = window.setTimeout(() => {
      if (panelRef.current && phaseRef.current === 'open') {
        panelRef.current.style.transition = '';
        panelRef.current.style.transform = '';
        panelRef.current.style.opacity = '';
      }
    }, 620);
    timersRef.current.push(settleId);

    return () => {
      window.cancelAnimationFrame(rafId);
      clearTimers();
    };
  }, [hasVideo, originRect, clearTimers, setViewerPhase]);

  // Cleanup scroll lock & video playback claim on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      playback.release('video');
      releaseScrollLock();
    };
  }, [clearTimers, playback]);

  const finishClose = useCallback(() => {
    clearTimers();
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (panel) {
      panel.style.transition = '';
      panel.style.transform = '';
      panel.style.opacity = '';
    }
    if (dialog?.open) dialog.close();
    releaseScrollLock();
    setViewerPhase('closed');
    onCloseComplete();

    // Restore focus to the originating card without jumping scroll
    if (originElement && document.contains(originElement)) {
      originElement.focus({ preventScroll: true });
    } else if (video) {
      const liveTrigger = document.querySelector<HTMLElement>(
        `[data-video-id="${CSS.escape(video.id)}"]`,
      );
      liveTrigger?.focus({ preventScroll: true });
    }
  }, [clearTimers, onCloseComplete, originElement, setViewerPhase, video]);

  const requestClose = useCallback(() => {
    if (!video) return;
    if (phaseRef.current === 'closing-copy' || phaseRef.current === 'closing-travel' || phaseRef.current === 'closed') {
      return;
    }

    // Immediately halt playback & release media claim (never auto-resumes Audio Library)
    setPlayerActive(false);
    playback.release('video');
    clearTimers();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const panel = panelRef.current;

    if (reduced || !panel) {
      finishClose();
      return;
    }

    // Step 1: 150ms fade-out of metadata & secondary chrome
    setViewerPhase('closing-copy');

    const travelStartId = window.setTimeout(() => {
      const currentPanel = panelRef.current;
      if (!currentPanel) {
        finishClose();
        return;
      }

      setViewerPhase('closing-travel');
      const liveTarget = findLiveOriginRect(video.id, originRect);
      const currentRect = currentPanel.getBoundingClientRect();

      currentPanel.style.transition =
        'transform 440ms cubic-bezier(0.16, 1, 0.3, 1), opacity 360ms cubic-bezier(0.16, 1, 0.3, 1)';

      if (liveTarget && currentRect.width > 0 && currentRect.height > 0) {
        const dx = liveTarget.left + liveTarget.width / 2 - (currentRect.left + currentRect.width / 2);
        const dy = liveTarget.top + liveTarget.height / 2 - (currentRect.top + currentRect.height / 2);
        const sx = Math.max(0.32, Math.min(0.92, liveTarget.width / currentRect.width));
        const sy = Math.max(0.28, Math.min(0.92, liveTarget.height / currentRect.height));
        currentPanel.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
        currentPanel.style.opacity = '0';
      } else {
        currentPanel.style.transform = 'translate3d(0, 22px, 0) scale(0.95)';
        currentPanel.style.opacity = '0';
      }

      const fallbackId = window.setTimeout(finishClose, 470);
      timersRef.current.push(fallbackId);
    }, 150);

    timersRef.current.push(travelStartId);
  }, [clearTimers, finishClose, originRect, playback, setViewerPhase, video]);

  function handleStartPlayback() {
    if (!video) return;
    // Pause any playing Audio Library track immediately before activating video
    playback.claim('video', suspendVideo);
    setPlayerActive(true);
  }

  function handleSelectRelated(item: VideoItem) {
    if (phaseRef.current !== 'open') return;
    setPlayerActive(false);
    playback.release('video');
    onSelectRelated(item);
    panelRef.current?.scrollTo({ top: 0, behavior: 'instant' });
    closeButtonRef.current?.focus({ preventScroll: true });
  }

  function handleDialogKeyDown(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      requestClose();
      return;
    }

    // Focus trap inside modal dialog
    if (event.key === 'Tab') {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], summary, iframe, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);

      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="video-viewer-dialog"
      data-phase={phase}
      aria-labelledby={video ? 'video-viewer-title' : undefined}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onKeyDown={handleDialogKeyDown}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      {video && (
        <div
          ref={panelRef}
          className="video-viewer-panel"
          onTransitionEnd={(event) => {
            if (event.target === event.currentTarget && event.propertyName === 'transform' && phaseRef.current === 'closing-travel') {
              finishClose();
            }
          }}
        >
          <div className="video-viewer-topbar">
            <div className="video-viewer-crumb">
              {video.category && <span className="video-viewer-badge">{video.category}</span>}
              {video.series && <span className="video-viewer-series">{video.series}</span>}
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              className="video-viewer-close"
              aria-label="إغلاق مشغّل الفيديو"
              onClick={requestClose}
            >
              <Icon name="close" />
            </button>
          </div>

          <div className="video-viewer-stage">
            {!playerActive ? (
              <div className="video-facade">
                <img
                  src={video.thumbnail}
                  alt=""
                  width={1280}
                  height={720}
                  className="video-facade-poster"
                />
                <div className="video-facade-scrim" aria-hidden="true" />
                <button
                  type="button"
                  className="video-facade-play"
                  aria-label={`تشغيل الفيديو: ${video.title}`}
                  onClick={handleStartPlayback}
                >
                  <span className="video-facade-play-circle" aria-hidden="true">
                    <Icon name="play" />
                  </span>
                  <span className="video-facade-play-label">تشغيل المشاهدة</span>
                </button>
                {duration && (
                  <span className="video-facade-duration">
                    <bdi>{duration}</bdi>
                  </span>
                )}
              </div>
            ) : video.isDemo ? (
              <div className="video-demo-player" role="region" aria-label="بطاقة التسجيل المرئي">
                <img
                  src={video.thumbnail}
                  alt=""
                  width={1280}
                  height={720}
                  className="video-demo-bg"
                />
                <div className="video-demo-overlay">
                  {video.series && <span className="video-demo-tag">{video.series}</span>}
                  <p className="video-demo-heading">{video.title}</p>
                  <p className="video-demo-note">هذا المقطع غير متاح للتشغيل داخل الأرشيف.</p>
                  <div className="video-demo-actions">
                    {IS_YOUTUBE_CHANNEL_CONFIGURED && YOUTUBE_CHANNEL_URL && (
                      <a
                        href={YOUTUBE_CHANNEL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="video-btn-primary"
                      >
                        <span>زيارة قناة اليوتيوب</span>
                        <Icon name="external" />
                      </a>
                    )}
                    <button
                      type="button"
                      className="video-btn-ghost"
                      onClick={() => {
                        setPlayerActive(false);
                        playback.release('video');
                      }}
                    >
                      العودة إلى الغلاف
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <iframe
                className="video-viewer-iframe"
                src={getVideoEmbedUrl(video.id)}
                title={video.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            )}
          </div>

          <div className="video-viewer-details">
            <div className="video-viewer-head">
              <div className="video-viewer-titles">
                <h2 id="video-viewer-title">{video.title}</h2>
                <p className="video-viewer-meta">
                  {published && <span>{published}</span>}
                  {published && duration && <span className="video-meta-dot" aria-hidden="true">·</span>}
                  {duration && (
                    <span>
                      المدة <bdi>{duration}</bdi>
                    </span>
                  )}
                </p>
              </div>
              {watchUrl && (
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="video-watch-youtube"
                >
                  <span>شاهد على يوتيوب</span>
                  <Icon name="external" />
                </a>
              )}
            </div>

            {description && (
              <details key={video.id} className="video-viewer-desc-wrap">
                <summary className="video-desc-toggle">
                  <span>وصف المقطع</span>
                  <Icon name="chevron" />
                </summary>
                <p className="video-viewer-desc" dir="auto">{description}</p>
              </details>
            )}

            {related.length > 0 && (
              <div className="video-related">
                <h3>فيديوهات ذات صلة</h3>
                <ul className="video-related-grid">
                  {related.map((item) => {
                    const itemDuration = formatVideoDuration(item.durationSec);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className="video-related-card"
                          onClick={() => handleSelectRelated(item)}
                        >
                          <span className="video-related-thumb">
                            <img src={item.thumbnail} alt="" width={320} height={180} loading="lazy" />
                            {itemDuration && <bdi className="video-related-dur">{itemDuration}</bdi>}
                          </span>
                          <span className="video-related-copy">
                            <strong>{item.title}</strong>
                            <small>{item.series ?? item.category}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
