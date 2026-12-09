/**
 * ملف المحتوى المركزي لمبادرة "قامات"
 * كل المعلومات القابلة للتحديث موجودة هنا.
 * العناصر المكتوبة كـ "PLACEHOLDER" يجب استبدالها بالبيانات الرسمية لاحقًا.
 */

export const brand = {
  nameAr: "قامات",
  nameEn: "QAMAT",
  tagline: "نبني الكفاءات. نصنع الخبرة. نمكّن الأثر",
  intro:
    "قامات مبادرة نوعية لتمكين الكفاءات الشابة من خلال برامج تخصصية وتجارب عملية بالشراكة مع جهات رائدة",
};

export const navLinks = [
  { label: "الرئيسية", href: "#hero" },
  { label: "التسجيل في برامجنا", href: "/programs" },
  { label: "عن قامات", href: "#about" },
  { label: "إنجازاتنا", href: "/impact" },
  { label: "متميزو الشهر", href: "/featured" },
  { label: "قاماتنا", href: "/team" },
  { label: "تواصل معنا", href: "/contact" },
];

export const objectives = [
  {
    num: "01",
    title: "تطوير المهارات",
    desc: "عبر التطبيق العملي المباشر في المجال",
  },
  {
    num: "02",
    title: "الجاهزية المهنية",
    desc: "بما يتوافق مع متطلبات سوق العمل",
  },
  {
    num: "03",
    title: "نقل الخبرات",
    desc: "من مختصين وممارسين في مختلف المجالات",
  },
  {
    num: "04",
    title: "بناء الكفاءات",
    desc: "جيل قادر على صناعة الأثر والمنافسة",
  },
];

export const audience = [
  { title: "طلاب وطالبات الجامعات", desc: "في مختلف التخصصات" },
  { title: "حديثو التخرج", desc: "الراغبون في تطوير مهاراتهم المهنية" },
  {
    title: "المهتمون بتطوير مهاراتهم المهنية",
    desc: "واكتساب الخبرات العملية في المجالات الواعدة",
  },
  { title: "الراغبون في تعزيز جاهزيتهم لسوق العمل", desc: "" },
];

export const journey = [
  {
    num: "01",
    title: "الجلسة التعريفية",
    subtitle: "التعرّف على برنامج قامات والانطلاق",
    points: ["التعريف بالبرنامج وأهدافه.", "اكتشاف الفرص المهنية.", "تحديد المسار والأهداف."],
  },
  {
    num: "02",
    title: "الزيارة الميدانية",
    subtitle: "التعرّف على بيئة العمل",
    points: ["زيارة بيئة العمل.", "مقابلة المختصين.", "اكتساب تجربة واقعية."],
  },
  {
    num: "03",
    title: "البرنامج التدريبي المكثف",
    subtitle: "تطوير المهارات والمعرفة",
    points: ["محاضرات تخصصية.", "تطبيقات عملية.", "ورش تطوير المهارات."],
  },
  {
    num: "04",
    title: "المشروع العملي",
    subtitle: "تحويل المعرفة إلى تطبيق",
    points: ["تطوير أفكار مبتكرة.", "تنفيذ مشاريع عملية.", "معالجة تحديات واقعية."],
  },
  {
    num: "05",
    title: "العرض والتقييم",
    subtitle: "قياس الأثر واستعراض الإنجازات",
    points: ["عرض المشاريع والنتائج.", "تقييم المخرجات.", "تقديم التوصيات."],
  },
  {
    num: "06",
    title: "الختام والتمكين",
    subtitle: "الاستعداد للخطوة القادمة",
    points: ["تكريم المشاركين.", "إبراز الإنجازات.", "ربط المواهب بالفرص."],
  },
];

/** برامج قامات — الاسم فقط. */
export const fields = [
  { num: "01", name: "الإعلام" },
  { num: "02", name: "تحليل البيانات" },
  { num: "03", name: "المالية" },
  { num: "04", name: "التسويق" },
  { num: "05", name: "التقنية" },
  { num: "06", name: "إدارة المخاطر" },
];

export const outcomes = [
  {
    title: "تأهيل وتمكين الكفاءات الشابة",
    desc: "في عدد من المجالات المهنية الواعدة",
  },
  {
    title: "رفع مستوى الجاهزية المهنية",
    desc: "بما يتوافق مع متطلبات سوق العمل",
  },
  {
    title: "اكتساب مهارات تطبيقية وعملية",
    desc: "من خلال مشاريع تدريبية واقعية",
  },
  {
    title: "تنمية مهارات العرض والتقديم والعمل الجماعي",
    desc: "لدى المشاركين",
  },
  {
    title: "بناء شبكة علاقات مهنية",
    desc: "تجمع المشاركين مع الخبراء والجهات الشريكة",
  },
];

