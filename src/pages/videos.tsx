import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Icon } from '../components/icon';
import { VideoViewer } from '../components/video-viewer';
import { normalizeArabic } from '../lib/arabic-search';
import { siteName } from '../lib/content';
import { createMediaPlayback } from '../lib/media-playback';
import { IS_YOUTUBE_CHANNEL_CONFIGURED, YOUTUBE_CHANNEL_URL } from '../lib/video-config';
import {
  formatVideoDate,
  formatVideoDuration,
  getVideos,
  searchVideos,
  videoCategories,
  type VideoCategory,
  type VideoItem,
} from '../lib/videos';

export default function VideosArchivePage() {
  const router = useRouter();
  const [playback] = useState(createMediaPlayback);
  const [liveItems, setLiveItems] = useState<VideoItem[] | null>(null);
  const [activeCategory, setActiveCategory] = useState<VideoCategory | null>(null);
  const [query, setQuery] = useState('');
  const [viewer, setViewer] = useState<{
    video: VideoItem;
    originRect: DOMRect | null;
    originElement: HTMLElement | null;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/videos?limit=24')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { mode?: string; items?: VideoItem[] } | null) => {
        const isLive = payload?.mode === 'youtube' || payload?.mode === 'live' || payload?.mode === 'rss';
        if (cancelled || !isLive || !Array.isArray(payload?.items) || !payload.items.length) return;
        setLiveItems(payload.items);
      })
      .catch(() => {
        // Keep archival dataset silently
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!router.isReady) return;
    if (typeof router.query.q === 'string') setQuery(router.query.q);
    if (
      typeof router.query.category === 'string' &&
      videoCategories.includes(router.query.category as VideoCategory)
    ) {
      setActiveCategory(router.query.category as VideoCategory);
    }
  }, [router.isReady, router.query.q, router.query.category]);

  const videos = useMemo(() => {
    if (liveItems && liveItems.length) {
      const words = normalizeArabic(query).split(/\s+/).filter(Boolean);
      return liveItems.filter((item) => {
        if (activeCategory && item.category !== activeCategory) return false;
        if (!words.length) return true;
        const text = normalizeArabic(`${item.title} ${item.description ?? ''} ${item.series ?? ''} ${item.category ?? ''}`);
        return words.every((word) => text.includes(word));
      });
    }
    return query.trim() ? searchVideos(query, activeCategory) : getVideos(activeCategory);
  }, [liveItems, query, activeCategory]);

  const openVideo = useCallback((video: VideoItem, trigger: HTMLElement) => {
    const thumb = trigger.querySelector<HTMLElement>('[data-video-thumb]') ?? trigger;
    setViewer({ video, originRect: thumb.getBoundingClientRect(), originElement: trigger });
  }, []);

  const pageTitle = `المكتبة المرئية | ${siteName}`;
  const pageDescription = 'الأرشيف الكامل لدروس التفسير ومجالس العلم والخطب المصوّرة لفضيلة الشيخ محمد علي الصابوني رحمه الله.';

  return (
    <div className="videos-page" dir="rtl" lang="ar">
      <Head>
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="ar_SA" />
        <meta property="og:site_name" content={siteName} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:image" content="/images/mosque.webp" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
      </Head>

      <div className="videos-page-bar">
        <Link href="/#video" className="videos-page-back">
          <Icon name="right" />
          <span>العودة إلى الرئيسية</span>
        </Link>
        {IS_YOUTUBE_CHANNEL_CONFIGURED && YOUTUBE_CHANNEL_URL && (
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="video-youtube-btn"
          >
            <span>قناة اليوتيوب</span>
            <Icon name="external" />
          </a>
        )}
      </div>

      <main className="video-shell pt-11">
        <header className="video-header">
          <div className="video-header-copy">
            <p className="video-eyebrow">الأرشيف الكامل</p>
            <h1>المكتبة المرئية</h1>
            <p className="video-subtitle">
              تصفّح دروس التفسير ومجالس العلم والخطب المصوّرة لفضيلة الشيخ محمد علي الصابوني رحمه الله.
            </p>
          </div>
        </header>

        <div className="video-controls">
          <div className="video-search-wrap">
            <form className="video-search-bar" role="search" onSubmit={(e) => e.preventDefault()}>
              <span className="video-search-icon" aria-hidden="true">
                <Icon name="search" />
              </span>
              <input
                type="search"
                aria-label="ابحث في الأرشيف المرئي الكامل"
                placeholder="ابحث بالعنوان أو السلسلة أو الموضوع…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="video-search-clear"
                  aria-label="مسح البحث"
                  onClick={() => setQuery('')}
                >
                  <Icon name="close" />
                </button>
              )}
            </form>
          </div>

          <div className="video-chips" role="group" aria-label="تصفية حسب التصنيف">
            <button
              type="button"
              className="video-chip"
              aria-pressed={activeCategory === null}
              onClick={() => setActiveCategory(null)}
            >
              الكل
            </button>
            {videoCategories.map((category) => (
              <button
                key={category}
                type="button"
                className="video-chip"
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {videos.length > 0 ? (
          <div className="videos-page-grid">
            {videos.map((video, index) => {
              const duration = formatVideoDuration(video.durationSec);
              const published = formatVideoDate(video.publishedAt);
              return (
                <article
                  key={video.id}
                  className="video-card !opacity-100 !transform-none"
                  style={{ '--card-index': index } as CSSProperties}
                >
                  <button
                    type="button"
                    className="video-card-trigger"
                    data-video-id={video.id}
                    onClick={(e) => openVideo(video, e.currentTarget)}
                  >
                    <div className="video-card-thumb" data-video-thumb={video.id}>
                      <img src={video.thumbnail} alt="" width={640} height={360} loading="lazy" decoding="async" />
                      <span className="video-card-scrim" aria-hidden="true" />
                      {duration && (
                        <span className="video-card-duration">
                          <bdi>{duration}</bdi>
                        </span>
                      )}
                      <span className="video-card-play" aria-hidden="true">
                        <Icon name="play" />
                      </span>
                    </div>
                    <div className="video-card-body">
                      <h2 className="video-card-title">{video.title}</h2>
                      <p className="video-card-meta">
                        {video.category}
                        {published ? ` · ${published}` : ''}
                      </p>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="video-empty">
            <h3>لا توجد نتائج مطابقة</h3>
            <p>جرّب تعديل كلمة البحث أو اختيار تصنيف آخر.</p>
            <button
              type="button"
              className="video-chip"
              onClick={() => {
                setQuery('');
                setActiveCategory(null);
              }}
            >
              عرض جميع المرئيات
            </button>
          </div>
        )}
      </main>

      <VideoViewer
        video={viewer?.video ?? null}
        originRect={viewer?.originRect ?? null}
        originElement={viewer?.originElement ?? null}
        playback={playback}
        onSelectRelated={(next) => setViewer((prev) => (prev ? { ...prev, video: next } : null))}
        onCloseComplete={() => setViewer(null)}
      />
    </div>
  );
}
