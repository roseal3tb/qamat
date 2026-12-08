/**
 * =========================================================
 * QAMAT — OUR IMPACT  (بيانات الإنجازات)
 * =========================================================
 * لإضافة إنجاز جديد:
 *   1) ضع ملفاته في public/impact/
 *   2) أضف كائنًا جديدًا في مصفوفة achievements أدناه
 *   3) اختر layout يناسب طبيعته:
 *        "campaign" → حملة إعلامية (فاتورة + فصول + أرقام + أرشيف)  ← جاهز
 *        أي نوع آخر → قالب عام (عنوان + وصف + أرشيف) إلى أن يُضاف قالبه
 *      لإضافة قالب جديد: أنشئ مكوّنًا في components/impact/ وسجّله في
 *      caseLayouts داخل components/impact/CaseView.tsx
 * ملف مفقود؟ اترك src فارغًا وسيظهر إطار «قريبًا» بدل الصورة.
 * =========================================================
 */

export type CategoryId = "campaigns" | "programs" | "partners" | "members" | "projects";

export const categories: { id: CategoryId; label: string }[] = [
  { id: "campaigns", label: "الحملات الإعلامية" },
  { id: "programs", label: "المبادرات والبرامج" },
  { id: "partners", label: "الشراكات" },
  { id: "members", label: "إنجازات الأعضاء" },
  { id: "projects", label: "المشاريع" },
];

export interface Media {
  kind: "image" | "video";
  src?: string;
  poster?: string;
  alt: string;
}

export interface Stage {
  title: string;
  text: string;
  media: Media;
  highlight?: string;
}

export interface Metric {
  label: string;
  value: number;
  /** نوع المقياس كما تسميه المنصة: يمنع الخلط بين الظهور والمشاهدات والوصول */
  kind: string;
}

export interface StatPost {
  title: string;
  date?: string;
  metrics: Metric[];
}

export interface StatPlatform {
  name: string;
  posts: StatPost[];
}

export interface GalleryItem {
  title: string;
  type: "image" | "video" | "stats" | "pending";
  media?: Media;
}

export interface Achievement {
  id: string;
  layout: "campaign" | "story" | "product" | "partnership";
  category: CategoryId;
  department: string;
  title: string;
  subtitle: string;
  description: string;
  /** صور الغلاف في صفحة الإنجازات (مسارات من public) */
  cover: string[];
  receipt?: { heading: string; lines: [string, string][]; footer: string };
  stages?: Stage[];
  stats?: { platforms: StatPlatform[]; note: string; definitions: [string, string][] };
  participation?: { title: string; text: string; quote: string; photos: Media[] };
  story?: { eyebrow: string; lead: string; name: string; text: string; photo: Media };
  gallery?: GalleryItem[];
}

const img = (src: string | undefined, alt: string): Media => ({ kind: "image", src, alt });