export const transformation = ["معرفة", "تجربة", "تطبيق", "مهارة", "جاهزية", "أثر"];

/** أرقام تجريبية — غير مستخدمة حاليًا (حُذفت الإحصائيات من الموقع). */
export const stats = [
  { value: 0, prefix: "+", label: "مشارك" },
  { value: 0, prefix: "", label: "مجالات" },
  { value: 0, prefix: "", label: "برنامج" },
  { value: 0, prefix: "", label: "شريك" },
];

/**
 * الشركاء المؤكَّدون فقط.
 * سكشن الشراكات يعرض أربع خانات: المؤكَّدون أولًا،
 * والخانات المتبقية تظهر تلقائيًا كـ "قريبًا".
 *
 * لإضافة شريك جديد: ضع الشعار في public/partners/
 * ثم أضف سطرًا هنا — وتختفي خانة "قريبًا" واحدة من تلقاء نفسها.
 */
export const partners: { name: string; logo: string }[] = [
  { name: "هيدواي", logo: "/partners/partner-1.png" },
  { name: "إترا", logo: "/partners/etra.png" },
];

/* =========================================================================
   البرامج المتاحة للتسجيل — صفحة /programs
   -------------------------------------------------------------------------
   لإضافة برنامج جديد: أضف عنصرًا جديدًا في المصفوفة programs.
   كل برنامج له شيت تسجيل خاص (sheetUrl)، ويُغلق تلقائيًا عند deadline:
   تختفي شارة الهيرو، ويتوقف العدّاد، ويرفض النموذج الإرسال.
   ========================================================================= */

export type Program = {
  /** معرّف فريد بالإنجليزي (بدون مسافات) */
  id: string;
  name: string;
  /** اسم الشريك — اختياري (اتركيه فارغًا للبرامج بدون شريك) */
  partner?: string;
  /** شعار الشريك — اختياري (بدونه لا تظهر أي صورة) */
  partnerLogo?: string;
  /** لون خلفية شعار الشريك */
  partnerBg?: string;
  /** نص بديل للشعار — يُستخدم عندما لا يوجد اسم شريك ظاهر */
  partnerLogoAlt?: string;
  description: string;
  dates: string;
  location: string;
  /** رابط موقع المقر على خرائط قوقل — اختياري */
  mapsUrl?: string;
  /** وقت البرنامج اليومي (اختياري) مثل: 6 – 9 مساءً */
  timeLabel?: string;
  /** آخر موعد للتسجيل — بتوقيت الرياض */
  deadline: string;
  deadlineLabel: string;
  /** رابط Google Apps Script الخاص بشيت تسجيل هذا البرنامج */
  sheetUrl: string;
  commitmentText: string;
  commitmentNote: string;
  /** يضيف خانتي: الجامعة + الخلفية التقنية */
  extraFields?: boolean;
  /** يخفي العدّاد وسطر "يُغلق التسجيل في..." ويُبقي التسجيل مفتوحًا */
  hideDeadline?: boolean;
  /** يُخفي كروت (التاريخ/الوقت/المكان) ويكتفي بالمعلومات داخل الوصف + رابط الموقع */
  inlineMeta?: boolean;
};

export const programs: Program[] = [
  {
    id: "ai-technical-program",
    name: "البرنامج التقني — الذكاء الاصطناعي",
    partnerLogo: "/partners/etra.png",
    partnerLogoAlt: "ETRA",
    description:
      "ثلاثة أيام تطبيقية في عالم الذكاء الاصطناعي — من الأساس إلى التطبيق العملي، يوميًا من الساعة 6 إلى 9 مساءً.",
    dates: "6 – 8 ديسمبر 2026",
    location: "مساحة T2",
    mapsUrl: "https://maps.app.goo.gl/7N27VBgxCPGYB9np8",
    deadline: "2030-12-31T23:59:59+03:00",
    deadlineLabel: "",
    sheetUrl:
      "https://script.google.com/macros/s/AKfycbw8SC4U5W-eO3rb7tjxghu25F_UAQQaVVgO9jXgualCMSKqX9GFcv_YDI9-BBaZjATH/exec",
    commitmentText: "أقر بالتزامي بحضور جميع أيام البرنامج والالتزام بمواعيده.",
    commitmentNote:
      "نود التنويه بأن عدم الالتزام بالحضور أو التغيب عن أيام البرنامج قد يترتب عليه عدم استحقاق شهادة إتمام البرنامج.",
    extraFields: true,
    hideDeadline: true,
  },
  {
    id: "marketing-on-ground",
    name: "التسويق على أرض الواقع",
    partner: "هيدواي",
    partnerLogo: "/partners/partner-1.png",
    partnerBg: "#F5A11E",
    description:
      "برنامج تدريبي تطبيقي يعرّف المشاركين بكيفية اتخاذ القرارات التسويقية، من فهم السوق والعملاء وبناء الاستراتيجية، إلى تصميم الحملات وتنفيذها  ",
    dates: "27 – 30 سبتمبر 2026",
    location: "مقر هيدواي",
    mapsUrl: "https://maps.app.goo.gl/GianrwrvyT3zEaVL8",
    deadline: "2026-09-25T00:00:00+03:00",
    deadlineLabel: "26 سبتمبر · 11:59 مساءً",
    sheetUrl:
      "https://script.google.com/macros/s/AKfycbwxEHRRZwz-KZqgxtPvJuk_kJsuVXBJuP_uq5v0e7K0QMRHAIAGtemJ1S44uWamPIN9/exec",
    commitmentText: "أقر بالتزامي بحضور جميع أيام البرنامج والالتزام بمواعيده.",
    commitmentNote:
      "نود التنويه بأن عدم الالتزام بالحضور أو التغيب عن أيام البرنامج قد يترتب عليه عدم استحقاق شهادة إتمام البرنامج.",
  },
];

