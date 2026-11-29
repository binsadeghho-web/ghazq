import React from 'react';
import { ShieldOff, ArrowRight, Database, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { canManageActiveSiteSections } from '../../utils/rbacPolicy';
import { getSiteSectionFreezeInfo } from '../../utils/siteActiveSections';

interface SectionFrozenNoticeProps {
  sectionKey: string;
  onBackToDashboard?: () => void;
  onOpenSiteSections?: () => void;
}

export const SectionFrozenNotice: React.FC<SectionFrozenNoticeProps> = ({
  sectionKey,
  onBackToDashboard,
  onOpenSiteSections,
}) => {
  const { currentUser, isAlumniPreview, siteActiveSections } = useApp();
  const freezeInfo = getSiteSectionFreezeInfo(sectionKey, siteActiveSections);
  const canManage = canManageActiveSiteSections(currentUser, isAlumniPreview);

  return (
    <div className="min-h-[380px] flex items-center justify-center p-4 sm:p-8" dir="rtl">
      <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-lg p-6 sm:p-8 text-right space-y-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 flex items-center justify-center shrink-0 text-amber-700 dark:text-amber-400">
            <ShieldOff className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 flex-1">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              وضعیت موقت ماژول · فریز سیستمی
            </p>
            <h2 className="text-lg sm:text-xl font-black text-stone-900 dark:text-white leading-snug">
              بخش «{freezeInfo.title || 'مورد نظر'}» موقتاً غیرفعال شده است
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              {freezeInfo.reason}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 px-4 py-3 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
          <Database className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700 dark:text-emerald-400" />
          <span>
            تمامی سوابق، پرونده‌ها، درخواست‌ها و داده‌های این بخش بدون هیچ حذفی در پایگاه داده محفوظ است و بلافاصله پس از فعال‌سازی مجدد در دسترس قرار می‌گیرد.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {onBackToDashboard && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-xs sm:text-sm font-bold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>بازگشت به داشبورد</span>
            </button>
          )}
          {canManage && onOpenSiteSections && (
            <button
              type="button"
              onClick={onOpenSiteSections}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 text-stone-800 dark:text-stone-200 text-xs sm:text-sm font-bold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>مدیریت بخش‌های فعال سایت</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
