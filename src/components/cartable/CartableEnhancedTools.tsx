import React, { useState, useRef, useEffect } from 'react';
import { CartableRequest } from '../../types';
import { api } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  CheckCircle2,
  Clock,
  Paperclip,
  Upload,
  Building2,
  ArrowLeftRight,
  Timer,
  Check,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { CARTABLE_FILE_ACCEPT, validateCartableClientFile } from './cartableTypes';
import { CartableAttachmentList } from './CartableAttachmentList';

interface CartableEnhancedToolsProps {
  request: CartableRequest;
  isOfficial: boolean;
  onRequestUpdated: (updated: CartableRequest) => void;
}

const DEPARTMENTS = [
  'مدیر دانش‌آموختگان (مدیریت کل پرونده و کارگزینی)',
  'مسئول اداری و مالی (صدور احکام، امور مالی و تسویه‌حساب)',
  'معاونت آموزش (تطبیق واحدهای حوزوی و دانشگاهی، دوره‌ها)',
  'معاونت فرهنگی و رفاهی (امور اقامتی، تسهیلات و وام صندوق)',
  'معاونت اجرایی و پژوهش (پایان‌نامه‌ها، مقالات و انتشارات)',
  'ناظر کل سامانه (بازرسی و رسیدگی به شکایات)',
  'دبیرخانه مرکزی خدمات قضایی',
  'مدیر ارشد سامانه (تصمیم‌گیری نهایی)',
];

