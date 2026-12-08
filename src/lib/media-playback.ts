type MediaKind = 'audio' | 'video';

export function createMediaPlayback() {
  let owner: { kind: MediaKind; suspend: () => void } | undefined;
  const positions = new Map<string, number>();
  const prefix = 'sabouni-media-position:';

  return {
    claim(kind: MediaKind, suspend: () => void) {
      const previous = owner;
      owner = { kind, suspend };
      if (previous && previous.kind !== kind) previous.suspend();
    },
    release(kind: MediaKind) {
      if (kind === owner?.kind) owner = undefined;
    },
    position(id: string) {
      const cached = positions.get(id);
      if (cached !== undefined) return cached;
      let saved = 0;
      try {
        const value = Number(window.localStorage.getItem(prefix + id));
        if (Number.isFinite(value) && value >= 0) saved = value;
      } catch {
        // Playback remains available when storage is disabled.
      }
      positions.set(id, saved);
      return saved;
    },
    remember(id: string, value: number) {
      if (!Number.isFinite(value) || value < 0) return;
      const seconds = Math.floor(value);
      if (positions.get(id) === seconds) return;
      positions.set(id, seconds);
      try {
        window.localStorage.setItem(prefix + id, String(seconds));
      } catch {
        // The current page can still resume from the in-memory position.
      }
    },
  };
}

export type MediaPlayback = ReturnType<typeof createMediaPlayback>;