/** نصوص صفحة البرامج */
export const programsInfo = {
  label: "التسجيل في البرامج",
  headline: "اختر برنامجك وابدأ التجربة",
  intro: "برامج تطبيقية بالشراكة مع جهات رائدة، تنقلك من المعرفة إلى الممارسة",
  formHeadline: "سجّل معنا وزد خبرتك",
  formIntro: "خطوة واحدة تفصلك عن تجربة تطبيقية حقيقية",
};

/** هل ما زال التسجيل في البرنامج مفتوحًا؟ */
export function isProgramOpen(program: Program, now: number = Date.now()) {
  return now <= new Date(program.deadline).getTime();
}

/** حسابات التواصل الرسمية لمبادرة قامات */
export const socials = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/qamatinitiative",
  },
  {
    name: "X",
    href: "https://x.com/qamatinitiative",
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/company/qamat-initiative-%D9%85%D8%A8%D8%A7%D8%AF%D8%B1%D8%A9-%D9%82%D8%A7%D9%85%D8%A7%D8%AA/",
  },
];

/** رابط التسجيل — PLACEHOLDER */
export const joinUrl = "#cta";

/**
 * النادي المنظم للمبادرة.
 * ضع شعار النادي في: public/club-logo.png
 * وبدّل name بالاسم الرسمي، و url برابط حسابه (أو اتركه فارغًا).
 */
export const organizer = {
  label: "بتنظيم",
  name: "اسم النادي",
  logo: "/club-logo.png",
  url: "",
};

/** بيانات صفحة التواصل */
export const contact = {
  headline: "دَعنا نصنع الأثر معًا",
  intro: "إذا كان لديك استفسار، أو رغبة في بناء شراكة — نحن هنا",
  emailLabel: "البريد الإلكتروني",
  emailNote: "لأي استفسارات رسمية أو شراكات",
  email: "qamatinitiative@gmail.com",
  socialLabel: "منصاتنا الرقمية",
  socialNote: "تابع رحلتنا، وكن أول من يعرف عن برامجنا القادمة",
};

export const footerLinks = [
  { label: "التسجيل في برامجنا", href: "/programs" },
  { label: "عن قامات", href: "#about" },
  { label: "إنجازاتنا", href: "/impact" },
  { label: "متميزو الشهر", href: "/featured" },
  { label: "قاماتنا", href: "/team" },
  { label: "تواصل معنا", href: "/contact" },
];

/* =========================================================================
   قاماتنا — فريق المبادرة
   -------------------------------------------------------------------------
   photo: ضع رابط الصورة (أو اتركه فارغًا لعرض أيقونة شخص بدلًا منها).
   مثال: photo: "/team/haya.png"  ← بعد وضع الصورة في public/team/
   ========================================================================= */

export type Leader = {
  name: string;
  role: string;
  photo?: string;
};

export type Department = {
  /** اسم الإدارة كما يظهر في العنوان */
  name: string;
  /** درجة لون من هوية قامات */
  tint: string;
  /** قائد الإدارة ثم النائب */
  leadership: Leader[];
  /** قادة اللجان التابعة للإدارة */
  committees: Leader[];
  /** أعضاء الإدارة مقسّمين حسب اللجان */
  members?: CommitteeMembers[];
};

export type CommitteeMembers = {
  /** اسم اللجنة كما يظهر فوق أعضائها */
  committee: string;
  members: Leader[];
};

