import { z } from "zod";

const text = z.string().trim();
const optionalText = text.transform(value => value || undefined).optional();
export const countError = "أدخلي عددًا صحيحًا من صفر فأكثر.";

// Accept digits from Arabic and Persian keyboards without changing free text.
export function latinDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
}

function requiredCount(message: string) {
  return text.min(1, message)
    .transform(latinDigits)
    .refine(value => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)), countError)
    .transform(Number);
}

export const requiredBasics = {
  brideName: text.min(1, "أدخلي اسم العروس."),
  phoneNumber: text.min(1, "أدخلي رقم الهاتف.")
    .transform(value => latinDigits(value).replace(/[\s()\u200e\u200f-]/g, ""))
    .pipe(z.string().regex(/^\+?\d{7,15}$/, "أدخلي رقم هاتف صحيحًا.")),
  weddingDate: text.min(1, "اختاري تاريخ الحفل.").pipe(z.iso.date({ error: "أدخلي تاريخًا صحيحًا." })),
  guestCount: requiredCount("أدخلي عدد المعازيم."),
  childrenCount: requiredCount("أدخلي عدد الأطفال."),
};

export const questions = {
  hasArtist: "هل يوجد فنان في الحفل؟",
  preventPhotography: "هل ترغبين في منع التصوير؟",
  useMensMajlis: "هل ترغبين في استخدام مجلس الرجال؟",
  hasDinnerSupervisor: "هل لديكِ مشرفة عشاء؟",
  useBridalSuite: "هل ترغبين في استعمال سويت العرسان؟",
  wantsHospitality: "هل ترغبين في خدمة الضيافة؟",
  wantsCustomDecor: "هل ترغبين في إضافة ديكور معين؟",
  isPrivate: "هل حجزكِ مع المزيّنة برايفت؟",
} as const;
export type Question = keyof typeof questions;

export const choices = {
  dressType: { custom: "تفصيل", rental: "إيجار" },
  chocolateService: { entrance: "في المدخل", distribution: "توزيع" },
} as const;
export type OptionalChoice = keyof typeof choices;

const formSchema = z.object({
  ...requiredBasics,
  bandName: text,
  hasArtist: z.boolean(),
  artistName: optionalText,
  photographyCompany: optionalText,
  promo: optionalText,
  preventPhotography: z.boolean(),
  useMensMajlis: z.boolean(),
  mensMajlisDetails: optionalText,
  hasDinnerSupervisor: z.boolean(),
  dinnerSupervisorName: optionalText,
  dinnerCompany: optionalText,
  useBridalSuite: z.boolean(),
  wantsHospitality: z.boolean(),
  hospitalityDetails: optionalText,
  wantsCustomDecor: z.boolean(),
  decorDetails: optionalText,
  juiceCompany: optionalText,
  sweets: optionalText,
  cake: optionalText,
  chocolateDetails: optionalText,
  chocolateService: z.enum(["", "entrance", "distribution"]).transform(value => value || undefined),
  stylistName: optionalText,
  isPrivate: z.boolean(),
  dressCompany: optionalText,
  dressType: z.enum(["", "custom", "rental"]).transform(value => value || undefined),
  bouquetCompany: optionalText,
  brideNotes: text,
  generalNotes: text,
});

type Input = z.input<typeof formSchema>;
export type Draft = {
  [K in keyof Input]-?: K extends Question ? boolean | null : Exclude<Input[K], undefined>;
};
export type FieldName = keyof Draft;
export type TextName = Exclude<FieldName, Question | OptionalChoice>;

export const followUps = {
  hasArtist: "artistName",
  useMensMajlis: "mensMajlisDetails",
  hasDinnerSupervisor: "dinnerSupervisorName",
  wantsHospitality: "hospitalityDetails",
  wantsCustomDecor: "decorDetails",
} as const satisfies Partial<Record<Question, TextName>>;

export function followUp(name: FieldName) {
  if (name in followUps) return followUps[name as keyof typeof followUps];
}

// Parse a fresh object. Hidden drafts remain in the form, never in a review or request.
export const detailsSchema = formSchema.transform(data => {
  for (const key of Object.keys(followUps) as (keyof typeof followUps)[]) {
    if (!data[key]) delete data[followUps[key]];
  }
  return data;
});
export type Details = z.output<typeof detailsSchema>;

