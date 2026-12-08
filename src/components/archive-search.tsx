import { useRef, useState, type KeyboardEvent } from 'react';
import { books, categories } from '../lib/books';
import { matchesArchiveQuery } from '../lib/content';
import { fatwaEntries } from '../lib/fatwas';
import { audioRecordings } from '../lib/media-library';
import { useFatwaVoice } from './fatwa-voice';
import { Icon } from './icon';

export type ArchiveDestination =
  | { kind: 'biography' }
  | { kind: 'section'; id: string }
  | { kind: 'book'; category: number; id: number }
  | { kind: 'fatwa'; title: string }
  | { kind: 'source'; url: string };

type Entry = { title: string; description: string; destination: ArchiveDestination; keywords?: string };

const sections: Entry[] = [
  { title: 'السيرة والمسيرة العلمية', description: 'من حلب إلى الأزهر الشريف ومكة المكرمة', destination: { kind: 'biography' } },
  { title: 'المكتبة العلمية', description: 'مؤلفات الشيخ في التفسير وعلوم القرآن والحديث والفقه', destination: { kind: 'section', id: 'library' } },
  { title: 'الفتاوى والأجوبة', description: 'مسائل شرعية موثّقة من مؤلفات الشيخ', destination: { kind: 'section', id: 'fatwas' } },
  { title: 'المكتبة الصوتية', description: 'كتب صوتية ومجالس مسجّلة من الأرشيف', destination: { kind: 'section', id: 'audio' } },
  { title: 'المكتبة المرئية', description: 'دروس التفسير ومجالس العلم والخطب المختارة', destination: { kind: 'section', id: 'video' } },
];

const suggestions = ['صفوة التفاسير', 'علوم القرآن', 'الزكاة', 'الأزهر الشريف', 'سورة الفاتحة', 'رياض الصالحين'];
const catalogue: Entry[] = [
  ...books.map((book): Entry => ({
    title: book.title, description: book.category, keywords: book.note,
    destination: { kind: 'book', category: categories.indexOf(book.category), id: book.id },
  })),
  ...fatwaEntries.map((entry): Entry => ({
    title: entry.title, description: entry.preview, keywords: entry.topic + ' ' + entry.keywords,
    destination: { kind: 'fatwa', title: entry.title },
  })),
  ...audioRecordings.map((entry): Entry => ({
    title: entry.title, description: entry.category + ' · ' + entry.credit,
    keywords: entry.description + ' ' + (entry.series ?? ''),
    destination: { kind: 'source', url: entry.streams.original },
  })),
  ...sections,
];

export function ArchiveSearch({ onChoose, onClose }: {
  onChoose(destination: ArchiveDestination): void;
  onClose(): void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const items = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const voice = useFatwaVoice((transcript) => {
    setQuery(transcript);
    input.current?.focus({ preventScroll: true });
  });
  const searching = Boolean(query.trim());
  const results = searching ? catalogue.filter((entry) =>
    matchesArchiveQuery(query, [entry.title, entry.description, entry.keywords ?? ''].join(' '))).slice(0, 9) : sections;

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const buttons = Array.from(items.current?.querySelectorAll('button') ?? []);
    const index = buttons.findIndex((button) => button === event.target);
    if (!buttons.length || (index < 0 && event.target !== input.current)) return;
    event.preventDefault();
    const next = index < 0 ? (event.key === 'ArrowDown' ? 0 : buttons.length - 1)
      : index + (event.key === 'ArrowDown' ? 1 : -1);
    if (next < 0 || next >= buttons.length) input.current?.focus();
    else buttons[next]?.focus();
  }

  return (
    <div className="archive-search" onKeyDown={moveFocus}>
      <h2 id="dialog-title" className="archive-search-accessible">البحث في الأرشيف</h2>
      <form className="archive-search-bar" role="search" onSubmit={(event) => {
        event.preventDefault();
        if (searching && results.length) onChoose(results[0].destination);
      }}>
        <Icon name="search" />
        <input ref={input} type="search" aria-label="كلمات البحث" value={query} autoComplete="off"
          placeholder="ابحث في المؤلفات والفتاوى والدروس والسيرة…"
          onChange={(event) => { if (voice.status) voice.cancel(); setQuery(event.target.value); }} />
        <button type="button" className="icon-button archive-search-mic"
          aria-label={voice.phase === 'listening' ? 'إنهاء التسجيل' : 'البحث الصوتي'}
          aria-pressed={voice.phase === 'listening'} disabled={voice.phase === 'starting' || voice.phase === 'processing'} onClick={voice.toggle}>
          <Icon name={voice.phase === 'listening' ? 'pause' : 'mic'} />
        </button>
        <button type="button" className="archive-search-close" onClick={onClose}>إغلاق</button>
      </form>
      <div className="archive-search-body">
        {voice.status && <p className="archive-voice-status" role="status">{voice.status}</p>}
        {!searching && <div className="archive-search-suggestions">
          <h3>عمليات بحث مقترحة</h3>
          <div>{suggestions.map((term) => <button key={term} type="button" onClick={() => {
            voice.cancel();
            setQuery(term);
            input.current?.focus({ preventScroll: true });
          }}>{term}</button>)}</div>
        </div>}
        <h3>{searching ? 'نتائج البحث' : 'تصفّح الأقسام'}</h3>
        <div className="archive-search-grid" ref={items}>
          {results.map((entry) => <button key={entry.title} type="button" onClick={() => onChoose(entry.destination)}>
            <strong>{entry.title}</strong><small>{entry.description}</small>
          </button>)}
        </div>
        {searching && !results.length && <p className="archive-search-empty" role="status">لا توجد نتائج مطابقة. جرّب كلمة أقصر أو عنوانًا آخر.</p>}
      </div>
      <div className="archive-search-keys" aria-hidden="true">
        <span><kbd>↑</kbd><kbd>↓</kbd> للتنقّل</span><span><kbd>Enter</kbd> للفتح</span><span><kbd>Esc</kbd> للإغلاق</span>
      </div>
    </div>
  );
}
