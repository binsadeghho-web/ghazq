import React, { useMemo, useState } from 'react';
import {
  Power,
  Lock,
  Search,
  Database,
  ShieldAlert,
  CheckCircle2,
  PauseCircle,
  RotateCcw,
  FileEdit,
  Save,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { canManageActiveSiteSections } from '../../utils/rbacPolicy';
import {
  CONTROLLABLE_SITE_SECTIONS,
  CORE_PROTECTED_SECTION_META,
  ControllableSiteSectionMeta,
} from '../../utils/siteActiveSections';
import { AppSectionId } from '../../types';

type FilterTab = 'all' | 'active' | 'frozen';

export const SiteActiveSectionsManager: React.FC = () => {
  const {
    currentUser,
    isAlumniPreview,
    siteActiveSections,
    updateSiteActiveSections,
    refreshSiteActiveSections,
  } = useApp();

  const isAuthorized = canManageActiveSiteSections(currentUser, isAlumniPreview);

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<AppSectionId | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const stats = useMemo(() => {
    let activeCount = 0;
    let frozenCount = 0;
    for (const meta of CONTROLLABLE_SITE_SECTIONS) {
      const entry = siteActiveSections.sections?.[meta.id];
      const isOn = entry ? entry.enabled !== false : true;
      if (isOn) activeCount++;
      else frozenCount++;
    }
    return {
      total: CONTROLLABLE_SITE_SECTIONS.length,
      activeCount,
      frozenCount,
    };
  }, [siteActiveSections]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CONTROLLABLE_SITE_SECTIONS.filter(meta => {
      const entry = siteActiveSections.sections?.[meta.id];
      const isEnabled = entry ? entry.enabled !== false : true;
      if (filterTab === 'active' && !isEnabled) return false;
      if (filterTab === 'frozen' && isEnabled) return false;
      if (!q) return true;
      return (
        meta.title.toLowerCase().includes(q) ||
        meta.shortTitle.toLowerCase().includes(q) ||
        meta.description.toLowerCase().includes(q) ||
        meta.category.toLowerCase().includes(q)
      );
    });
  }, [filterTab, searchQuery, siteActiveSections]);

  if (!isAuthorized) {
    return (
      <div className="min-h-[380px] flex items-center justify-center p-6" dir="rtl">
        <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-stone-900 border border-rose-200 dark:border-rose-900/60 p-7 text-center space-y-3 shadow-sm">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h2 className="text-lg font-black text-stone-900 dark:text-white">
            دسترسی محدود به مدیر دانش‌آموختگان و سوپر ادمین
          </h2>
          <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            بخش «تنظیمات بخش‌های فعال سایت» منحصراً در اختیار مدیر کل سامانه (سوپر ادمین) و مدیر دانش‌آموختگان است.
          </p>
        </div>
      </div>
    );
  }

  const handleToggleSection = async (meta: ControllableSiteSectionMeta, nextEnabled: boolean, customReason?: string) => {
    setSavingId(meta.id);
    setFeedback(null);
    try {
      const entry = siteActiveSections.sections?.[meta.id];
      const reason = !nextEnabled
        ? (customReason !== undefined ? customReason.trim() : entry?.reason || meta.defaultNote)
        : undefined;

      await updateSiteActiveSections({
        [meta.id]: {
          enabled: nextEnabled,
          ...(reason ? { reason } : {}),
        },
      });

      setFeedback({
        type: 'success',
        message: nextEnabled
          ? `بخش «${meta.title}» مجدداً فعال شد و تمامی منوها، خدمات و داده‌های محفوظ‌شده در دسترس قرار گرفتند.`
          : `بخش «${meta.title}» با موفقیت فریز و غیرفعال موقت شد (تمامی اطلاعات در پایگاه داده محفوظ است).`,
      });
      if (editingNoteId === meta.id) {
        setEditingNoteId(null);
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'خطا در ثبت تغییرات در پایگاه داده. لطفاً مجدداً تلاش کنید.',
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleEnableAllFrozen = async () => {
    const updates: Record<string, { enabled: boolean }> = {};
    for (const meta of CONTROLLABLE_SITE_SECTIONS) {
      const entry = siteActiveSections.sections?.[meta.id];
      if (entry && entry.enabled === false) {
        updates[meta.id] = { enabled: true };
      }
    }
    if (Object.keys(updates).length === 0) return;

    setSavingId('__all__');
    setFeedback(null);
    try {
      await updateSiteActiveSections(updates);
      setFeedback({
        type: 'success',
        message: 'تمامی بخش‌های فریز‌شده سامانه مجدداً فعال شدند.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'خطا در فعال‌سازی دسته‌ای بخش‌ها.',
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-8 text-right" dir="rtl">
      {/* Header & Summary Strip */}
      <div className="rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 sm:p-7 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 dark:text-white tracking-tight">
              تنظیمات بخش‌های فعال سایت
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed max-w-3xl">
              مدیریت متمرکز فعال‌سازی یا غیرفعال‌سازی موقت ماژول‌های سامانه. با غیرفعال کردن هر بخش، دسترسی آن از ناوبری افقی بالا، منو و خدمات سامانه، فهرست خدمات، دسترسی‌های سریع، ویترین‌ها و مسیرهای API متوقف می‌شود.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-5 px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200/80 dark:border-stone-700/70 text-xs">
              <div>
                <span className="text-stone-500 dark:text-stone-400">کل بخش‌ها: </span>
                <span className="font-black text-stone-900 dark:text-white tabular-nums">{stats.total}</span>
              </div>
              <span className="text-stone-300 dark:text-stone-700">·</span>
              <div>
                <span className="text-emerald-700 dark:text-emerald-400">فعال: </span>
                <span className="font-black text-emerald-700 dark:text-emerald-300 tabular-nums">{stats.activeCount}</span>
              </div>
              <span className="text-stone-300 dark:text-stone-700">·</span>
              <div>
                <span className="text-amber-700 dark:text-amber-400">فریز موقت: </span>
                <span className="font-black text-amber-700 dark:text-amber-300 tabular-nums">{stats.frozenCount}</span>
              </div>
            </div>

            {stats.frozenCount > 0 && (
              <button
                type="button"
                disabled={savingId !== null}
                onClick={handleEnableAllFrozen}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>فعال‌سازی همه بخش‌های فریز‌شده</span>
              </button>
            )}
          </div>
        </div>

        {/* Zero Data Deletion Guarantee Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-emerald-50/75 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/50 px-4 py-3 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200">
          <div className="flex items-start sm:items-center gap-2.5">
            <Database className="w-4 h-4 mt-0.5 sm:mt-0 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <span>
              <strong>تضمین حفظ ۱۰۰٪ داده‌ها:</strong> غیرفعال کردن هر بخش صرفاً به معنای فریز موقت دسترسی و حذف آن از منوهاست؛ هیچ اطلاعاتی از پایگاه داده پاک نمی‌شود و هر زمان که صلاح بدانید با یک کلیک قابل بازگشت است.
            </span>
          </div>
          <button
            type="button"
            onClick={() => refreshSiteActiveSections()}
            className="text-xs font-bold text-emerald-800 dark:text-emerald-300 hover:underline whitespace-nowrap shrink-0 self-end sm:self-center cursor-pointer"
          >
            همگام‌سازی وضعیت فعلی
          </button>
        </div>

        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs sm:text-sm border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
              aria-label="بستن پیام"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filter Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'همه بخش‌ها', count: stats.total },
                { id: 'active', label: 'بخش‌های فعال', count: stats.activeCount },
                { id: 'frozen', label: 'فریز و غیرفعال', count: stats.frozenCount },
              ] as const
            ).map(tab => {
              const active = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-stone-900 dark:bg-white text-white dark:text-stone-900 shadow-sm'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200/80 dark:hover:bg-stone-700/80'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`tabular-nums text-[11px] ${active ? 'opacity-80' : 'text-stone-500'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="جستجوی نام بخش یا کاربرد..."
              className="w-full pr-10 pl-3.5 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs sm:text-sm text-stone-900 dark:text-white placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
            />
          </div>
        </div>
      </div>

      {/* Controllable Sections Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSections.map(meta => {
          const entry = siteActiveSections.sections?.[meta.id];
          const isEnabled = entry ? entry.enabled !== false : true;
          const isSavingThis = savingId === meta.id || savingId === '__all__';
          const isEditingNote = editingNoteId === meta.id;

          return (
            <div
              key={meta.id}
              className={`rounded-3xl border p-5 transition-all flex flex-col justify-between gap-4 ${
                isEnabled
                  ? 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800 shadow-xs'
                  : 'bg-amber-50/45 dark:bg-stone-900/90 border-amber-300 dark:border-amber-800/70 shadow-xs'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isEnabled
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {isEnabled ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isEnabled ? 'فعال در سامانه' : 'فریز و غیرفعال موقت'}</span>
                      </span>
                      <span className="text-stone-300 dark:text-stone-700">·</span>
                      <span className="text-stone-500 dark:text-stone-400 font-medium">{meta.category}</span>
                    </div>

                    <h3 className="text-base font-black text-stone-900 dark:text-white leading-snug">
                      {meta.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    disabled={isSavingThis}
                    onClick={() => handleToggleSection(meta, !isEnabled)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                      isEnabled
                        ? 'bg-stone-100 hover:bg-amber-100 text-stone-800 hover:text-amber-900 dark:bg-stone-800 dark:hover:bg-amber-900/50 dark:text-stone-200 dark:hover:text-amber-200 border border-stone-200 dark:border-stone-700'
                        : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{isSavingThis ? 'در حال ثبت...' : isEnabled ? 'فریز و غیرفعال‌سازی' : 'فعال‌سازی مجدد'}</span>
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {meta.description}
                </p>

                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  <span className="font-bold text-stone-700 dark:text-stone-300">نقاط تحت پوشش: </span>
                  {meta.impactSummary}
                </p>
              </div>

              {/* Freeze Note Preview or Inline Editor when frozen */}
              {!isEnabled && (
                <div className="pt-3 border-t border-amber-200/70 dark:border-amber-800/40 space-y-2">
                  {isEditingNote ? (
                    <div className="space-y-2">
                      <label className="block text-[11px] font-bold text-stone-700 dark:text-stone-300">
                        پیام اطلاع‌رسانی هنگام فریز بودن این بخش:
                      </label>
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={e => setNoteDraft(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSavingThis}
                          onClick={() => handleToggleSection(meta, false, noteDraft)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 dark:bg-white text-white dark:text-stone-900 text-xs font-bold cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>ذخیره توضیح</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                        >
                          انصراف
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3 text-xs">
                      <div className="text-amber-900 dark:text-amber-200/90 leading-relaxed">
                        <span className="font-bold">علت/توضیح نمایش‌داده‌شده: </span>
                        {entry?.reason || meta.defaultNote}
                        {entry?.updatedBy && (
                          <span className="block text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                            آخرین تغییر توسط {entry.updatedBy}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(meta.id);
                          setNoteDraft(entry?.reason || meta.defaultNote);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileEdit className="w-3.5 h-3.5" />
                        <span>ویرایش متن</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredSections.length === 0 && (
        <div className="rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-8 text-center text-sm text-stone-500 dark:text-stone-400">
          هیچ بخشی مطابق فیلتر انتخابی یافت نشد.
        </div>
      )}

      {/* Core Protected Sections Reference */}
      <div className="rounded-3xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200/80 dark:border-stone-800 p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-black text-stone-800 dark:text-stone-200">
          <Lock className="w-4 h-4 text-stone-500 shrink-0" />
          <span>بخش‌های هسته‌ای محافظت‌شده (همیشه فعال برای پایداری سامانه)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CORE_PROTECTED_SECTION_META.map(item => (
            <div
              key={item.id}
              className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200/70 dark:border-stone-800 px-3.5 py-2.5 text-xs space-y-0.5"
            >
              <div className="font-bold text-stone-900 dark:text-white">{item.title}</div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400">{item.reason}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
