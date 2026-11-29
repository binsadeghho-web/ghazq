import {
  AlumniKpiMetricId,
  AlumniProfileSettingsConfig,
  IdentityFieldConfig,
  IdentityFieldTabId,
  User,
} from '../types';

export type UserDirectoryCategory = 'alumni' | 'officials' | 'customers';

export const ORGANIZATIONAL_STAFF_ROLES = new Set<string>([
  'admin',
  'super_admin',
  'general_observer',
  'alumni_manager',
  'admin_finance_officer',
  'education_deputy',
  'cultural_educational_officer',
  'research_deputy',
  'psychologist_counselor',
  'supervisor',
]);

export function userMatchesCategory(user: User, category: UserDirectoryCategory): boolean {
  if (category === 'officials') {
    return ORGANIZATIONAL_STAFF_ROLES.has(user.role);
  }
  if (category === 'customers') {
    return user.role === 'customer';
  }
  // 'alumni'
  return !ORGANIZATIONAL_STAFF_ROLES.has(user.role) && user.role !== 'customer';
}

export const IDENTITY_TABS: Array<{ id: IdentityFieldTabId; label: string; shortLabel: string }> = [
  { id: 'identity', label: '۱. اطلاعات هویتی و سکونتی', shortLabel: 'هویتی و سکونتی' },
  { id: 'academic', label: '۲. سوابق حوزوی و دانشگاهی', shortLabel: 'علمی و حوزوی' },
  { id: 'association', label: '۳. سوابق در مرکز', shortLabel: 'سوابق در مرکز' },
  { id: 'career', label: '۴. اطلاعات شغلی و قضایی', shortLabel: 'شغلی و قضایی' },
];