/* ألوان الهوية بصيغة HSL */
const TEAL = "186 50% 20%"; /* #19474C */
const GOLD = "35 27% 53%"; /* #A88D68 */
const NAVY = "226 47% 20%"; /* #1B264A */

/** العبارة الافتتاحية لصفحة قاماتنا */
export const teamIntro = {
  line: "لأن الكفاءات لا تُبنى إلا بأيدي صُنّاعها",
  highlight: "هؤلاء هم صُنّاع الأثر",
};

/** مؤسسو المبادرة — أعلى الهرم */
export const founders: Leader[] = [
  { name: "هيا آل شافي", role: "قائدة المبادرة", photo: "" },
  { name: "موسى العتيبي", role: "نائب قائدة المبادرة", photo: "" },
];

/** الإدارات واللجان */
export const departments: Department[] = [
  {
    name: "إدارة التقنية",
    tint: NAVY,
    leadership: [
      { name: "بارعه الطيار", role: "قائدة الإدارة", photo: "" },
      { name: "روز العتيبي", role: "نائبة الإدارة", photo: "" },
    ],
    committees: [],
    members: [
      {
        committee: "اللجنة التقنية",
        members: [
          { name: "دانيه الدوسري", role: "", photo: "" },
          { name: "عبدالرحمن الزير", role: "", photo: "" },
          { name: "مريم بامحيمود", role: "", photo: "" },
          { name: "ماجد العنزي", role: "", photo: "" },
          { name: "فجر الدهمش", role: "", photo: "" },
        ],
      },
    ],
  },
  {
    name: "إدارة الموارد البشرية",
    tint: TEAL,
    leadership: [
      { name: "رهف العريفي", role: "قائدة الإدارة", photo: "" },
      { name: "شادن الرشود", role: "نائبة الإدارة", photo: "" },
    ],
    committees: [
      { name: "جوان الحربي", role: "قائدة لجنة الاستقطاب", photo: "" },
      { name: "عبدالرحمن الشنيفي", role: "قائد لجنة متابعة الأداء", photo: "" },
    ],
    members: [
      {
        committee: "لجنة الاستقطاب",
        members: [
          { name: "دينا المطيري", role: "", photo: "" },
          { name: "الجوري المطيري", role: "", photo: "" },
          { name: "عبدالله المطيري", role: "", photo: "" },
          { name: "مرام المطيري", role: "", photo: "" },
          { name: "العذوب بن نحيت", role: "", photo: "" },
          { name: "ساره ابوذيب", role: "", photo: "" },
          { name: "فاطمة بن دوخي", role: "", photo: "" },
          { name: "شيخه الرويس", role: "", photo: "" },
          { name: "سعود الطليحان", role: "", photo: "" },
        ],
      },
      {
        committee: "لجنة متابعة الأداء",
        members: [
          { name: "جوري الشهري", role: "", photo: "" },
          { name: "ريتاج القحطاني", role: "", photo: "" },
          { name: "جوري العنزي", role: "", photo: "" },
          { name: "ليان الزايدي", role: "", photo: "" },
          { name: "رائد الموسى", role: "", photo: "" },
          { name: "زهراء النخلي", role: "", photo: "" },
        ],
      },
    ],
  },

  {
    name: "إدارة الإعلام والمحتوى",
    tint: GOLD,
    leadership: [
      { name: "حلا خالد حملي", role: "قائدة الإدارة", photo: "" },
      { name: "جود العجيمي", role: "نائبة الإدارة", photo: "" },
    ],
    committees: [
      {
        name: "حنين الحربي",
        role: "قائدة لجنة كتابة المحتوى والتسويق",
        photo: "",
      },
      {
        name: "وسن الجهني",
        role: "نائبة قائدة لجنة كتابة المحتوى والتسويق",
        photo: "",
      },
      { name: "شهد سعود", role: "قائدة لجنة التصاميم", photo: "" },
    ],
    members: [
      {
        committee: "لجنة كتابة المحتوى والتسويق",
        members: [
          { name: "عمر البسام", role: "", photo: "" },
          { name: "فيصل الطريفي", role: "", photo: "" },
          { name: "الاء الصري", role: "", photo: "" },
          { name: "ابرار الشهراني", role: "", photo: "" },
          { name: "شذى ورد", role: "", photo: "" },
          { name: "ريماس البصير", role: "", photo: "" },
          { name: "نوره الجريوي", role: "", photo: "" },
        ],
      },
      {
        committee: "لجنة التصاميم",
        members: [
          { name: "إيلاف النشوان", role: "", photo: "" },
          { name: "لينا الدخيّل", role: "", photo: "" },
          { name: "لمى الرويشد", role: "", photo: "" },
          { name: "رهام بن داود", role: "", photo: "" },
          { name: "اثير العتيبي", role: "", photo: "" },
          { name: "دانه الزعيبي", role: "", photo: "" },
          { name: "دانه البصيلي", role: "", photo: "" },
          { name: "منيره الباهلي", role: "", photo: "" },
          { name: "سارة السويلم", role: "", photo: "" },
        ],
      },
      {
        committee: "لجنة التصوير والمونتاج",
        members: [
          { name: "هيفاء العمير", role: "", photo: "" },
          { name: "سعود العصيمي", role: "", photo: "" },
          { name: "نوره العتيبي", role: "", photo: "" },
          { name: "ليان العتيبي", role: "", photo: "" },
        ],
      },
    ],
  },
  {
    name: "إدارة العلاقات العامة",
    tint: TEAL,
    leadership: [
      { name: "صبا العجمي", role: "قائدة الإدارة", photo: "" },
      { name: "فواز الغامدي", role: "نائب الإدارة", photo: "" },
    ],
    committees: [
      { name: "دانه الصالح", role: "قائدة لجنة الشراكات", photo: "" },
      { name: "نوف العتيبي", role: "قائدة لجنة التعاونات", photo: "" },
    ],
    members: [
      {
        committee: "لجنة الشراكات",
        members: [
          { name: "بندر العتيبي", role: "", photo: "" },
          { name: "عبدالرحمن الريس", role: "", photo: "" },
          { name: "رهف القحطاني", role: "", photo: "" },
          { name: "أسما المرشد", role: "", photo: "" },
          { name: "صيته بن ثويني", role: "", photo: "" },
          { name: "يارا المبيريك", role: "", photo: "" },
          { name: "لارا الضويان", role: "", photo: "" },
          { name: "فيصل الشهري", role: "", photo: "" },
        ],
      },
      {
        committee: "لجنة التعاونات",
        members: [
          { name: "ساره البراك", role: "", photo: "" },
          { name: "جود بن الشيخ", role: "", photo: "" },
          { name: "ديمه الرويلي", role: "", photo: "" },
          { name: "دانه الشمالي", role: "", photo: "" },
          { name: "رنيم التويجري", role: "", photo: "" },
          { name: "لانا القحطاني", role: "", photo: "" },
          { name: "لمار السحيباني", role: "", photo: "" },
          { name: "ريتاج القحطاني", role: "", photo: "" },
        ],
      },
    ],
  },
  {
    name: "إدارة التشغيل والتطوير",
    tint: NAVY,
    leadership: [
      { name: "بندر الحرامله", role: "قائد الإدارة", photo: "" },
      { name: "تولين الصلوي", role: "نائبة الإدارة", photo: "" },
    ],
    committees: [
      { name: "تركي السهلي", role: "قائد لجنة الابتكار", photo: "" },
      { name: "الجازي القضيبي", role: "قائدة لجنة التنظيم", photo: "" },
    ],
    members: [
      {
        committee: "لجنة الابتكار والتطوير",
        members: [
          { name: "ريما المجيديع", role: "", photo: "" },
          { name: "وجد السهيمي", role: "", photo: "" },
          { name: "ساره القحطاني", role: "", photo: "" },
          { name: "الجوهره الداعج", role: "", photo: "" },
          { name: "دانه الهلال", role: "", photo: "" },
          { name: "هدى الدلبحي", role: "", photo: "" },
          { name: "مها السهيل", role: "", photo: "" },
          { name: "لينا التويجري", role: "", photo: "" },
          { name: "ريناد الجويزع", role: "", photo: "" },
          { name: "غلا الرشيد", role: "", photo: "" },
          { name: "ريناد القرني", role: "", photo: "" },
          { name: "غلا العمر", role: "", photo: "" },
          { name: "ريماس المهيدب", role: "", photo: "" },
          { name: "هناء الزهراني", role: "", photo: "" },
          { name: "غلا العبود", role: "", photo: "" },
        ],
      },
      {
        committee: "لجنة التنظيم",
        members: [
          { name: "غلا العبداللطيف", role: "", photo: "" },
          { name: "ولاء العتيبي", role: "", photo: "" },
          { name: "وسن ابوراس", role: "", photo: "" },
          { name: "جود شريباتي", role: "", photo: "" },
          { name: "ديم الماضي", role: "", photo: "" },
          { name: "ديما الحمود", role: "", photo: "" },
          { name: "ريماس القحطاني", role: "", photo: "" },
          { name: "فيصل العمر", role: "", photo: "" },
          { name: "لين السعد", role: "", photo: "" },
          { name: "رغد القحطاني", role: "", photo: "" },
        ],
      },
    ],
  },
];

