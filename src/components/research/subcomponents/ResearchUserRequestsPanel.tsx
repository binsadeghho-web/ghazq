import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Lock,
  Check,
  Clock,
  Home,
  BookOpen,
  FileText,
  Mic,
  UserCheck,
  AlertCircle,
  Compass,
  Info,
  Paperclip,
  Download,
  CheckCircle2,
} from 'lucide-react';
import { ResearchMentorship } from '../../../types';
import { api } from '../../../services/apiClient';
import { toPersianNumbers } from '../../../utils/persianNumbers';
import { ResearchConversationThread } from './ResearchConversationThread';
import {
  formatResearchDateFa,
  getDeliveryModeLabel,
  getResearchCategoryLabel,
  getResearchStatusMeta,
  getServiceScopeLabel,
} from './researchUiHelpers';

interface ResearchUserRequestsPanelProps {
  requests: ResearchMentorship[];
  onStartNew: () => void;
  onEditPending: (req: ResearchMentorship) => void;
  onDeletePending: (id: string) => Promise<boolean>;
  onSendMessage: (id: string, msg: string) => Promise<any>;
  onOpenGuidance: () => void;
}

const LIFECYCLE_STAGES = [
  { step: 1, title: 'ثبت و در انتظار بررسی' },
  { step: 2, title: 'بررسی کارشناسی شورا' },
  { step: 3, title: 'تایید و انتصاب راهبر' },
  { step: 4, title: 'اجرا و تکمیل' },
];

