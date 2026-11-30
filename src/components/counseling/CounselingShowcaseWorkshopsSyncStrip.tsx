import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Calendar,
  UserCheck,
  Edit3,
  CheckCircle2,
  ExternalLink,
  PlayCircle,
  FileText,
  X,
  Users,
  Clock,
  GraduationCap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CounselingWorkshopItem } from '../../types';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { resolveCourseCoverUrl, handleImageErrorFallback, DEFAULT_SHOWCASE_IMAGES } from '../../data/showcaseImages';

interface CounselingShowcaseWorkshopsSyncStripProps {
  isAdminMode?: boolean;
  onOpenShowcaseEditor?: () => void;
}

export const CounselingShowcaseWorkshopsSyncStrip: React.FC<
  CounselingShowcaseWorkshopsSyncStripProps
> = ({ isAdminMode = false, onOpenShowcaseEditor }) => {
  const { generalShowcase, registerInWorkshop } = useApp();
  const [selectedWs, setSelectedWs] = useState<CounselingWorkshopItem | null>(null);
  const [registeringId, setRegisteringId] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const registeredSet = useMemo(
    () => new Set(generalShowcase?.myRegisteredWorkshopIds || []),
    [generalShowcase?.myRegisteredWorkshopIds]
  );

  const items = useMemo(() => {
    const raw = generalShowcase?.workshops || [];
    return raw
      .filter(w => (isAdminMode ? true : w.isActive !== false))
      .sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0));
  }, [generalShowcase?.workshops, isAdminMode]);

  if (items.length === 0 && !isAdminMode) {
    return null;
  }

  const handleRegister = async (ws: CounselingWorkshopItem) => {
    if (registeringId || registeredSet.has(ws.id)) return;
    setRegisteringId(ws.id);
    try {
      await registerInWorkshop(ws.id);
    } catch {
      // handled by context toast
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <section
      className="rounded-2xl sm:rounded-3xl border border-[#E2DAC3] dark:border-emerald-900/50 bg-gradient-to-l from-[#FAF8F2] via-[#FCFCF9] to-emerald-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30 p-4 sm:p-5 space-y-4 shadow-xs"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-emerald-900/10 dark:border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#071E17] text-[#F3D078] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
              {generalShowcase?.workshopsCardTitle || 'کارگاه‌های ویژه ویترین مشاوره (همگام با داشبورد)'}
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              کارگاه‌ها و نشست‌های معرفی‌شده در ویترین داشبورد برای ثبت‌نام سریع یا مشاهده فایل‌های آرشیوی
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300 tabular-nums">
            {toPersianNumbers(items.filter(w => w.isActive !== false).length)} کارگاه فعال در ویترین
          </span>
          {isAdminMode && onOpenShowcaseEditor && (
            <button
              type="button"
              onClick={onOpenShowcaseEditor}
              className="px-3 py-1.5 min-h-[36px] rounded-xl bg-[#071E17] hover:bg-[#0D3227] text-[#F3D078] text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>ویرایش کارگاه‌های ویترین</span>
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-6 px-4 rounded-2xl border border-dashed border-emerald-300 dark:border-emerald-800 bg-white/70 dark:bg-slate-950/40 text-center space-y-2">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            هنوز کارگاهی در ویترین مشاوره ثبت نشده است.
          </p>
          {onOpenShowcaseEditor && (
            <button
              type="button"
              onClick={onOpenShowcaseEditor}
              className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>افزودن یا ویرایش کارگاه ویترین</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {items.map(ws => {
            const isRegistered = registeredSet.has(ws.id);
            const hasBanner = Boolean(ws.bannerUrl && !imgFailed[ws.id]);
            return (
              <article
                key={ws.id}
                className={`rounded-2xl border bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between transition-all hover:border-emerald-400/70 ${
                  ws.isActive === false
                    ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-65'
                    : 'border-slate-200/90 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="relative h-32 w-full bg-gradient-to-br from-[#071E17] via-[#0F382B] to-[#1A4B3B] overflow-hidden">
                    {hasBanner ? (
                      <img
                        src={resolveCourseCoverUrl(ws.bannerUrl, 4)}
                        alt={ws.title}
                        referrerPolicy="no-referrer"
                        onError={e => {
                          setImgFailed(prev => ({ ...prev, [ws.id]: true }));
                          handleImageErrorFallback(e, DEFAULT_SHOWCASE_IMAGES.counseling_general_showcase);
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <GraduationCap className="w-10 h-10 text-[#F3D078]/35" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <div className="absolute bottom-2.5 right-3 left-3 flex items-center justify-between gap-2 text-[11px] font-bold text-amber-200">
                      <span>
                        {ws.mode === 'archive' ? 'آرشیو جلسه تخصصی' : 'کارگاه در حال برگزاری'}
                        {ws.isActive === false ? ' (مخفی)' : ''}
                      </span>
                      {ws.capacityLabel && (
                        <span className="text-white/85 truncate">{ws.capacityLabel}</span>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 space-y-2">
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {ws.title}
                    </h4>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {ws.presenter && (
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-emerald-700 shrink-0" />
                          <span>{ws.presenter}</span>
                        </span>
                      )}
                      {ws.presenter && ws.scheduleText && (
                        <span aria-hidden="true" className="text-slate-300">·</span>
                      )}
                      {ws.scheduleText && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-amber-700 shrink-0" />
                          <span>{toPersianNumbers(ws.scheduleText)}</span>
                        </span>
                      )}
                    </div>

                    {ws.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                        {ws.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  {ws.mode === 'upcoming' && !isAdminMode && (
                    <button
                      type="button"
                      disabled={isRegistered || registeringId === ws.id}
                      onClick={() => handleRegister(ws)}
                      className={`flex-1 py-2 px-3 rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        isRegistered
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200 cursor-default'
                          : 'bg-emerald-800 hover:bg-emerald-900 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isRegistered
                          ? 'ثبت‌نام انجام شده'
                          : registeringId === ws.id
                          ? 'در حال ثبت...'
                          : 'ثبت‌نام در کارگاه'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedWs(ws)}
                    className={`${
                      ws.mode === 'upcoming' && !isAdminMode ? 'shrink-0' : 'flex-1'
                    } py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
                  >
                    <PlayCircle className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>
                      جزئیات{ws.mediaFiles?.length ? ` (${toPersianNumbers(ws.mediaFiles.length)} فایل)` : ''}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Details & Media Modal */}
      {selectedWs && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setSelectedWs(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
            dir="rtl"
          >
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-400 block">
                  {selectedWs.mode === 'archive' ? 'آرشیو جلسه و فایل‌ها' : 'کارگاه تخصصی مرکز مشاوره'}
                </span>
                <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                  {selectedWs.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWs(null)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
                {selectedWs.presenter && (
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>ارائه‌دهنده: {selectedWs.presenter}</span>
                  </span>
                )}
                {selectedWs.scheduleText && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-amber-700" />
                    <span>زمان: {toPersianNumbers(selectedWs.scheduleText)}</span>
                  </span>
                )}
                {typeof selectedWs.registrationsCount === 'number' && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Users className="w-3.5 h-3.5 text-teal-700" />
                    <span>{toPersianNumbers(selectedWs.registrationsCount)} ثبت‌نامی</span>
                  </span>
                )}
              </div>

              {selectedWs.description && (
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedWs.description}
                </p>
              )}

              {selectedWs.registrationNote && (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-amber-950 dark:text-amber-100 font-medium">
                  {selectedWs.registrationNote}
                </div>
              )}

              {selectedWs.mediaFiles && selectedWs.mediaFiles.length > 0 && (
                <div className="space-y-2">
                  <h5 className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-700" />
                    <span>فایل‌ها و محتوای آموزشی کارگاه</span>
                  </h5>
                  <div className="space-y-2">
                    {selectedWs.mediaFiles.map(mf => (
                      <a
                        key={mf.id}
                        href={mf.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 flex items-center justify-between gap-2 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">{mf.title}</div>
                          {mf.durationOrSize && (
                            <div className="text-[10px] text-slate-500">{toPersianNumbers(mf.durationOrSize)}</div>
                          )}
                        </div>
                        <ExternalLink className="w-4 h-4 text-emerald-700 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