export const DEFAULT_IDENTITY_FIELDS_SCHEMA: IdentityFieldConfig[] = [
  // Core Locked Fields (Tab 1 - Identity)
  {
    key: 'fullName',
    label: 'نام و نام خانوادگی',
    tab: 'identity',
    type: 'text',
    enabled: true,
    isCoreLocked: true,
    editableByAlumni: false,
    required: true,
    placeholder: 'دکتر جواد موسوی',
    order: 1,
  },
  {
    key: 'nationalId',
    label: 'کد ملی',
    tab: 'identity',
    type: 'text',
    enabled: true,
    isCoreLocked: true,
    editableByAlumni: false,
    required: true,
    placeholder: '0012345678',
    order: 2,
  },
  {
    key: 'phone',
    label: 'شماره تلفن همراه',
    tab: 'identity',
    type: 'text',
    enabled: true,
    isCoreLocked: true,
    editableByAlumni: false,
    required: true,
    placeholder: '09121112233',
    order: 3,
  },
  {
    key: 'centerCode',
    label: 'کد مرکز',
    tab: 'identity',
    type: 'text',
    enabled: true,
    isCoreLocked: true,
    editableByAlumni: false,
    placeholder: 'MRK-1403-101',
    order: 4,
  },

  // Tab 1: Identity & Contact (Editable by Alumni when enabled)
  {
    key: 'siteTitle',
    label: 'عنوان نمایشی در پرتال',
    tab: 'identity',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'مثال: پژوهشگر ارشد فقه القضاء',
    order: 5,
  },
  {
    key: 'fatherName',
    label: 'نام پدر',
    tab: 'identity',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 6,
  },
  {
    key: 'idNumber',
    label: 'شماره شناسنامه',
    tab: 'identity',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 7,
  },
  {
    key: 'birthDate',
    label: 'تاریخ تولد',
    tab: 'identity',
    type: 'date',
    enabled: true,
    editableByAlumni: true,
    placeholder: '۱۳۶۵/۰۱/۰۱',
    order: 8,
  },
  {
    key: 'maritalStatus',
    label: 'وضعیت تأهل',
    tab: 'identity',
    type: 'select',
    enabled: true,
    editableByAlumni: true,
    options: ['متاهل', 'مجرد'],
    order: 9,
  },
  {
    key: 'childrenCount',
    label: 'تعداد فرزندان',
    tab: 'identity',
    type: 'number',
    enabled: true,
    editableByAlumni: true,
    order: 10,
  },
  {
    key: 'email',
    label: 'رایانامه (ایمیل)',
    tab: 'identity',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'name@example.ir',
    order: 11,
  },
  {
    key: 'residentialAddress',
    label: 'نشانی دقیق محل سکونت',
    tab: 'identity',
    type: 'textarea',
    enabled: true,
    editableByAlumni: true,
    order: 12,
  },

  // Tab 2: Academic & Seminary
  {
    key: 'academicDegree',
    label: 'مقطع علمی حوزوی/دانشگاهی',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'سطح ۴ حوزه و دکتری تخصصی',
    order: 13,
  },
  {
    key: 'seminaryLevel',
    label: 'سطح علمی حوزوی',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'سطح ۴ فقه القضاء، درس خارج...',
    order: 14,
  },
  {
    key: 'seminarySchool',
    label: 'مدرسه یا حوزه علمیه محل تحصیل',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'مدرسه فیضیه قم...',
    order: 15,
  },
  {
    key: 'universityDegree',
    label: 'مدرک تحصیلی دانشگاهی',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'دکتری تخصصی، کارشناسی ارشد...',
    order: 16,
  },
  {
    key: 'universityName',
    label: 'دانشگاه محل تحصیل',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'دانشگاه علوم قضایی...',
    order: 17,
  },
  {
    key: 'fieldOfStudy',
    label: 'رشته و گرایش تخصصی',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'فقه و حقوق جزا...',
    order: 18,
  },
  {
    key: 'graduationYear',
    label: 'سال دانش‌آموختگی',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: '۱۳۹۸',
    order: 19,
  },
  {
    key: 'supervisorProfessor',
    label: 'استاد راهنما',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 20,
  },
  {
    key: 'thesisTitle',
    label: 'عنوان پایان‌نامه / رساله',
    tab: 'academic',
    type: 'textarea',
    enabled: true,
    editableByAlumni: true,
    order: 21,
  },
  {
    key: 'academicHonors',
    label: 'افتخارات و تالیفات پژوهشی',
    tab: 'academic',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 22,
  },

  // Tab 3: Association History
  {
    key: 'associationMembershipDate',
    label: 'تاریخ عضویت در مرکز',
    tab: 'association',
    type: 'date',
    enabled: true,
    editableByAlumni: true,
    placeholder: '۱۳۹۸/۰۷/۰۱',
    order: 23,
  },
  {
    key: 'membershipStatus',
    label: 'وضعیت عضویت در مجموعه',
    tab: 'association',
    type: 'select',
    enabled: true,
    editableByAlumni: false,
    options: ['active', 'alumni_council', 'honorary'],
    order: 24,
  },
  {
    key: 'associationResponsibility',
    label: 'سمت یا کارگروه در مرکز',
    tab: 'association',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    placeholder: 'عضو هیئت اندیشه‌ورز، کارگروه نقد آراء...',
    order: 25,
  },
  {
    key: 'internalNotes',
    label: 'یادداشت‌ها و سوابق مشارکت در مرکز',
    tab: 'association',
    type: 'textarea',
    enabled: true,
    editableByAlumni: false,
    order: 26,
  },

  // Tab 4: Career & Judicial Info
  {
    key: 'employmentStatus',
    label: 'وضعیت اشتغال',
    tab: 'career',
    type: 'select',
    enabled: true,
    editableByAlumni: true,
    options: [
      'شاغل قضایی',
      'مستشار',
      'بازپرس',
      'دادیار',
      'عضو هیئت علمی',
      'قاضی بازنشسته',
    ],
    order: 27,
  },
  {
    key: 'currentJudicialPost',
    label: 'سمت رسمی فعلی',
    tab: 'career',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 28,
  },
  {
    key: 'judicialGrade',
    label: 'پایه قضایی',
    tab: 'career',
    type: 'number',
    enabled: true,
    editableByAlumni: true,
    order: 29,
  },
  {
    key: 'personnelId',
    label: 'شماره پرسنلی قضایی',
    tab: 'career',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 30,
  },
  {
    key: 'courtBranch',
    label: 'شعبه و مجتمع دادگاه',
    tab: 'career',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 31,
  },
  {
    key: 'province',
    label: 'استان محل خدمت',
    tab: 'career',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 32,
  },
  {
    key: 'organization',
    label: 'سازمان متبوع رسمی',
    tab: 'career',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 33,
  },
  {
    key: 'serviceYears',
    label: 'سابقه خدمت (سال)',
    tab: 'career',
    type: 'number',
    enabled: true,
    editableByAlumni: true,
    order: 34,
  },
  {
    key: 'judicialSpecialty',
    label: 'تخصص و گرایش دعاوی',
    tab: 'career',
    type: 'text',
    enabled: true,
    editableByAlumni: true,
    order: 35,
  },
];