export const achievements: Achievement[] = [
  {
    id: "hedawi",
    layout: "campaign",
    category: "campaigns",
    department: "إدارة الإعلام والمحتوى",
    title: "هيداوي",
    subtitle: "من التشويق إلى الأثر",
    description:
      "ضمن أعمال إدارة الإعلام والمحتوى في قامات، تم تنفيذ حملة إعلامية متكاملة لبرنامج هيداوي، بدأت بأفكار إبداعية للتشويق والتعريف بالبرنامج، وامتدت إلى استقطاب المهتمين ومتابعة مراحل التسجيل، وصولًا إلى توثيق المشاركة ومخرجات البرنامج.",
    cover: ["/impact/open.jpg", "/impact/teaser.jpg"],
    receipt: {
      heading: "طلب رقم #001",
      lines: [
        ["العاطفة + الإبداع", "$0"],
        ["ميزانية حملة حقيقية", "hidden"],
        ["الخبرة الميدانية", "100%"],
      ],
      footer: "المورد: شريك تسويقي من التوب في السوق",
    },
    stages: [
      {
        title: "الفيديو التشويقي: فكرة الفاتورة",
        text: "إنتاج فيديو تشويقي بفكرة إبداعية مستوحاة من الفاتورة، بهدف إثارة فضول الجمهور والتلميح إلى البرنامج بطريقة مبتكرة.",
        media: { kind: "video", src: "/impact/invoice.mp4", poster: "/impact/invoice-poster.jpg", alt: "فيديو الفاتورة التشويقي" },
      },
      {
        title: "الإعلان التشويقي",
        text: "إطلاق إعلان تشويقي يمهّد للكشف عن البرنامج ويزيد من ترقب الجمهور وتفاعله.",
        media: img("/impact/teaser.jpg", "تصميم الإعلان التشويقي"),
      },
      {
        title: "فتح التسجيل",
        text: "إعداد ونشر إعلان فتح التسجيل، متضمنًا التعريف بالبرنامج ومحتواه ودعوة المهتمين للمشاركة.",
        media: img("/impact/open.jpg", "تصميم فتح التسجيل"),
      },
      {
        title: "إغلاق التسجيل",
        text: "شهد البرنامج إقبالًا كبيرًا تجاوز العدد المستهدف بثلاثة أضعاف تقريبًا، ووصل عدد المسجلين إلى نحو 130–140 مسجلًا، مما استدعى إغلاق باب التسجيل بعد الوصول إلى العدد المحدد.",
        media: img("/impact/close.jpg", "تصميم إغلاق التسجيل"),
        highlight: "×3 تقريبًا",
      },
    ],
    stats: {
      note: "كل رقم يخص المنشور المذكور فوقه كما ظهر في إحصائيات المنصة. لم تُجمع الأرقام بين المنشورات أو بين المنصتين.",
      definitions: [
        ["الظهور (Impressions)", "عدد مرات ظهور المنشور على X."],
        ["التفاعلات (Engagements)", "كل تفاعل مع المنشور على X، من إعجاب أو نقر أو توسيع."],
        ["المشاهدات (Views)", "عدد مرات عرض المحتوى."],
        ["الوصول (Reach)", "عدد الحسابات الفريدة التي شاهدت منشور إنستغرام."],
      ],
      platforms: [
        {
          name: "X",
          posts: [
            {
              title: "منشور فتح التسجيل",
              date: "24 سبتمبر",
              metrics: [
                { label: "مرة ظهور", value: 17942, kind: "Impressions" },
                { label: "تفاعل", value: 606, kind: "Engagements" },
                { label: "نقرة على الرابط", value: 112, kind: "Link clicks" },
              ],
            },
            {
              title: "منشور الإعلان التشويقي",
              date: "23 سبتمبر",
              metrics: [{ label: "مرة ظهور", value: 1320, kind: "Impressions" }],
            },
            {
              title: "فيديو «من هنا بدأت التجربة»",
              date: "7 أكتوبر",
              metrics: [
                { label: "مشاهدة فيديو", value: 611, kind: "Video views" },
                { label: "مشاهدة فريدة", value: 505, kind: "Unique views" },
              ],
            },
          ],
        },
        {
          name: "Instagram",
          posts: [
            { title: "المنشور الأول", metrics: [{ label: "مشاهدة", value: 689, kind: "Views" }, { label: "حسابًا وصل إليها", value: 263, kind: "Reach" }] },
            { title: "المنشور الثاني", metrics: [{ label: "مشاهدة", value: 522, kind: "Views" }, { label: "حسابًا وصل إليها", value: 234, kind: "Reach" }] },
            { title: "المنشور الثالث", metrics: [{ label: "مشاهدة", value: 269, kind: "Views" }, { label: "حسابًا وصل إليها", value: 89, kind: "Reach" }] },
          ],
        },
      ],
    },
    participation: {
      title: "التجربة على أرض الواقع",
      text: "شارك أعضاء قامات في برنامج «التسويق على أرض الواقع» الذي قدّمته هيداوي، وهو برنامج يتناول كيف تتحول الفكرة إلى حملة، وكيف يُبنى المحتوى، وكيف يصل الإعلان للجمهور، وكيف تُتخذ القرارات التسويقية.",
      quote: "من هنا بدأت التجربة وعلى أرض الواقع اكتملت الحكاية",
      // أضف مسارات صور التدريب الأصلية في src
      photos: [],
    },
    story: {
      eyebrow: "فرصة حقيقية",
      lead: "الأرقام تتوقف عند الشاشة، والأثر لا يتوقف.",
      name: "يوسف السنيّد",
      text: "من أبرز مخرجات البرنامج تميّز أحد أعضاء قامات، يوسف السنيّد، في برنامج «التسويق على أرض الواقع»، وحصوله على فرصة تدريب تعاوني لدى هيداوي، في خطوة تعكس أثر التجربة وما أتاحته من فرص للتطور واكتساب الخبرة.",
      photo: img(undefined, "يوسف السنيّد"),
    },
    gallery: [
      { title: "فيديو الفاتورة التشويقي", type: "video", media: { kind: "video", src: "/impact/invoice.mp4", poster: "/impact/invoice-poster.jpg", alt: "فيديو الفاتورة التشويقي" } },
      { title: "تصميم الإعلان التشويقي", type: "image", media: img("/impact/teaser.jpg", "تصميم الإعلان التشويقي") },
      { title: "تصميم فتح التسجيل", type: "image", media: img("/impact/open.jpg", "تصميم فتح التسجيل") },
      { title: "تصميم إغلاق التسجيل", type: "image", media: img("/impact/close.jpg", "تصميم إغلاق التسجيل") },
      { title: "إحصائيات X وإنستغرام", type: "stats" },
    ],
  },
  {
    id: "etra",
    layout: "campaign",
    category: "programs",
    department: "بالتعاون مع إترا التقنية",
    title: "مهمة الذكاء الاصطناعي",
    subtitle: "حين يلتقي الإبداع بالتقنية",
    description:
      "برنامج تدريبي بالتعاون بين قامات وإترا التقنية، رحلة لمدة ثلاثة أيام (6–8 ديسمبر، من 6 إلى 10 مساءً، في مساحة T2) لاكتشاف أساسيات الذكاء الاصطناعي وهندسة البيانات والتدريب على الآلات، وصولًا إلى هاكثون مصغر. وهنا حملته الإعلامية.",
    cover: ["/impact/etra-register.jpg", "/impact/etra-announce.jpg"],
    stages: [
      {
        title: "التشويق: مهمة قيد التجهيز",
        text: "فيديو يبدأ بشاشة نظام تُشغَّل تدريجيًا، وتظهر فيه عبارات التحميل متتابعة، وينتهي برسالة «مهمة جديدة قيد التجهيز...» لإثارة ترقب الجمهور قبل الكشف عن البرنامج.",
        media: { kind: "video", src: "/impact/etra-teaser.mp4", poster: "/impact/etra-teaser-poster.jpg", alt: "الفيديو التشويقي لبرنامج الذكاء الاصطناعي" },
      },
      {
        title: "الإعلان: MISSION ACTIVATED",
        text: "الكشف عن البرنامج بتصميم شاشة نظام، وفي منتصفها المهمة. محاور البرنامج: أساسيات الذكاء الاصطناعي، هندسة البيانات، التدريب على الآلات، وتحدٍّ تقني مصغر (هاكثون). مدة البرنامج 3 أيام، وموجّه لطلاب وطالبات الجامعات.",
        media: img("/impact/etra-announce.jpg", "تصميم إعلان البرنامج: MISSION ACTIVATED"),
      },
      {
        title: "التسجيل: حين يلتقي الإبداع بالتقنية",
        text: "تصميم التسجيل بيد إنسان تقترب من يد روبوت، ودعوة للانضمام إلى تجربة تجمع بين التعلم والتطبيق والتحدي على مدى ثلاثة أيام.",
        media: img("/impact/etra-register.jpg", "تصميم التسجيل: حين يلتقي الإبداع بالتقنية"),
      },
    ],
    gallery: [
      { title: "فيديو التشويق", type: "video", media: { kind: "video", src: "/impact/etra-teaser.mp4", poster: "/impact/etra-teaser-poster.jpg", alt: "الفيديو التشويقي" } },
      { title: "تصميم الإعلان", type: "image", media: img("/impact/etra-announce.jpg", "تصميم الإعلان") },
      { title: "تصميم التسجيل", type: "image", media: img("/impact/etra-register.jpg", "تصميم التسجيل") },
    ],
  },
  {
    id: "awaed",
    layout: "campaign",
    category: "programs",
    department: "إدارة الإعلام والمحتوى",
    title: "عوائد",
    subtitle: "معرفة مالية تصنع قرارات أذكى",
    description:
      "توثيق مشاركة قامات في برنامج عوائد، الذي يفتح مساحة للتعرّف على عالم المال والاستثمار؛ من الخطوات الاستثمارية الأولى إلى المنتجات المالية ومخاطرها، وصولًا إلى الأسئلة التفاعلية والجوائز. أُقيم البرنامج في مدارس نيار يوم 11 نوفمبر، من الساعة 6 إلى 9 مساءً.",
    cover: ["/impact/awaed/announcement.jpg", "/impact/awaed/highlights-poster.jpg"],
    stages: [
      {
        title: "الإعلان عن برنامج عوائد",
        text: "قدّم الإعلان سؤالين يفتحان موضوع التجربة: هل تعرف أين تذهب أموالك؟ وكيف تجعل قراراتك المالية أكثر ذكاء؟ كما عرّف بمحاور البرنامج وموعده ومكان إقامته.",
        media: { kind: "image", src: "/impact/awaed/announcement.jpg", alt: "الإعلان الرسمي لبرنامج عوائد" },
      },
      {
        title: "الفيديو التشويقي",
        text: "فيديو تشويقي يمهّد للبرنامج ويثير فضول الجمهور حول عالم المال والاستثمار.",
        media: { kind: "video", src: "/impact/awaed/teaser.mp4", poster: "/impact/awaed/teaser-poster.jpg", alt: "الفيديو التشويقي لبرنامج عوائد" },
      },
      {
        title: "من أجواء برنامج عوائد",
        text: "لقطات توثّق أجواء البرنامج والتجربة على أرض الواقع.",
        media: { kind: "video", src: "/impact/awaed/event-highlights.mp4", poster: "/impact/awaed/highlights-poster.jpg", alt: "لقطات من برنامج عوائد" },
      },
    ],
    gallery: [
      { title: "الإعلان الرسمي", type: "image", media: { kind: "image", src: "/impact/awaed/announcement.jpg", alt: "الإعلان الرسمي لبرنامج عوائد" } },
      { title: "الفيديو التشويقي", type: "video", media: { kind: "video", src: "/impact/awaed/teaser.mp4", poster: "/impact/awaed/teaser-poster.jpg", alt: "الفيديو التشويقي لبرنامج عوائد" } },
      { title: "لقطات من البرنامج", type: "video", media: { kind: "video", src: "/impact/awaed/event-highlights.mp4", poster: "/impact/awaed/highlights-poster.jpg", alt: "لقطات من برنامج عوائد" } },
    ],
  },
];

export const findAchievement = (id: string) => achievements.find((a) => a.id === id);
export const categoryLabel = (id: CategoryId) => categories.find((c) => c.id === id)?.label ?? "";
