import { editDistanceWithin, normalizeArabic, stripArabicPrefix, tokenizeArabic } from './arabic-search';

export const fatwaTopics = ['الصلاة', 'الزكاة', 'الصيام', 'الحج والعمرة', 'المعاملات'] as const;
export type FatwaTopic = (typeof fatwaTopics)[number];

export type Citation = {
  book: string;
  section: string;
  url: string;
  edition?: string;
  volume?: string;
  pages?: string;
};

export type FatwaEntry = {
  id: string;
  title: string;
  topic: FatwaTopic;
  preview: string;
  answer: string;
  keywords: string;
  source: Citation;
};

function rawai(section: string, chapter: string, pages: string): Citation {
  return {
    book: 'روائع البيان في تفسير آيات الأحكام',
    section,
    edition: 'الثالثة، ١٤٠٠ هـ / ١٩٨٠ م',
    volume: '١',
    pages,
    url: `https://quranpedia.app/books/b12347/${chapter}.html`,
  };
}

export const fatwaEntries: FatwaEntry[] = [
  {
    id: 'tayammum',
    title: 'متى يجوز التيمم بدل الوضوء؟',
    topic: 'الصلاة',
    preview: 'فقد الماء، وتعذّر استعماله، وأثر السفر والمرض.',
    answer: 'يبيّن الصابوني أن التيمم مباح إذا لم يجد المكلّف الماء أو لم يستطع استعماله. ويفرّق بين المسافر الذي يجد ماءً يستطيع استعماله والمريض الذي يضرّه استعماله؛ فللمريض التيمم مع وجود الماء إذا كان في استعماله خطر تلف. ويعرض اختلاف الفقهاء في درجات الضرر، مثل زيادة المرض أو تأخّر الشفاء.',
    keywords: 'اتيمم تيمم اتوضا وضوء الطهارة المريض المسافر مسافر ماء لقيت اجد فقدت ضرر الصلاة صلاة',
    source: rawai('أحكام الوضوء والتيمم', 's37', '٥٣٩–٥٤٢'),
  },
  {
    id: 'ramadan-fasting',
    title: 'متى يباح الفطر للمريض في رمضان؟',
    topic: 'الصيام',
    preview: 'رخصة الفطر، والفرق بين المرض اليسير والمرض الذي يُخشى ضرره.',
    answer: 'يعرض الصابوني اختلاف الفقهاء في المرض المبيح للفطر، ويرجّح قول الجمهور. وفق هذا القول، يباح الفطر عندما يُخشى من الصيام ضرر، أو زيادة المرض، أو تأخّر الشفاء. أما المرض اليسير الذي لا مشقّة معه، فلا يبيح الفطر وفق الترجيح الذي يذكره.',
    keywords: 'صوم افطر يفطر اصوم رمضان مريض المرض مرضت مريضه الصائم',
    source: rawai('فريضة الصيام على المسلمين', 's13', '٢٠٠–٢٠٢'),
  },
  {
    id: 'zakat-recipients',
    title: 'لمن تُصرف الزكاة؟',
    topic: 'الزكاة',
    preview: 'أصناف مستحقّي الزكاة في تفسير سورة التوبة.',
    answer: 'يفسّر الصابوني الآية بحصر مصارف الزكاة في الأصناف الثمانية التي سمّتها: الفقراء، والمساكين، والعاملون على الزكاة، والمؤلّفة قلوبهم، وفي الرقاب، والغارمون، وفي سبيل الله، وابن السبيل. ويبيّن أن العاملين عليها هم من يتولّون جمعها، وأن الغارمين هم المَدِينون الذين أثقلهم الدَّين، وأن ابن السبيل هو المسافر المنقطع في سفره.',
    keywords: 'زكاه زكاة المال صدقات مستحق يستحق تصرف ادفع اعطي الفقر الفقير المساكين مصارف',
    source: {
      book: 'صفوة التفاسير',
      section: 'تفسير سورة التوبة، الآية ٦٠',
      url: 'https://www.greattafsirs.com/Tafsir_Library.aspx?AyahNo=60&FromMainTafsir=1&LanguageID=1&MadhabNo=9&SoraNo=9&TafsirNo=83',
    },
  },
  {
    id: 'safa-marwa',
    title: 'ما حكم السعي بين الصفا والمروة؟',
    topic: 'الحج والعمرة',
    preview: 'أقوال الفقهاء في السعي وترجيح الصابوني.',
    answer: 'ينقل الصابوني ثلاثة أقوال في السعي: أنه ركن من أركان الحج، أو واجب يُجبر تركه بدم، أو تطوّع. ويرجّح قول الجمهور بأنه ركن، مستدلّاً بسعي النبي ﷺ وأمره باتّباعه في أداء المناسك. ويبيّن في الباب معنى رفع الحرج في الآية، وأنه جاء جواباً لتحرّج المسلمين من السعي بسبب ما ارتبط به في الجاهلية.',
    keywords: 'اسعى السعي الصفا المروه حج عمره مناسك شعائر ركن واجب',
    source: rawai('السعي بين الصفا والمروة', 's9', '١٣٨–١٤١'),
  },
  {
    id: 'loan-increase',
    title: 'ما حكم الزيادة المشروطة على القرض؟',
    topic: 'المعاملات',
    preview: 'اشتراط مبلغ زائد مقابل الأجل في باب الربا.',
    answer: 'يعدّ الصابوني اشتراط الزيادة على القرض مقابل الأجل من ربا النسيئة المحرّم. ويشرح ذلك بمثال الدَّين الذي يحلّ موعده فيطلب المدين تأجيل السداد مقابل مبلغ زائد. ويستدلّ بآيات البقرة على ترك الزيادة والاقتصار على أصل المال.',
    keywords: 'ربا الربا فوائد فائده الدين ديون القروض اقتراض قرض اقترض تأجيل تمديد',
    source: rawai('الربا جريمة اجتماعية خطيرة', 's27', '٣٩٠–٣٩١'),
  },
];

