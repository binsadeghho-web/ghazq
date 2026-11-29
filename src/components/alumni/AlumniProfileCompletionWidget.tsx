import React from 'react';
import { useApp } from '../../context/AppContext';
import { computeProfileCompletion } from '../../utils/profileCompletion';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  IdCard,
  CheckCircle2,
  Lock,
  ChevronLeft,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface AlumniProfileCompletionWidgetProps {
  onOpenIdentityCard: () => void;
  compact?: boolean;
  darkSurface?: boolean;
}

export const AlumniProfileCompletionWidget: React.FC<AlumniProfileCompletionWidgetProps> = ({
  onOpenIdentityCard,
  compact = false,
  darkSurface = false,
}) => {
  const { currentUser, alumniProfileSettings } = useApp();

  if (!currentUser) return null;

  const report = computeProfileCompletion(currentUser, alumniProfileSettings);
  const canSelfComplete = alumniProfileSettings?.allowAlumniProfileCompletion !== false;
  const isComplete = report.percent >= 100;

  return (
    <div
      dir="rtl"
      className={`relative rounded-2xl border overflow-hidden transition-colors ${
        darkSurface
          ? 'bg-[#091F18] border-[#1E3A30] text-stone-100'
          : 'bg-white border-stone-200/90 text-[#071E17] shadow-[0_10px_30px_-22px_rgba(7,30,23,0.22)]'
      }`}
    >
      {/* Subtle Top Royal Accent Hairline */}
      <div className="h-1 w-full bg-gradient-to-l from-[#0C4A38] via-[#C99B3B] to-[#071E17]" />

      <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${compact ? 'p-3.5 sm:p-4' : 'p-4 sm:px-6 sm:py-5'}`}>
        {/* Right Side: Official Pass Emblem & Member Core Summary */}
        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
          <div className="relative shrink-0">
            {currentUser.profilePictureUrl ? (
              <img
                src={currentUser.profilePictureUrl}
                alt={currentUser.fullName}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover object-top border border-[#C99B3B]/60 shadow-xs"
              />
            ) : (
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-gradient-to-br from-[#071E17] to-[#0E4D3B] text-[#F3D078] border border-[#C99B3B]/45 flex items-center justify-center shadow-xs">
                <IdCard className="w-6 h-6" />
              </div>
            )}
            <span
              className={`absolute -bottom-1 -left-1 w-5 h-5 rounded-md flex items-center justify-center border ${
                isComplete
                  ? 'bg-emerald-700 text-white border-white'
                  : 'bg-amber-50 text-amber-800 border-amber-300'
              }`}
              title={isComplete ? 'پرونده تکمیل است' : 'پرونده نیازمند تکمیل'}
            >
              {isComplete ? <CheckCircle2 className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
            </span>
          </div>

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h3 className="text-sm sm:text-base font-black tracking-tight">
                کارت اطلاعات هویتی من
              </h3>

              <span className={`text-[11px] font-bold tabular-nums ${darkSurface ? 'text-amber-300' : 'text-[#846218]'}`}>
                کد مرکز: {toPersianNumbers(currentUser.centerCode || 'تخصیص‌نیافته')}
              </span>

              <span aria-hidden="true" className="text-stone-300 text-xs">·</span>

              <span className={`text-[11px] font-semibold tabular-nums ${darkSurface ? 'text-stone-300' : 'text-stone-600'}`}>
                کد ملی: {toPersianNumbers(currentUser.nationalId)}
              </span>

              <span aria-hidden="true" className="hidden sm:inline text-stone-300 text-xs">·</span>

              {canSelfComplete ? (
                <span className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-bold ${darkSurface ? 'text-emerald-300' : 'text-[#0C4A38]'}`}>
                  <Sparkles className="w-3 h-3 text-[#C99B3B]" />
                  <span>تکمیل پرونده فعال</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700">
                  <Lock className="w-3 h-3" />
                  <span>فقط مشاهده</span>
                </span>
              )}
            </div>

            <p className={`text-[11px] sm:text-xs leading-relaxed line-clamp-1 ${darkSurface ? 'text-stone-300' : 'text-stone-600'}`}>
              {report.missingLabels.length === 0 ? (
                <span className={darkSurface ? 'text-emerald-300 font-bold' : 'text-[#0C4A38] font-bold'}>
                  کلیه اطلاعات پرونده الکترونیک شما به صورت کامل در سامانه ثبت شده است.
                </span>
              ) : (
                <>
                  <span>موارد تکمیل‌نشده: </span>
                  <span className={`font-bold ${darkSurface ? 'text-white' : 'text-stone-900'}`}>
                    {report.missingLabels.slice(0, 3).join('، ')}
                    {report.missingLabels.length > 3
                      ? ` و ${toPersianNumbers(report.missingLabels.length - 3)} مورد دیگر`
                      : ''}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Left Side: Tabular Completion Gauge + Action Button */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-stone-100">
          <div className="w-full sm:w-52 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className={darkSurface ? 'text-stone-300' : 'text-stone-600'}>
                تکمیل ({toPersianNumbers(report.filledCount)}/{toPersianNumbers(report.totalCount)})
              </span>
              <span
                className={`text-sm font-black tabular-nums ${
                  report.percent >= 80
                    ? darkSurface ? 'text-emerald-300' : 'text-[#0C4A38]'
                    : report.percent >= 50
                    ? 'text-[#B88928]'
                    : 'text-rose-600'
                }`}
              >
                {toPersianNumbers(report.percent)}٪
              </span>
            </div>

            <div
              className={`w-full h-2 rounded-full overflow-hidden ${
                darkSurface ? 'bg-white/10' : 'bg-stone-100'
              }`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  report.percent >= 80
                    ? 'bg-gradient-to-l from-[#071E17] to-[#10785A]'
                    : report.percent >= 50
                    ? 'bg-gradient-to-l from-[#B88928] to-[#E5BA58]'
                    : 'bg-gradient-to-l from-rose-700 to-amber-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(6, report.percent))}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenIdentityCard}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[40px] rounded-xl bg-[#071E17] hover:bg-[#0D3227] text-[#F3D078] border border-[#C99B3B]/45 text-xs font-black flex items-center justify-center gap-2 transition-colors active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
          >
            <IdCard className="w-4 h-4 shrink-0" />
            <span>{canSelfComplete ? 'مشاهده و تکمیل کارت هویتی' : 'مشاهده کارت هویتی'}</span>
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
