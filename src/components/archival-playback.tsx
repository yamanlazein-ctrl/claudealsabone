import { useEffect, useRef, useState } from 'react';
import { archiveId, archiveTitle } from '../lib/about';
import { loadArchiveApi } from '../lib/archive-player';

type Player = Awaited<ReturnType<typeof loadArchiveApi>>['Player']['prototype'];

export function useArchivalPlayback({ visible, enabled, reduced }: {
  visible: boolean;
  enabled: boolean;
  reduced: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const loading = useRef(false);
  const request = useRef<{ play: boolean; explicit: boolean }>({ play: true, explicit: false });
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const shouldLoad = enabled || attempt > 0;

  useEffect(() => {
    if (!shouldLoad || !host.current) return;
    loading.current = true;
    const mount = host.current;
    let discarded = false;
    let instance: Player | undefined;
    let iframe: HTMLIFrameElement | undefined;
    let timeout = 0;

    function fail() {
      if (discarded) return;
      window.clearTimeout(timeout);
      player.current = null;
      loading.current = false;
      instance?.destroy();
      iframe?.remove();
      instance = undefined;
      iframe = undefined;
      setReady(false);
      setPlaying(false);
      setHasPlayed(false);
    }

    loadArchiveApi().then((api) => {
      if (discarded) return;
      iframe = document.createElement('iframe');
      const src = new URL(`https://www.youtube.com/embed/${archiveId}`);
      src.search = new URLSearchParams({
        enablejsapi: '1',
        playsinline: '1',
        controls: '0',
        rel: '0',
        loop: '1',
        playlist: archiveId,
        origin: window.location.origin,
      }).toString();
      iframe.src = src.toString();
      iframe.title = archiveTitle;
      iframe.tabIndex = -1;
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      mount.append(iframe);
      timeout = window.setTimeout(fail, 18000);
      instance = new api.Player(iframe, {
        events: {
          onReady({ target }) {
            if (discarded) return;
            window.clearTimeout(timeout);
            player.current = target;
            loading.current = false;
            target.mute();
            setReady(true);
          },
          onStateChange({ data }) {
            if (discarded) return;
            setPlaying(data === 1);
            if (data === 1) setHasPlayed(true);
            if (data === 0 && request.current.play && player.current) {
              player.current.seekTo(0, true);
              player.current.playVideo();
            }
          },
          onError: fail,
        },
      });
    }).catch(fail);

    return () => {
      discarded = true;
      window.clearTimeout(timeout);
      player.current = null;
      loading.current = false;
      instance?.destroy();
      iframe?.remove();
    };
  }, [attempt, shouldLoad]);

  useEffect(() => {
    if (!ready) return;
    function synchronize() {
      if (visible && !document.hidden && request.current.play && (!reduced || request.current.explicit)) {
        player.current?.playVideo();
      } else {
        player.current?.pauseVideo();
      }
    }
    synchronize();
    document.addEventListener('visibilitychange', synchronize);
    return () => document.removeEventListener('visibilitychange', synchronize);
  }, [ready, visible, reduced]);

  function togglePlayback() {
    request.current.explicit = true;
    request.current.play = !playing;
    if (ready && player.current) {
      if (playing) player.current.pauseVideo();
      else player.current.playVideo();
    } else if (!loading.current) {
      setAttempt((current) => current + 1);
    }
  }

  return { host, hasPlayed: ready && hasPlayed, playing, togglePlayback };
}