export const CartableEnhancedTools: React.FC<CartableEnhancedToolsProps> = ({
  request,
  isOfficial,
  onRequestUpdated,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [referralDept, setReferralDept] = useState<string>(
    request.referredDepartment || DEPARTMENTS[0]
  );
  const [referralNote, setReferralNote] = useState<string>(
    request.internalReferralNote || ''
  );
  const [savingReferral, setSavingReferral] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Admin compact bar drawers
  const [showReferralForm, setShowReferralForm] = useState(false);
  const [showAttachmentsDrawer, setShowAttachmentsDrawer] = useState(false);

  // Sync referral fields when switching between cases
  useEffect(() => {
    setReferralDept(request.referredDepartment || DEPARTMENTS[0]);
    setReferralNote(request.internalReferralNote || '');
    setShowReferralForm(false);
    setShowAttachmentsDrawer(false);
  }, [request.id, request.referredDepartment, request.internalReferralNote]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // Alumni Stepper calculation (ONLY rendered when !isOfficial)
  const getStepIndex = (status: CartableRequest['status'], hasReferral: boolean): number => {
    if (status === 'completed' || status === 'rejected' || status === 'archived') return 4;
    if (status === 'in_progress' || status === 'need_info') return 3;
    if (hasReferral) return 2;
    return 1;
  };

  const hasReferral = Boolean(request.referredDepartment);
  const currentStep = getStepIndex(request.status, hasReferral);

  const steps = [
    { id: 1, label: 'ثبت درخواست', sub: 'دریافت کد رهگیری' },
    { id: 2, label: 'ارجاع به کارشناس', sub: request.referredDepartment || 'دبیرخانه مرکزی' },
    { id: 3, label: 'در حال پیگیری', sub: request.status === 'need_info' ? 'نیازمند تکمیل مدارک' : 'بررسی تخصصی پرونده' },
    { id: 4, label: 'صدور نتیجه نهایی', sub: request.status === 'completed' ? 'انجام شد' : request.status === 'rejected' ? 'رد شده' : 'مختومه' },
  ];

  const slaHours = Number(request.slaDeadlineHours) || (request.priority === 'urgent' ? 24 : 48);
  const isClosed = request.status === 'completed' || request.status === 'rejected' || request.status === 'archived';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateCartableClientFile(file);
    if (!validation.ok) {
      showToast(validation.error || 'فرمت فایل مجاز نیست.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    try {
      const targetFolder = isOfficial ? 'cartable_officials' : 'cartable_alumni';
      const uploaded = await api.uploadFile(file, targetFolder);
      if (uploaded?.url) {
        const expectedVersion = request.version || 1;
        const updated = await api.uploadCartableAttachment(request.id, uploaded.url, expectedVersion);
        onRequestUpdated(updated);
        setShowAttachmentsDrawer(true);
        showToast(
          isOfficial
            ? 'فایل / گواهی مسئول با موفقیت در پوشه امن مسئولین ذخیره و به پرونده الصاق شد.'
            : 'مدرک پیوست با موفقیت در پوشه امن دانش‌آموختگان ذخیره و به پرونده الصاق شد.'
        );
      }
    } catch (err: any) {
      showToast(`خطا در بارگذاری پیوست: ${err.message || 'خطای سرور'}`);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingReferral(true);
    try {
      const expectedVersion = request.version || 1;
      const updated = await api.updateCartableReferral(request.id, {
        referredDepartment: referralDept,
        internalReferralNote: referralNote,
        expectedVersion,
      });
      onRequestUpdated(updated);
      setShowReferralForm(false);
      showToast('ارجاع داخلی پرونده با موفقیت در پایگاه داده ثبت گردید.');
    } catch (err: any) {
      showToast(`خطا در ثبت ارجاع داخلی: ${err.message || 'خطای سرور'}`);
    } finally {
      setSavingReferral(false);
    }
  };

  const attachments: string[] = Array.isArray(request.attachments)
    ? request.attachments
    : [];

  // =========================================================================
  // ADMIN / OFFICIAL COMPACT VIEW (بدون مراحل پردازش پرونده - ویژه سرعت عمل مدیر)
  // =========================================================================
  if (isOfficial) {
    return (
      <div className="space-y-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-800" dir="rtl">
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileUpload}
          className="hidden"
          accept={CARTABLE_FILE_ACCEPT}
        />

        {feedbackMsg && (
          <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Single Compact Quick Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
            <Building2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">واحد مرجع:</span>
            <span className="font-bold text-slate-900 dark:text-white truncate max-w-[230px]">
              {request.referredDepartment || 'دبیرخانه مرکزی (ارجاع نشده)'}
            </span>
            {request.internalReferralNote && (
              <span
                title={request.internalReferralNote}
                className="hidden md:inline text-[11px] text-slate-400 truncate max-w-[180px]"
              >
                · {request.internalReferralNote}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowReferralForm(prev => !prev)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                showReferralForm
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>ارجاع داخلی</span>
              {showReferralForm ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            <button
              type="button"
              onClick={() => setShowAttachmentsDrawer(prev => !prev)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                showAttachmentsDrawer
                  ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40'
                  : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Paperclip className="w-3.5 h-3.5 text-amber-500" />
              <span>پیوست‌ها ({toPersianNumbers(attachments.length)})</span>
            </button>

            {request.status !== 'archived' && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-[11px] font-black flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{uploading ? 'بارگذاری...' : 'افزودن فایل'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Inline Attachments List */}
        {showAttachmentsDrawer && (
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {attachments.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                هنوز فایل یا مدرکی به این پرونده پیوست نشده است.
              </p>
            ) : (
              <CartableAttachmentList attachments={attachments} compact />
            )}
          </div>
        )}

        {/* Expandable Inline Internal Referral Form */}
        {showReferralForm && (
          <form
            onSubmit={handleSaveReferral}
            className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900/50 space-y-2.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  واحد مقصد ارجاع
                </label>
                <select
                  value={referralDept}
                  onChange={e => setReferralDept(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-bold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {DEPARTMENTS.map(dept => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  هامش یا دستور ارجاع
                </label>
                <input
                  type="text"
                  value={referralNote}
                  onChange={e => setReferralNote(e.target.value)}
                  placeholder="جهت استعلام سوابق و اقدام لازم..."
                  className="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingReferral}
                  className="w-full px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingReferral ? 'ثبت...' : 'ثبت ارجاع'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    );
  }

  // =========================================================================
  // ALUMNI VIEW (طراحی جمع‌وجور و شکیل فرآیند پردازش پرونده + پیوست جمع‌شونده)
  // =========================================================================
  return (
    <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-800" dir="rtl">
      {feedbackMsg && (
        <div className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* ۱. نوار فشرده و مدرن فرآیند پردازش پرونده + شاخص انتظار */}
      <div className="bg-slate-50/90 dark:bg-slate-950/60 rounded-xl px-3 py-2.5 border border-slate-200/90 dark:border-slate-800 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-800 dark:text-slate-200">
            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>فرآیند و مراحل پردازش پرونده</span>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {(request.referredDepartment || request.internalReferralNote) && (
              <span
                title={request.internalReferralNote || request.referredDepartment}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-lg max-w-[220px] truncate"
              >
                <Building2 className="w-3 h-3 shrink-0" />
                <span className="truncate">{request.referredDepartment || 'دبیرخانه مرکزی'}</span>
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border tabular-nums ${
                isClosed
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                  : request.priority === 'urgent'
                  ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30'
                  : 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25'
              }`}
            >
              <Timer className="w-3 h-3 shrink-0" />
              <span>
                {isClosed
                  ? 'تکمیل و پاسخ‌دهی شده'
                  : `انتظار: تا ${toPersianNumbers(slaHours)} ساعت کاری`}
              </span>
            </span>
          </div>
        </div>

        {/* Sleek Horizontal Connected Stepper */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {steps.map(step => {
            const isDone = currentStep > step.id || (step.id === 4 && isClosed);
            const isActive = currentStep === step.id && !isClosed;
            return (
              <div
                key={step.id}
                title={step.sub}
                className={`relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition-colors ${
                  isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                    : isActive
                    ? 'bg-amber-500/12 border-amber-500/45 text-amber-950 dark:text-amber-100 ring-1 ring-amber-400/30'
                    : 'bg-white/80 dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-400 dark:text-slate-500'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md text-[10px] font-black font-mono tabular-nums flex items-center justify-center shrink-0 ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : toPersianNumbers(step.id)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-extrabold truncate leading-tight">
                    {step.label}
                  </div>
                  <div className="text-[9.5px] opacity-75 truncate leading-tight mt-0.5">
                    {step.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ۲. نوار فشرده پیوست مدارک (بازشدنی به انتخاب کاربر تا فضای گفتگو بسته نشود) */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setShowAttachmentsDrawer(prev => !prev)}
            className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            <Paperclip className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              فایل‌ها و مدارک پیوست ({toPersianNumbers(attachments.length)} فایل)
            </span>
            {showAttachmentsDrawer ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          {request.status !== 'archived' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileUpload}
                className="hidden"
                accept={CARTABLE_FILE_ACCEPT}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-black flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
              >
                {uploading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>{uploading ? 'در حال ذخیره...' : 'پیوست مدرک جدید'}</span>
              </button>
            </div>
          )}
        </div>

        {showAttachmentsDrawer && (
          <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {attachments.length === 0 ? (
              <p className="text-[11px] text-slate-400">
                هنوز فایل یا مدرکی به این درخواست پیوست نشده است. (فرمت‌های مجاز: تصویر، PDF و Word)
              </p>
            ) : (
              <CartableAttachmentList attachments={attachments} compact />
            )}
          </div>
        )}
      </div>
    </div>
  );
};