export const BUILT_IN_FIELD_KEYS = new Set(DEFAULT_IDENTITY_FIELDS_SCHEMA.map(f => f.key));

export function resolveIdentityFieldsSchema(
  settings?: AlumniProfileSettingsConfig | IdentityFieldConfig[] | null
): IdentityFieldConfig[] {
  const savedList = Array.isArray(settings)
    ? settings
    : Array.isArray(settings?.fieldsSchema)
    ? settings.fieldsSchema
    : [];

  if (savedList.length === 0) {
    return DEFAULT_IDENTITY_FIELDS_SCHEMA.map(f => ({ ...f }));
  }

  const savedByKey = new Map(savedList.map(item => [item.key, item]));

  // Start with built-in fields merged with any saved overrides
  const mergedBuiltIns: IdentityFieldConfig[] = DEFAULT_IDENTITY_FIELDS_SCHEMA.map(def => {
    const override = savedByKey.get(def.key);
    if (!override) return { ...def };
    return {
      ...def,
      label: typeof override.label === 'string' && override.label.trim() ? override.label.trim() : def.label,
      tab: override.tab || def.tab,
      type: override.type || def.type,
      enabled: def.isCoreLocked ? true : override.enabled !== false,
      editableByAlumni: def.isCoreLocked ? false : override.editableByAlumni !== false,
      required: def.isCoreLocked ? def.required : Boolean(override.required),
      placeholder: override.placeholder ?? def.placeholder,
      options: Array.isArray(override.options) && override.options.length > 0 ? override.options : def.options,
      order: typeof override.order === 'number' ? override.order : def.order,
    };
  });

  // Append custom fields defined by the admin
  const customFields: IdentityFieldConfig[] = savedList
    .filter(item => !BUILT_IN_FIELD_KEYS.has(item.key) && item.key && item.label)
    .map((item, idx) => ({
      key: String(item.key).trim(),
      label: String(item.label).trim(),
      tab: item.tab || 'identity',
      type: item.type || 'text',
      enabled: item.enabled !== false,
      isCustom: true,
      isCoreLocked: false,
      editableByAlumni: item.editableByAlumni !== false,
      required: Boolean(item.required),
      placeholder: item.placeholder || '',
      options: Array.isArray(item.options) ? item.options : undefined,
      order: typeof item.order === 'number' ? item.order : 100 + idx,
    }));

  return [...mergedBuiltIns, ...customFields].sort((a, b) => a.order - b.order);
}

export function getUserFieldValue(user: Partial<User> | null | undefined, field: Pick<IdentityFieldConfig, 'key' | 'isCustom'>): any {
  if (!user) return undefined;
  if (field.isCustom || !BUILT_IN_FIELD_KEYS.has(field.key)) {
    return user.customFields?.[field.key];
  }
  return (user as any)[field.key];
}

export function setUserFieldValue(
  prev: Partial<User>,
  field: Pick<IdentityFieldConfig, 'key' | 'isCustom' | 'type'>,
  rawValue: any
): Partial<User> {
  const value = field.type === 'number' ? (rawValue === '' ? '' : Number(rawValue) || 0) : rawValue;
  if (field.isCustom || !BUILT_IN_FIELD_KEYS.has(field.key)) {
    return {
      ...prev,
      customFields: {
        ...(prev.customFields || {}),
        [field.key]: value,
      },
    };
  }
  return {
    ...prev,
    [field.key]: value,
  };
}

export const DEFAULT_ALUMNI_KPI_CARDS: AlumniKpiMetricId[] = [
  'alumni_count',
  'with_account',
  'without_account',
  'high_grade_judges',
];

