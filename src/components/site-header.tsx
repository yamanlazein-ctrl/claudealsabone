import { useEffect, useRef, useState } from 'react';
import { archiveUrl } from '../lib/about';
import { navigation, siteName } from '../lib/content';
import { useLenis } from '../lib/motion/lenis-provider';
import type { VideoCategory } from '../lib/videos';
import { Icon } from './icon';
import { ArchiveSearch, type ArchiveDestination } from './archive-search';

export function SiteHeader({ compact, aboutActive, libraryActive, fatwasActive, audioActive, videoActive, digitalIndexActive, contactActive, onBiography, onLibrary, onFatwas, onVideo }: { compact: boolean; aboutActive: boolean; libraryActive: boolean; fatwasActive: boolean; audioActive: boolean; videoActive: boolean; digitalIndexActive: boolean; contactActive: boolean; onFatwas: (topic: string) => void; onBiography: () => void; onLibrary: (category: number, book?: number) => void; onVideo: (category?: VideoCategory | null) => void }) {
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [mobileIndex, setMobileIndex] = useState<number | null>(null);
  const [panel, setPanel] = useState<'search' | 'mobile' | null>(null);
  const nav = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);
  const biographyAfterClose = useRef(false);
  const pinnedMenu = useRef<number | null>(null);
  const { scrollTo } = useLenis();

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      if (nav.current?.contains(event.target as Node)) return;
      pinnedMenu.current = null;
      setOpenMenu(null);
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element || !panel) return;
    if (!element.open) element.showModal();
    if (panel === 'search') element.querySelector<HTMLInputElement>('input[type=search]')?.focus({ preventScroll: true });
    else element.querySelector<HTMLButtonElement>('.dialog-close')?.focus();
  }, [panel]);

  function openPanel(next: 'search' | 'mobile', trigger: HTMLElement | null) {
    restoreFocus.current = trigger;
    pinnedMenu.current = null;
    setOpenMenu(null);
    setPanel(next);
  }

  function selectAboutItem(itemIndex: number, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    if (itemIndex === 0) {
      if (dialog.current?.open) {
        biographyAfterClose.current = true;
        dialog.current.close();
      } else {
        trigger?.focus({ preventScroll: true });
        onBiography();
      }
    } else {
      dialog.current?.close();
      if (itemIndex === 1) {
        if (window.location.hash !== '#about') {
          window.history.pushState(null, '', '#about');
        }
        const aboutEl = document.getElementById('about');
        if (aboutEl) scrollTo(aboutEl);
      } else {
        window.open(archiveUrl, '_blank', 'noopener');
      }
    }
  }

  function selectLibraryItem(category: number, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    onLibrary(category);
  }

  function selectFatwasItem(topic: string, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    onFatwas(topic);
  }

  function selectMedia(id: string, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, '', `#${id}`);
    }
    const target = document.getElementById(id);
    if (target) scrollTo(target);
  }

  function selectVideoItem(itemIndex: number, label: string, trigger?: HTMLElement | null) {
    pinnedMenu.current = null;
    setOpenMenu(null);
    dialog.current?.close();
    trigger?.focus({ preventScroll: true });
    onVideo(itemIndex === 0 ? null : (label as VideoCategory));
  }

  function chooseArchive(destination: ArchiveDestination) {
    if (destination.kind === 'biography') {
      selectAboutItem(0);
    } else if (destination.kind === 'section') {
      selectMedia(destination.id);
    } else {
      dialog.current?.close();
      if (destination.kind === 'book') onLibrary(destination.category, destination.id);
      if (destination.kind === 'fatwa') onFatwas(destination.title);
      if (destination.kind === 'source') window.open(destination.url, '_blank', 'noopener');
    }
  }

  return (
    <header className={`site-header${compact ? ' compact' : ''}${contactActive ? ' on-contact' : digitalIndexActive ? ' on-index' : videoActive ? ' on-video' : audioActive ? ' on-audio' : fatwasActive ? ' on-fatwas' : ''}`}>
      <div className="header-bar shell">
        <a className="logo" href="#hero" aria-label={siteName + '، الصفحة الرئيسية'}>
          <img src="/images/logo-180.webp" srcSet="/images/logo-180.webp 180w, /images/logo-320.webp 320w" sizes="(max-width: 1023px) 72px, 110px" alt="" width={500} height={322} decoding="async" />
        </a>
        <nav className="desktop-nav entrance-settle" aria-label="التنقل الرئيسي" ref={nav} onKeyDown={(event) => {
          if (event.key !== 'Escape' || openMenu === null) return;
          nav.current?.querySelector<HTMLButtonElement>(`[aria-controls="navigation-${openMenu}"]`)?.focus();
          pinnedMenu.current = null;
          setOpenMenu(null);
        }}>
          <ul>
            <li><a className="nav-home" href="#hero" aria-current={!aboutActive && !libraryActive && !fatwasActive && !audioActive && !videoActive && !digitalIndexActive && !contactActive ? 'page' : undefined} onClick={() => setOpenMenu(null)}>الرئيسية</a></li>
            {navigation.map(({ label, items }, index) => (
              <li key={label} className="nav-group"
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse' && pinnedMenu.current === null) setOpenMenu(index);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === 'mouse' && pinnedMenu.current === null && !event.currentTarget.contains(document.activeElement)) {
                    setOpenMenu((current) => current === index ? null : current);
                  }
                }}
                onBlur={(event) => {
                  if (event.currentTarget.contains(event.relatedTarget)) return;
                  if (pinnedMenu.current === index) pinnedMenu.current = null;
                  setOpenMenu((current) => current === index ? null : current);
                }}
              >
                <button type="button" className="nav-trigger" aria-current={[aboutActive, libraryActive, fatwasActive, audioActive, videoActive][index] ? 'location' : undefined} aria-expanded={openMenu === index} aria-controls={`navigation-${index}`}
                  onClick={() => {
                    pinnedMenu.current = pinnedMenu.current === index ? null : index;
                    setOpenMenu(pinnedMenu.current);
                  }}
                >
                  {label}<Icon name="chevron" />
                </button>
                <div className="dropdown" id={`navigation-${index}`} inert={openMenu !== index}>
                  <ul className="dropdown-card">
                    {items.map((item, itemIndex) => (
                      <li key={item[0]}>
                        <button type="button" onClick={() => {
                          const trigger = nav.current?.querySelector<HTMLElement>(`[aria-controls="navigation-${index}"]`);
                          if (index === 0) { selectAboutItem(itemIndex, trigger); return; }
                          if (index === 1) { selectLibraryItem(itemIndex, trigger); return; }
                          if (index === 2) { selectFatwasItem(item[0], trigger); return; }
                          if (index === 3) { selectMedia('audio', trigger); return; }
                          selectVideoItem(itemIndex, item[0], trigger);
                        }}>
                          <strong>{item[0]}</strong><small>{item[1]}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header-actions entrance-settle">
          <button
            className="icon-button header-search"
            aria-label={compact ? 'البحث في الأرشيف' : 'اكتشف الأرشيف وابحث فيه'}
            aria-haspopup="dialog"
            type="button"
            onClick={(event) => openPanel('search', event.currentTarget)}
          >
            {!compact && <span>اكتشف</span>}
            <Icon name="search" />
          </button>
          <button className="icon-button mobile-toggle" aria-label="القائمة الرئيسية" aria-haspopup="dialog" type="button" onClick={(event) => { setMobileIndex(null); openPanel('mobile', event.currentTarget); }}><Icon name="menu" /></button>
        </div>
      </div>
      <dialog className={`site-dialog ${panel === 'search' ? 'search-dialog' : ''}`} ref={dialog}
        aria-labelledby="dialog-title" onClose={() => {
          setPanel(null);
          restoreFocus.current?.focus({ preventScroll: true });
          if (biographyAfterClose.current) {
            biographyAfterClose.current = false;
            onBiography();
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          dialog.current?.close();
        }}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        {panel === 'search' ? <ArchiveSearch onChoose={chooseArchive} onClose={() => dialog.current?.close()} /> : (
        <div className="dialog-content">
          <div className="dialog-heading">
            <h2 id="dialog-title">القائمة الرئيسية</h2>
            <button type="button" className="icon-button dialog-close" aria-label="إغلاق" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          </div>
          {panel === 'mobile' && (
            <nav className="mobile-nav" aria-label="التنقل على الجوال">
              <a href="#hero" aria-current={!aboutActive && !libraryActive && !fatwasActive && !audioActive && !videoActive && !digitalIndexActive && !contactActive ? 'page' : undefined} onClick={() => dialog.current?.close()}>الرئيسية</a>
              {navigation.map(({ label, items }, index) => (
                <div key={label}>
                  <button type="button" aria-expanded={mobileIndex === index} aria-controls={`mobile-navigation-${index}`} onClick={() => setMobileIndex(mobileIndex === index ? null : index)}>
                    {label}<Icon name="chevron" />
                  </button>
                  <ul hidden={mobileIndex !== index} id={`mobile-navigation-${index}`}>
                    {items.map((item, itemIndex) => <li key={item[0]}><button type="button" onClick={() => {
                      if (index === 0) selectAboutItem(itemIndex);
                      else if (index === 1) selectLibraryItem(itemIndex);
                      else if (index === 2) selectFatwasItem(item[0]);
                      else if (index === 3) selectMedia('audio');
                      else selectVideoItem(itemIndex, item[0]);
                    }}>{item[0]}</button></li>)}
                  </ul>
                </div>
              ))}
              <a href="#digital-index" onClick={() => dialog.current?.close()}>الفهرس الرقمي</a>
              <a href="#contact" onClick={() => dialog.current?.close()}>تواصل معنا</a>
            </nav>
          )}
        </div>
        )}
      </dialog>
    </header>
  );
}
