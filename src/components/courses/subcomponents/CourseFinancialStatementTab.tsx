import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  RefreshCw,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  Tag,
  CreditCard,
  Landmark,
  FileText,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Receipt,
  AlertCircle,
} from 'lucide-react';
import {
  Course,
  CourseEnrollment,
  CourseInstallmentRecord,
} from '../../../types';
import { toPersianNumbers } from '../../../utils/persianNumbers';
import { api } from '../../../services/apiClient';

interface CourseFinancialStatementTabProps {
  course: Course;
  enrollments: CourseEnrollment[];
  sessionsCount: number;
  hideNationalId?: boolean;
  onInspectReceipt: (enrollment: CourseEnrollment) => void;
  onOpenBuilder: (course: Course) => void;
}

interface ComputedEnrollmentFinance {
  enrollment: CourseEnrollment;
  installments: CourseInstallmentRecord[];
  originalFee: number;
  discountAmount: number;
  finalPayable: number;
  confirmedPaid: number;
  pendingReviewAmount: number;
  remainingBalance: number;
  isRemoved: boolean;
  hasDiscount: boolean;
  effectiveChannelLabel: string;
}

function formatToman(amount: number): string {
  const safe = Math.max(0, Math.round(Number(amount || 0)));
  return toPersianNumbers(safe.toLocaleString('fa-IR'));
}

function formatShamsiDate(isoOrRaw?: string): string {
  if (!isoOrRaw) return '—';
  if (/^[\u06F0-\u06F9\d]{4}[/-]/.test(isoOrRaw) && !isoOrRaw.includes('T')) {
    return toPersianNumbers(isoOrRaw);
  }
  const d = new Date(isoOrRaw);
  if (Number.isNaN(d.getTime())) return toPersianNumbers(isoOrRaw);
  return d.toLocaleDateString('fa-IR');
}

function paymentMethodLabel(method?: string): string {
  if (method === 'online_gateway') return 'درگاه آنلاین شاپرک';
  if (method === 'bank_receipt') return 'فیش بانکی / کارت‌به‌کارت';
  return 'ثبت سیستمی / رایگان';
}

function installmentStatusMeta(status: CourseInstallmentRecord['status']): {
  label: string;
  cls: string;
} {
  switch (status) {
    case 'paid':
      return {
        label: 'پرداخت و تاییدشده',
        cls: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
      };
    case 'awaiting_verification':
      return {
        label: 'در انتظار بررسی فیش',
        cls: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/25',
      };
    case 'overdue':
      return {
        label: 'سررسید گذشته',
        cls: 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/25',
      };
    case 'rejected':
      return {
        label: 'فیش رد شده',
        cls: 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/25',
      };
    default:
      return {
        label: 'در انتظار پرداخت',
        cls: 'text-slate-600 dark:text-slate-300 bg-slate-500/10 border-slate-500/20',
      };
  }
}

