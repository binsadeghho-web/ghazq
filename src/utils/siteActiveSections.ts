import {
  AppSectionId,
  SiteActiveSectionEntry,
  SiteActiveSectionsConfig,
} from '../types';

export interface ControllableSiteSectionMeta {
  id: AppSectionId;
  title: string;
  shortTitle: string;
  description: string;
  category: 'خدمات اعضا' | 'آموزش و پژوهش' | 'رفاهی و مالی' | 'مدیریتی';
  impactSummary: string;
  defaultNote: string;
}

/**
 * Core sections that remain locked/protected so authorized managers can never lock
 * themselves out of login, dashboard, user management, admin center, or re-enabling sections.
 */
export const CORE_PROTECTED_SECTION_IDS: readonly AppSectionId[] = [
  'dashboard',
  'users',
  'admin',
  'site_sections',
] as const;

export const CONTROLLABLE_SITE_SECTIONS: ControllableSiteSectionMeta[] = [
  {
    id: 'rulings',
    title: 'تالار آراء و مباحثات قضایی',
    shortTitle: 'تالار آراء',
    description: 'مشاهده، نقد، ثبت و مباحثه آراء منتخب قضایی و ویترین‌های مرتبط در داشبورد',
    category: 'آموزش و پژوهش',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع، ویترین آراء و سرویس‌های /api/rulings',
    defaultNote: 'بخش تالار آراء موقتاً توسط مدیریت غیرفعال و فریز شده است؛ تمامی آراء و مباحثات با حفظ کامل سوابق در پایگاه داده نگهداری می‌شوند.',
  },
  {
    id: 'cartable',
    title: 'کارتابل خدمات اداری و استعلامات',
    shortTitle: 'کارتابل اداری',
    description: 'ثبت درخواست‌های اداری، گواهی‌نامه‌ها، استعلامات قضایی و پیگیری گردش کار',
    category: 'خدمات اعضا',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع، باکس وضعیت و سرویس‌های /api/cartable',
    defaultNote: 'کارتابل خدمات اداری موقتاً غیرفعال و فریز شده است؛ کلیه درخواست‌ها و سوابق مکاتبات بدون تغییر در دیتابیس محفوظ هستند.',
  },
  {
    id: 'courses',
    title: 'دوره‌های تخصصی و کارگاه‌های علمی',
    shortTitle: 'گالری دوره‌ها',
    description: 'معرفی، ثبت‌نام، اقساط، گواهینامه و محتوای دوره‌های آموزشی مرکز',
    category: 'آموزش و پژوهش',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع، ویترین دوره‌ها و سرویس‌های /api/courses',
    defaultNote: 'بخش دوره‌های تخصصی موقتاً فریز و غیرفعال شده است؛ اطلاعات ثبت‌نام‌ها و شهریه‌ها کاملاً محفوظ است.',
  },
  {
    id: 'products',
    title: 'کتاب و محصولات چند رسانه‌ای',
    shortTitle: 'کتاب و محصولات',
    description: 'فروشگاه کتب مرجع، فایل‌های صوتی و تصویری نشست‌های علمی و مدیریت سفارشات',
    category: 'آموزش و پژوهش',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع، ویترین کتاب/رسانه و سرویس‌های /api/products',
    defaultNote: 'فروشگاه کتاب و محصولات چند رسانه‌ای موقتاً غیرفعال شده است؛ آرشیو سفارشات و اقلام در پایگاه داده محفوظ است.',
  },
  {
    id: 'counseling',
    title: 'خدمات روانشناختی و مشاوره',
    shortTitle: 'مشاوره روانشناختی',
    description: 'نوبت‌دهی کلینیک مشاوره، آزمون‌های روان‌شناختی، تعرفه‌ها و کارگاه‌های کلینیک',
    category: 'خدمات اعضا',
    impactSummary: 'گزینه مشاوره روانشناختی در ناوبری افقی، منو و خدمات، فهرست خدمات و سرویس‌های /api/counseling',
    defaultNote: 'بخش خدمات روانشناختی و مشاوره موقتاً فریز شده است؛ پرونده‌ها، آزمون‌ها و نوبت‌ها بدون حذف محفوظ هستند.',
  },
  {
    id: 'specialized_counseling',
    title: 'مشاوره تخصصی شغلی و تحصیلی',
    shortTitle: 'مشاوره تخصصی',
    description: 'هدایت شغلی و تحصیلی، مصاحبه‌های علمی و مشاوره اختصاصی با قضات پیشکسوت',
    category: 'خدمات اعضا',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع، ویترین مشاوره تخصصی و درخواست‌های تخصصی',
    defaultNote: 'بخش مشاوره تخصصی شغلی و تحصیلی موقتاً فریز و غیرفعال شده است؛ اطلاعات متقاضیان و تنظیمات محفوظ می‌مانند.',
  },
  {
    id: 'research',
    title: 'راهبری پژوهش و مقاله',
    shortTitle: 'خدمات پژوهشی',
    description: 'ثبت طرح پایان‌نامه و مقاله، اساتید راهنما، مراحل داوری و اسکان مطالعاتی',
    category: 'آموزش و پژوهش',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع، ویترین پژوهش و سرویس‌های /api/research',
    defaultNote: 'بخش خدمات پژوهشی موقتاً غیرفعال شده است؛ طرح‌های ثبت‌شده و پیام‌های راهنمایی بدون حذف نگهداری می‌شوند.',
  },
  {
    id: 'welfare',
    title: 'تسهیلات، صندوق رفاهی و اقامتگاه‌ها',
    shortTitle: 'رفاهیات',
    description: 'وام قرض‌الحسنه، رزرو اقامتگاه زیارتی، تعاونی مصرف، صندوق و خرید اقساطی',
    category: 'رفاهی و مالی',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع، ویترین رفاهیات و سرویس‌های /api/welfare',
    defaultNote: 'بخش تسهیلات و رفاهیات موقتاً فریز شده است؛ سوابق وام‌ها، عضویت صندوق و سفارشات در پایگاه داده محفوظ است.',
  },
  {
    id: 'synergy',
    title: 'دیوار هم‌افزایی و تبادل تجارب',
    shortTitle: 'هم‌افزایی',
    description: 'تالار تبادل تجارب شغلی و قضایی اعضا و دیوار همدلی همکاران',
    category: 'خدمات اعضا',
    impactSummary: 'ناوبری افقی، منو و خدمات، فهرست خدمات، دسترسی سریع و سرویس‌های /api/synergy',
    defaultNote: 'دیوار هم‌افزایی موقتاً غیرفعال و فریز شده است؛ تمامی موضوعات و پاسخ‌های ثبت‌شده محفوظ هستند.',
  },
  {
    id: 'finance',
    title: 'امور مالی، حسابداری و درآمدها',
    shortTitle: 'امور مالی',
    description: 'مدیریت فیش‌های واریزی، تراز درآمدهای بخش‌ها و کنترل تراکنش‌های مالی',
    category: 'رفاهی و مالی',
    impactSummary: 'ناوبری افقی، منو و خدمات، دسترسی سریع و گزارش‌های مالی مدیریت',
    defaultNote: 'بخش امور مالی و حسابداری موقتاً فریز شده است؛ تمامی اسناد مالی بدون تغییر در دیتابیس محفوظ می‌مانند.',
  },
  {
    id: 'alumni',
    title: 'پرونده‌های جامع کاربران و دانش‌آموختگان',
    shortTitle: 'دانش‌آموختگان',
    description: 'دایرکتوری ۴ سربرگه دانش‌آموختگان، ورود و خروجی اکسل و سوابق تخصصی',
    category: 'مدیریتی',
    impactSummary: 'ناوبری افقی، منو و خدمات، دسترسی سریع و کارپوشه دایرکتوری دانش‌آموختگان',
    defaultNote: 'بخش دایرکتوری دانش‌آموختگان موقتاً غیرفعال و فریز شده است؛ پرونده‌ها و اطلاعات هویتی اعضا کاملاً محفوظ هستند.',
  },
];

