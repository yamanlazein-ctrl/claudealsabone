import { type CSSProperties, type FormEvent, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { limitArchiveQuery, MAX_ARCHIVE_QUERY_LENGTH } from '../lib/arabic-search';
import { searchHeroArchive, type HeroSearchResult } from '../lib/content';
import { Icon } from './icon';

export const heroSuggestions = [
  'أحكام التيمم',
  'الفطر للمريض في رمضان',
  'صفوة التفاسير',
  'لمن تُصرف الزكاة',
  'من كنوز السنة',
] as const;

type SpeechSession = {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type HeroQuestionProps = {
  suggestionsReady?: boolean;
  onSelectFatwa?: (query: string) => void;
  onSelectBook?: (categoryIndex: number, bookId: number) => void;
};

export function HeroQuestion({
  suggestionsReady = true,
  onSelectFatwa,
  onSelectBook,
}: HeroQuestionProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const [activeResult, setActiveResult] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const recognition = useRef<SpeechSession | null>(null);
  const skipNextFocusOpen = useRef(false);
  const results = searchHeroArchive(query, 5);

  useEffect(() => () => {
    const session = recognition.current;
    if (!session) return;
    session.onresult = null;
    session.onend = null;
    session.onerror = null;
    session.abort();
  }, []);

  function openResult(item: HeroSearchResult) {
    setOpen(false);
    setActiveResult(-1);
    if (item.kind === 'fatwa') {
      if (onSelectFatwa) onSelectFatwa(item.query);
      else document.getElementById('fatwas')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (item.kind === 'book') {
      if (onSelectBook) onSelectBook(item.categoryIndex, item.id);
      else document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      input.current?.focus();
      return;
    }
    if (results.length === 1) {
      openResult(results[0]);
      return;
    }
    setOpen(true);
  }

  function selectSuggestion(suggestion: string) {
    skipNextFocusOpen.current = true;
    setQuery(limitArchiveQuery(suggestion));
    setOpen(true);
    setActiveResult(-1);
    input.current?.focus();
  }

  function voiceSearch() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    const browser = window as Window & {
      SpeechRecognition?: new () => SpeechSession;
      webkitSpeechRecognition?: new () => SpeechSession;
    };
    const SpeechRecognition = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatus('البحث الصوتي غير مدعوم في هذا المتصفح.');
      return;
    }
    const session = new SpeechRecognition();
    session.lang = 'ar';
    session.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (!transcript) return;
      setQuery(limitArchiveQuery(transcript));
      setOpen(true);
    };
    session.onerror = () => setStatus('تعذّر بدء البحث الصوتي. يمكنك كتابة سؤالك.');
    session.onend = () => { recognition.current = null; setListening(false); };

    try {
      session.start();
      recognition.current = session;
      setStatus('');
      setListening(true);
    } catch {
      setStatus('تعذّر بدء البحث الصوتي. يمكنك كتابة سؤالك.');
    }
  }

  const liveStatus = listening ? 'جارٍ الاستماع…' : status;
  const resultStyle = typeof window !== 'undefined' && window.innerWidth > 767 && input.current
    ? (() => {
        const rect = input.current!.closest('.question-field')?.getBoundingClientRect();
        return rect ? { position: 'fixed' as const, top: rect.bottom + 8, left: rect.left, width: rect.width } : undefined;
      })()
    : undefined;

  return (
    <form
      className="question entrance-rise"
      role="search"
      onSubmit={submit}
      onBlur={(event) => {
        const related = event.relatedTarget as Element | null;
        if (!event.currentTarget.contains(related) && !related?.closest('#question-results')) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          input.current?.focus();
          setOpen(false);
          setActiveResult(-1);
        }
        if (event.key === 'ArrowDown' && open && results.length) {
          event.preventDefault();
          setActiveResult((current) => (current + 1) % results.length);
        }
        if (event.key === 'ArrowUp' && open && results.length) {
          event.preventDefault();
          setActiveResult((current) => (current <= 0 ? results.length - 1 : current - 1));
        }
        if (event.key === 'Enter' && open && activeResult >= 0 && results[activeResult]) {
          event.preventDefault();
          openResult(results[activeResult]);
        }
      }}
    >
      <div className="question-heading">
        <label className="question-label" htmlFor="hero-question">عن ماذا تبحث؟</label>
        <p>استكشف التراث العلمي للشيخ محمد علي الصابوني</p>
      </div>
      <div className="question-field">
        <div className="question-bar">
          <span className="question-leading-icon" aria-hidden="true">
            <Icon name="search" />
          </span>
          <input
            type="search"
            id="hero-question"
            ref={input}
            autoComplete="off"
            maxLength={MAX_ARCHIVE_QUERY_LENGTH}
            value={query}
            aria-controls="question-results"
            aria-expanded={open && Boolean(query.trim())}
            aria-activedescendant={activeResult >= 0 ? `hero-result-${activeResult}` : undefined}
            onChange={(event) => {
              const value = limitArchiveQuery(event.target.value);
              setQuery(value);
              setOpen(Boolean(value.trim()));
              setActiveResult(-1);
            }}
            onFocus={() => {
              if (skipNextFocusOpen.current) {
                skipNextFocusOpen.current = false;
                return;
              }
              setOpen(Boolean(query.trim()));
            }}
            placeholder="كتاب أو فتوى"
          />
          <button
            type="button"
            className="icon-button microphone"
            aria-label={listening ? 'إيقاف الاستماع' : 'البحث الصوتي'}
            aria-pressed={listening}
            onClick={voiceSearch}
          >
            <Icon name="mic" />
          </button>
          <button
            type="submit"
            ref={button}
            className="question-submit"
            onPointerMove={(event) => {
              if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              event.currentTarget.style.setProperty('--button-x', `${(event.clientX - bounds.left - bounds.width / 2) * 0.12}px`);
              event.currentTarget.style.setProperty('--button-y', `${(event.clientY - bounds.top - bounds.height / 2) * 0.12}px`);
            }}
            onPointerLeave={() => {
              button.current?.style.removeProperty('--button-x');
              button.current?.style.removeProperty('--button-y');
            }}
          >
            ابحث
          </button>
        </div>
        {open && query.trim() && typeof document !== 'undefined' && createPortal((
          <div className="question-results" id="question-results" style={resultStyle} role="listbox" aria-label="نتائج البحث" aria-live="polite">
            {results.length ? (
              <ul>
                {results.map((item) => (
                  <li key={`${item.kind}-${item.id}`}>
                    <button
                      id={`hero-result-${results.indexOf(item)}`}
                      role="option"
                      aria-selected={results.indexOf(item) === activeResult}
                      type="button"
                      className="question-results-item"
                      onClick={() => openResult(item)}
                    >
                      <strong>{item.title}</strong>
                      <small>{item.subtitle}</small>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="question-results-empty">
                لم نجد نتيجة مطابقة لعبارة «<bdi>{query.trim()}</bdi>». يمكنك تصفّح قسم الفتاوى أو المكتبة العلمية مباشرة.
              </p>
            )}
            <div className="question-results-footer">
              <button
                type="button"
                className="question-results-link"
                onClick={() => {
                  setOpen(false);
                  if (onSelectFatwa) onSelectFatwa(query.trim());
                  else document.getElementById('fatwas')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                البحث في قسم الفتاوى
              </button>
              <a
                href="#library"
                className="question-results-link"
                onClick={() => setOpen(false)}
              >
                المكتبة العلمية
              </a>
            </div>
          </div>
        ), document.body)}
      </div>

      <div
        className={`question-suggestions${suggestionsReady ? ' is-visible' : ''}`}
        aria-label="أمثلة للبحث في الأرشيف"
      >
        <span className="question-suggestions-label">جرّب أن تبحث عن:</span>
        <div className="question-chips">
          {heroSuggestions.slice(0, 3).map((suggestion, index) => (
            <button
              key={suggestion}
              type="button"
              className="question-chip"
              style={{ '--chip-index': index } as CSSProperties}
              tabIndex={suggestionsReady ? 0 : -1}
              onClick={() => selectSuggestion(suggestion)}
            >
              <span className="question-chip-pill">{suggestion}</span>
            </button>
          ))}
        </div>
      </div>

      <p className={`voice-status${liveStatus ? ' has-message' : ''}`} role="status">
        {liveStatus}
      </p>
    </form>
  );
}