export const KPI_METRIC_DEFINITIONS: Array<{
  id: AlumniKpiMetricId;
  label: string;
  unit: string;
  description: string;
  accent: 'emerald' | 'teal' | 'rose' | 'amber' | 'sky' | 'slate';
}> = [
  {
    id: 'alumni_count',
    label: 'کل دانش‌آموختگان',
    unit: 'نفر',
    description: 'تعداد اعضای دارای پرونده دانش‌آموختگی',
    accent: 'emerald',
  },
  {
    id: 'total_users',
    label: 'کل افراد سامانه',
    unit: 'نفر',
    description: 'مجموع دانش‌آموختگان، مسئولین و کاربران آزاد',
    accent: 'slate',
  },
  {
    id: 'officials_count',
    label: 'مسئولین و مدیران',
    unit: 'نفر',
    description: 'کاربران دارای نقش سازمانی و ستادی',
    accent: 'sky',
  },
  {
    id: 'customers_count',
    label: 'کاربران آزاد',
    unit: 'نفر',
    description: 'متقاضیان عمومی دوره‌ها و محصولات',
    accent: 'amber',
  },
  {
    id: 'with_account',
    label: 'دارای حساب فعال',
    unit: 'حساب',
    description: 'افراد با کاربری صادر و فعال‌شده',
    accent: 'teal',
  },
  {
    id: 'without_account',
    label: 'فاقد حساب کاربری',
    unit: 'مورد',
    description: 'نیازمند صدور نام کاربری و رمز',
    accent: 'rose',
  },
  {
    id: 'high_grade_judges',
    label: 'قضات پایه ۸ به بالا',
    unit: 'قاضی',
    description: 'اعضای با پایه قضایی ۸ تا ۱۱',
    accent: 'amber',
  },
  {
    id: 'avg_completion',
    label: 'میانگین تکمیل پرونده',
    unit: '٪',
    description: 'متوسط تکمیل فیلدهای فعال دانش‌آموختگان',
    accent: 'emerald',
  },
];

export function normalizeDigitsClient(input: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  return String(input || '')
    .replace(/[۰-۹]/g, d => String(persian.indexOf(d)))
    .replace(/[٠-٩]/g, d => String(arabic.indexOf(d)))
    .trim();
}

