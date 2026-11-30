import { ResearchMentorship } from '../../../types';

export interface ResearchStatusMeta {
  key: string;
  label: string;
  stageLabel: string;
  shortDescription: string;
  stepIndex: number;
  dotColorClass: string;
  textColorClass: string;
  surfaceClass: string;
  isLockedForUser: boolean;
}

export function getResearchStatusMeta(rawStatus?: string): ResearchStatusMeta {
  switch (rawStatus) {
    case 'in_review':
    case 'under_review':
      return {
        key: 'in_review',
        label: 'در حال بررسی کارشناسی',
        stageLabel: 'مرحله ۲ از ۴ · بررسی علمی شورا',
        shortDescription:
          'پرونده شما در کارگروه تخصصی معاونت پژوهش در دست ارزیابی و تطبیق موضوعی است. نتیجه و راهبر معین از همین صفحه اعلام خواهد شد.',
        stepIndex: 2,
        dotColorClass: 'bg-sky-600',
        textColorClass: 'text-sky-900 dark:text-sky-200',
        surfaceClass: 'bg-sky-100/85 dark:bg-sky-950/60 border-sky-300 dark:border-sky-800/70',
        isLockedForUser: true,
      };
    case 'approved':
    case 'active':
      return {
        key: 'approved',
        label: 'تایید نهایی درخواست',
        stageLabel: 'مرحله ۳ از ۴ · تایید و انتصاب راهبر',
        shortDescription:
          'درخواست شما به تصویب رسیده و استاد راهنما/دبیر اجرایی برای پیگیری مراحل بعدی و نقشه راه مشخص شده است.',
        stepIndex: 3,
        dotColorClass: 'bg-emerald-600',
        textColorClass: 'text-emerald-950 dark:text-emerald-200',
        surfaceClass: 'bg-emerald-100/85 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800/70',
        isLockedForUser: true,
      };
    case 'rejected':
    case 'suspended':
      return {
        key: 'rejected',
        label: 'رد / نیازمند بازنگری',
        stageLabel: 'توقف در مرحله کارشناسی',
        shortDescription:
          'این درخواست در ارزیابی شورا تایید نشده است. لطفاً یادداشت مسئول پژوهش یا گفت‌وگوی پرونده را بررسی فرمایید.',
        stepIndex: 2,
        dotColorClass: 'bg-rose-600',
        textColorClass: 'text-rose-950 dark:text-rose-200',
        surfaceClass: 'bg-rose-100/85 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800/70',
        isLockedForUser: true,
      };
    case 'completed':
      return {
        key: 'completed',
        label: 'تکمیل‌شده',
        stageLabel: 'مرحله ۴ از ۴ · خاتمه موفق',
        shortDescription:
          'تمامی مراحل علمی و اجرایی این پرونده با موفقیت به پایان رسیده و در سوابق پژوهشی شما ثبت شده است.',
        stepIndex: 4,
        dotColorClass: 'bg-indigo-600',
        textColorClass: 'text-indigo-950 dark:text-indigo-200',
        surfaceClass: 'bg-indigo-100/85 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800/70',
        isLockedForUser: true,
      };
    case 'pending':
    default:
      return {
        key: 'pending',
        label: 'در انتظار بررسی',
        stageLabel: 'مرحله ۱ از ۴ · صف بررسی اولیه',
        shortDescription:
          'درخواست شما با موفقیت ثبت شده و هم‌اکنون «در انتظار بررسی» توسط کارشناسان پژوهش است. تا پیش از ورود به مرحله کارشناسی می‌توانید آن را ویرایش یا حذف کنید.',
        stepIndex: 1,
        dotColorClass: 'bg-amber-600',
        textColorClass: 'text-amber-950 dark:text-amber-200',
        surfaceClass: 'bg-amber-100/90 dark:bg-amber-950/60 border-amber-400 dark:border-amber-700/80',
        isLockedForUser: false,
      };
  }
}

export function getResearchCategoryLabel(cat?: ResearchMentorship['researchCategory']): string {
  if (cat === 'session_proposal') return 'پیشنهاد نشست علمی';
  if (cat === 'article') return 'همکاری و انتشار مقاله';
  return 'راهبری پایان‌نامه';
}

export function getServiceScopeLabel(scope?: ResearchMentorship['serviceScope']): string {
  if (scope === 'session_proposal') return 'پیشنهاد موضوع و برگزاری نشست';
  return scope === 'partial_mentorship'
    ? 'مشورت و همکاری موردی (بخشی از اثر / انتشار)'
    : 'پک کامل راهبری';
}

export function getDeliveryModeLabel(mode?: ResearchMentorship['deliveryMode']): string {
  if (mode === 'hybrid') return 'ترکیبی (حضوری و آنلاین)';
  return mode === 'online' ? 'آنلاین (غیرحضوری)' : 'حضوری';
}

export function formatResearchDateFa(raw?: string | null): string {
  if (!raw) return '—';
  const trimmed = String(raw).trim();
  if (/^۱۴\d{2}/.test(trimmed) || /^14\d{2}/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  try {
    return parsed.toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    return trimmed;
  }
}

export function formatResearchDateTimeFa(raw?: string | null): string {
  if (!raw) return '—';
  const parsed = new Date(String(raw));
  if (Number.isNaN(parsed.getTime())) return String(raw);
  try {
    return parsed.toLocaleString('fa-IR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(raw);
  }
}