export const emptyDraft: Draft = {
  bandName: "", hasArtist: null, artistName: "",
  brideName: "", phoneNumber: "", weddingDate: "", guestCount: "",
  photographyCompany: "", promo: "", preventPhotography: null,
  useMensMajlis: null, mensMajlisDetails: "", hasDinnerSupervisor: null,
  dinnerSupervisorName: "", dinnerCompany: "", useBridalSuite: null,
  childrenCount: "",
  wantsHospitality: null, hospitalityDetails: "", wantsCustomDecor: null, decorDetails: "",
  juiceCompany: "", sweets: "", cake: "", chocolateDetails: "", chocolateService: "",
  stylistName: "", isPrivate: null, dressCompany: "", dressType: "", bouquetCompany: "",
  brideNotes: "", generalNotes: "",
};

export function validateField(name: FieldName, value: Draft[FieldName]) {
  const result = formSchema.shape[name].safeParse(value);
  if (result.success) return true;
  if (name in questions) return "اختاري نعم أو لا للمتابعة.";
  return result.error.issues[0].message;
}

export const labels: Record<FieldName, string> = {
  bandName: "اسم الفرقة",
  hasArtist: "مشاركة فنان",
  artistName: "اسم الفنان",
  brideName: "اسم العروس",
  phoneNumber: "رقم الهاتف",
  weddingDate: "تاريخ الحفل",
  guestCount: "عدد المعازيم",
  photographyCompany: "اسم شركة التصوير",
  promo: "البرومو",
  preventPhotography: "منع التصوير",
  useMensMajlis: "استخدام مجلس الرجال",
  mensMajlisDetails: "ترتيبات مجلس الرجال",
  hasDinnerSupervisor: "لديكِ مشرفة عشاء",
  dinnerSupervisorName: "اسم مشرفة العشاء",
  dinnerCompany: "اسم شركة العشاء",
  useBridalSuite: "استعمال سويت العرسان",
  childrenCount: "عدد الأطفال",
  wantsHospitality: "خدمة الضيافة",
  hospitalityDetails: "تفاصيل الضيافة",
  wantsCustomDecor: "إضافة ديكور معين",
  decorDetails: "تفاصيل الديكور المطلوب",
  juiceCompany: "اسم شركة العصير",
  sweets: "الحلويات",
  cake: "الكيك",
  chocolateDetails: "الشكلاطة",
  chocolateService: "طريقة تقديم الشكلاطة",
  stylistName: "اسم المزيّنة",
  isPrivate: "حجز برايفت مع المزيّنة",
  dressCompany: "اسم شركة الفيلو",
  dressType: "نوع الفيلو",
  bouquetCompany: "اسم الشركة الموفرة لباقة الورد",
  brideNotes: "ملاحظات العروس",
  generalNotes: "ملاحظات عامة",
};

export const placeholders: Record<TextName, string> = {
  bandName: "أدخلي اسم الفرقة",
  artistName: "أدخلي اسم الفنان",
  brideName: "أدخلي اسمكِ",
  phoneNumber: "أدخلي رقم هاتفكِ",
  weddingDate: "",
  guestCount: "مثال 150",
  photographyCompany: "أدخلي اسم شركة التصوير",
  promo: "أدخلي تفاصيل البرومو",
  mensMajlisDetails: "اكتبي أي ترتيبات خاصة بمجلس الرجال",
  dinnerSupervisorName: "أدخلي اسم مشرفة العشاء",
  dinnerCompany: "أدخلي اسم شركة العشاء",
  childrenCount: "0 إن لم يوجد أطفال",
  hospitalityDetails: "أخبرينا عن نوع الضيافة والترتيبات التي تفضلينها",
  decorDetails: "صفي الديكور والألوان والتفاصيل التي ترغبين فيها",
  juiceCompany: "أدخلي اسم شركة العصير",
  sweets: "أدخلي تفاصيل الحلويات",
  cake: "أدخلي تفاصيل الكيك",
  chocolateDetails: "أدخلي تفاصيل الشكلاطة",
  stylistName: "أدخلي اسم المزيّنة",
  dressCompany: "أدخلي اسم الشركة أو المحل",
  bouquetCompany: "أدخلي اسم الشركة أو المحل",
  brideNotes: "اكتبي أي تفاصيل أو طلبات خاصة تهمّكِ في يوم الحفل",
  generalNotes: "هل توجد أي ملاحظات أخرى ترغبين في إضافتها؟",
};

