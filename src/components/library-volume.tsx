import { memo, type CSSProperties } from 'react';
import type { Book } from '../lib/books';

export const shelfTurnDegrees = 85;

export function shelfVolumeRotation(turn: number) {
  return `rotateZ(${-4.5 * turn}deg) rotateX(${3 * turn}deg) rotateY(${shelfTurnDegrees * turn}deg)`;
}

function Ornament() {
  return (
    <svg viewBox="0 0 40 40" className="volume-ornament" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        <rect x="9" y="9" width="22" height="22" rx="1" />
        <rect x="9" y="9" width="22" height="22" rx="1" transform="rotate(45 20 20)" />
      </g>
      <circle cx="20" cy="20" r="2.6" fill="currentColor" />
    </svg>
  );
}

export const Volume = memo(function Volume({ book }: { book: Book }) {
  return (
    <div className="library-volume" aria-hidden="true" style={{ '--cloth': book.cloth } as CSSProperties}>
      <div className="volume-face volume-spine volume-cloth">
        <div className="spine-rules top" />
        <Ornament />
        <div className="spine-title"><span>{book.title}</span></div>
        <span className="spine-author">الصابوني</span>
        <div className="spine-rules bottom" />
      </div>
      <div className="volume-face volume-front volume-cloth">
        <div className="volume-cover">
          <Ornament />
          <div className="cover-title" data-long={book.title.length > 23}>
            <p>{book.title}</p>
            {book.note && <small>{book.note}</small>}
          </div>
          <div className="cover-signature">
            <span>محمد علي الصابوني</span><small>{book.category}</small>
          </div>
        </div>
      </div>
      <div className="volume-face volume-back volume-cloth" />
      <div className="volume-face volume-fore volume-pages" />
      <div className="volume-face volume-top volume-pages" />
      <div className="volume-face volume-bottom volume-pages" />
    </div>
  );
});

