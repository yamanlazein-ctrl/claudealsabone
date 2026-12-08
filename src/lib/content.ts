import { normalizeArabic } from './arabic-search';
import { books, categories } from './books';
import { fatwaEntries } from './fatwas';

export const siteName = 'الشيخ محمد علي الصابوني';

export const navigation = [
  { label: 'عن الشيخ', items: [
    ['السيرة والمسيرة العلمية', 'محطات من حياة الشيخ من حلب إلى مكة المكرمة'],
    ['عُمرٌ في خدمة القرآن', 'نافذة على الشيخ في مكتبته'],
    ['شاهد التسجيل الأصلي', 'التسجيل الأرشيفي الكامل على يوتيوب'],
  ] },
  { label: 'المكتبة العلمية', items: [
    ['التفسير', 'صفوة التفاسير ومختصرات أمهات التفسير'],
    ['علوم القرآن', 'التبيان وإيجاز البيان والتحقيقات'],
    ['الحديث', 'من كنوز السنة وشرح رياض الصالحين'],
    ['الفقه والعقيدة', 'المواريث والموسوعة الفقهية والنبوة'],
  ] },
  { label: 'الفتاوى', items: [
    ['العبادات', 'الصلاة والصيام والزكاة'],
    ['المعاملات', 'البيوع والعقود والشراكات'],
    ['الأسرة', 'الزواج والمواريث وبر الوالدين'],
    ['التفسير وعلوم القرآن', 'مسائل في فهم القرآن الكريم'],
    ['مسائل فقهية', 'مصطلحات وأحكام متفرقة'],
  ] },
  { label: 'الصوتيات', items: [
    ['المكتبة الصوتية', 'كتب صوتية ومجالس مسجّلة من الأرشيف'],
  ] },
  { label: 'المرئيات', items: [
    ['المكتبة المرئية', 'دروس التفسير ومجالس العلم والخطب المصوّرة'],
    ['تفسير', 'مجالس صفوة التفاسير والبيان القرآني'],
    ['دروس', 'دروس علمية في السنة والآداب الشرعية'],
    ['فقه', 'روائع البيان وأحكام العبادات والمواريث'],
    ['خطب', 'خطب منبرية ومواعظ مختارة'],
  ] },
];

export type HeroSearchResult =
  | { kind: 'fatwa'; id: string; title: string; subtitle: string; query: string }
  | { kind: 'book'; id: number; categoryIndex: number; title: string; subtitle: string }
  | { kind: 'section'; id: string; title: string; subtitle: string };

const sectionTargets: Array<{ id: string; title: string; subtitle: string; keywords: string }> = [
  { id: 'about', title: 'عن الشيخ والسيرة العلمية', subtitle: 'محطات من حياة الشيخ من حلب إلى مكة المكرمة', keywords: 'سيره عن الشيخ حلب الازهر مكه' },
  { id: 'library', title: 'المكتبة العلمية والمؤلفات', subtitle: 'صفوة التفاسير وروائع البيان والتبيان في علوم القرآن', keywords: 'كتب مؤلفات تفسير حديث فقه عقيده' },
  { id: 'fatwas', title: 'الفتاوى والأجوبة الشرعية', subtitle: 'أجوبة موثقة من كتب الشيخ بالكتاب والموضع والصفحة', keywords: 'فتاوى فتوى صلاه صيام زكاه حج معاملات ربا دعاء' },
  { id: 'audio', title: 'المكتبة الصوتية', subtitle: 'قراءات من مؤلفات الشيخ ومجالس مسجّلة', keywords: 'صوتيات كتاب صوتي من كنوز السنه استماع' },
  { id: 'video', title: 'المكتبة المرئية', subtitle: 'دروس التفسير ومجالس العلم والخطب المصوّرة', keywords: 'مرئيات فيديو دروس خطب تفسير' },
];

export function matchesArchiveQuery(query: string, value: string) {
  const haystack = normalizeArabic(value);
  return normalizeArabic(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}

export function searchHeroArchive(query: string, limit = 5): HeroSearchResult[] {
  const words = normalizeArabic(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];

  const matches: Array<{ score: number; item: HeroSearchResult }> = [];

  for (const fatwa of fatwaEntries) {
    const haystack = normalizeArabic([fatwa.title, fatwa.topic, fatwa.preview, fatwa.keywords, fatwa.source.book].join(' '));
    const hits = words.filter((w) => haystack.includes(w)).length;
    if (hits > 0) {
      matches.push({
        score: hits * 10 + (hits === words.length ? 12 : 0),
        item: {
          kind: 'fatwa',
          id: fatwa.id,
          title: fatwa.title,
          subtitle: `الفتاوى · ${fatwa.source.book}`,
          query: fatwa.title,
        },
      });
    }
  }

  for (const book of books) {
    const haystack = normalizeArabic([book.title, book.category, book.contribution, book.note ?? '', book.summary ?? ''].join(' '));
    const hits = words.filter((w) => haystack.includes(w)).length;
    if (hits > 0) {
      matches.push({
        score: hits * 9 + (hits === words.length ? 10 : 0),
        item: {
          kind: 'book',
          id: book.id,
          categoryIndex: categories.indexOf(book.category),
          title: book.title,
          subtitle: `المكتبة العلمية · ${book.category}`,
        },
      });
    }
  }

  for (const sec of sectionTargets) {
    const haystack = normalizeArabic(`${sec.title} ${sec.subtitle} ${sec.keywords}`);
    const hits = words.filter((w) => haystack.includes(w)).length;
    if (hits > 0) {
      matches.push({
        score: hits * 5,
        item: { kind: 'section', id: sec.id, title: sec.title, subtitle: sec.subtitle },
      });
    }
  }

  return matches
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item }) => item);
}

export function searchCatalogue(query: string): [string, string][] {
  return searchHeroArchive(query, 5).map((item) => [item.title, item.subtitle]);
}

export const arabicNumber = new Intl.NumberFormat('ar-EG', { minimumIntegerDigits: 2 });