export const CONTROLLABLE_SECTION_ID_SET = new Set<AppSectionId>(
  CONTROLLABLE_SITE_SECTIONS.map(s => s.id)
);

export const CORE_PROTECTED_SECTION_META: Array<{ id: AppSectionId; title: string; reason: string }> = [
  { id: 'dashboard', title: 'داشبورد اصلی سامانه', reason: 'هسته ورود و ناوبری اولیه کاربران' },
  { id: 'users', title: 'مدیریت کاربران و نقش‌ها', reason: 'کنترل دسترسی، حساب‌ها و نشست‌ها' },
  { id: 'admin', title: 'مرکز مدیریت و تنظیمات کلان', reason: 'تنظیمات امنیتی، پیکربندی تم و پایش' },
  { id: 'site_sections', title: 'تنظیمات بخش‌های فعال سایت', reason: 'کنترل فعال‌سازی مجدد بخش‌های فریز‌شده' },
];

export function createDefaultSiteActiveSectionsConfig(): SiteActiveSectionsConfig {
  const sections: Partial<Record<AppSectionId, SiteActiveSectionEntry>> = {};
  for (const meta of CONTROLLABLE_SITE_SECTIONS) {
    sections[meta.id] = { enabled: true };
  }
  return {
    sections,
    version: 1,
    lastModifiedBy: 'سیستم',
  };
}