export function sanitizeSpreadsheetCell(value: unknown): string | number {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? value : '';
  const str = String(value);
  // Protect against CSV/Excel formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

const EXCEL_HEADER_SYNONYMS: Array<{ fieldKey: string; patterns: string[] }> = [
  { fieldKey: '__first_name__', patterns: ['نام کوچک', 'نام فرد'] },
  { fieldKey: '__last_name__', patterns: ['نام خانوادگی', 'فامیلی', 'نام خانوادگي', 'شهرت'] },
  { fieldKey: 'fullName', patterns: ['نام و نام خانوادگی', 'نام کامل', 'نام نام خانوادگی', 'نام متقاضی', 'نام'] },
  { fieldKey: 'nationalId', patterns: ['کد ملی', 'کدملی', 'شماره ملی', 'شناسه ملی', 'nationalid', 'national_id'] },
  { fieldKey: 'phone', patterns: ['شماره موبایل', 'شماره همراه', 'تلفن همراه', 'موبایل', 'تلفن', 'شماره تماس', 'همراه', 'phone', 'mobile'] },
  { fieldKey: 'centerCode', patterns: ['کد مرکز', 'کد اختصاصی', 'کد عضویت', 'کد دانش آموخته', 'کد دانش‌آموخته', 'centercode'] },
  { fieldKey: 'fatherName', patterns: ['نام پدر', 'پدر'] },
  { fieldKey: 'idNumber', patterns: ['شماره شناسنامه', 'شناسنامه'] },
  { fieldKey: 'birthDate', patterns: ['تاریخ تولد', 'تولد'] },
  { fieldKey: 'maritalStatus', patterns: ['وضعیت تاهل', 'وضعیت تأهل', 'تاهل', 'تأهل'] },
  { fieldKey: 'childrenCount', patterns: ['تعداد فرزند', 'تعداد فرزندان', 'فرزندان'] },
  { fieldKey: 'email', patterns: ['ایمیل', 'رایانامه', 'پست الکترونیک', 'email'] },
  { fieldKey: 'residentialAddress', patterns: ['آدرس', 'نشانی', 'محل سکونت'] },
  { fieldKey: 'academicDegree', patterns: ['مقطع علمی', 'مدرک علمی', 'تحصیلات'] },
  { fieldKey: 'seminaryLevel', patterns: ['سطح حوزوی', 'سطح حوزه', 'مقطع حوزوی'] },
  { fieldKey: 'seminarySchool', patterns: ['مدرسه علمیه', 'حوزه علمیه', 'نام مدرسه'] },
  { fieldKey: 'universityDegree', patterns: ['مدرک دانشگاهی', 'مقطع دانشگاهی'] },
  { fieldKey: 'universityName', patterns: ['نام دانشگاه', 'دانشگاه'] },
  { fieldKey: 'fieldOfStudy', patterns: ['رشته تحصیلی', 'رشته', 'گرایش'] },
  { fieldKey: 'graduationYear', patterns: ['سال فارغ التحصیلی', 'سال فارغ‌التحصیلی', 'سال دانش آموختگی', 'دوره'] },
  { fieldKey: 'thesisTitle', patterns: ['عنوان پایان نامه', 'عنوان پایان‌نامه', 'پایان نامه', 'رساله'] },
  { fieldKey: 'supervisorProfessor', patterns: ['استاد راهنما'] },
  { fieldKey: 'academicHonors', patterns: ['افتخارات', 'تالیفات'] },
  { fieldKey: 'associationMembershipDate', patterns: ['تاریخ عضویت'] },
  { fieldKey: 'associationResponsibility', patterns: ['مسئولیت در مرکز', 'کارگروه'] },
  { fieldKey: 'employmentStatus', patterns: ['وضعیت اشتغال', 'اشتغال'] },
  { fieldKey: 'currentJudicialPost', patterns: ['سمت قضایی', 'سمت فعلی', 'سمت', 'پست سازمانی', 'عنوان شغلی'] },
  { fieldKey: 'judicialGrade', patterns: ['پایه قضایی', 'پایه'] },
  { fieldKey: 'personnelId', patterns: ['شماره پرسنلی', 'کد پرسنلی'] },
  { fieldKey: 'courtBranch', patterns: ['شعبه دادگاه', 'شعبه', 'مجتمع قضایی', 'دادگاه'] },
  { fieldKey: 'province', patterns: ['استان', 'استان محل خدمت', 'شهر'] },
  { fieldKey: 'organization', patterns: ['سازمان', 'ارگان', 'نهاد'] },
  { fieldKey: 'serviceYears', patterns: ['سابقه خدمت', 'سابقه'] },
  { fieldKey: 'judicialSpecialty', patterns: ['تخصص قضایی', 'گرایش دعاوی'] },
  { fieldKey: 'siteTitle', patterns: ['عنوان در سایت', 'عنوان نمایشی'] },
  { fieldKey: 'role', patterns: ['نقش', 'سطح دسترسی', 'نوع کاربر'] },
  { fieldKey: 'roleTitle', patterns: ['عنوان نقش', 'توضیح سمت'] },
];

export function normalizeHeaderText(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ');
}

export function autoMatchExcelHeader(
  header: string,
  activeFields: IdentityFieldConfig[]
): string {
  const norm = normalizeHeaderText(header);
  if (!norm) return '';

  // 1. Exact or contained match against active field labels (including newly created custom fields!)
  for (const field of activeFields) {
    const fieldNorm = normalizeHeaderText(field.label);
    if (fieldNorm && (norm === fieldNorm || norm === normalizeHeaderText(field.key))) {
      return field.key;
    }
  }

  // 2. Check special first-name / last-name split columns and canonical synonyms
  const activeKeySet = new Set(activeFields.map(f => f.key));
  for (const entry of EXCEL_HEADER_SYNONYMS) {
    const isSpecial = entry.fieldKey === '__first_name__' || entry.fieldKey === '__last_name__' || entry.fieldKey === 'role' || entry.fieldKey === 'roleTitle';
    if (!isSpecial && !activeKeySet.has(entry.fieldKey)) continue;

    for (const pat of entry.patterns) {
      const pNorm = normalizeHeaderText(pat);
      if (norm === pNorm) {
        return entry.fieldKey;
      }
    }
  }

  // 3. Partial inclusion match only for strong unambiguous phrases (skip tiny 2-char hits to avoid false positives; leave ambiguous ones UNMAPPED as requested!)
  for (const entry of EXCEL_HEADER_SYNONYMS) {
    const isSpecial = entry.fieldKey === '__first_name__' || entry.fieldKey === '__last_name__' || entry.fieldKey === 'role' || entry.fieldKey === 'roleTitle';
    if (!isSpecial && !activeKeySet.has(entry.fieldKey)) continue;

    for (const pat of entry.patterns) {
      const pNorm = normalizeHeaderText(pat);
      if (pNorm.length >= 4 && norm.includes(pNorm)) {
        return entry.fieldKey;
      }
    }
  }

  // Unrecognized header stays strictly unmapped ('')
  return '';
}