/* =========================================================================
   التسجيل — شجرة الإدارات واللجان + بيانات النموذج
   ========================================================================= */

export type JoinCommittee = {
  name: string;
  /** وصف مختصر لمهام اللجنة يظهر قبل نموذج التسجيل */
  description: string;
};

export type JoinDepartment = {
  /** اسم الإدارة */
  name: string;
  /** درجة لون من هوية قامات */
  tint: string;
  /** اللجان التابعة للإدارة */
  committees: JoinCommittee[];
};

/** اسم إدارة الإعلام والمحتوى — رفع الأعمال إجباري لكل لجانها */
export const joinFileRequiredDepartment = "إدارة الإعلام والمحتوى";

/** اللجنة التقنية التابعة لقسم التقنية. */
export const joinTechnicalCommittee: JoinCommittee = {
  name: "اللجنة التقنية",
  description: `• تطوير وإدارة المواقع والمنصات الرقمية التابعة للمبادرة.
• تصميم وتحديث واجهات المواقع بما يتوافق مع هوية المبادرة واحتياجاتها.
• متابعة أداء المواقع والتأكد من كفاءتها وسهولة استخدامها على مختلف الأجهزة.
• معالجة الأخطاء والمشكلات التقنية وتحديث الأنظمة بشكل مستمر.
• تطوير حلول وأدوات تقنية تسهم في تسهيل أعمال المبادرة وتحسين تجربة المستخدم.
• تقديم الدعم التقني للمبادرة عند الحاجة.`,
};