export const DEFAULT_SITE_ACTIVE_SECTIONS_CONFIG: SiteActiveSectionsConfig =
  createDefaultSiteActiveSectionsConfig();

export function normalizeSiteActiveSectionsConfig(
  raw?: Partial<SiteActiveSectionsConfig> | null
): SiteActiveSectionsConfig {
  const base = createDefaultSiteActiveSectionsConfig();
  const rawSections = raw?.sections && typeof raw.sections === 'object' ? raw.sections : {};

  for (const meta of CONTROLLABLE_SITE_SECTIONS) {
    const incoming = (rawSections as Record<string, any>)[meta.id];
    if (incoming && typeof incoming === 'object') {
      base.sections[meta.id] = {
        enabled: incoming.enabled !== false,
        reason: typeof incoming.reason === 'string' && incoming.reason.trim() ? incoming.reason.trim() : undefined,
        updatedAt: typeof incoming.updatedAt === 'string' ? incoming.updatedAt : undefined,
        updatedBy: typeof incoming.updatedBy === 'string' ? incoming.updatedBy : undefined,
      };
    }
  }

  // Ensure protected core sections can never appear frozen even if stale DB JSON exists
  for (const protectedId of CORE_PROTECTED_SECTION_IDS) {
    delete (base.sections as Record<string, any>)[protectedId];
  }

  return {
    sections: base.sections,
    version: typeof raw?.version === 'number' && !isNaN(raw.version) ? Number(raw.version) : 1,
    lastModifiedBy: typeof raw?.lastModifiedBy === 'string' ? raw.lastModifiedBy : base.lastModifiedBy,
    lastModifiedAt: typeof raw?.lastModifiedAt === 'string' ? raw.lastModifiedAt : undefined,
  };
}

