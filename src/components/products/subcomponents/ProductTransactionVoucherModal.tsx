import React from 'react';
import { Product, ProductOrder, ProductsStoreConfig } from '../../../types';
import { toPersianNumbers } from '../../../utils/persianNumbers';
import {
  DELIVERY_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatTomans,
} from './productUiHelpers';
import {
  X,
  Printer,
  Download,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Clock,
  XCircle,
} from 'lucide-react';

interface ProductTransactionVoucherModalProps {
  order: ProductOrder | null;
  product?: Product | null;
  storeConfig?: ProductsStoreConfig;
  onClose: () => void;
}

export const ProductTransactionVoucherModal: React.FC<ProductTransactionVoucherModalProps> = ({
  order,
  onClose,
}) => {
  if (!order) return null;

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleDownloadHtmlVoucher = () => {
    const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>سند رسمی تراکنش سفارش ${order.trackingCode}</title>
<style>
  body { font-family: Tahoma, Arial, sans-serif; background: #f8fafc; color: #0f172a; padding: 32px; }
  .card { max-width: 680px; margin: 0 auto; background: #fff; border: 2px solid #cbd5e1; border-radius: 16px; overflow: hidden; }
  .head { background: #071e17; color: #fff; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; }
  .badge { background: #10b981; color: #fff; padding: 4px 12px; border-radius: 8px; font-size: 12px; font-weight: bold; }
  .body { padding: 24px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
  td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
  td.lbl { color: #64748b; width: 38%; }
  td.val { font-weight: bold; }
  .foot { margin-top: 20px; padding: 14px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; font-size: 12px; color: #065f46; }
</style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div>
        <div style="font-size:11px; color:#f3d078;">مرکز آموزش، پژوهش و انتشارات دانش‌آموختگان فقه و حقوق اسلامی</div>
        <h2 style="margin:6px 0 0; font-size:17px;">سند رسمی تراکنش و صورت‌حساب سفارش</h2>
      </div>
      <span class="badge">${PAYMENT_STATUS_LABELS[order.paymentStatus]}</span>
    </div>
    <div class="body">
      <table>
        <tr><td class="lbl">کد رهگیری تراکنش / سفارش</td><td class="val">${toPersianNumbers(order.trackingCode)}</td></tr>
        <tr><td class="lbl">نام خریدار / عضو</td><td class="val">${order.userName} (${order.userRoleTitle || 'عضو سامانه'})</td></tr>
        <tr><td class="lbl">کد ملی / شماره تماس</td><td class="val">${toPersianNumbers(order.userNationalId || '—')} · ${toPersianNumbers(order.userPhone)}</td></tr>
        <tr><td class="lbl">عنوان اثر / محصول</td><td class="val">${order.productTitle}</td></tr>
        <tr><td class="lbl">نوع نسخه و نحوه تحویل</td><td class="val">${order.purchaseFormat === 'physical' ? 'نسخه فیزیکی' : 'نسخه دیجیتال'} — ${DELIVERY_METHOD_LABELS[order.deliveryMethod || 'digital_instant']}</td></tr>
        <tr><td class="lbl">درگاه / روش پرداخت</td><td class="val">${order.paymentMethod === 'online_gateway' ? (order.gatewayName || 'درگاه پرداخت الکترونیک') : `فیش بانکی (${order.receiptBankName || 'بانک'})`}</td></tr>
        <tr><td class="lbl">مبلغ پایه اثر</td><td class="val">${formatTomans(order.baseAmount ?? order.amountPaid)}</td></tr>
        <tr><td class="lbl">هزینه ارسال پستی / پیک</td><td class="val">${order.shippingFee ? formatTomans(order.shippingFee) : 'رایگان / بدون هزینه'}</td></tr>
        <tr><td class="lbl">مبلغ نهایی پرداخت‌شده</td><td class="val" style="color:#047857; font-size:15px;">${formatTomans(order.amountPaid)}</td></tr>
        <tr><td class="lbl">تاریخ و زمان ثبت تراکنش</td><td class="val">${formatDate(order.orderedAt)}</td></tr>
        ${order.reviewedBy ? `<tr><td class="lbl">مرجع تایید / ثبت</td><td class="val">${order.reviewedBy}</td></tr>` : ''}
      </table>
      <div class="foot">این سند به صورت خودکار از دفترکل تراکنش‌های سامانه صادر شده و جهت ارائه به واحد مالی و پیگیری سفارش معتبر است.</div>
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voucher-${order.trackingCode || order.id}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/85 backdrop-blur-sm overflow-hidden"
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-t-[26px] sm:rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        <div className="px-5 py-4 bg-gradient-to-l from-[#071E17] via-[#0D3226] to-[#08221A] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#F3D078]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>سند رسمی تراکنش و صورت‌حساب پرداخت</span>
            </div>
            <h3 className="text-sm sm:text-base font-black truncate">{order.productTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="p-2 min-h-[38px] min-w-[38px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Status Banner */}
          <div
            className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 ${
              order.paymentStatus === 'confirmed'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                : order.paymentStatus === 'rejected'
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-black">
              {order.paymentStatus === 'confirmed' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : order.paymentStatus === 'rejected' ? (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600 shrink-0" />
              )}
              <span>وضعیت تراکنش: {PAYMENT_STATUS_LABELS[order.paymentStatus]}</span>
            </div>
            <span className="font-mono font-black tabular-nums px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900 border border-current/15">
              کد رهگیری: {toPersianNumbers(order.trackingCode)}
            </span>
          </div>

          {/* Official Financial Ledger Grid */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            <div className="grid grid-cols-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60">
              <span className="text-slate-500 font-bold">خریدار و مشخصات هویتی</span>
              <span className="col-span-2 font-black text-slate-900 dark:text-white">
                {order.userName} ({order.userRoleTitle || 'عضو سامانه'})
              </span>
            </div>
            <div className="grid grid-cols-3 px-4 py-2.5">
              <span className="text-slate-500 font-bold">کد ملی / تماس</span>
              <span className="col-span-2 font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200">
                {toPersianNumbers(order.userNationalId || '—')} · {toPersianNumbers(order.userPhone)}
              </span>
            </div>
            <div className="grid grid-cols-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60">
              <span className="text-slate-500 font-bold">روش / درگاه پرداخت</span>
              <span className="col-span-2 font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  {order.paymentMethod === 'online_gateway'
                    ? order.gatewayName || 'درگاه پرداخت آنلاین شاپرک'
                    : `واریز فیش بانکی (${order.receiptBankName || 'بانک'})`}
                </span>
              </span>
            </div>
            <div className="grid grid-cols-3 px-4 py-2.5">
              <span className="text-slate-500 font-bold">نوع نسخه و تحویل</span>
              <span className="col-span-2 font-bold text-slate-900 dark:text-white">
                {order.purchaseFormat === 'physical' ? 'نسخه فیزیکی' : 'نسخه دیجیتال (فایل / PDF)'} —{' '}
                {DELIVERY_METHOD_LABELS[order.deliveryMethod || 'digital_instant']}
              </span>
            </div>
            <div className="grid grid-cols-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60">
              <span className="text-slate-500 font-bold">ریز مبلغ پرداختی</span>
              <span className="col-span-2 font-bold tabular-nums text-slate-800 dark:text-slate-200">
                مبلغ اثر: {formatTomans(order.baseAmount ?? order.amountPaid)}
                {order.shippingFee && order.shippingFee > 0 ? ` + هزینه ارسال: ${formatTomans(order.shippingFee)}` : ''}
              </span>
            </div>
            <div className="grid grid-cols-3 px-4 py-3 bg-emerald-50/70 dark:bg-emerald-950/25">
              <span className="font-black text-emerald-900 dark:text-emerald-300">جمع کل واریز قطعی</span>
              <span className="col-span-2 text-sm font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatTomans(order.amountPaid)}
              </span>
            </div>
            <div className="grid grid-cols-3 px-4 py-2.5">
              <span className="text-slate-500 font-bold">زمان ثبت سفارش</span>
              <span className="col-span-2 font-bold tabular-nums text-slate-800 dark:text-slate-200">
                {formatDate(order.orderedAt)}
              </span>
            </div>
            {order.reviewedBy && (
              <div className="grid grid-cols-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60">
                <span className="text-slate-500 font-bold">مرجع بررسی / تایید</span>
                <span className="col-span-2 font-bold text-slate-800 dark:text-slate-200">
                  {order.reviewedBy}
                </span>
              </div>
            )}
            {order.postalTrackingCode && (
              <div className="grid grid-cols-3 px-4 py-2.5">
                <span className="text-slate-500 font-bold">کد رهگیری مرسوله پستی</span>
                <span className="col-span-2 font-mono font-black tabular-nums text-emerald-700 dark:text-emerald-400">
                  {toPersianNumbers(order.postalTrackingCode)}
                </span>
              </div>
            )}
            {order.adminNote && (
              <div className="grid grid-cols-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60">
                <span className="text-slate-500 font-bold">توضیح واحد مالی / مدیر</span>
                <span className="col-span-2 text-slate-700 dark:text-slate-300">{order.adminNote}</span>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
          >
            بستن
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>چاپ</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHtmlVoucher}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود سند مالی</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
