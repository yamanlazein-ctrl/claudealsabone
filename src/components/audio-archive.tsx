import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { audioCollection, audioRecordings, mediaTime, searchMedia, type AudioRecording } from '../lib/media-library';
import {
  gsap,
  registerGsapPlugins,
  ScrollTrigger,
  useIsomorphicLayoutEffect,
} from '../lib/motion/gsap-registry';
import { scrollProgress, setScrollProperty } from '../lib/scroll-progress';
import type { MediaPlayback } from '../lib/media-playback';
import { Icon } from './icon';
import { MediaResultsStatus, MediaSearch } from './media-search';
import { useArchiveVisibility } from './use-archive-visibility';

export type AudioFrame = Record<string, never>;

export function AudioArchive({ ref, playback }: { ref: Ref<AudioFrame>; playback: MediaPlayback }) {
  const section = useRef<HTMLElement>(null);
  const feature = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const mainPlay = useRef<HTMLButtonElement>(null);
  const dockExpand = useRef<HTMLButtonElement>(null);
  const request = useRef(0);
  const current = useRef(audioRecordings[0]);
  const restoreAt = useRef(0);
  const outside = useArchiveVisibility(feature);
  const [recording, setRecording] = useState(audioRecordings[0]);
  const [query, setQuery] = useState('');
  const [engaged, setEngaged] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [resumeAt, setResumeAt] = useState(0);

  const items = query.trim() ? searchMedia(audioRecordings, query) : audioRecordings.slice(1);
  const total = duration || recording.duration;
  const progress = Math.min(1, position / total);
  const resumePosition = duration ? position : resumeAt;
  const floating = engaged && (outside || minimized);

  useEffect(() => { setResumeAt(playback.position(recording.id)); }, [recording.id, playback]);

  function remember() {
    const media = audio.current;
    if (media?.readyState && !restoreAt.current) {
      playback.remember(current.current.id, media.ended ? 0 : media.currentTime);
    }
  }

  useEffect(() => {
    window.addEventListener('pagehide', remember);
    return () => window.removeEventListener('pagehide', remember);
  }, [playback]);

  function pause() {
    remember();
    request.current++;
    audio.current?.pause();
    setPlaying(false);
    setLoading(false);
  }

  function suspend() {
    pause();
    setEngaged(false);
    setMinimized(false);
  }

  useImperativeHandle(ref, () => ({}), []);

  useIsomorphicLayoutEffect(() => {
    if (!registerGsapPlugins()) return;
    const room = section.current;
    if (!room) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        standard: '(prefers-reduced-motion: no-preference)',
        isReduced: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const { isReduced } = context.conditions ?? {};

        if (isReduced) {
          setScrollProperty(room, '--audio-wipe', '1');
          setScrollProperty(room, '--audio-intro', '1');
          setScrollProperty(room, '--audio-player-in', '1');
          setScrollProperty(room, '--audio-list', '1');
          return;
        }

        ScrollTrigger.create({
          trigger: room,
          start: 'top 104%',
          end: 'top 48%',
          scrub: true,
          onUpdate: (self) => {
            const exposure = -0.04 + self.progress * 0.56;
            setScrollProperty(room, '--audio-wipe', String(scrollProgress(exposure, -0.04, 0.32)));
            setScrollProperty(room, '--audio-intro', String(scrollProgress(exposure, 0, 0.34)));
            setScrollProperty(room, '--audio-player-in', String(scrollProgress(exposure, 0.04, 0.44)));
            setScrollProperty(room, '--audio-list', String(scrollProgress(exposure, 0.1, 0.52)));
          },
          onLeaveBack: () => {
            setScrollProperty(room, '--audio-wipe', '0');
            setScrollProperty(room, '--audio-intro', '0');
            setScrollProperty(room, '--audio-player-in', '0');
            setScrollProperty(room, '--audio-list', '0');
          },
          onLeave: () => {
            setScrollProperty(room, '--audio-wipe', '1');
            setScrollProperty(room, '--audio-intro', '1');
            setScrollProperty(room, '--audio-player-in', '1');
            setScrollProperty(room, '--audio-list', '1');
          },
        });
      },
    );

    return () => {
      mm.revert();
    };
  }, []);

  function toggle(entry: AudioRecording) {
    const media = audio.current;
    if (!media) return;
    if (entry.id === current.current.id && !media.paused) { pause(); return; }
    const token = ++request.current;
    if (entry.id !== current.current.id || !media.getAttribute('src') || media.error) {
      remember();
      current.current = entry;
      restoreAt.current = playback.position(entry.id);
      setRecording(entry);
      setPosition(restoreAt.current);
      setDuration(0);
      setPlaying(false);
      media.src = entry.streams.original;
      media.playbackRate = rate;
    }
    setError(false);
    setLoading(true);
    setEngaged(true);
    playback.claim('audio', suspend);
    void media.play().catch(() => {
      if (token !== request.current) return;
      setLoading(false);
      setError(true);
      setEngaged(false);
      setMinimized(false);
      playback.release('audio');
    });
  }

  function seek(value: number) {
    const media = audio.current;
    if (!media || !Number.isFinite(media.duration) || !media.duration) return;
    media.currentTime = Math.max(0, Math.min(media.duration, value));
    setPosition(media.currentTime);
  }

  function expand() {
    setMinimized(false);
    feature.current?.scrollIntoView({ block: 'center' });
    mainPlay.current?.focus({ preventScroll: true });
  }

  return (
    <section id="audio" className="audio-archive" ref={section} aria-labelledby="audio-title">
      <div className="audio-room">
        <header className="media-heading audio-heading">
          <div>
            <h2 id="audio-title">المكتبة الصوتية</h2>
            <p>استمع إلى قراءات من مؤلفات الشيخ ومجالس من الأرشيف.</p>
          </div>
          <div className="media-heading-actions">
            <MediaSearch label="ابحث في الصوتيات" query={query} onChange={setQuery} resultsId="audio-results-status" />
            <a className="media-all" href={audioCollection} target="_blank" rel="noopener">الكتاب الصوتي كاملاً <Icon name="external" /></a>
          </div>
        </header>
        <div className="audio-layout">
          <article className="audio-feature" ref={feature} aria-labelledby="audio-recording-title">
            <div className="audio-feature-intro">
              <div className="audio-portrait"><img src="/images/portrait-760.webp" decoding="async" alt="" width="1165" height="1350" loading="lazy" /></div>
              <div className="audio-feature-copy" aria-live="polite">
                <p className="media-category">{recording.category}</p>
                <h3 id="audio-recording-title">{recording.title}</h3>
                <p>{recording.credit}</p>
              </div>
            </div>
            <div className="audio-player">
              <div className="audio-timeline" dir="ltr">
                {recording.peaks && <div className="audio-wave" aria-hidden="true">{recording.peaks.split('').map((peak, index, peaks) =>
                  <i key={index} data-elapsed={index / peaks.length < progress} style={{ height: `${Number(peak) * 9 + 9}%` }} />)}</div>}
                <input type="range" min={0} max={total} step={1} value={Math.min(position, total)} disabled={!duration}
                  aria-label="موضع الاستماع" aria-valuetext={`${mediaTime(position)} من ${mediaTime(total)}`}
                  style={{ '--elapsed': `${progress * 100}%` } as CSSProperties} onChange={(event) => seek(Number(event.target.value))} />
                <div className="audio-times"><span>{mediaTime(position)}</span><span>{mediaTime(total)}</span></div>
              </div>
              <div className="audio-actions">
                <div className="audio-transport">
                  <button type="button" className="audio-skip" disabled={!duration} aria-label="تقديم 15 ثانية" onClick={() => seek(position + 15)}><Icon name="right" /><bdi>15</bdi></button>
                  <button type="button" className="media-play" ref={mainPlay} aria-label={playing ? 'إيقاف مؤقت' : resumePosition ? 'متابعة التسجيل' : 'تشغيل التسجيل'} onClick={() => toggle(recording)}><Icon name={playing ? 'pause' : 'play'} /></button>
                  <button type="button" className="audio-skip" disabled={!duration} aria-label="رجوع 15 ثانية" onClick={() => seek(position - 15)}><bdi>15</bdi><Icon name="left" /></button>
                </div>
                <div className="audio-settings">
                  <label><span>السرعة</span><select dir="ltr" aria-label="سرعة التشغيل" value={rate} onChange={(event) => {
                    const value = Number(event.target.value);
                    setRate(value);
                    if (audio.current) audio.current.playbackRate = value;
                  }}>{[.75, 1, 1.25, 1.5, 2].map((speed) => <option key={speed} value={speed}>{speed}×</option>)}</select></label>
                  <label><Icon name={volume ? 'volume' : 'volumeOff'} /><input type="range" dir="ltr" aria-label="مستوى الصوت" min={0} max={1} step={.05} value={volume} onChange={(event) => {
                    const value = Number(event.target.value);
                    setVolume(value);
                    if (audio.current) audio.current.volume = value;
                  }} /></label>
                </div>
              </div>
            </div>
            <footer className="audio-source">
              <a href={recording.source} target="_blank" rel="noopener">مصدر التسجيل <Icon name="external" /></a>
              {engaged && !floating && <button type="button" className="audio-minimize" onClick={() => {
                setMinimized(true);
                requestAnimationFrame(() => dockExpand.current?.focus({ preventScroll: true }));
              }}>تصغير المشغّل</button>}
              <p role="status">{error ? 'تعذّر التشغيل. أعد المحاولة أو افتح المصدر.' : loading ? 'جارٍ تحميل التسجيل…' : ''}</p>
              {!playing && !loading && resumePosition > 0 && !error && <span className="audio-resume" role="note">متابعة من <bdi>{mediaTime(resumePosition)}</bdi></span>}
            </footer>
          </article>
          <section className="audio-index" aria-labelledby="audio-index-title">
            <h3 id="audio-index-title">{query.trim() ? 'نتائج البحث' : 'مختارات للاستماع'}</h3>
            <MediaResultsStatus id="audio-results-status" query={query} count={items.length} />
            <ul>{items.map((entry) => {
              const active = engaged && recording.id === entry.id;
              return <li key={entry.id}>
                <button type="button" aria-current={active ? 'true' : undefined}
                  aria-label={`${active && playing ? 'إيقاف' : 'تشغيل'} ${entry.title}`} onClick={() => toggle(entry)}>
                  <span className="audio-row-icon"><Icon name={active && playing ? 'pause' : 'play'} /></span>
                  <span className="media-row-copy"><strong>{entry.title}</strong><small>{entry.category}{entry.series && entry.series !== entry.title && ` · ${entry.series}`}</small></span>
                  <bdi>{mediaTime(entry.duration)}</bdi>
                </button>
              </li>;
            })}</ul>
          </section>
        </div>
      </div>
      {floating && createPortal(<aside className="audio-dock" aria-label="مشغّل الصوت المصغّر">
        <span className="audio-dock-meter" aria-hidden="true"><i style={{ width: `${progress * 100}%` }} /></span>
        <button type="button" className="media-play" aria-label={playing ? 'إيقاف مؤقت' : 'متابعة الاستماع'} onClick={() => toggle(recording)}><Icon name={playing ? 'pause' : 'play'} /></button>
        <button type="button" className="audio-dock-return" ref={dockExpand} aria-label={`توسيع المشغّل: ${recording.title}`} onClick={expand}><strong>{recording.title}</strong><small>توسيع المشغّل</small></button>
        <button type="button" className="media-close" aria-label="إغلاق المشغّل المصغّر" onClick={() => {
          suspend();
          playback.release('audio');
          if (!outside) mainPlay.current?.focus({ preventScroll: true });
        }}><Icon name="close" /></button>
      </aside>, document.body)}
      <audio ref={audio} preload="none" onPlaying={(event) => {
        if (!event.currentTarget.paused) { setPlaying(true); setLoading(false); }
      }} onPause={() => { setPlaying(false); remember(); }}
        onWaiting={(event) => { if (!event.currentTarget.paused) setLoading(true); }}
        onLoadedMetadata={(event) => {
          const media = event.currentTarget;
          if (!Number.isFinite(media.duration)) return;
          setDuration(media.duration);
          if (restoreAt.current > 0 && restoreAt.current < media.duration - 1) media.currentTime = restoreAt.current;
          restoreAt.current = 0;
        }}
        onTimeUpdate={(event) => {
          const media = event.currentTarget;
          setPosition(media.currentTime);
          if (media.readyState && !restoreAt.current) remember();
        }}
        onEnded={() => {
          playback.remember(current.current.id, 0);
          setResumeAt(0); setPosition(0);
          setEngaged(false); setMinimized(false); setPlaying(false); setLoading(false); playback.release('audio');
        }}
        onError={() => { setError(true); setEngaged(false); setMinimized(false); setPlaying(false); setLoading(false); playback.release('audio'); }} />
    </section>
  );
}