export const suggestedQuestions = [
  'متى يجوز التيمم؟',
  'الفطر للمريض في رمضان',
  'لمن تُصرف الزكاة؟',
  'حكم السعي بين الصفا والمروة',
  'الزيادة المشروطة على القرض',
] as const;

const filler = new Set(
  tokenizeArabic(
    'ما ماذا هل متى كيف أين أجد أبحث ابحث البحث عن على في من إلى أن هو هي هذا التي المسائل مسائل الموضوعات المتعلقة موضوع موضوعات أريد حكم السؤال يجوز يباح أنا اذا لو ام لم عند بعد قبل بدل يمكن',
  ),
);

const aliases = new Map<string, string>([
  ['اتيمم', 'تيمم'],
  ['اتوضا', 'وضوء'],
  ['اصلي', 'صلاه'],
  ['صلي', 'صلاه'],
  ['اصوم', 'صيام'],
  ['صوم', 'صيام'],
  ['افطر', 'فطر'],
  ['يفطر', 'فطر'],
  ['مسافر', 'سفر'],
  ['مريض', 'مرض'],
  ['مرضت', 'مرض'],
  ['مريضه', 'مرض'],
  ['تزكيه', 'زكاه'],
  ['قروض', 'قرض'],
  ['ديون', 'دين'],
  ['فوائد', 'فائده'],
  ['تاخير', 'تاخر'],
]);

function canonicalTerm(word: string) {
  const stripped = stripArabicPrefix(word);
  return aliases.get(stripped) ?? aliases.get(word) ?? stripped;
}

function indexedTerms(text: string): string[] {
  const set = new Set<string>();
  for (const token of tokenizeArabic(text)) {
    set.add(token);
    set.add(canonicalTerm(token));
  }
  return [...set];
}

const searchIndex = fatwaEntries.map((entry) => ({
  entry,
  normTitle: normalizeArabic(entry.title),
  normTopic: normalizeArabic(entry.topic),
  titleTerms: indexedTerms(entry.title),
  topicTerms: indexedTerms(entry.topic),
  bodyTerms: indexedTerms([entry.preview, entry.keywords, entry.answer, entry.source.book, entry.source.section].join(' ')),
}));

function matchTermInPool(term: string, pool: string[]): number {
  for (const candidate of pool) {
    if (candidate === term) return 1;
    if (term.length >= 2 && candidate.startsWith(term)) return 0.82;
    if (term.length >= 3 && (candidate.includes(term) || term.includes(candidate))) return 0.72;
    if (term.length >= 4 && candidate.length >= 4 && editDistanceWithin(term, candidate, 1) <= 1) return 0.65;
  }
  return 0;
}

export function searchFatwas(query: string): FatwaEntry[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const normQuery = normalizeArabic(trimmed);
  const exactTopic = fatwaTopics.find((item) => normalizeArabic(item) === normQuery);
  if (exactTopic) return fatwaEntries.filter((entry) => entry.topic === exactTopic);

  const rawTokens = tokenizeArabic(trimmed);
  const meaningful = rawTokens.filter((token) => !filler.has(token));
  const activeTokens = (meaningful.length ? meaningful : rawTokens).map(canonicalTerm).filter((t) => t.length >= 2);
  if (!activeTokens.length) return [];

  const uniqueTerms = [...new Set(activeTokens)];

  const scored = searchIndex
    .map(({ entry, normTitle, normTopic, titleTerms, topicTerms, bodyTerms }) => {
      let score = 0;
      let matchedTerms = 0;

      if (normTitle.includes(normQuery)) score += 14;
      else if (normTopic.includes(normQuery)) score += 9;

      for (const term of uniqueTerms) {
        const titleHit = matchTermInPool(term, titleTerms);
        const topicHit = matchTermInPool(term, topicTerms);
        const bodyHit = matchTermInPool(term, bodyTerms);
        const best = Math.max(titleHit * 6, topicHit * 4.5, bodyHit * 2.6);
        if (best > 0) {
          matchedTerms += 1;
          score += best;
        }
      }

      if (matchedTerms === 0) return { entry, score: 0, matchedTerms: 0 };
      // Strongly prefer entries that match all meaningful query terms
      const allMatchedBonus = matchedTerms === uniqueTerms.length ? 8 : 0;
      return { entry, score: score + allMatchedBonus, matchedTerms };
    })
    .filter(({ score }) => score > 0);

  const hasFullMatch = scored.some(({ matchedTerms }) => matchedTerms === uniqueTerms.length);
  const filtered = hasFullMatch
    ? scored.filter(({ matchedTerms }) => matchedTerms === uniqueTerms.length)
    : scored;

  return filtered.sort((a, b) => b.score - a.score).map(({ entry }) => entry);
}

export function suggestFatwas(query: string, limit = 6): FatwaEntry[] {
  if (normalizeArabic(query).length < 2) return [];
  return searchFatwas(query).slice(0, limit);
}

export function getRelatedFatwas(entry: FatwaEntry, limit = 3): FatwaEntry[] {
  return fatwaEntries
    .filter((item) => item.id !== entry.id)
    .sort((a, b) => {
      const aSameBook = a.source.book === entry.source.book ? 1 : 0;
      const bSameBook = b.source.book === entry.source.book ? 1 : 0;
      return bSameBook - aSameBook;
    })
    .slice(0, limit);
}