/** شجرة الإدارات واللجان المتاحة للتسجيل */
export const joinDepartments: JoinDepartment[] = [
  {
    name: "إدارة الموارد البشرية",
    tint: TEAL,
    committees: [
      {
        name: "لجنة الاستقطاب",
        description: `• التنسيق مع اللجان الأخرى لمعرفة احتياجاتها من الأعضاء وسد الشواغر.
• إدارة رحلة المتقدم من التواصل الأول وحتى تحديد موعد المقابلة.
• إرسال إشعارات القبول أو الاعتذار عبر البريد الإلكتروني بصورة رسمية.
• توثيق بيانات المقبولين وإضافتهم إلى ملف الهيكلة وتجهيز حساباتهم في نظام الساعات.
• إنشاء وتحديث قاعدة بيانات للمتقدمين غير المقبولين للاستفادة منهم في الفرص المستقبلية.`,
      },
      {
        name: "لجنة متابعة الأداء",
        description: `• متابعة جودة أداء الأعضاء ومستوى التزامهم بالمهام.
• رصد تقدم الأعمال والتأكد من استمرار سيرها بالشكل المطلوب.
• توثيق الملاحظات ومتابعة ما يحتاج إلى تحسين أو معالجة.
• التنسيق مع اللجان لمعرفة التحديات التي تؤثر في أداء الأعضاء.
• دعم تطوير أداء الأعضاء وتحسين تجربتهم داخل المبادرة.`,
      },
    ],
  },
  {
    name: "إدارة التقنية",
    tint: TEAL,
    committees: [joinTechnicalCommittee],
  },
  {
    name: "إدارة الإعلام والمحتوى",
    tint: GOLD,
    committees: [
      {
        name: "لجنة كتابة المحتوى والتسويق",
        description: `• وضع أفكار الحملات الإعلانية ومناقشتها لاختيار الأسلوب الأنسب.
• التخطيط للترويج لفعاليات وبرامج المبادرة لضمان وصولها إلى أكبر عدد ممكن.
• إدارة النشر في حسابات المبادرة بصورة منظمة واحترافية.
• كتابة محتوى الحملات، بما يشمل النصوص والكابشن والرسائل الإعلامية.`,
      },
      {
        name: "لجنة التصاميم",
        description: `• إنشاء التصاميم المتعلقة بفعاليات وبرامج المبادرة ونشرها في حساباتها.
• تصميم الصور والمواد البصرية الخاصة بالمبادرة.
• إعداد المواد البصرية المستخدمة في الحملات التسويقية.
• إعداد القوالب التصميمية الموحدة لمنصات التواصل الاجتماعي والعروض التقديمية.`,
      },
      {
        name: "لجنة التصوير والمونتاج",
        description: `• مونتاج الفيديوهات الخاصة بفعاليات المبادرة والحملات التسويقية.
• تنفيذ التغطيات الإعلامية للفعاليات الحضورية الخاصة بالمبادرة.
• تصوير الحملات التسويقية المرتبطة بأنشطة المبادرة وإنتاج المواد المرئية المناسبة للنشر.`,
      },
    ],
  },
  {
    name: "إدارة العلاقات العامة",
    tint: NAVY,
    committees: [
      {
        name: "لجنة الشراكات",
        description: `• البحث عن جهات استراتيجية يمكن أن تدعم المبادرة، مثل الجهات والجمعيات والشركات الكبرى.
• استقطاب رعاة رسميين وبناء شراكات مستدامة تسهم في استمرارية المبادرة وتوسيع أثرها.
• البحث عن مقرات أو مساحات عمل يمكن أن تستضيف أنشطة المبادرة ضمن شراكات استراتيجية.`,
      },
      {
        name: "لجنة التعاونات",
        description: `• التواصل مع الشركات والمؤسسات للحصول على رعاية خاصة بالجلسات أو الفعاليات.
• حجز القاعات أو المواقع المناسبة والتنسيق مع الجهات المسؤولة عنها.
• استقطاب المتحدثين والتواصل معهم وترتيب مواعيدهم وتنسيق التفاصيل المتعلقة بمشاركتهم في الجلسات.`,
      },
    ],
  },
  {
    name: "إدارة التشغيل والتطوير",
    tint: TEAL,
    committees: [
      {
        name: "لجنة الابتكار والتطوير",
        description: `• تطوير المبادرة ورفع جودة أعمالها بشكل مستمر.
• ابتكار أفكار وبرامج نوعية تتوافق مع أهداف المبادرة.
• اقتراح حلول إبداعية للتحديات التشغيلية والتنظيمية.
• متابعة أحدث الأفكار والممارسات وتوظيفها بما يخدم المبادرة.
• دعم ثقافة الابتكار والتحسين المستمر داخل فريق العمل.
• ابتكار فعاليات وأنشطة داخل نطاق المبادرة لتعزيز التفاعل والمشاركة.`,
      },
      {
        name: "لجنة التنظيم",
        description: `• تنظيم سير المبادرة من بدايتها وحتى ختامها وفق الخطة المعتمدة.
• إعداد الجدول التنظيمي للمبادرة وترتيب مراحلها ومواعيدها.
• توزيع الأدوار التنظيمية على أعضاء الفريق ومتابعة تنفيذها.
• تنظيم حركة المشاركين والحضور وضمان وضوح الإجراءات أثناء المبادرة.
• متابعة سير فقرات المبادرة والتأكد من الالتزام بالجدول المحدد.
• معالجة الملاحظات التنظيمية أثناء التنفيذ بما يضمن سير المبادرة بسلاسة.`,
      },
    ],
  },
];

