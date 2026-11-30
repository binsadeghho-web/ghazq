import React from 'react';
import { CounselingRequest } from '../../types';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  CheckCircle2,
  Clock,
  CalendarCheck2,
  UserCheck,
  MapPin,
  XCircle,
  ArrowLeft,
  Calendar,
} from 'lucide-react';

interface ActiveSummaryProps {
  requests: CounselingRequest[];
  variant: 'general' | 'specialized';
  onOpenHistory: () => void;
}

export const CounselingActiveSummaryBanner: React.FC<ActiveSummaryProps> = ({
  requests,
  variant,
  onOpenHistory,
}) => {
  if (!requests || requests.length === 0) return null;

  const scheduled = requests.find(r => r.status === 'scheduled');
  const pendingCount = requests.filter(r => !r.status || r.status === 'pending').length;
  const completedCount = requests.filter(r => r.status === 'attended' || r.status === 'completed').length;

  const label = variant === 'general' ? 'مشاوره روانشناختی' : 'مشاوره تخصصی شغلی و تحصیلی';

  if (scheduled) {
    return (
      <div className="rounded-3xl p-4 sm:p-5 bg-gradient-to-l from-emerald-50 via-teal-50/80 to-white dark:from-emerald-950/60 dark:via-slate-900 dark:to-slate-900 border-2 border-emerald-500/45 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <CalendarCheck2 className="w-6 h-6" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black">
                نوبت شما تایید و هماهنگ شد
              </span>
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                {scheduled.selectedFieldTitle || scheduled.categoryTitle || label}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-[13px] font-black text-slate-900 dark:text-white tabular-nums pt-0.5">
              {scheduled.scheduledDate && (
                <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>
                    تاریخ و ساعت: {toPersianNumbers(scheduled.scheduledDate)}
                    {scheduled.scheduledTime ? ` · ساعت ${toPersianNumbers(scheduled.scheduledTime)}` : ''}
                  </span>
                </span>
              )}
              {scheduled.preferredConsultantName && (
                <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <UserCheck className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>{scheduled.preferredConsultantName}</span>
                </span>
              )}
            </div>
            {scheduled.venueDetails && (
              <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>محل / لینک جلسه: {scheduled.venueDetails}</span>
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenHistory}
          className="px-4 py-2.5 min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
        >
          <span>مشاهده جزئیات کامل در سوابق</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  if (pendingCount > 0) {
    return (
      <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-amber-50/90 dark:bg-amber-950/35 border border-amber-400/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h4 className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200">
              {toPersianNumbers(pendingCount)} درخواست {label} در انتظار بررسی و تعیین وقت است
            </h4>
            <p className="text-[11px] font-medium text-amber-900/80 dark:text-amber-300/90 leading-relaxed">
              به محض تایید پذیرش و ثبت تاریخ و ساعت دقیق توسط مسئول بخش، کارت نوبت شما به وضعیت «تایید و زمان‌بندی شد» تغییر یافته و از طریق داشبورد اطلاع‌رسانی می‌شود.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenHistory}
          className="px-4 py-2.5 min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <span>پیگیری در سوابق</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl p-3.5 sm:p-4 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          شما دارای {toPersianNumbers(completedCount || requests.length)} سابقه {label} هستید.
        </span>
      </div>
      <button
        type="button"
        onClick={onOpenHistory}
        className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
      >
        <span>مشاهده سوابق و پرونده</span>
        <ArrowLeft className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export const CounselingStatusLifecycleBar: React.FC<{ status?: string }> = ({ status }) => {
  if (status === 'cancelled') {
    return (
      <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-800/60 flex items-center gap-2 text-xs font-black text-rose-800 dark:text-rose-300">
        <XCircle className="w-4 h-4 shrink-0" />
        <span>این درخواست یا نوبت لغو شده است. در صورت نیاز می‌توانید درخواست جدید ثبت نمایید.</span>
      </div>
    );
  }

  const currentStage =
    status === 'attended' || status === 'completed'
      ? 4
      : status === 'scheduled'
      ? 3
      : 2;

  const steps = [
    { num: 1, label: '۱. ثبت درخواست' },
    { num: 2, label: '۲. بررسی پذیرش' },
    { num: 3, label: '۳. تایید و تعیین وقت' },
    { num: 4, label: '۴. برگزاری جلسه' },
  ];

  return (
    <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {steps.map(step => {
          const isDone = step.num < currentStage || (currentStage === 4 && step.num === 4);
          const isActive = step.num === currentStage && currentStage < 4;
          return (
            <div
              key={step.num}
              className={`px-2.5 py-2 rounded-xl border text-[11px] font-black flex items-center gap-1.5 transition-colors ${
                isDone
                  ? 'bg-emerald-600/12 border-emerald-500/35 text-emerald-800 dark:text-emerald-300'
                  : isActive
                  ? currentStage === 3
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-amber-500 text-stone-950 border-amber-500 shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : isActive ? (
                <Clock className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-700 shrink-0" />
              )}
              <span className="truncate">{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