const UI_KEY_TO_SECTION_MAP: Record<string, AppSectionId> = {
  // AppSectionId & Theme 1 NavTabId
  dashboard: 'dashboard',
  cartable: 'cartable',
  courses: 'courses',
  products: 'products',
  counseling: 'counseling',
  specialized_counseling: 'specialized_counseling',
  research: 'research',
  rulings: 'rulings',
  welfare: 'welfare',
  synergy: 'synergy',
  alumni: 'alumni',
  users: 'users',
  finance: 'finance',
  admin: 'admin',
  site_sections: 'site_sections',

  // Theme 2 & 3 Crextio Navigation / Bento / Dock IDs
  Dashboard: 'dashboard',
  People: 'cartable',
  Cartable: 'cartable',
  Courses: 'courses',
  Products: 'products',
  Counseling: 'counseling',
  CounselingGeneral: 'counseling',
  SpecializedCounseling: 'specialized_counseling',
  Research: 'research',
  Rulings: 'rulings',
  Welfare: 'welfare',
  Synergy: 'synergy',
  Alumni: 'alumni',
  Users: 'users',
  Finance: 'finance',
  Admin: 'admin',
  SiteSections: 'site_sections',
  Setting: 'admin',

  // Theme 2 Dashboard Showcase Sections
  rulings_showcase: 'rulings',
  research_promo: 'research',
  course_showcase: 'courses',
  counseling_promo: 'specialized_counseling',
  counseling_general_showcase: 'counseling',
  welfare_showcase: 'welfare',
  multimedia_showcase: 'products',
  books_showcase: 'products',

  // Theme 3 / Mobile Simple Showcase IDs
  counseling_specialized: 'specialized_counseling',

  // Theme 3 / Mobile Detailed Showcase IDs
  counseling_workshops: 'counseling',
  counseling_announcements: 'counseling',
  counseling_booking: 'counseling',
  counseling_career: 'specialized_counseling',
  courses_active: 'courses',
  rulings_featured: 'rulings',
  research_guidance: 'research',
  products_featured: 'products',
  cartable_requests: 'cartable',
  synergy_wall: 'synergy',
  welfare_emergency: 'welfare',
  welfare_fund: 'welfare',
  welfare_accommodation: 'welfare',
  welfare_consumables: 'welfare',
  welfare_installments: 'welfare',
  welfare_recreation: 'welfare',
};

export function resolveUiKeyToSectionId(key?: string | null): AppSectionId | null {
  if (!key) return null;
  if (UI_KEY_TO_SECTION_MAP[key]) {
    return UI_KEY_TO_SECTION_MAP[key];
  }
  const lower = key.trim().toLowerCase();
  return UI_KEY_TO_SECTION_MAP[lower] || null;
}

export function isCoreProtectedSection(sectionId?: AppSectionId | string | null): boolean {
  if (!sectionId) return false;
  return CORE_PROTECTED_SECTION_IDS.includes(sectionId as AppSectionId);
}

/**
 * Checks whether a given sectionId or UI key (nav ID, showcase ID, dock ID, etc.) is active.
 * Note: For top-nav `'Counseling'` dropdown container, returns true if EITHER `'counseling'` OR `'specialized_counseling'` is enabled.
 */
export function isSiteSectionEnabled(
  sectionIdOrUiKey?: string | null,
  config?: SiteActiveSectionsConfig | null
): boolean {
  if (!sectionIdOrUiKey || !config || !config.sections) return true;

  if (sectionIdOrUiKey === 'Counseling') {
    const generalOk = config.sections.counseling?.enabled !== false;
    const specOk = config.sections.specialized_counseling?.enabled !== false;
    return generalOk || specOk;
  }

  const sectionId = resolveUiKeyToSectionId(sectionIdOrUiKey);
  if (!sectionId || isCoreProtectedSection(sectionId)) return true;

  const entry = config.sections[sectionId];
  return entry ? entry.enabled !== false : true;
}

export function getSiteSectionFreezeInfo(
  sectionIdOrUiKey?: string | null,
  config?: SiteActiveSectionsConfig | null
): {
  isFrozen: boolean;
  sectionId: AppSectionId | null;
  title: string;
  reason: string;
  updatedAt?: string;
  updatedBy?: string;
} {
  const sectionId = resolveUiKeyToSectionId(sectionIdOrUiKey);
  if (!sectionId || isCoreProtectedSection(sectionId)) {
    return { isFrozen: false, sectionId, title: '', reason: '' };
  }
  const meta = CONTROLLABLE_SITE_SECTIONS.find(s => s.id === sectionId);
  const entry = config?.sections?.[sectionId];
  const isFrozen = entry ? entry.enabled === false : false;
  return {
    isFrozen,
    sectionId,
    title: meta?.title || sectionId,
    reason: entry?.reason || meta?.defaultNote || 'این بخش موقتاً توسط مدیریت سامانه غیرفعال و فریز شده است.',
    updatedAt: entry?.updatedAt,
    updatedBy: entry?.updatedBy,
  };
}
