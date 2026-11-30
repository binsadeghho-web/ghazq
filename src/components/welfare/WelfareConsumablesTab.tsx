import React, { useState, useMemo, useEffect } from 'react';
import {
  ShoppingBag,
  Plus,
  Minus,
  ShoppingCart,
  Truck,
  Store,
  Send,
  CheckCircle2,
  AlertCircle,
  Package,
  Search,
  History,
  CreditCard,
  ReceiptText,
  Upload,
  ArrowRight,
  Clock,
  ShieldCheck,
  XCircle,
  Download,
  FileCheck2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/apiClient';
import { ConsumableItem, ConsumableOrder, DeliveryMethodType } from '../../types';
import { DEFAULT_WELFARE_PORTAL_CONFIG } from '../../data/welfareData';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { formatIsoToJalali } from '../../utils/jalaliDate';
import { resolveConsumableImageUrl } from '../../data/showcaseImages';

const DELIVERY_LABELS: Record<DeliveryMethodType, string> = {
  in_person: 'تحویل حضوری در دفتر مجتمع',
  post: 'ارسال پستی (پیشتاز)',
  courier: 'ارسال با پیک اختصاصی',
};

function resolveConsumableImg(url?: string, title?: string): string {
  return resolveConsumableImageUrl(url, title);
}

function normalizeShippingLabel(ord: ConsumableOrder): { label: string; tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'stone' } {
  if (ord.approvalStatus === 'rejected' || ord.status === 'cancelled') {
    return { label: 'لغو و رد شده', tone: 'rose' };
  }
  if (ord.approvalStatus === 'pending_admin_approval') {
    return { label: 'در انتظار تایید سفارش', tone: 'amber' };
  }
  const raw = String(ord.shippingStatus || '').trim();
  if (ord.status === 'delivered' || raw === 'delivered' || raw.includes('تحویل داده')) {
    return { label: 'تحویل داده شد', tone: 'emerald' };
  }
  if (ord.status === 'dispatched' || raw === 'shipped' || raw.includes('ارسال') || raw.includes('پست')) {
    return { label: raw.includes('پست') ? raw : 'ارسال شده', tone: 'sky' };
  }
  if (ord.status === 'prepared' || raw === 'preparing' || raw.includes('آماده')) {
    return { label: 'در حال آماده‌سازی', tone: 'stone' };
  }
  return { label: 'در حال آماده‌سازی', tone: 'stone' };
}

function getOrderApprovalMeta(ord: ConsumableOrder): {
  label: string;
  tone: 'amber' | 'emerald' | 'sky' | 'rose';
  isConfirmed: boolean;
} {
  if (ord.approvalStatus === 'pending_admin_approval') {
    return { label: 'در حال بررسی و تایید مدیر', tone: 'amber', isConfirmed: false };
  }
  if (ord.approvalStatus === 'rejected') {
    return { label: 'رد شده توسط مدیر', tone: 'rose', isConfirmed: false };
  }
  if (ord.approvalStatus === 'approved') {
    return {
      label: ord.paymentMethod === 'receipt' ? 'تایید فیش و قطعی‌شده' : 'تایید و قطعی‌شده',
      tone: 'emerald',
      isConfirmed: true,
    };
  }
  return {
    label: ord.paymentMethod === 'gateway' ? 'پرداخت‌شده (درگاه آنلاین · قطعی)' : 'قطعی‌شده',
    tone: 'sky',
    isConfirmed: true,
  };
}

export const WelfareConsumablesTab: React.FC = () => {
  const {
    currentUser,
    consumables: rawConsumables,
    consumableOrders,
    welfarePortalConfig,
    placeConsumableOrder,
  } = useApp();

  const consumables = useMemo(
    () =>
      rawConsumables.filter((item) => {
        if (item.isActive === false) return false;
        if (currentUser?.role === 'customer' && item.visibleToCustomer === false) return false;
        return true;
      }),
    [rawConsumables, currentUser]
  );

  const checkoutConfig = useMemo(() => {
    const def = DEFAULT_WELFARE_PORTAL_CONFIG.consumablesCheckoutConfig!;
    const cur = welfarePortalConfig.consumablesCheckoutConfig;
    return {
      ...def,
      ...(cur || {}),
      paymentEnabled: typeof cur?.paymentEnabled === 'boolean' ? cur.paymentEnabled : def.paymentEnabled,
      allowGateway: typeof cur?.allowGateway === 'boolean' ? cur.allowGateway : def.allowGateway,
      allowReceiptUpload: typeof cur?.allowReceiptUpload === 'boolean' ? cur.allowReceiptUpload : def.allowReceiptUpload,
    };
  }, [welfarePortalConfig.consumablesCheckoutConfig]);

  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'orders'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethodType>('post');
  const [deliveryAddress, setDeliveryAddress] = useState<string>(
    (currentUser as any)?.residentialAddress || ''
  );

  // Checkout payment step state
  const [checkoutStep, setCheckoutStep] = useState<'delivery' | 'payment'>('delivery');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'gateway' | 'receipt'>(() =>
    checkoutConfig.allowGateway ? 'gateway' : 'receipt'
  );
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  const [receiptFileName, setReceiptFileName] = useState<string>('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  // Orders history filter & receipt download state
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'approved' | 'gateway' | 'rejected'>('all');
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (selectedPaymentMethod === 'gateway' && !checkoutConfig.allowGateway && checkoutConfig.allowReceiptUpload) {
      setSelectedPaymentMethod('receipt');
    } else if (selectedPaymentMethod === 'receipt' && !checkoutConfig.allowReceiptUpload && checkoutConfig.allowGateway) {
      setSelectedPaymentMethod('gateway');
    }
  }, [checkoutConfig.allowGateway, checkoutConfig.allowReceiptUpload, selectedPaymentMethod]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(consumables.map((c) => c.category).filter(Boolean)))],
    [consumables]
  );

  const filteredItems = useMemo(
    () =>
      consumables.filter((item) => {
        const matchSearch =
          !searchQuery.trim() ||
          (item.title || '').includes(searchQuery) ||
          (item.description || '').includes(searchQuery);
        const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
        return matchSearch && matchCat;
      }),
    [consumables, searchQuery, selectedCategory]
  );

  const cartItems = useMemo(() => {
    return Object.entries(cartQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => {
        const item = consumables.find((c) => c.id === itemId);
        return item ? { item, qty } : null;
      })
      .filter(Boolean) as Array<{ item: ConsumableItem; qty: number }>;
  }, [cartQuantities, consumables]);

  useEffect(() => {
    if (cartItems.length === 0) {
      setCheckoutStep('delivery');
    }
  }, [cartItems.length]);

  const allowedMethods = useMemo<DeliveryMethodType[]>(() => {
    const allMethods: DeliveryMethodType[] = ['in_person', 'post', 'courier'];
    if (cartItems.length === 0) return allMethods;
    return allMethods.filter((method) =>
      cartItems.every((ci) => {
        const list = ci.item.allowedDeliveryMethods;
        return !list || list.length === 0 || list.includes(method);
      })
    );
  }, [cartItems]);

  const effectiveDeliveryMethod: DeliveryMethodType = allowedMethods.includes(deliveryMethod)
    ? deliveryMethod
    : allowedMethods[0] || 'post';

  const cartTotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, { item, qty }) => sum + Number(item.cooperativePrice || item.memberPrice || 0) * qty,
        0
      ),
    [cartItems]
  );

  const updateQty = (item: ConsumableItem, delta: number) => {
    const isSoldOut = Boolean(item.showAsSoldOutInShowcase) || item.stock <= 0;
    if (isSoldOut && delta > 0) return;
    setCartQuantities((prev) => {
      const next = Math.max(0, Math.min(item.stock, (prev[item.id] || 0) + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[item.id];
      else copy[item.id] = next;
      return copy;
    });
  };

  const resolvedAddressForSubmit =
    effectiveDeliveryMethod === 'in_person'
      ? deliveryAddress.trim() ||
        welfarePortalConfig.contactsConfig?.address ||
        'تحویل حضوری در دفتر امور رفاهی مجتمع'
      : deliveryAddress.trim();

  const handleReceiptUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingReceipt(true);
    setFeedback(null);
    try {
      const res = await api.uploadFile(file, 'welfare_receipt');
      if (res?.url) {
        setReceiptUrl(res.url);
        setReceiptFileName(file.name);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'آپلود فایل فیش واریزی ناموفق بود.' });
    } finally {
      setUploadingReceipt(false);
    }
  };

  const submitFinalOrder = async (mode: 'gateway' | 'receipt' | 'none') => {
    if (cartItems.length === 0) return;
    if (!resolvedAddressForSubmit) {
      setFeedback({ type: 'error', text: 'لطفاً نشانی دقیق تحویل را وارد نمایید.' });
      return;
    }
    if (mode === 'receipt' && !receiptUrl) {
      setFeedback({ type: 'error', text: 'لطفاً تصویر یا فایل PDF فیش واریزی را بارگذاری نمایید.' });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await placeConsumableOrder(
        cartItems.map(({ item, qty }) => ({
          itemId: item.id,
          title: item.title || item.name || 'کالا',
          quantity: qty,
          unitPrice: Number(item.cooperativePrice || item.memberPrice || 0),
        })),
        resolvedAddressForSubmit,
        effectiveDeliveryMethod,
        {
          paymentMethod: mode,
          receiptUrl: mode === 'receipt' ? receiptUrl : undefined,
        }
      );
      setCartQuantities({});
      setReceiptUrl('');
      setReceiptFileName('');
      setCheckoutStep('delivery');
      setActiveSubTab('orders');

      if (created.approvalStatus === 'pending_admin_approval') {
        setFeedback({
          type: 'success',
          text:
            mode === 'receipt'
              ? 'سفارش و فیش واریزی شما ثبت شد و هم‌اکنون در وضعیت «در حال بررسی و تایید مدیر» قرار دارد.'
              : 'سفارش شما ثبت شد؛ با توجه به غیرفعال بودن درگاه پرداخت، وضعیت سفارش «در حال بررسی و تایید مدیر» است و پس از تایید قطعی می‌شود.',
        });
      } else {
        setFeedback({
          type: 'success',
          text: 'پرداخت آنلاین با موفقیت انجام شد و سفارش اقلام مصرفی شما قطعی گردید.',
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'خطا در ثبت سفارش کالا.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStepOneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) return;
    if (!resolvedAddressForSubmit) {
      setFeedback({ type: 'error', text: 'لطفاً نشانی دقیق تحویل را وارد نمایید.' });
      return;
    }
    setFeedback(null);
    if (!checkoutConfig.paymentEnabled) {
      submitFinalOrder('none');
    } else {
      setCheckoutStep('payment');
    }
  };

  const handleDownloadReceipt = async (ord: ConsumableOrder) => {
    if (!ord.receiptUrl) return;
    setDownloadingOrderId(ord.id);
    try {
      await api.downloadPrivateFile(ord.receiptUrl, `receipt_${ord.trackingCode || ord.id.slice(0, 8)}`);
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'خطا در دریافت فایل فیش واریزی.' });
    } finally {
      setDownloadingOrderId(null);
    }
  };

  const myOrders = useMemo(
    () =>
      consumableOrders.filter((o) => !currentUser || o.applicantId === currentUser.id),
    [consumableOrders, currentUser]
  );

  const orderCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let gateway = 0;
    let rejected = 0;
    for (const o of myOrders) {
      if (o.approvalStatus === 'pending_admin_approval') pending++;
      else if (o.approvalStatus === 'approved') approved++;
      else if (o.approvalStatus === 'rejected') rejected++;
      else gateway++;
    }
    return { all: myOrders.length, pending, approved, gateway, rejected };
  }, [myOrders]);

  const filteredOrders = useMemo(() => {
    return myOrders.filter((o) => {
      if (orderFilter === 'pending') return o.approvalStatus === 'pending_admin_approval';
      if (orderFilter === 'approved') return o.approvalStatus === 'approved';
      if (orderFilter === 'rejected') return o.approvalStatus === 'rejected';
      if (orderFilter === 'gateway') return !o.approvalStatus || o.approvalStatus === 'not_required';
      return true;
    });
  }, [myOrders, orderFilter]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Dedicated Storefront Header */}
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-bl from-[#071E17] via-[#0B2C22] to-[#113D2F] text-white p-5 sm:p-7 border border-[#F3D078]/30 shadow-md">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-l from-transparent via-[#F3D078]/70 to-transparent"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-[#F3D078]">
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>صفحه اختصاصی بخش ۰۴ · عرضه مستقیم با نرخ تعاونی</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-white">
              {welfarePortalConfig.modulesConfig.consumables.title}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
              {welfarePortalConfig.modulesConfig.consumables.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/10 border border-white/15 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSubTab('catalog')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                activeSubTab === 'catalog'
                  ? 'bg-[#F3D078] text-[#071E17]'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span>فهرست کالاها</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('orders')}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                activeSubTab === 'orders'
                  ? 'bg-[#F3D078] text-[#071E17]'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <History className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                سفارش‌های من ({toPersianNumbers(myOrders.length)})
              </span>
              {orderCounts.pending > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-[#071E17] text-[10px] font-black tabular-nums">
                  {toPersianNumbers(orderCounts.pending)} در بررسی
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {activeSubTab === 'catalog' ? (
        <div className="space-y-5">
          {/* Search & Category Filter */}
          <div className="rounded-2xl border border-[#E2DAC3] bg-white p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجوی نام یا توضیح کالا..."
                className="w-full min-h-[42px] pr-10 pl-3 rounded-xl border border-stone-200 bg-stone-50 text-xs font-medium focus:bg-white focus:border-[#071E17] outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer transition-colors ${
                    selectedCategory === cat
                      ? 'bg-[#071E17] text-[#F3D078]'
                      : 'bg-[#FCFCF9] border border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {cat === 'all' ? 'همه دسته‌ها' : cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {filteredItems.length === 0 ? (
            <div className="rounded-[26px] border border-[#E2DAC3] bg-white py-14 text-center text-stone-400 space-y-2.5">
              <ShoppingBag className="w-10 h-10 mx-auto opacity-30" />
              <p className="text-xs font-bold text-stone-500">
                در حال حاضر کالایی مطابق جستجوی شما یافت نشد.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredItems.map((item) => {
                const isSoldOut = Boolean(item.showAsSoldOutInShowcase) || item.stock <= 0;
                const price = Number(item.cooperativePrice || item.memberPrice || 0);
                const mkt = Number(item.marketPrice || price);
                const savings = mkt > price ? mkt - price : 0;
                const qty = cartQuantities[item.id] || 0;
                const resolvedImg = resolveConsumableImg(item.imageUrl, item.title || item.name);
                const showImg = !failedImages[item.id];

                return (
                  <article
                    key={item.id}
                    className={`rounded-[24px] border bg-white p-4 shadow-2xs flex flex-col justify-between space-y-3.5 transition-all ${
                      isSoldOut
                        ? 'border-stone-200 opacity-85'
                        : 'border-[#E2DAC3] hover:border-emerald-500/60 hover:shadow-md'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="relative h-44 rounded-2xl overflow-hidden bg-gradient-to-br from-[#F4EFE0] to-[#EAE3CF] border border-stone-200/70">
                        {showImg ? (
                          <img
                            src={resolvedImg}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className={`w-full h-full object-cover ${
                              isSoldOut ? 'grayscale opacity-70' : ''
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#071E17]/25">
                            <Package className="w-12 h-12" />
                          </div>
                        )}
                        {isSoldOut && (
                          <div className="absolute inset-0 bg-stone-950/45 flex items-center justify-center">
                            <span className="px-4 py-1.5 rounded-xl bg-rose-600 text-white text-sm font-black shadow-lg">
                              ناموجود
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-800">
                          <span>{item.category}</span>
                          {savings > 0 && (
                            <span className="tabular-nums text-amber-800">
                              صرفه‌جویی {toPersianNumbers(savings.toLocaleString('fa-IR'))} ت
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-black text-[#071E17] line-clamp-1">
                          {item.title}
                        </h3>
                        <p className="text-[11px] text-stone-500 line-clamp-2 leading-relaxed">
                          {item.description || 'عرضه‌شده با نرخ تعاونی ویژه اعضا'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2.5 border-t border-stone-100">
                      <div className="flex items-end justify-between text-xs">
                        <div>
                          {mkt > price && (
                            <div className="text-[10px] text-stone-400 line-through tabular-nums">
                              {toPersianNumbers(mkt.toLocaleString('fa-IR'))} تومان
                            </div>
                          )}
                          <div className="text-sm sm:text-base font-black text-[#071E17] tabular-nums">
                            {toPersianNumbers(price.toLocaleString('fa-IR'))}{' '}
                            <span className="text-[11px] font-bold text-stone-600">تومان</span>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold text-stone-500 tabular-nums">
                          {isSoldOut
                            ? 'ناموجود'
                            : `موجودی: ${toPersianNumbers(item.stock)} ${item.unit || 'عدد'}`}
                        </span>
                      </div>

                      {isSoldOut ? (
                        <button
                          type="button"
                          disabled
                          className="w-full min-h-[44px] rounded-xl bg-stone-100 text-stone-400 text-xs font-black cursor-not-allowed"
                        >
                          تمام شد
                        </button>
                      ) : qty > 0 ? (
                        <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => updateQty(item, -1)}
                            className="min-h-[40px] min-w-[40px] rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-800 cursor-pointer"
                            aria-label="کاهش تعداد"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-xs font-black text-[#071E17] tabular-nums">
                            {toPersianNumbers(qty)} {item.unit || 'عدد'} در سبد
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item, 1)}
                            className="min-h-[40px] min-w-[40px] rounded-lg bg-[#071E17] text-[#F3D078] flex items-center justify-center cursor-pointer"
                            aria-label="افزایش تعداد"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateQty(item, 1)}
                          className="w-full min-h-[44px] rounded-xl bg-[#071E17] hover:bg-[#0B2C22] text-[#F3D078] text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4 shrink-0" />
                          <span>افزودن به سبد خرید</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Checkout Panel */}
          {cartItems.length > 0 && (
            <div className="rounded-[26px] border-2 border-[#071E17] bg-[#FCFCF9] p-5 sm:p-7 shadow-lg space-y-5">
              {/* Stepper & Summary Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <ShoppingCart className="w-5 h-5 text-[#071E17] shrink-0" />
                  <div>
                    <h2 className="text-sm sm:text-base font-black text-[#071E17]">
                      {checkoutStep === 'delivery'
                        ? 'مرحله ۱: سبد خرید و انتخاب نحوه تحویل'
                        : 'مرحله ۲: پرداخت و ثبت نهایی سفارش'}
                    </h2>
                    {checkoutConfig.paymentEnabled && (
                      <p className="text-[11px] text-stone-500 mt-0.5">
                        {checkoutStep === 'delivery'
                          ? 'پس از تایید نشانی تحویل، به انتخاب درگاه آنلاین یا کارت به کارت منتقل می‌شوید.'
                          : 'روش پرداخت مورد نظر خود را برای نهایی‌سازی سفارش انتخاب نمایید.'}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-sm sm:text-base font-black text-emerald-900 tabular-nums">
                  جمع کل: {toPersianNumbers(cartTotal.toLocaleString('fa-IR'))} تومان
                </span>
              </div>

              {/* Compact Cart Item Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {cartItems.map(({ item, qty }) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-2"
                  >
                    <span className="font-bold text-[#071E17] truncate">
                      {item.title} × {toPersianNumbers(qty)}
                    </span>
                    <span className="font-black text-emerald-900 tabular-nums shrink-0">
                      {toPersianNumbers(
                        (
                          Number(item.cooperativePrice || item.memberPrice || 0) * qty
                        ).toLocaleString('fa-IR')
                      )}{' '}
                      ت
                    </span>
                  </div>
                ))}
              </div>

              {checkoutStep === 'delivery' ? (
                <form onSubmit={handleStepOneSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-stone-800 block">
                      روش تحویل کالا:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {(['in_person', 'post', 'courier'] as DeliveryMethodType[]).map((method) => {
                        const isAllowed = allowedMethods.includes(method);
                        return (
                          <button
                            key={method}
                            type="button"
                            disabled={!isAllowed}
                            onClick={() => setDeliveryMethod(method)}
                            className={`min-h-[48px] px-3.5 py-2.5 rounded-2xl border text-xs font-black flex items-center justify-center gap-2 transition-colors ${
                              !isAllowed
                                ? 'bg-stone-100 text-stone-300 border-stone-200 cursor-not-allowed'
                                : effectiveDeliveryMethod === method
                                ? 'bg-[#071E17] text-[#F3D078] border-[#071E17] shadow-xs cursor-pointer'
                                : 'bg-white text-stone-800 border-stone-200 hover:bg-stone-50 cursor-pointer'
                            }`}
                          >
                            {method === 'in_person' ? (
                              <Store className="w-4 h-4 shrink-0" />
                            ) : (
                              <Truck className="w-4 h-4 shrink-0" />
                            )}
                            <span>{DELIVERY_LABELS[method]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {effectiveDeliveryMethod === 'in_person' ? (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 font-bold">
                      نشانی تحویل حضوری:{' '}
                      {welfarePortalConfig.contactsConfig?.address ||
                        'قم، مجتمع فقه و حقوق اسلامی، واحد امور رفاهی'}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-stone-800 block">
                        نشانی دقیق تحویل و کد پستی <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        placeholder="استان، شهر، خیابان، پلاک، واحد و شماره تماس گیرنده..."
                        className="w-full p-3.5 rounded-xl border border-stone-300 text-xs bg-white focus:border-[#071E17] outline-none"
                      />
                    </div>
                  )}

                  {!checkoutConfig.paymentEnabled && (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-1">
                      <div className="font-black flex items-center gap-1.5">
                        <Clock className="w-4 h-4 shrink-0 text-amber-700" />
                        <span>ثبت سفارش بدون نیاز به پرداخت و نیازمند تایید مدیر</span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-amber-900">
                        مسیر درگاه پرداخت و بارگذاری فیش در حال حاضر توسط مدیریت غیرفعال شده است. با ثبت این سفارش، درخواست شما در وضعیت «در حال بررسی و تایید مدیر» قرار گرفته و پس از تایید نهایی قطعی خواهد شد.
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full sm:w-auto min-h-[48px] px-8 py-2.5 rounded-2xl bg-[#071E17] hover:bg-[#0B2C22] text-[#F3D078] text-xs font-black flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Send className="w-4 h-4 shrink-0" />
                      <span>
                        {submitting
                          ? 'در حال ثبت سفارش...'
                          : checkoutConfig.paymentEnabled
                          ? 'ادامه به مرحله پرداخت'
                          : 'ثبت سفارش (در انتظار تایید مدیر)'}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-5">
                  {/* Payment Method Selector */}
                  {!checkoutConfig.allowGateway && !checkoutConfig.allowReceiptUpload ? (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold">
                      هیچ روش پرداختی توسط مدیر فعال نیست. لطفاً با امور رفاهی تماس بگیرید.
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {checkoutConfig.allowGateway && (
                          <button
                            type="button"
                            onClick={() => setSelectedPaymentMethod('gateway')}
                            className={`p-4 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3 ${
                              selectedPaymentMethod === 'gateway'
                                ? 'border-[#071E17] bg-emerald-50/70 shadow-xs'
                                : 'border-stone-200 bg-white hover:bg-stone-50'
                            }`}
                          >
                            <div className="w-10 h-10 rounded-xl bg-[#071E17] text-[#F3D078] flex items-center justify-center shrink-0">
                              <CreditCard className="w-5 h-5" />
                            </div>
                            <div className="space-y-1">
                              <div className="text-xs font-black text-[#071E17]">
                                پرداخت آنلاین (درگاه بانکی)
                              </div>
                              <p className="text-[11px] text-stone-600 leading-relaxed">
                                تسویه آنی و ثبت قطعی سفارش بدون نیاز به بررسی و تایید دستی مدیر
                              </p>
                            </div>
                          </button>
                        )}

                        {checkoutConfig.allowReceiptUpload && (
                          <button
                            type="button"
                            onClick={() => setSelectedPaymentMethod('receipt')}
                            className={`p-4 rounded-2xl border-2 text-right transition-all cursor-pointer flex items-start gap-3 ${
                              selectedPaymentMethod === 'receipt'
                                ? 'border-[#071E17] bg-amber-50/70 shadow-xs'
                                : 'border-stone-200 bg-white hover:bg-stone-50'
                            }`}
                          >
                            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                              <ReceiptText className="w-5 h-5" />
                            </div>
                            <div className="space-y-1">
                              <div className="text-xs font-black text-[#071E17]">
                                کارت به کارت و ارسال فیش واریز
                              </div>
                              <p className="text-[11px] text-stone-600 leading-relaxed">
                                واریز وجه به کارت تعاونی و بارگذاری تصویر فیش جهت بررسی و تایید مدیر
                              </p>
                            </div>
                          </button>
                        )}
                      </div>

                      {selectedPaymentMethod === 'gateway' && checkoutConfig.allowGateway ? (
                        <div className="p-5 rounded-2xl bg-white border border-emerald-200 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                            <div>
                              <h3 className="text-xs sm:text-sm font-black text-[#071E17]">
                                خلاصه تراکنش درگاه پرداخت اینترنتی
                              </h3>
                              <p className="text-[11px] text-stone-500 mt-0.5">
                                تحویل: {DELIVERY_LABELS[effectiveDeliveryMethod]}
                              </p>
                            </div>
                            <span className="text-base font-black text-emerald-800 tabular-nums">
                              {toPersianNumbers(cartTotal.toLocaleString('fa-IR'))} تومان
                            </span>
                          </div>

                          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 text-emerald-950 text-xs">
                            <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-700 mt-0.5" />
                            <span>
                              پس از تکمیل پرداخت از طریق درگاه آنلاین، سفارش شما بلافاصله قطعی شده و بدون نیاز به تایید ادمین به صف آماده‌سازی ارسال وارد می‌شود.
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => setCheckoutStep('delivery')}
                              className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <ArrowRight className="w-4 h-4 shrink-0" />
                              <span>بازگشت به مرحله قبل</span>
                            </button>

                            <button
                              type="button"
                              disabled={submitting}
                              onClick={() => submitFinalOrder('gateway')}
                              className="min-h-[48px] px-7 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-sm"
                            >
                              <CreditCard className="w-4 h-4 shrink-0" />
                              <span>
                                {submitting
                                  ? 'در حال اتصال و ثبت تراکنش...'
                                  : `پرداخت آنلاین (${toPersianNumbers(cartTotal.toLocaleString('fa-IR'))} تومان)`}
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-5 rounded-2xl bg-white border border-amber-200 space-y-4">
                          {/* Bank Card Instructions */}
                          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-black text-amber-950">
                                مشخصات کارت جهت واریز کارت به کارت
                              </span>
                              <span className="text-[11px] font-bold text-amber-800">
                                {checkoutConfig.bankName}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-amber-200">
                              <span className="text-xs font-bold text-stone-600">
                                به نام: {checkoutConfig.bankCardOwner}
                              </span>
                              <span className="text-sm sm:text-base font-black text-[#071E17] font-mono tracking-wider tabular-nums" dir="ltr">
                                {checkoutConfig.bankCardNumber}
                              </span>
                            </div>
                            <p className="text-[11px] text-amber-900 leading-relaxed">
                              {checkoutConfig.paymentInstructions}
                            </p>
                          </div>

                          {/* Upload Receipt */}
                          <div className="space-y-2">
                            <label className="text-xs font-black text-stone-800 block">
                              بارگذاری تصویر یا فایل PDF فیش واریزی <span className="text-rose-500">*</span>
                            </label>
                            {receiptUrl ? (
                              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 min-w-0">
                                  <FileCheck2 className="w-4 h-4 shrink-0 text-emerald-700" />
                                  <span className="truncate">{receiptFileName || 'فیش واریزی بارگذاری شد'}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReceiptUrl('');
                                    setReceiptFileName('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            ) : (
                              <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100/70 transition-colors cursor-pointer text-center gap-1.5">
                                <Upload className="w-5 h-5 text-stone-500" />
                                <span className="text-xs font-bold text-stone-700">
                                  {uploadingReceipt
                                    ? 'در حال بارگذاری فیش در سرور...'
                                    : 'برای انتخاب فایل فیش واریزی کلیک کنید (تصویر یا PDF)'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  disabled={uploadingReceipt}
                                  onChange={(e) => handleReceiptUpload(e.target.files?.[0])}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => setCheckoutStep('delivery')}
                              className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <ArrowRight className="w-4 h-4 shrink-0" />
                              <span>بازگشت به مرحله قبل</span>
                            </button>

                            <button
                              type="button"
                              disabled={submitting || uploadingReceipt || !receiptUrl}
                              onClick={() => submitFinalOrder('receipt')}
                              className="min-h-[48px] px-7 py-2.5 rounded-2xl bg-[#071E17] hover:bg-[#0B2C22] disabled:opacity-50 text-[#F3D078] text-xs font-black flex items-center gap-2 whitespace-nowrap cursor-pointer"
                            >
                              <Send className="w-4 h-4 shrink-0" />
                              <span>
                                {submitting ? 'در حال ارسال فیش و ثبت...' : 'ارسال فیش و ثبت سفارش'}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[26px] border border-[#E2DAC3] bg-white p-5 sm:p-7 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div>
              <h2 className="text-sm sm:text-base font-black text-[#071E17]">
                سوابق و وضعیت سفارش‌های اقلام مصرفی من
              </h2>
              <p className="text-[11px] text-stone-500 mt-0.5">
                پیگیری وضعیت تایید مدیر، پرداخت، کد رهگیری پستی و فیش‌های ارسالی
              </p>
            </div>
            <span className="text-xs font-bold text-stone-500 tabular-nums">
              {toPersianNumbers(myOrders.length)} سفارش
            </span>
          </div>

          {/* Filter Chips */}
          {myOrders.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
              {[
                { id: 'all' as const, label: `همه (${toPersianNumbers(orderCounts.all)})` },
                { id: 'pending' as const, label: `در حال بررسی و تایید (${toPersianNumbers(orderCounts.pending)})` },
                { id: 'approved' as const, label: `تایید و قطعی‌شده (${toPersianNumbers(orderCounts.approved)})` },
                { id: 'gateway' as const, label: `پرداخت درگاه (${toPersianNumbers(orderCounts.gateway)})` },
                { id: 'rejected' as const, label: `رد شده (${toPersianNumbers(orderCounts.rejected)})` },
              ].map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setOrderFilter(chip.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                    orderFilter === chip.id
                      ? 'bg-[#071E17] text-[#F3D078]'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="py-12 text-center text-stone-400 text-xs font-bold">
              {myOrders.length === 0
                ? 'تاکنون سفارشی ثبت نکرده‌اید.'
                : 'سفارشی با فیلتر انتخاب‌شده یافت نشد.'}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((ord) => {
                const approvalMeta = getOrderApprovalMeta(ord);
                const shippingMeta = normalizeShippingLabel(ord);

                const approvalBadgeCls =
                  approvalMeta.tone === 'amber'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : approvalMeta.tone === 'rose'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : approvalMeta.tone === 'emerald'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-sky-50 border-sky-200 text-sky-900';

                const shippingBadgeCls =
                  shippingMeta.tone === 'emerald'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : shippingMeta.tone === 'sky'
                    ? 'bg-sky-50 border-sky-200 text-sky-900'
                    : shippingMeta.tone === 'rose'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : shippingMeta.tone === 'amber'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-stone-100 border-stone-200 text-stone-700';

                return (
                  <div
                    key={ord.id}
                    className="p-4 sm:p-5 rounded-2xl border border-stone-200/85 bg-[#FCFCF9] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs sm:text-sm font-black text-[#071E17] tabular-nums">
                        سفارش {ord.trackingCode || ord.id.slice(0, 8)} ·{' '}
                        {toPersianNumbers(ord.totalAmount.toLocaleString('fa-IR'))} تومان
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-black inline-flex items-center gap-1 ${approvalBadgeCls}`}>
                          {approvalMeta.tone === 'amber' ? (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          ) : approvalMeta.tone === 'rose' ? (
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{approvalMeta.label}</span>
                        </span>

                        <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-black ${shippingBadgeCls}`}>
                          {shippingMeta.label}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-stone-700 leading-relaxed">
                      اقلام:{' '}
                      {(ord.items || [])
                        .map((it) => `${it.title} (${toPersianNumbers(it.quantity)} عدد)`)
                        .join(' · ')}
                    </div>

                    {ord.adminReviewNote && (
                      <div
                        className={`p-3 rounded-xl border text-xs ${
                          ord.approvalStatus === 'rejected'
                            ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                        }`}
                      >
                        <span className="font-black">یادداشت بررسی مدیر: </span>
                        <span>{ord.adminReviewNote}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-stone-500 pt-2 border-t border-stone-200/70 tabular-nums">
                      <div className="flex flex-wrap items-center gap-3">
                        <span>
                          روش پرداخت:{' '}
                          {ord.paymentMethod === 'receipt'
                            ? 'کارت به کارت (فیش)'
                            : ord.paymentMethod === 'none'
                            ? 'بدون پرداخت (بررسی مدیر)'
                            : 'درگاه پرداخت آنلاین'}
                        </span>
                        <span>
                          تحویل:{' '}
                          {DELIVERY_LABELS[(ord.deliveryMethod as DeliveryMethodType) || 'post']}
                        </span>
                        <span>تاریخ: {formatIsoToJalali(ord.createdAt)}</span>
                        {ord.gatewayRef && (
                          <span className="font-mono font-bold text-[#071E17]">
                            مرجع درگاه: {ord.gatewayRef}
                          </span>
                        )}
                        {ord.postalTrackingCode && (
                          <span className="font-black text-[#071E17]">
                            کد رهگیری مرسوله: {ord.postalTrackingCode}
                          </span>
                        )}
                      </div>

                      {ord.receiptUrl && (
                        <button
                          type="button"
                          disabled={downloadingOrderId === ord.id}
                          onClick={() => handleDownloadReceipt(ord)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-100 text-stone-800 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {downloadingOrderId === ord.id ? 'در حال دریافت...' : 'مشاهده فیش واریزی'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
