import { clamp01, scrollProgress } from './scroll-progress';
import { getYoutubeThumbUrl } from './video-config';

export type DigitalIndexGroup = 'معرفة ومكتوب' | 'وسائط' | 'تواصل';

export type DigitalIndexRow = {
  id: string;
  number: string;
  title: string;
  shortLabel: string;
  group: DigitalIndexGroup;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  href: string;
  objectPosition?: string;
};

export type IndexRowRevealState = {
  open: number;
  focus: number;
};

/**
 * Pure scroll-linked reveal calculation for each Digital Index row.
 * Uses a generous ~58% viewport travel distance with smoothstep easing so
 * images progressively unveil in calm coordination with scrolling rather than
 * snapping open instantaneously.
 */
export function computeIndexRowReveal(
  rowTop: number,
  rowHeight: number,
  viewportHeight: number,
  reduced: boolean,
): IndexRowRevealState {
  if (reduced) {
    return { open: 1, focus: 1 };
  }

  const safeViewport = Math.max(320, viewportHeight);
  const start = safeViewport * 0.94;
  const end = safeViewport * 0.34;
  const open = scrollProgress(start - rowTop, 0, Math.max(220, start - end));

  // Soft reading-band focus: peaks near center of viewport and transitions
  // gently between neighbouring archive categories without harsh jumps.
  const centerRatio = (rowTop + rowHeight * 0.5) / safeViewport;
  const distanceFromBand =
    centerRatio < 0.24 ? 0.24 - centerRatio : centerRatio > 0.68 ? centerRatio - 0.68 : 0;
  const focus = clamp01(1 - scrollProgress(distanceFromBand, 0, 0.38) * 0.55);

  return { open, focus };
}

export const digitalIndexRows: readonly DigitalIndexRow[] = [
  {
    id: 'about',
    number: '٠١',
    title: 'عن الشيخ',
    shortLabel: 'السيرة والمسيرة العلمية',
    group: 'معرفة ومكتوب',
    image: '/images/about-archive.webp',
    imageAlt: 'الشيخ محمد علي الصابوني في مكتبته العلمية',
    imageWidth: 1600,
    imageHeight: 900,
    href: '#about',
    objectPosition: '50% 34%',
  },
  {
    id: 'library',
    number: '٠٢',
    title: 'الكتب',
    shortLabel: 'المكتبة العلمية والمؤلفات',
    group: 'معرفة ومكتوب',
    image: '/images/library.webp',
    imageAlt: 'رفوف المكتبة العلمية ومؤلفات الشيخ',
    imageWidth: 1600,
    imageHeight: 1067,
    href: '#library',
    objectPosition: '50% 46%',
  },
  {
    id: 'fatwas',
    number: '٠٣',
    title: 'الفتاوى',
    shortLabel: 'الأجوبة الشرعية الموثّقة',
    group: 'معرفة ومكتوب',
    image: '/images/mosque-1200.webp',
    imageAlt: 'أجواء أرشيفية لقسم الفتاوى والأجوبة الشرعية',
    imageWidth: 1200,
    imageHeight: 570,
    href: '#fatwas',
    objectPosition: '50% 42%',
  },
  {
    id: 'audio',
    number: '٠٤',
    title: 'الصوتيات',
    shortLabel: 'الكتب الصوتية والمجالس',
    group: 'وسائط',
    image: '/images/portrait-760.webp',
    imageAlt: 'صورة الشيخ محمد علي الصابوني لقسم الصوتيات',
    imageWidth: 1165,
    imageHeight: 1350,
    href: '#audio',
    objectPosition: '50% 18%',
  },
  {
    id: 'video',
    number: '٠٥',
    title: 'المرئيات',
    shortLabel: 'الدروس والخطب المصوّرة',
    group: 'وسائط',
    image: getYoutubeThumbUrl('5SzCwNGEYvk'),
    imageAlt: 'لقطة من دروس الشيخ محمد علي الصابوني في المكتبة المرئية',
    imageWidth: 480,
    imageHeight: 360,
    href: '#video',
    objectPosition: '50% 42%',
  },
  {
    id: 'contact',
    number: '٠٦',
    title: 'تواصل',
    shortLabel: 'راسل الأرشيف مباشرة',
    group: 'تواصل',
    image: '/images/kaaba.jpg',
    imageAlt: 'صورة الكعبة المشرّفة لقسم التواصل',
    imageWidth: 1920,
    imageHeight: 1346,
    href: '#contact',
    objectPosition: '50% 40%',
  },
];