export const multiline = new Set<FieldName>([
  "mensMajlisDetails", "hospitalityDetails", "decorDetails", "brideNotes", "generalNotes",
]);

// Input order, section titles and the review all come from this list.
// A yes/no follow-up is inserted immediately after its parent.
type Group = { title?: string; fields: readonly FieldName[] };
type InputStep = {
  id: number;
  title: string;
  short: string;
  summary: string;
  guidance: string;
  groups: readonly Group[];
};

export const sections = [
  {
    id: 0, title: "لنبدأ بتفاصيل حفل زفافكِ", short: "الأساسية", summary: "البيانات الأساسية",
    guidance: "الحقول المميّزة بنجمة (*) إلزامية.",
    groups: [
      { fields: ["brideName", "phoneNumber", "weddingDate", "guestCount", "childrenCount"] },
    ],
  },
  {
    id: 1, title: "ترتيبات القاعة", short: "القاعة", summary: "تجهيزات القاعة والخصوصية",
    guidance: "حددي الترتيبات التي تناسب احتياجاتكِ خلال الحفل.",
    groups: [
      { fields: ["useMensMajlis", "useBridalSuite", "preventPhotography"] },
    ],
  },
  {
    id: 2, title: "العشاء والضيافة", short: "الضيافة", summary: "العشاء والضيافة",
    guidance: "أخبرينا عن ترتيبات العشاء والضيافة الخاصة بحفلكِ.",
    groups: [
      { title: "العشاء", fields: ["dinnerCompany", "hasDinnerSupervisor"] },
      { title: "الضيافة والمشروبات", fields: ["wantsHospitality", "juiceCompany"] },
      { title: "الحلويات والكيك", fields: ["sweets", "cake", "chocolateDetails", "chocolateService"] },
    ],
  },
  {
    id: 3, title: "التصوير وفقرات الحفل", short: "فقرات الحفل", summary: "التصوير والبرنامج الفني",
    guidance: "شارِكينا تفاصيل التصوير والفقرات الفنية للحفل.",
    groups: [
      { title: "التصوير", fields: ["photographyCompany", "promo"] },
      { title: "الفرقة والفنان", fields: ["bandName", "hasArtist"] },
    ],
  },
  {
    id: 4, title: "تفاصيل إطلالتكِ", short: "العروس", summary: "تجهيزات العروس",
    guidance: "أخبرينا عن التجهيزات الخاصة بإطلالتكِ في يوم الزفاف.",
    groups: [
      { fields: ["stylistName", "isPrivate"] },
      { title: "فستان الزفاف (الفيلو)", fields: ["dressCompany", "dressType"] },
      { fields: ["bouquetCompany"] },
    ],
  },
  {
    id: 5, title: "لمساتكِ الأخيرة", short: "اللمسات", summary: "الديكور والملاحظات",
    guidance: "أضيفي التفاصيل التي تجعل يومكِ أكثر تميزًا.",
    groups: [
      { fields: ["wantsCustomDecor"] },
      { fields: ["brideNotes", "generalNotes"] },
    ],
  },
] as const satisfies readonly InputStep[];

export const reviewStep = 6;
export const steps = [
  ...sections,
  { id: reviewStep, title: "مراجعة تفاصيل الحفل", short: "المراجعة",
    guidance: "راجعي جميع التفاصيل قبل إرسالها إلى فريق القاعة." },
] as const;

export type Step = (typeof steps)[number]["id"];
export type Section = (typeof sections)[number]["id"];
export const displayLocale = "ar-EG-u-nu-latn";
export const numberFormat = new Intl.NumberFormat(displayLocale);
export const dateFormat = new Intl.DateTimeFormat(displayLocale, {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

export function stepCounter(current: Step) {
  return "الخطوة " + numberFormat.format(current + 1) + " من " + numberFormat.format(steps.length);
}

export function groupsFor(step: Section): readonly Group[] {
  return sections[step].groups;
}

export function fieldsFor(step: Section) {
  return groupsFor(step).flatMap(group => group.fields);
}