/** بيانات صفحة التسجيل */
export const joinInfo = {
  headline: "اختر مكانك بين صُنّاع الأثر",
  intro: "اختر اللجنة التي تناسبك من مربعات اللجان، وعبّئ بياناتك لننضم معاً.",
};

/* =========================================================================
   متميزو الشهر — صفحة /featured
   -------------------------------------------------------------------------
   كل شهر: غيّر featuredMonth وعدّل القوائم. هذا الملف هو المصدر الوحيد
   (البانر والصفحة والشهادة كلها تقرأ منه).

   gender: "f" أنثى · "m" ذكر  → يحدد ستيكر (مميّزة/مميّز) ونص الشهادة.
   الأشخاص لهم شهادة تُفتح بالضغط. اللجان المتميزة بطاقات فقط بلا شهادة.
   لإضافة صورة: ضعها في public/members/ واكتب المسار في photo.
   ========================================================================= */

export const featuredMonth = { monthName: "نوفمبر", year: "2026" };

export type Gender = "f" | "m";

/** تصنيف الشخص — يحدد القسم الذي يظهر فيه على الصفحة */
export type FeaturedGroup = "leader" | "deputy" | "committee" | "member";

export type FeaturedPerson = {
  /** معرّف فريد للرابط والشهادة */
  id: string;
  name: string;
  gender: Gender;
  group: FeaturedGroup;
  /** المنصب كما يظهر على البطاقة والشهادة */
  title: string;
  photo?: string;
};

/** اللجان المتميزة — بطاقات فقط، بلا شهادة */
export const featuredDepartments: { name: string }[] = [
  { name: "لجنة الابتكار و التطوير" },
  { name: "لجنة التصاميم" },
];