export const ResearchUserRequestsPanel: React.FC<ResearchUserRequestsPanelProps> = ({
  requests,
  onStartNew,
  onEditPending,
  onDeletePending,
  onSendMessage,
  onOpenGuidance,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const pendingCount = requests.filter(r => getResearchStatusMeta(r.status).key === 'pending').length;

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const ok = await onDeletePending(id);
      if (ok) {
        setConfirmDeleteId(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (requests.length === 0) {
    return (
      <div className="bg-[#FCFCF9] dark:bg-slate-900 rounded-3xl p-8 sm:p-10 text-center border border-[#E2DAC3] dark:border-slate-800 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#071E17] text-[#F3D078] flex items-center justify-center mx-auto shadow-md">
          <Compass className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-black text-stone-900 dark:text-white">
            هنوز درخواست پژوهش یا پیشنهاد نشستی ثبت نکرده‌اید
          </h3>
          <p className="text-xs text-stone-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            پس از انتخاب یکی از سه کارت پژوهشی بالا (راهبری پایان‌نامه، همکاری در مقاله و انتشار، یا پیشنهاد نشست علمی)، وضعیت پرونده و گفت‌وگوها در همین بخش نمایش داده می‌شود.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onStartNew}
            className="px-5 py-2.5 min-h-[42px] rounded-xl bg-[#071E17] hover:bg-[#0D3227] text-[#F3D078] text-xs font-black inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت درخواست یا پیشنهاد جدید</span>
          </button>
          <button
            type="button"
            onClick={onOpenGuidance}
            className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-stone-700 dark:text-slate-300 hover:bg-[#FAF8F2] dark:hover:bg-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Info className="w-4 h-4 text-[#A87923]" />
            <span>توضیحات</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FCFCF9] dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-[#E2DAC3] dark:border-slate-800 shadow-2xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-sm sm:text-base font-black text-[#071E17] dark:text-white">
              پیگیری درخواست‌ها و پیشنهادهای من ({toPersianNumbers(requests.length)})
            </h3>
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700/80 text-amber-950 dark:text-amber-200 text-[11px] font-black tabular-nums">
                <span className="w-2 h-2 rounded-full bg-amber-600 animate-pulse" />
                <span>{toPersianNumbers(pendingCount)} مورد در انتظار بررسی</span>
              </span>
            )}
          </div>
          <p className="text-xs text-stone-600 dark:text-slate-400">
            فرآیند رسیدگی ۴ مرحله دارد؛ موارد در مرحله «در انتظار بررسی» قابل ویرایش یا حذف هستند و گفت‌وگو در تمام مراحل باز است.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartNew}
          className="px-4 py-2.5 min-h-[42px] rounded-xl bg-[#071E17] hover:bg-[#0D3227] text-[#F3D078] text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>ثبت درخواست یا پیشنهاد جدید</span>
        </button>
      </div>

      <div className="space-y-4">
        {requests.map(req => {
          const statusMeta = getResearchStatusMeta(req.status);
          const isSession = req.researchCategory === 'session_proposal';
          const isRejected = statusMeta.key === 'rejected';
          const CategoryIcon =
            isSession ? Mic : req.researchCategory === 'article' ? FileText : BookOpen;
          const canModify = !statusMeta.isLockedForUser;

          return (
            <div
              key={req.id}
              className="bg-[#FCFCF9] dark:bg-slate-900 rounded-3xl border border-[#E2DAC3] dark:border-slate-800 p-5 sm:p-6 space-y-5 shadow-2xs"
            >
              {/* Header row */}
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-[#E2DAC3]/70 dark:border-slate-800 pb-4">
                <div className="space-y-2.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-xl border font-black ${statusMeta.surfaceClass} ${statusMeta.textColorClass}`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${statusMeta.dotColorClass} ${
                          statusMeta.key === 'pending' ? 'animate-pulse' : ''
                        }`}
                      />
                      <span>{statusMeta.label}</span>
                    </span>
                    <span className="text-stone-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 font-bold text-stone-700 dark:text-slate-300">
                      <CategoryIcon className="w-3.5 h-3.5 text-[#A87923]" />
                      <span>{getResearchCategoryLabel(req.researchCategory)}</span>
                    </span>
                    <span className="text-stone-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-stone-500 dark:text-slate-400">
                      ثبت: {formatResearchDateFa(req.createdAt)}
                    </span>
                  </div>

                  <h4 className="text-base sm:text-lg font-black text-[#071E17] dark:text-white leading-snug">
                    {req.thesisTitle}
                  </h4>
                </div>

                {/* Reform 35 Actions */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {canModify ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditPending(req)}
                        className="px-3.5 py-2 min-h-[40px] rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#FAF8F2] dark:hover:bg-slate-700 text-xs font-bold text-stone-800 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#A87923]" />
                        <span>{isSession ? 'ویرایش پیشنهاد' : 'ویرایش درخواست'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(req.id)}
                        className="px-3.5 py-2 min-h-[40px] rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F2] dark:bg-slate-800 border border-[#E2DAC3]/80 dark:border-slate-700 text-xs font-bold text-stone-600 dark:text-slate-300">
                      <Lock className="w-3.5 h-3.5 text-[#A87923]" />
                      <span>پرونده وارد مرحله بررسی شده و قابل ویرایش/حذف نیست</span>
                    </div>
                  )}
                </div>
              </div>

              {/* 4-Stage Research Lifecycle Progress Bar + Unmistakable Status Clarity Banner */}
              <div className="rounded-2xl bg-white dark:bg-slate-800/50 border border-[#E2DAC3]/80 dark:border-slate-700/80 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-black text-[#071E17] dark:text-[#F3D078]">
                    {statusMeta.stageLabel}
                  </span>
                  <span className="text-[11px] font-bold text-stone-500 dark:text-slate-400">
                    وضعیت کنونی:{' '}
                    <strong className={statusMeta.textColorClass}>{statusMeta.label}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LIFECYCLE_STAGES.map(stage => {
                    const isDone = !isRejected && statusMeta.stepIndex > stage.step;
                    const isCurrent = statusMeta.stepIndex === stage.step;
                    return (
                      <div
                        key={stage.step}
                        className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 transition-colors ${
                          isRejected && stage.step === 2
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 font-black'
                            : isDone
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-bold'
                            : isCurrent
                            ? 'bg-[#071E17] border-[#071E17] text-[#F3D078] font-black shadow-2xs'
                            : 'bg-[#FAF8F2]/60 dark:bg-slate-900/50 border-[#E2DAC3]/70 dark:border-slate-800 text-stone-500 dark:text-slate-400 font-medium'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 ${
                            isRejected && stage.step === 2
                              ? 'bg-rose-600 text-white'
                              : isDone
                              ? 'bg-emerald-700 text-white'
                              : isCurrent
                              ? 'bg-[#F3D078] text-[#071E17]'
                              : 'bg-stone-200 dark:bg-slate-800 text-stone-600 dark:text-slate-400'
                          }`}
                        >
                          {isDone ? <Check className="w-3.5 h-3.5" /> : toPersianNumbers(stage.step)}
                        </span>
                        <span className="truncate leading-tight">{stage.title}</span>
                      </div>
                    );
                  })}
                </div>

                <div className={`px-3.5 py-2.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${statusMeta.surfaceClass} ${statusMeta.textColorClass}`}>
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-semibold">{statusMeta.shortDescription}</span>
                </div>
              </div>

              {/* Inline Delete Confirmation (Zero window.confirm) */}
              {confirmDeleteId === req.id && canModify && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>آیا از حذف این مورد اطمینان دارید؟ پرونده از لیست موارد فعال شما کنار گذاشته می‌شود.</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-3.5 py-2 rounded-lg border border-stone-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-stone-700 dark:text-slate-200 font-bold cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === req.id}
                      onClick={() => handleConfirmDelete(req.id)}
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-black cursor-pointer disabled:opacity-50"
                    >
                      {deletingId === req.id ? 'در حال حذف...' : 'تایید حذف'}
                    </button>
                  </div>
                </div>
              )}

              {/* Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800/50 border border-[#E2DAC3]/80 dark:border-slate-800 space-y-1">
                  <span className="text-[11px] text-stone-500 dark:text-slate-400 block">
                    {isSession ? 'حوزه تخصصی نشست:' : 'نوع خدمات:'}
                  </span>
                  <strong className="text-stone-900 dark:text-white leading-snug block">
                    {isSession ? req.field : getServiceScopeLabel(req.serviceScope)}
                  </strong>
                </div>

                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800/50 border border-[#E2DAC3]/80 dark:border-slate-800 space-y-1">
                  <span className="text-[11px] text-stone-500 dark:text-slate-400 block">نحوه برگزاری:</span>
                  <strong className="text-stone-900 dark:text-white leading-snug block">
                    {getDeliveryModeLabel(req.deliveryMode)}
                  </strong>
                </div>

                <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800/50 border border-[#E2DAC3]/80 dark:border-slate-800 space-y-1">
                  <span className="text-[11px] text-stone-500 dark:text-slate-400 block">
                    {isSession ? 'سخنرانان / نهاد همکار:' : 'استاد / راهبر معین:'}
                  </span>
                  <strong className="text-stone-900 dark:text-white flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>
                      {isSession
                        ? req.targetInstitution || req.assignedSupervisor || 'تعیین توسط شورای علمی'
                        : req.assignedSupervisor || 'در حال انتصاب توسط شورا'}
                    </span>
                  </strong>
                </div>

                {!isSession ? (
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800/50 border border-[#E2DAC3]/80 dark:border-slate-800 space-y-1">
                    <span className="text-[11px] text-stone-500 dark:text-slate-400 block">اسکان مطالعاتی:</span>
                    <strong className="text-stone-900 dark:text-white flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-[#A87923] shrink-0" />
                      <span>
                        {req.accommodationRequested
                          ? `درخواست‌شده (${req.accommodationCity || 'قم'})`
                          : 'بدون درخواست اسکان'}
                      </span>
                    </strong>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800/50 border border-[#E2DAC3]/80 dark:border-slate-800 space-y-1">
                    <span className="text-[11px] text-stone-500 dark:text-slate-400 block">دبیر / پیگیر نشست:</span>
                    <strong className="text-stone-900 dark:text-white">
                      {req.assignedSupervisor || 'در انتظار بررسی شورای نشست‌ها'}
                    </strong>
                  </div>
                )}
              </div>

              {req.selectedPartialTopics && req.selectedPartialTopics.length > 0 && (
                <div className="text-xs text-stone-800 dark:text-slate-200 bg-[#FAF8F2] dark:bg-amber-950/20 border border-[#E2DAC3] dark:border-amber-800/50 rounded-xl p-3.5">
                  <span className="font-black text-[#8E651C] dark:text-amber-300">
                    {isSession ? 'محورهای کلیدی پیشنهادی نشست: ' : 'محورهای موردی انتخاب‌شده: '}
                  </span>
                  <span>{req.selectedPartialTopics.join(' · ')}</span>
                </div>
              )}

              {req.briefSummary && (
                <div className="text-xs text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800/30 border border-[#E2DAC3]/70 dark:border-slate-800 rounded-xl p-3.5 space-y-1">
                  <span className="font-bold text-stone-500 dark:text-slate-400 block">
                    {isSession ? 'ضرورت و شرح پیشنهاد نشست:' : 'شرح درخواست شما:'}
                  </span>
                  <p className="leading-relaxed whitespace-pre-wrap">{req.briefSummary}</p>
                </div>
              )}

              {Array.isArray(req.attachments) && req.attachments.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-stone-600 dark:text-slate-400 inline-flex items-center gap-1">
                    <Paperclip className="w-3.5 h-3.5 text-[#A87923]" />
                    <span>فایل‌های پیوست:</span>
                  </span>
                  {req.attachments.map((att, idx) => (
                    <button
                      key={`${att.url}-${idx}`}
                      type="button"
                      onClick={async () => {
                        try {
                          await api.downloadPrivateFile(att.url, att.name);
                        } catch (err: any) {
                          window.dispatchEvent(
                            new CustomEvent('app:toast', {
                              detail: { message: err?.message || 'خطا در دریافت فایل پیوست.', type: 'error' },
                            })
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-stone-800 dark:text-slate-200 border border-[#E2DAC3] dark:border-slate-700 font-bold cursor-pointer transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{att.name || `پیوست ${toPersianNumbers(idx + 1)}`}</span>
                    </button>
                  ))}
                </div>
              )}

              {req.adminNote && (
                <div className="text-xs bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/70 rounded-xl p-4 space-y-1">
                  <span className="font-black text-emerald-950 dark:text-emerald-200 block">
                    یادداشت / نتیجه بررسی مسئول پژوهش:
                  </span>
                  <p className="text-stone-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {req.adminNote}
                  </p>
                </div>
              )}

              {/* Approved Roadmap & Progress */}
              {(req.status === 'approved' || req.status === 'active' || req.status === 'completed') && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#071E17] text-white space-y-4 border border-[#F3D078]/25">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#F3D078]">
                      گام فعلی: {req.stageTitle}
                    </span>
                    <span className="font-mono tabular-nums font-black text-emerald-300">
                      {toPersianNumbers(req.progressPercent)}٪ پیشرفت
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-emerald-400 to-[#F3D078] rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, req.progressPercent))}%` }}
                    />
                  </div>
                  {Array.isArray(req.milestones) && req.milestones.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                      {req.milestones.map((m, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {m.isDone ? (
                              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate">{m.title}</span>
                          </div>
                          <span className="font-mono tabular-nums text-[10px] text-slate-300 shrink-0">
                            {m.date}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Reform 34: Persistent Two-Way Conversation Thread in ALL statuses */}
              <ResearchConversationThread
                request={req}
                isOfficialViewer={false}
                onSendMessage={onSendMessage}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