export const CourseFinancialStatementTab: React.FC<CourseFinancialStatementTabProps> = ({
  course,
  enrollments: propEnrollments,
  sessionsCount,
  hideNationalId = false,
  onInspectReceipt,
  onOpenBuilder,
}) => {
  const [liveEnrollments, setLiveEnrollments] = useState<CourseEnrollment[] | null>(null);
  const [liveInstallments, setLiveInstallments] = useState<CourseInstallmentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'pending_review' | 'rejected'>('all');
  const [discountFilter, setDiscountFilter] = useState<'all' | 'with_discount' | 'no_discount'>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | 'online_gateway' | 'bank_receipt' | 'installment'>('all');
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  const fetchFinancialData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [enrRes, instRes] = await Promise.all([
        api.getCourseEnrollments(course.id),
        api.getAdminCourseInstallments({ courseId: course.id }).catch(() => ({ items: [], summary: null })),
      ]);
      if (Array.isArray(enrRes)) {
        setLiveEnrollments(enrRes);
      }
      if (Array.isArray(instRes?.items)) {
        setLiveInstallments(instRes.items);
      }
    } catch (err: any) {
      setLoadError(err?.message || 'خطا در دریافت به‌روزرسانی صورت‌حساب مالی دوره');
    } finally {
      setLoading(false);
    }
  }, [course.id]);

  useEffect(() => {
    fetchFinancialData();
  }, [fetchFinancialData]);

  const sourceEnrollments = useMemo(() => {
    const base = liveEnrollments ?? propEnrollments;
    return base.filter(e => e.courseId === course.id);
  }, [liveEnrollments, propEnrollments, course.id]);

  // Index installments by enrollmentId
  const installmentsByEnrollment = useMemo(() => {
    const map = new Map<string, CourseInstallmentRecord[]>();
    for (const inst of liveInstallments) {
      if (inst.courseId !== course.id) continue;
      const list = map.get(inst.enrollmentId) || [];
      list.push(inst);
      map.set(inst.enrollmentId, list);
    }
    for (const enr of sourceEnrollments) {
      if (Array.isArray(enr.installments) && enr.installments.length > 0 && !map.has(enr.id)) {
        map.set(enr.id, enr.installments);
      }
    }
    map.forEach((list, key) => {
      map.set(
        key,
        [...list].sort((a, b) => a.installmentNumber - b.installmentNumber)
      );
    });
    return map;
  }, [liveInstallments, sourceEnrollments, course.id]);

  const computedRows: ComputedEnrollmentFinance[] = useMemo(() => {
    return sourceEnrollments.map(enr => {
      const insts = installmentsByEnrollment.get(enr.id) || [];
      const discountAmount = Math.max(0, Number(enr.discountAmount || 0));
      const rawOriginal =
        enr.originalAmount && enr.originalAmount > 0
          ? Number(enr.originalAmount)
          : Number(course.price || enr.finalTotalAmount || enr.amountPaid || 0);
      const finalPayable =
        enr.finalTotalAmount !== undefined && enr.finalTotalAmount >= 0 && (enr.finalTotalAmount > 0 || discountAmount > 0 || course.price === 0)
          ? Number(enr.finalTotalAmount)
          : Math.max(0, rawOriginal - discountAmount);

      let confirmedPaid = 0;
      let pendingReviewAmount = 0;

      if (enr.paymentStatus === 'rejected') {
        confirmedPaid = 0;
        pendingReviewAmount = 0;
      } else if (insts.length > 0) {
        confirmedPaid = insts
          .filter(i => i.status === 'paid')
          .reduce((s, i) => s + Math.max(0, Number(i.amount || 0)), 0);
        pendingReviewAmount = insts
          .filter(i => i.status === 'awaiting_verification')
          .reduce((s, i) => s + Math.max(0, Number(i.amount || 0)), 0);
      } else if (enr.paymentStatus === 'confirmed') {
        confirmedPaid = Math.max(0, Number(enr.amountPaid || 0));
      } else if (enr.paymentStatus === 'pending_review') {
        pendingReviewAmount = Math.max(0, Number(enr.amountPaid || finalPayable || 0));
      }

      const remainingBalance =
        enr.paymentStatus === 'rejected'
          ? 0
          : Math.max(0, finalPayable - confirmedPaid - pendingReviewAmount);

      const hasDiscount = Boolean(enr.discountCode && enr.discountCode.trim()) || discountAmount > 0;

      // Determine payment channel label (checking if installments used mixed channels)
      let effectiveChannelLabel = paymentMethodLabel(enr.paymentMethod);
      if (finalPayable === 0 && rawOriginal === 0) {
        effectiveChannelLabel = 'ثبت‌نام رایگان';
      } else if (finalPayable === 0 && hasDiscount) {
        effectiveChannelLabel = 'تخفیف ۱۰۰٪ (کد تخفیف)';
      } else if (insts.length > 0) {
        const paidMethods = Array.from(
          new Set(insts.map(i => i.paymentMethod).filter(Boolean))
        ) as Array<'online_gateway' | 'bank_receipt'>;
        if (paidMethods.length > 1) {
          effectiveChannelLabel = 'ترکیبی (درگاه آنلاین + فیش بانکی)';
        } else if (paidMethods.length === 1) {
          effectiveChannelLabel = paymentMethodLabel(paidMethods[0]);
        }
      }

      return {
        enrollment: enr,
        installments: insts,
        originalFee: rawOriginal,
        discountAmount,
        finalPayable,
        confirmedPaid,
        pendingReviewAmount,
        remainingBalance,
        isRemoved: enr.classStatus === 'removed',
        hasDiscount,
        effectiveChannelLabel,
      };
    });
  }, [sourceEnrollments, installmentsByEnrollment, course.price]);

  // Global Course Totals (always computed across ALL course enrollments)
  const courseTotals = useMemo(() => {
    const activeValidRows = computedRows.filter(r => r.enrollment.paymentStatus !== 'rejected');
    const totalOriginalFee = activeValidRows.reduce((s, r) => s + r.originalFee, 0);
    const totalDiscountGiven = activeValidRows.reduce((s, r) => s + r.discountAmount, 0);
    const totalNetPayable = activeValidRows.reduce((s, r) => s + r.finalPayable, 0);
    const totalConfirmedCollected = computedRows.reduce((s, r) => s + r.confirmedPaid, 0);
    const totalPendingReview = computedRows.reduce((s, r) => s + r.pendingReviewAmount, 0);
    const totalRemainingInstallments = activeValidRows.reduce((s, r) => s + r.remainingBalance, 0);
    const discountUsersCount = activeValidRows.filter(r => r.hasDiscount).length;
    const confirmedEnrollmentsCount = computedRows.filter(r => r.enrollment.paymentStatus === 'confirmed').length;
    const pendingEnrollmentsCount = computedRows.filter(
      r => r.enrollment.paymentStatus === 'pending_review' || r.pendingReviewAmount > 0
    ).length;
    const installmentEnrollmentsCount = activeValidRows.filter(
      r => r.enrollment.paymentPlanType === 'installment' || r.installments.length > 0
    ).length;
    const collectionRate =
      totalNetPayable > 0 ? Math.min(100, Math.round((totalConfirmedCollected / totalNetPayable) * 100)) : 100;

    return {
      totalCount: computedRows.length,
      validCount: activeValidRows.length,
      totalOriginalFee,
      totalDiscountGiven,
      totalNetPayable,
      totalConfirmedCollected,
      totalPendingReview,
      totalRemainingInstallments,
      discountUsersCount,
      confirmedEnrollmentsCount,
      pendingEnrollmentsCount,
      installmentEnrollmentsCount,
      collectionRate,
    };
  }, [computedRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return computedRows.filter(row => {
      const e = row.enrollment;
      if (statusFilter !== 'all' && e.paymentStatus !== statusFilter) return false;
      if (discountFilter === 'with_discount' && !row.hasDiscount) return false;
      if (discountFilter === 'no_discount' && row.hasDiscount) return false;
      if (methodFilter === 'online_gateway' && e.paymentMethod !== 'online_gateway') return false;
      if (methodFilter === 'bank_receipt' && e.paymentMethod !== 'bank_receipt') return false;
      if (methodFilter === 'installment' && e.paymentPlanType !== 'installment' && row.installments.length === 0) {
        return false;
      }

      if (q) {
        const haystacks = [
          e.userName,
          e.userPhone,
          !hideNationalId ? e.userNationalId : '',
          e.trackingCode,
          e.discountCode || '',
          e.receiptBankName || '',
          ...row.installments.map(i => `${i.trackingCode || ''} ${i.receiptBankName || ''}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystacks.includes(q)) return false;
      }
      return true;
    });
  }, [computedRows, searchQuery, statusFilter, discountFilter, methodFilter, hideNationalId]);

  const filteredTotals = useMemo(() => {
    const valid = filteredRows.filter(r => r.enrollment.paymentStatus !== 'rejected');
    return {
      originalFee: valid.reduce((s, r) => s + r.originalFee, 0),
      discountAmount: valid.reduce((s, r) => s + r.discountAmount, 0),
      finalPayable: valid.reduce((s, r) => s + r.finalPayable, 0),
      confirmedPaid: filteredRows.reduce((s, r) => s + r.confirmedPaid, 0),
      pendingReviewAmount: filteredRows.reduce((s, r) => s + r.pendingReviewAmount, 0),
      remainingBalance: valid.reduce((s, r) => s + r.remainingBalance, 0),
    };
  }, [filteredRows]);

  const toggleRowExpand = (id: string) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleInspectInstallmentReceipt = (enr: CourseEnrollment, inst: CourseInstallmentRecord) => {
    onInspectReceipt({
      ...enr,
      id: `inst_preview_${inst.id}`,
      trackingCode: inst.trackingCode || enr.trackingCode,
      amountPaid: inst.amount,
      receiptFileUrl: inst.receiptFileUrl,
      receiptBankName: inst.receiptBankName || enr.receiptBankName,
      receiptDate: inst.receiptDate || inst.dueDateJalali,
      paymentStatus:
        inst.status === 'paid'
          ? 'confirmed'
          : inst.status === 'awaiting_verification'
          ? 'pending_review'
          : 'rejected',
      adminNote: `${inst.title} (${installmentStatusMeta(inst.status).label})${inst.adminNote ? ` · ${inst.adminNote}` : ''}`,
    });
  };

  const handleExportCsv = () => {
    const headers = [
      'ردیف',
      'نام و نام خانوادگی',
      'نقش',
      'شماره تماس',
      ...(hideNationalId ? [] : ['کد ملی']),
      'وضعیت کلاسی',
      'تاریخ ثبت نام',
      'کد تخفیف',
      'مبلغ تخفیف (تومان)',
      'شهریه پایه (تومان)',
      'مبلغ قابل پرداخت (تومان)',
      'نحوه تسویه',
      'طریقه واریز',
      'واریزی قطعی (تومان)',
      'در انتظار تایید (تومان)',
      'مانده اقساط (تومان)',
      'وضعیت پرداخت',
      'کد پیگیری',
      'بانک یا درگاه',
      'تاریخ فیش',
      'فایل مستند',
    ];

    const escapeCsv = (val: string | number | undefined) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const rowsCsv = filteredRows.map((row, idx) => {
      const e = row.enrollment;
      return [
        idx + 1,
        e.userName,
        e.userRoleTitle || 'دانش‌آموخته',
        e.userPhone,
        ...(hideNationalId ? [] : [e.userNationalId || '']),
        row.isRemoved ? 'حذف شده از کلاس (سابقه مالی محفوظ)' : 'فعال در کلاس',
        formatShamsiDate(e.enrolledAt),
        row.hasDiscount ? e.discountCode || 'تخفیف اعمال شده' : 'بدون کد تخفیف',
        row.discountAmount,
        row.originalFee,
        row.finalPayable,
        e.paymentPlanType === 'installment' ? 'اقساطی' : row.finalPayable === 0 ? 'رایگان' : 'نقدی یکجا',
        row.effectiveChannelLabel,
        row.confirmedPaid,
        row.pendingReviewAmount,
        row.remainingBalance,
        e.paymentStatus === 'confirmed'
          ? 'واریز قطعی'
          : e.paymentStatus === 'pending_review'
          ? 'در انتظار بررسی فیش'
          : 'رد شده',
        e.trackingCode,
        e.receiptBankName || '—',
        e.receiptDate || '—',
        e.receiptFileUrl ? 'دارای تصویر فیش پیوست' : e.paymentMethod === 'online_gateway' ? 'تراکنش الکترونیکی' : 'بدون فایل',
      ]
        .map(escapeCsv)
        .join(',');
    });

    const summaryCsv = [
      'جمع کل',
      `${filteredRows.length} نفر`,
      '',
      '',
      ...(hideNationalId ? [] : ['']),
      '',
      '',
      '',
      filteredTotals.discountAmount,
      filteredTotals.originalFee,
      filteredTotals.finalPayable,
      '',
      '',
      filteredTotals.confirmedPaid,
      filteredTotals.pendingReviewAmount,
      filteredTotals.remainingBalance,
      '',
      '',
      '',
      '',
      '',
    ]
      .map(escapeCsv)
      .join(',');

    const bom = '\uFEFF';
    const csvContent = bom + [headers.map(escapeCsv).join(','), ...rowsCsv, summaryCsv].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `course-financial-statement-${course.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 1. Executive Financial Summary Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>صورت‌حساب جامع و شفاف مالی دوره</span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              گزارش دقیق ثبت‌نام‌ها، کدهای تخفیف، مبالغ واریزی، روش پرداخت و مستندات مالی این دوره
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchFinancialData}
              disabled={loading}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>بازخوانی صورت‌حساب</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRows.length === 0}
              className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>خروجی اکسل (CSV)</span>
            </button>
          </div>
        </div>

        {loadError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* KPI 1: Total Confirmed Collected */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-1">
            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 block">
              مجموع واریزی‌های قطعی دوره
            </span>
            <strong className="text-lg font-black text-emerald-700 dark:text-emerald-300 tabular-nums block">
              {formatToman(courseTotals.totalConfirmedCollected)} تومان
            </strong>
            <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 tabular-nums">
              <span>{toPersianNumbers(courseTotals.confirmedEnrollmentsCount)} ثبت‌نام تاییدشده</span>
              <span aria-hidden="true"> · </span>
              <span>وصولی {toPersianNumbers(courseTotals.collectionRate)}٪</span>
            </div>
          </div>

          {/* KPI 2: Discounts Applied */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block">
              جمع تخفیف‌های اعمال‌شده
            </span>
            <strong className="text-lg font-black text-slate-900 dark:text-white tabular-nums block">
              {formatToman(courseTotals.totalDiscountGiven)} تومان
            </strong>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{toPersianNumbers(courseTotals.discountUsersCount)} استفاده از کد تخفیف</span>
              <span aria-hidden="true"> · </span>
              <span>از {toPersianNumbers(courseTotals.totalCount)} پرونده</span>
            </div>
          </div>

          {/* KPI 3: Pending Receipt Verification */}
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-1">
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 block">
              مبالغ در انتظار بررسی فیش
            </span>
            <strong className="text-lg font-black text-amber-700 dark:text-amber-300 tabular-nums block">
              {formatToman(courseTotals.totalPendingReview)} تومان
            </strong>
            <div className="text-[11px] text-amber-700/80 dark:text-amber-400/80 tabular-nums">
              <span>{toPersianNumbers(courseTotals.pendingEnrollmentsCount)} مورد منتظر تایید مدیر</span>
            </div>
          </div>

          {/* KPI 4: Remaining Installments & Net Expected */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block">
              مانده اقساط و تعهدات آتی
            </span>
            <strong className="text-lg font-black text-slate-900 dark:text-white tabular-nums block">
              {formatToman(courseTotals.totalRemainingInstallments)} تومان
            </strong>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{toPersianNumbers(courseTotals.installmentEnrollmentsCount)} ثبت‌نام اقساطی</span>
              <span aria-hidden="true"> · </span>
              <span>جمع قابل وصول: {formatToman(courseTotals.totalNetPayable)} ت</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Search & Filter Controls */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={
              hideNationalId
                ? 'جستجو بر اساس نام، شماره تماس، کد پیگیری، کد تخفیف یا بانک...'
                : 'جستجو بر اساس نام، کد ملی، تلفن، کد پیگیری، کد تخفیف یا بانک...'
            }
            className="w-full pr-9 pl-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="all">همه وضعیت‌های واریز</option>
            <option value="confirmed">فقط واریز قطعی</option>
            <option value="pending_review">در انتظار بررسی فیش</option>
            <option value="rejected">رد شده</option>
          </select>

          <select
            value={discountFilter}
            onChange={e => setDiscountFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="all">همه (با/بدون تخفیف)</option>
            <option value="with_discount">دارای کد تخفیف</option>
            <option value="no_discount">بدون کد تخفیف</option>
          </select>

          <select
            value={methodFilter}
            onChange={e => setMethodFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="all">همه طرق پرداخت</option>
            <option value="online_gateway">درگاه آنلاین شاپرک</option>
            <option value="bank_receipt">فیش بانکی / کارت‌به‌کارت</option>
            <option value="installment">پرداخت اقساطی</option>
          </select>
        </div>
      </div>

      {/* 3. Detailed Financial Ledger Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-900">
        <table className="w-full text-right text-xs border-collapse">
          <thead className="bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 font-black border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="p-3 whitespace-nowrap">#</th>
              <th className="p-3 min-w-[180px]">ثبت‌نام‌کننده</th>
              <th className="p-3 min-w-[165px]">وضعیت کد تخفیف</th>
              <th className="p-3 min-w-[165px]">طریقه و نوع واریز</th>
              <th className="p-3 min-w-[175px]">مبلغ واریز و مانده</th>
              <th className="p-3 min-w-[210px]">مستندات واریز و فیش</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading && sourceEnrollments.length === 0 ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <tr key={`sk_${idx}`} className="animate-pulse">
                  <td colSpan={6} className="p-4">
                    <div className="h-8 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  </td>
                </tr>
              ))
            ) : filteredRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center text-slate-500 dark:text-slate-400">
                  <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="font-bold">
                    {sourceEnrollments.length === 0
                      ? 'هنوز هیچ ثبت‌نامی برای این دوره در سیستم ثبت نشده است.'
                      : 'هیچ رکورد مالی با فیلترهای انتخاب‌شده یافت نشد.'}
                  </p>
                </td>
              </tr>
            ) : (
              filteredRows.map((row, index) => {
                const e = row.enrollment;
                const isExpanded = Boolean(expandedRows[e.id]);
                const hasInstallments = row.installments.length > 0;
                const paidInstCount = row.installments.filter(i => i.status === 'paid').length;

                return (
                  <React.Fragment key={e.id}>
                    <tr
                      className={`align-top transition-colors ${
                        row.isRemoved
                          ? 'bg-rose-50/40 dark:bg-rose-950/10'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {/* Column 0: Index */}
                      <td className="p-3 font-mono font-bold text-slate-400 tabular-nums">
                        {toPersianNumbers(index + 1)}
                      </td>

                      {/* Column 1: Registrant */}
                      <td className="p-3 space-y-1">
                        <div className="font-black text-slate-900 dark:text-white text-[13px]">
                          {e.userName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                          <span>{e.userRoleTitle || 'دانش‌آموخته'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{toPersianNumbers(e.userPhone)}</span>
                        </div>
                        {!hideNationalId && e.userNationalId && (
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                            کد ملی: {toPersianNumbers(e.userNationalId)}
                          </div>
                        )}
                        <div className="text-[10px] text-slate-400 tabular-nums">
                          تاریخ ثبت‌نام: {formatShamsiDate(e.enrolledAt)}
                        </div>
                        {row.isRemoved && (
                          <div className="text-[10px] font-bold text-rose-700 dark:text-rose-300 pt-0.5">
                            حذف‌شده از کلاس (سابقه مالی محفوظ)
                          </div>
                        )}
                      </td>

                      {/* Column 2: Discount Code Usage */}
                      <td className="p-3 space-y-1 tabular-nums">
                        {row.hasDiscount ? (
                          <>
                            <div className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-black">
                              <Tag className="w-3.5 h-3.5 shrink-0" />
                              <span className="font-mono dir-ltr">{e.discountCode || 'تخفیف سیستمی'}</span>
                            </div>
                            <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                              کسر تخفیف: {formatToman(row.discountAmount)} تومان
                            </div>
                            <div className="text-[10px] text-slate-400">
                              شهریه پایه: {formatToman(row.originalFee)} ت
                              <span aria-hidden="true"> ← </span>
                              نهایی: {formatToman(row.finalPayable)} ت
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-slate-600 dark:text-slate-300 font-bold">
                              بدون کد تخفیف
                            </div>
                            <div className="text-[11px] text-slate-400">
                              شهریه مصوب: {row.originalFee > 0 ? `${formatToman(row.originalFee)} تومان` : 'رایگان'}
                            </div>
                          </>
                        )}
                      </td>

                      {/* Column 3: Payment Channel & Settlement Plan */}
                      <td className="p-3 space-y-1">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          {e.paymentMethod === 'online_gateway' ? (
                            <CreditCard className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                          ) : (
                            <Landmark className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          )}
                          <span>{row.effectiveChannelLabel}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {e.paymentPlanType === 'installment' || hasInstallments ? (
                            <span>
                              پرداخت اقساطی
                              {hasInstallments && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span>
                                    {toPersianNumbers(paidInstCount)} از {toPersianNumbers(row.installments.length)} قسط تسویه
                                  </span>
                                </>
                              )}
                            </span>
                          ) : row.finalPayable === 0 ? (
                            <span>تسویه کامل بدون هزینه</span>
                          ) : (
                            <span>پرداخت نقدی یکجا</span>
                          )}
                        </div>
                      </td>

                      {/* Column 4: Amounts & Status */}
                      <td className="p-3 space-y-1 tabular-nums">
                        {e.paymentStatus === 'confirmed' ? (
                          <div className="font-black text-emerald-700 dark:text-emerald-400 text-[13px] flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{formatToman(row.confirmedPaid)} تومان</span>
                          </div>
                        ) : e.paymentStatus === 'pending_review' ? (
                          <div className="font-black text-amber-700 dark:text-amber-300 text-[13px] flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{formatToman(row.pendingReviewAmount)} تومان</span>
                          </div>
                        ) : (
                          <div className="font-black text-rose-700 dark:text-rose-400 text-[13px] flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>۰ تومان (رد شده)</span>
                          </div>
                        )}

                        <div className="text-[11px] font-bold">
                          {e.paymentStatus === 'confirmed' ? (
                            <span className="text-emerald-700 dark:text-emerald-400">واریز قطعی و تاییدشده</span>
                          ) : e.paymentStatus === 'pending_review' ? (
                            <span className="text-amber-700 dark:text-amber-300">در انتظار بررسی فیش</span>
                          ) : (
                            <span className="text-rose-700 dark:text-rose-400">فیش رد شده / نامعتبر</span>
                          )}
                        </div>

                        {row.pendingReviewAmount > 0 && e.paymentStatus === 'confirmed' && (
                          <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                            قسط در انتظار تایید: {formatToman(row.pendingReviewAmount)} ت
                          </div>
                        )}

                        {row.remainingBalance > 0 && (
                          <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                            مانده باقیمانده: {formatToman(row.remainingBalance)} ت از {formatToman(row.finalPayable)} ت
                          </div>
                        )}
                      </td>

                      {/* Column 5: Payment Documentation & Receipt Preview */}
                      <td className="p-3 space-y-1.5">
                        <div className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums text-[11px]">
                          رهگیری: {toPersianNumbers(e.trackingCode || '—')}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span>{e.receiptBankName || (e.paymentMethod === 'online_gateway' ? 'درگاه پرداخت شاپرک' : 'بانک مبدأ')}</span>
                          {e.receiptDate && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{toPersianNumbers(e.receiptDate)}</span>
                            </>
                          )}
                        </div>
                        {e.reviewedBy && (
                          <div className="text-[10px] text-slate-400">
                            بررسی توسط: {e.reviewedBy}
                          </div>
                        )}
                        {e.adminNote && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[230px]" title={e.adminNote}>
                            توضیح: {e.adminNote}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {e.receiptFileUrl ? (
                            <button
                              type="button"
                              onClick={() => onInspectReceipt(e)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>مشاهده فیش واریزی</span>
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              {e.paymentMethod === 'online_gateway'
                                ? 'مستند سیستمی تراکنش بانکی (بدون فیش کاغذی)'
                                : 'بدون تصویر فیش پیوست'}
                            </span>
                          )}

                          {hasInstallments && (
                            <button
                              type="button"
                              onClick={() => toggleRowExpand(e.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              <span>ریز اقساط ({toPersianNumbers(row.installments.length)})</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {/* Expandable Installments Sub-Ledger */}
                    {hasInstallments && isExpanded && (
                      <tr className="bg-slate-50/90 dark:bg-slate-950/70">
                        <td colSpan={6} className="p-3 sm:px-6">
                          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                            <table className="w-full text-right text-[11px]">
                              <thead className="bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                                <tr>
                                  <th className="p-2.5">قسط</th>
                                  <th className="p-2.5">سررسید</th>
                                  <th className="p-2.5">مبلغ قسط</th>
                                  <th className="p-2.5">وضعیت</th>
                                  <th className="p-2.5">طریقه پرداخت</th>
                                  <th className="p-2.5">مستند واریز</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {row.installments.map(inst => {
                                  const st = installmentStatusMeta(inst.status);
                                  return (
                                    <tr key={inst.id}>
                                      <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                                        {toPersianNumbers(inst.title || `قسط ${inst.installmentNumber}`)}
                                      </td>
                                      <td className="p-2.5 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                        {toPersianNumbers(inst.dueDateJalali || inst.dueDateIso)}
                                      </td>
                                      <td className="p-2.5 font-black tabular-nums text-slate-900 dark:text-white">
                                        {formatToman(inst.amount)} تومان
                                      </td>
                                      <td className="p-2.5">
                                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold inline-block whitespace-nowrap ${st.cls}`}>
                                          {st.label}
                                        </span>
                                      </td>
                                      <td className="p-2.5 text-slate-600 dark:text-slate-300">
                                        {inst.paymentMethod ? paymentMethodLabel(inst.paymentMethod) : 'هنوز پرداخت نشده'}
                                      </td>
                                      <td className="p-2.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                          {inst.trackingCode ? (
                                            <span className="font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums">
                                              {toPersianNumbers(inst.trackingCode)}
                                              {inst.receiptBankName ? ` · ${inst.receiptBankName}` : ''}
                                            </span>
                                          ) : (
                                            <span className="text-slate-400">—</span>
                                          )}
                                          {inst.receiptFileUrl && (
                                            <button
                                              type="button"
                                              onClick={() => handleInspectInstallmentReceipt(e, inst)}
                                              className="px-2 py-1 rounded-md bg-slate-900 dark:bg-slate-800 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                            >
                                              <Eye className="w-3 h-3" />
                                              <span>مشاهده فیش قسط</span>
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>

          {/* Grand Total Summary Footer */}
          {filteredRows.length > 0 && (
            <tfoot className="bg-slate-100/90 dark:bg-slate-800/90 border-t-2 border-slate-300 dark:border-slate-700 font-black text-slate-900 dark:text-white tabular-nums">
              <tr>
                <td className="p-3.5" colSpan={2}>
                  <div className="text-xs font-black">
                    جمع کل صورت‌حساب ({toPersianNumbers(filteredRows.length)} ثبت‌نام)
                  </div>
                  {filteredRows.length !== courseTotals.totalCount && (
                    <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                      مجموع کل دوره ({toPersianNumbers(courseTotals.totalCount)} نفر): {formatToman(courseTotals.totalConfirmedCollected)} تومان واریزی قطعی
                    </div>
                  )}
                </td>
                <td className="p-3.5">
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">
                    جمع تخفیف‌ها: <span className="text-emerald-700 dark:text-emerald-400">{formatToman(filteredTotals.discountAmount)} ت</span>
                  </div>
                  <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                    شهریه پایه کل: {formatToman(filteredTotals.originalFee)} ت
                  </div>
                </td>
                <td className="p-3.5">
                  <div className="text-[11px] text-slate-600 dark:text-slate-300">
                    کل قابل پرداخت:
                  </div>
                  <div className="text-xs font-black mt-0.5">
                    {formatToman(filteredTotals.finalPayable)} تومان
                  </div>
                </td>
                <td className="p-3.5 bg-emerald-500/10 dark:bg-emerald-950/40">
                  <div className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                    مجموع واریزی‌های قطعی:
                  </div>
                  <div className="text-sm font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {formatToman(filteredTotals.confirmedPaid)} تومان
                  </div>
                </td>
                <td className="p-3.5">
                  <div className="text-[11px] text-amber-700 dark:text-amber-300">
                    در انتظار تایید: {formatToman(filteredTotals.pendingReviewAmount)} تومان
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    مانده اقساط: {formatToman(filteredTotals.remainingBalance)} تومان
                  </div>
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* 4. General Course Specifications (Preserved & Refreshed) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <h4 className="font-black text-slate-900 dark:text-white text-xs sm:text-sm">
            مشخصات کلی، اساتید و جلسات دوره
          </h4>
          <button
            type="button"
            onClick={() => onOpenBuilder(course)}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
            <span>ویرایش کامل ساختار، اساتید و جلسات در سازنده دوره</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">اساتید دوره:</span>
            <strong className="text-slate-900 dark:text-white">
              {course.instructors && course.instructors.length > 0
                ? course.instructors.map(i => i.fullName).join('، ')
                : course.instructor}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">شهریه رسمی:</span>
            <strong className="text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
              {course.price > 0 ? `${formatToman(course.price)} تومان` : 'رایگان'}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">تعداد جلسات / ساعت:</span>
            <strong className="text-slate-900 dark:text-white tabular-nums">
              {toPersianNumbers(sessionsCount)} جلسه · {toPersianNumbers(course.hours)} ساعت
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">شیوه پرداخت مجاز:</span>
            <strong className="text-slate-900 dark:text-white">
              {course.allowedPaymentMethod === 'both'
                ? 'درگاه شتاب + فیش'
                : course.allowedPaymentMethod === 'gateway_only'
                ? 'فقط درگاه آنلاین'
                : 'فقط فیش بانکی'}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">وضعیت برگزاری:</span>
            <strong className="text-slate-900 dark:text-white">
              {course.status === 'enrolling'
                ? 'در حال ثبت‌نام'
                : course.status === 'ongoing'
                ? 'در حال برگزاری'
                : 'آرشیو شده'}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">ظرفیت کل کلاس:</span>
            <strong className="text-slate-900 dark:text-white tabular-nums">
              {toPersianNumbers(course.capacity)} نفر
            </strong>
          </div>
        </div>

        <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800">
          <span className="text-slate-400 block text-[11px] mb-1">توضیحات دوره:</span>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{course.description}</p>
        </div>
      </div>
    </div>
  );
};