/** الأشخاص المميزون — لكلٍّ شهادة تُفتح بالضغط */
export const featuredPeople: FeaturedPerson[] = [
  // ===== قادة الإدارات =====
  {
    id: "rahaf-arifi",
    name: "رهف العريفي",
    gender: "f",
    group: "leader",
    title: "قائدة إدارة الموارد البشرية",
    photo: "",
  },

  // ===== نواب قادة الإدارات =====
  {
    id: "Joud-Alajimi",
    name: "جود العجيمي",
    gender: "f",
    group: "deputy",
    title: "نائبة إدارة الاعلام المحتوى",
    photo: "",
  },

  // ===== قادة اللجان =====
  {
    id: "turki-alsahil",
    name: "تركي السهلي",
    gender: "m",
    group: "leader",
    title: "قائد لجنة الابتكار و التطوير",
    photo: "",
  },
  {
    id: "ghala-alsubaie",
    name: "غلا السبيعي",
    gender: "f",
    group: "leader",
    title: "قائدة لجنة التصماميم",
    photo: "",
  },
  {
    id: "danah-alsaleh",
    name: "دانة الصالح",
    gender: "f",
    group: "leader",
    title: "قائدة لجنة الشراكات",
    photo: "",
  },
  {
    id: "nouf-alotaibi",
    name: "نوف العتيبي",
    gender: "f",
    group: "leader",
    title: "قائدة لجنة التعاونات",
    photo: "",
  },
  // ===== الأعضاء =====
  // لجنة الاستقطاب
  {
    id: "abdullah-almutairi",
    name: "عبدالله المطيري",
    gender: "m",
    group: "member",
    title: "عضو · لجنة الاستقطاب",
    photo: "",
  },
  {
    id: "sarah-abudhaib",
    name: "ساره ابوذيب",
    gender: "f",
    group: "member",
    title: "عضو · لجنة الاستقطاب",
    photo: "",
  },
  // لجنة متابعة الأداء
  {
    id: "jouri-alshehri",
    name: "جوري الشهري",
    gender: "f",
    group: "member",
    title: "عضو · لجنة متابعة الأداء",
    photo: "",
  },
  {
    id: "reetaj-alqahtani",
    name: "ريتاج القحطاني",
    gender: "f",
    group: "member",
    title: "عضو · لجنة متابعة الأداء",
    photo: "",
  },
  {
    id: "jouri-alanazi",
    name: "جوري العنزي",
    gender: "f",
    group: "member",
    title: "عضو · لجنة متابعة الأداء",
    photo: "",
  },
  // لجنة التعاونات

  // لجنة التصوير والمونتاج
  {
    id: "saud-alasaimi",
    name: "سعود العصيمي",
    gender: "m",
    group: "member",
    title: "عضو · لجنة التصوير و المونتاج",
    photo: "",
  },
  // لجنة التصاميم

  {
    id: "atheer-alotaibi",
    name: "اثير العتيبي",
    gender: "f",
    group: "member",
    title: "عضو · لجنة التصاميم",
    photo: "",
  },
  {
    id: "dana-alzuaibi",
    name: "دانه الزعيبي",
    gender: "f",
    group: "member",
    title: "عضو · لجنة التصاميم",
    photo: "",
  },

  // لجنة الابتكار والتطوير
  {
    id: "dana-alhilal",
    name: "دانه الهلال",
    gender: "f",
    group: "member",
    title: "عضو · لجنة الابتكار والتطوير",
    photo: "",
  },
  {
    id: "ghala-alrasheed",
    name: "غلا الرشيد ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة الابتكار والتطوير",
    photo: "",
  },
  {
    id: "Sarah-alqahtani",
    name: "ساره القحطاني ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة الابتكار والتطوير",
    photo: "",
  },
  // المحتوى و التسويق
  {
    id: "alaa-alasri",
    name: "الاء الصري ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة المحتوى و التسويق",
    photo: "",
  },
  {
    id: "faisal-altarifi",
    name: "فيصل الطريفي ",
    gender: "m",
    group: "member",
    title: "عضو · لجنة المحتوى و التسويق",
    photo: "",
  },
  // لجنة التنظيم
  {
    id: "joud-shuraibati",
    name: "جود شريباني  ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة التنظيم  ",
    photo: "",
  },
  {
    id: "Wasan-aburas",
    name: "وسن ابوراس  ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة التنظيم  ",
    photo: "",
  },
  // لجنة التقنية
  {
    id: "dania-aldosari",
    name: " دانية الدوسري  ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة التقنية  ",
    photo: "",
  },
  {
    id: "mryam-bamohaimoud",
    name: " مريم بامحيمود  ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة التقنية  ",
    photo: "",
  },
  {
    id: "fajr-aldahmash",
    name: " فجر الدهمش  ",
    gender: "f",
    group: "member",
    title: "عضو · لجنة التقنية  ",
    photo: "",
  },
];

/** يبحث عن شخص مميّز بمعرّفه */
export function findFeaturedPerson(id: string | null | undefined) {
  if (!id) return null;
  return featuredPeople.find((p) => p.id === id) ?? null;
}
