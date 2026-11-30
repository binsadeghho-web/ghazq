import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ConsumableItem, DeliveryMethodType } from '../../types';
import { CooperativeSectionInfo, WelfareConsumablesCheckoutConfig } from '../../types/welfare';
import { DEFAULT_WELFARE_PORTAL_CONFIG } from '../../data/welfareData';
import { api } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  ShoppingBag,
  Plus,
  Trash2,
  Edit3,
  Image,
  Check,
  Search,
  Save,
  Upload,
  CreditCard,
  Settings2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

const READY_PHOTO_PRESETS = [
  { label: 'برنج طارم', url: '/assets/cooperative/rice.jpg' },
  { label: 'روغن زیتون', url: '/assets/cooperative/olive_oil.jpg' },
  { label: 'گردوی تویسرکان', url: '/assets/cooperative/walnuts.jpg' },
  { label: 'عسل طبیعی', url: '/assets/cooperative/honey.jpg' },
  { label: 'چای بهاره گیلان', url: '/assets/cooperative/tea.jpg' },
  { label: 'خرمای پیارم', url: '/assets/cooperative/dates.jpg' },
  { label: 'بسته خواربار کامل', url: '/assets/cooperative/groceries.jpg' },
  { label: 'زعفران قائنات', url: '/assets/cooperative/saffron.jpg' },
  { label: 'پسته رفسنجان', url: '/assets/cooperative/pistachio.jpg' },
  { label: 'پروتئین و گوشت سالم', url: '/assets/cooperative/protein.jpg' }
];

function resolveLocalConsumableImage(url?: string, title?: string): string {
  if (url && url.trim() && !url.includes('unsplash.com')) return url;
  const t = `${title || ''}`.trim();
  if (t.includes('برنج')) return '/assets/cooperative/rice.jpg';
  if (t.includes('روغن') || t.includes('زیتون')) return '/assets/cooperative/olive_oil.jpg';
  if (t.includes('گردو')) return '/assets/cooperative/walnuts.jpg';
  if (t.includes('عسل')) return '/assets/cooperative/honey.jpg';
  if (t.includes('چای')) return '/assets/cooperative/tea.jpg';
  if (t.includes('خرما')) return '/assets/cooperative/dates.jpg';
  if (t.includes('زعفران')) return '/assets/cooperative/saffron.jpg';
  if (t.includes('پسته')) return '/assets/cooperative/pistachio.jpg';
  if (t.includes('گوشت') || t.includes('پروتئین')) return '/assets/cooperative/protein.jpg';
  return '/assets/cooperative/groceries.jpg';
}

export const WelfareCooperativeManager: React.FC = () => {
  const {
    consumables,
    updateConsumableItem,
    addConsumableItem,
    deleteConsumableItem,
    updateConsumableStock,
    cooperativeSectionInfo,
    updateCooperativeSectionInfo,
    welfarePortalConfig,
    updateWelfarePortalConfig,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [editingItem, setEditingItem] = useState<ConsumableItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditingSectionHeader, setIsEditingSectionHeader] = useState(false);
  const [isEditingCheckoutConfig, setIsEditingCheckoutConfig] = useState(false);
  const [headerForm, setHeaderForm] = useState<CooperativeSectionInfo>({ ...cooperativeSectionInfo });
  const defaultCheckoutConfig: WelfareConsumablesCheckoutConfig =
    welfarePortalConfig?.consumablesCheckoutConfig ||
    DEFAULT_WELFARE_PORTAL_CONFIG.consumablesCheckoutConfig!;
  const [checkoutDraft, setCheckoutDraft] = useState<WelfareConsumablesCheckoutConfig>(defaultCheckoutConfig);
  const [savingCheckoutConfig, setSavingCheckoutConfig] = useState(false);
  const [checkoutConfigFeedback, setCheckoutConfigFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saveBanner, setSaveBanner] = useState(false);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    if (welfarePortalConfig?.consumablesCheckoutConfig) {
      setCheckoutDraft(welfarePortalConfig.consumablesCheckoutConfig);
    }
  }, [welfarePortalConfig?.consumablesCheckoutConfig]);

  // Form for Add / Edit product
  const [productForm, setProductForm] = useState<Partial<ConsumableItem>>({
    title: '',
    name: '',
    brand: '',
    category: 'غلات و برنج',
    cooperativePrice: 100000,
    memberPrice: 100000,
    marketPrice: 150000,
    discountPercent: 33,
    unit: 'بسته',
    stock: 50,
    description: '',
    imageUrl: READY_PHOTO_PRESETS[0].url,
    isActive: true,
    showAsSoldOutInShowcase: false,
    allowedDeliveryMethods: ['in_person', 'post', 'courier'],
  });

  const categories = ['all', ...Array.from(new Set(consumables.map(c => c.category)))];

  const filteredConsumables = consumables.filter(item => {
    const matchesSearch =
      (item.title || '').includes(searchQuery) ||
      (item.name || '').includes(searchQuery) ||
      (item.brand || '').includes(searchQuery) ||
      (item.description || '').includes(searchQuery);
    const matchesCat = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const handleStartEdit = (item: ConsumableItem) => {
    setEditingItem(item);
    setProductForm({
      ...item,
      imageUrl: item.imageUrl || READY_PHOTO_PRESETS[0].url,
      isActive: item.isActive !== false,
      showAsSoldOutInShowcase: Boolean(item.showAsSoldOutInShowcase),
      allowedDeliveryMethods:
        item.allowedDeliveryMethods && item.allowedDeliveryMethods.length > 0
          ? item.allowedDeliveryMethods
          : ['in_person', 'post', 'courier'],
    });
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const uploaded = await api.uploadFile(file, 'welfare_media');
      if (uploaded?.url) {
        setProductForm(prev => ({ ...prev, imageUrl: uploaded.url }));
      }
    } catch (err: any) {
      window.dispatchEvent(
        new CustomEvent('app:toast', {
          detail: { message: err?.message || 'آپلود تصویر با خطا مواجه شد.', type: 'error' },
        })
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const toggleDeliveryMethod = (method: DeliveryMethodType) => {
    setProductForm(prev => {
      const curr = prev.allowedDeliveryMethods || ['in_person', 'post', 'courier'];
      const exists = curr.includes(method);
      const next = exists ? curr.filter(m => m !== method) : [...curr, method];
      return {
        ...prev,
        allowedDeliveryMethods: next.length > 0 ? next : [method],
      };
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const coopPrice = Number(productForm.cooperativePrice) || 0;
    const mktPrice = Number(productForm.marketPrice) || coopPrice;
    const discount = mktPrice > 0 ? Math.round(((mktPrice - coopPrice) / mktPrice) * 100) : 0;

    const payload: Partial<ConsumableItem> = {
      title: productForm.title || productForm.name || 'کالای تعاونی',
      name: productForm.name || productForm.title || 'کالای تعاونی',
      brand: productForm.brand || 'تعاونی مرکز',
      category: productForm.category || 'خواربار',
      cooperativePrice: coopPrice,
      memberPrice: coopPrice,
      marketPrice: mktPrice,
      discountPercent: discount,
      unit: productForm.unit || 'بسته',
      stock: Number(productForm.stock) || 0,
      description: productForm.description || '',
      imageUrl: productForm.imageUrl || READY_PHOTO_PRESETS[0].url,
      isActive: productForm.isActive !== false,
      showAsSoldOutInShowcase: Boolean(productForm.showAsSoldOutInShowcase),
      allowedDeliveryMethods:
        productForm.allowedDeliveryMethods && productForm.allowedDeliveryMethods.length > 0
          ? productForm.allowedDeliveryMethods
          : ['in_person', 'post', 'courier'],
    };

    if (editingItem) {
      await updateConsumableItem(editingItem.id, payload);
      setEditingItem(null);
    } else {
      await addConsumableItem(payload as Omit<ConsumableItem, 'id'>);
      setIsAddModalOpen(false);
    }

    triggerNotice();
  };

  const handleSaveHeader = () => {
    updateCooperativeSectionInfo(headerForm);
    setIsEditingSectionHeader(false);
    triggerNotice();
  };

  const triggerNotice = () => {
    setSaveBanner(true);
    setTimeout(() => setSaveBanner(false), 3000);
  };

  const handleSaveCheckoutConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCheckoutConfig(true);
    setCheckoutConfigFeedback(null);
    try {
      const sanitized: WelfareConsumablesCheckoutConfig = {
        ...checkoutDraft,
        allowGateway: checkoutDraft.paymentEnabled
          ? (checkoutDraft.allowGateway || !checkoutDraft.allowReceiptUpload)
          : false,
        allowReceiptUpload: checkoutDraft.paymentEnabled ? Boolean(checkoutDraft.allowReceiptUpload) : false,
      };
      await updateWelfarePortalConfig({
        consumablesCheckoutConfig: sanitized,
      });
      setCheckoutDraft(sanitized);
      setCheckoutConfigFeedback({
        type: 'success',
        text: sanitized.paymentEnabled
          ? 'تنظیمات مسیر پرداخت و فیش واریزی با موفقیت ذخیره شد.'
          : 'مسیر پرداخت غیرفعال شد؛ سفارش‌های جدید با وضعیت «در حال بررسی و تایید مدیر» ثبت می‌شوند.',
      });
      triggerNotice();
    } catch (err: any) {
      setCheckoutConfigFeedback({
        type: 'error',
        text: err?.message || 'ذخیره تنظیمات مسیر پرداخت با خطا مواجه شد.',
      });
    } finally {
      setSavingCheckoutConfig(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* SECTION HEADER EDIT BAR */}
      <div className="bg-white rounded-3xl p-5 border border-stone-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold shrink-0">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-stone-900">{cooperativeSectionInfo.title}</h3>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <p className="text-xs text-stone-500">{cooperativeSectionInfo.subtitle}</p>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                    checkoutDraft.paymentEnabled
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {checkoutDraft.paymentEnabled ? (
                    <>
                      <CreditCard className="w-3 h-3" />
                      مسیر پرداخت فعال
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3 h-3" />
                      ثبت بدون پرداخت (نیازمند تایید مدیر)
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {saveBanner && (
              <span className="flex items-center gap-1 text-xs text-emerald-700 font-bold bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 whitespace-nowrap">
                <Check className="w-3.5 h-3.5" />
                تغییرات ثبت شد
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setIsEditingCheckoutConfig(!isEditingCheckoutConfig);
                setCheckoutConfigFeedback(null);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
                isEditingCheckoutConfig
                  ? 'bg-teal-900 text-white border-teal-900'
                  : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>تنظیمات پرداخت و تایید سفارش</span>
            </button>
            <button
              type="button"
              onClick={() => setIsEditingSectionHeader(!isEditingSectionHeader)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>ویرایش عنوان و شعار تعاونی</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setProductForm({
                  title: '',
                  name: '',
                  brand: 'تعاونی مرکز',
                  category: 'غلات و برنج',
                  cooperativePrice: 200000,
                  memberPrice: 200000,
                  marketPrice: 300000,
                  discountPercent: 33,
                  unit: 'بسته',
                  stock: 50,
                  description: '',
                  imageUrl: READY_PHOTO_PRESETS[0].url,
                  isActive: true,
                  showAsSoldOutInShowcase: false,
                  allowedDeliveryMethods: ['in_person', 'post', 'courier'],
                });
                setIsAddModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold transition-all shadow-xs cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن کالای یارانه‌ای جدید</span>
            </button>
          </div>
        </div>

        {/* Payment & Approval Workflow Configuration Panel */}
        {isEditingCheckoutConfig && (
          <form
            onSubmit={handleSaveCheckoutConfig}
            className="p-4 sm:p-5 bg-stone-50 rounded-2xl border border-stone-200 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-200">
              <div>
                <h4 className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-teal-800" />
                  تنظیمات مسیر پرداخت، درگاه آنلاین، فیش بانکی و تایید مدیر
                </h4>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  می‌توانید مسیر پرداخت را فعال نگه دارید یا برای ثبت سفارش بدون پرداخت (نیازمند تایید نهایی مدیر) آن را غیرفعال کنید.
                </p>
              </div>
            </div>

            {checkoutConfigFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                  checkoutConfigFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border-rose-200'
                }`}
              >
                {checkoutConfigFeedback.type === 'success' ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{checkoutConfigFeedback.text}</span>
              </div>
            )}

            <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-white border border-stone-200 cursor-pointer">
              <input
                type="checkbox"
                checked={checkoutDraft.paymentEnabled}
                onChange={e =>
                  setCheckoutDraft(prev => ({
                    ...prev,
                    paymentEnabled: e.target.checked,
                    allowGateway: e.target.checked ? (prev.allowGateway || !prev.allowReceiptUpload) : false,
                    allowReceiptUpload: e.target.checked ? prev.allowReceiptUpload : false,
                  }))
                }
                className="mt-1 w-4 h-4 accent-teal-800 cursor-pointer"
              />
              <div className="space-y-1">
                <span className="text-xs font-black text-stone-900 block">
                  مسیر درگاه پرداخت و کارت‌به‌کارت برای ثبت سفارش فعال باشد
                </span>
                <span className="text-[11px] text-stone-500 block leading-relaxed">
                  اگر این گزینه را غیرفعال کنید، کاربر پس از تکمیل سبد خرید به صفحه پرداخت منتقل نمی‌شود؛ اما سفارش او قطعی نخواهد شد و تا تایید مدیر در وضعیت «در حال بررسی و تایید» باقی می‌ماند.
                </span>
              </div>
            </label>

            {checkoutDraft.paymentEnabled && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-stone-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkoutDraft.allowGateway}
                      onChange={e =>
                        setCheckoutDraft(prev => {
                          const nextGateway = e.target.checked;
                          return {
                            ...prev,
                            allowGateway: nextGateway,
                            allowReceiptUpload: !nextGateway ? true : prev.allowReceiptUpload,
                          };
                        })
                      }
                      className="mt-0.5 w-4 h-4 accent-teal-800 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-black text-stone-900 block">درگاه پرداخت آنلاین</span>
                      <span className="text-[11px] text-stone-500 block mt-0.5">
                        پرداخت موفق در درگاه، سفارش را بلافاصله قطعی می‌کند و نیازی به تایید دستی مدیر ندارد.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-2xl bg-white border border-stone-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checkoutDraft.allowReceiptUpload}
                      onChange={e =>
                        setCheckoutDraft(prev => {
                          const nextReceipt = e.target.checked;
                          return {
                            ...prev,
                            allowReceiptUpload: nextReceipt,
                            allowGateway: !nextReceipt ? true : prev.allowGateway,
                          };
                        })
                      }
                      className="mt-0.5 w-4 h-4 accent-teal-800 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-black text-stone-900 block">کارت به کارت و ارسال فیش واریزی</span>
                      <span className="text-[11px] text-stone-500 block mt-0.5">
                        کاربر فیش بانکی را بارگذاری می‌کند و سفارش پس از بررسی فیش توسط مدیر قطعی می‌شود.
                      </span>
                    </div>
                  </label>
                </div>

                {checkoutDraft.allowReceiptUpload && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-stone-700 block mb-1">نام بانک مقصد:</label>
                      <input
                        type="text"
                        value={checkoutDraft.bankName}
                        onChange={e => setCheckoutDraft(prev => ({ ...prev, bankName: e.target.value }))}
                        className="w-full p-2 text-xs rounded-xl border border-stone-300 bg-white font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-stone-700 block mb-1">نام صاحب حساب / کارت:</label>
                      <input
                        type="text"
                        value={checkoutDraft.bankCardOwner}
                        onChange={e => setCheckoutDraft(prev => ({ ...prev, bankCardOwner: e.target.value }))}
                        className="w-full p-2 text-xs rounded-xl border border-stone-300 bg-white font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-stone-700 block mb-1">شماره کارت ۱۶ رقمی:</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={checkoutDraft.bankCardNumber}
                        onChange={e => setCheckoutDraft(prev => ({ ...prev, bankCardNumber: e.target.value }))}
                        className="w-full p-2 text-xs rounded-xl border border-stone-300 bg-white font-mono tabular-nums text-left font-bold"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold text-stone-700 block mb-1">راهنمای پرداخت برای خریدار:</label>
                  <input
                    type="text"
                    value={checkoutDraft.paymentInstructions}
                    onChange={e => setCheckoutDraft(prev => ({ ...prev, paymentInstructions: e.target.value }))}
                    className="w-full p-2 text-xs rounded-xl border border-stone-300 bg-white"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingCheckoutConfig(false)}
                className="px-3.5 py-1.5 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                بستن
              </button>
              <button
                type="submit"
                disabled={savingCheckoutConfig}
                className="px-4 py-1.5 rounded-xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingCheckoutConfig ? 'در حال ذخیره...' : 'ذخیره تنظیمات پرداخت'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Inline Section Header Editor */}
        {isEditingSectionHeader && (
          <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">عنوان اصلی بخش تعاونی:</label>
                <input
                  type="text"
                  value={headerForm.title}
                  onChange={e => setHeaderForm(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-stone-300 font-bold bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">زیرعنوان و توضیحات کوتاه:</label>
                <input
                  type="text"
                  value={headerForm.subtitle}
                  onChange={e => setHeaderForm(prev => ({ ...prev, subtitle: e.target.value }))}
                  className="w-full p-2 text-xs rounded-xl border border-stone-300 bg-white"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">پیام اطلاع‌رسانی سوبسید و ارسال به اعضا:</label>
              <input
                type="text"
                value={headerForm.notice}
                onChange={e => setHeaderForm(prev => ({ ...prev, notice: e.target.value }))}
                className="w-full p-2 text-xs rounded-xl border border-stone-300 bg-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setIsEditingSectionHeader(false)}
                className="px-3.5 py-1.5 rounded-lg bg-stone-200 text-stone-700 text-xs font-bold"
              >
                انصراف
              </button>
              <button
                onClick={handleSaveHeader}
                className="px-4 py-1.5 rounded-lg bg-teal-800 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>ذخیره عنوان بخش</span>
              </button>
            </div>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-stone-400 absolute right-3 top-3 pointer-events-none" />
            <input
              type="text"
              placeholder="جستجو در نام محصول، برند، توضیحات..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pr-9 pl-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-medium focus:bg-white transition-colors"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none w-full sm:w-auto pb-1 sm:pb-0">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-teal-900 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat === 'all' ? 'همه کالاها' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* PRODUCTS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredConsumables.map(item => {
          const mkt = item.marketPrice || item.cooperativePrice;
          const coop = item.cooperativePrice || item.memberPrice || 0;
          const discount = item.discountPercent || Math.round(((mkt - coop) / (mkt || 1)) * 100);

          return (
            <div
              key={item.id}
              className="bg-white rounded-3xl p-5 border border-stone-200/90 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative group"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-stone-200 shrink-0 bg-stone-100 shadow-2xs">
                    <img
                      src={resolveLocalConsumableImage(item.imageUrl, item.title || item.name)}
                      alt={item.name || item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-stone-900/80 text-white text-[9px] font-mono">
                      {item.unit}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100">
                        {item.category}
                      </span>
                      <div className="flex items-center gap-1">
                        {item.isActive === false && (
                          <span className="text-[10px] font-black text-stone-600 bg-stone-200 px-2 py-0.5 rounded-md">
                            غیرفعال
                          </span>
                        )}
                        {item.showAsSoldOutInShowcase && (
                          <span className="text-[10px] font-black text-white bg-rose-600 px-2 py-0.5 rounded-md">
                            تمام شد
                          </span>
                        )}
                      </div>
                    </div>

                    <h4 className="font-black text-xs text-stone-900 mt-1 line-clamp-1 leading-snug">
                      {item.title || item.name}
                    </h4>
                    <p className="text-[11px] text-stone-500 font-bold mt-0.5">{item.brand || 'تعاونی مرکز'}</p>
                  </div>
                </div>

                <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                  {item.description}
                </p>

                {/* Price Breakdown */}
                <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200/70 text-xs space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-stone-500 text-[11px]">قیمت بازار آزاد:</span>
                    <span className="line-through text-stone-400 font-mono">
                      {toPersianNumbers(mkt.toLocaleString('fa-IR'))} تومان
                    </span>
                  </div>
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-stone-800">قیمت یارانه‌ای تعاونی:</span>
                    <span className="text-teal-900 font-black text-sm font-mono">
                      {toPersianNumbers(coop.toLocaleString('fa-IR'))} تومان
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1.5 border-t border-stone-200 text-[11px]">
                    <span className="text-stone-600 font-bold">موجودی انبار:</span>
                    <span className="font-bold text-emerald-800 font-mono">
                      {toPersianNumbers(item.stock)} {item.unit}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Quick Actions */}
              <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => updateConsumableStock(item.id, item.stock + 10)}
                    className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
                    title="افزایش ۱۰ عدد موجودی انبار"
                  >
                    +۱۰ شارژ
                  </button>
                  <button
                    onClick={() => updateConsumableStock(item.id, Math.max(0, item.stock - 5))}
                    className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
                    title="کسر ۵ عدد از انبار"
                  >
                    -۵
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleStartEdit(item)}
                    className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 transition-all cursor-pointer flex items-center gap-1 text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ویرایش کامل</span>
                  </button>
                  {confirmDeleteItemId === item.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteConsumableItem(item.id);
                          setConfirmDeleteItemId(null);
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                      >
                        تایید حذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteItemId(null)}
                        className="px-2 py-1 rounded-lg bg-stone-200 text-stone-700 text-[11px] font-bold cursor-pointer"
                      >
                        لغو
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItemId(item.id)}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all cursor-pointer"
                      title="حذف کالا"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL FOR ADDING OR EDITING PRODUCT (MOBILE-SAFE PINNED LAYOUT + UPLOAD + DELIVERY & SOLD OUT) */}
      {(editingItem || isAddModalOpen) && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => {
            setEditingItem(null);
            setIsAddModalOpen(false);
          }}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl max-w-2xl w-full shadow-2xl border border-stone-200 max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-stone-200 bg-[#071E17] text-white">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-white/10 text-[#F3D078]">
                  <Edit3 className="w-4 h-4" />
                </span>
                <h3 className="font-black text-sm sm:text-base">
                  {editingItem ? `ویرایش کالای مصرفی: ${editingItem.title}` : 'افزودن کالای مصرفی جدید'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setIsAddModalOpen(false);
                }}
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold cursor-pointer"
                aria-label="بستن"
              >
                ✕
              </button>
            </div>

            <form
              id="consumable-product-form"
              onSubmit={handleSaveProduct}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">نام و عنوان کالا *:</label>
                  <input
                    type="text"
                    required
                    value={productForm.title || productForm.name || ''}
                    onChange={e => setProductForm(prev => ({ ...prev, title: e.target.value, name: e.target.value }))}
                    placeholder="مثال: برنج طارم هاشمی مازندران"
                    className="w-full min-h-[42px] p-2.5 text-xs rounded-xl border border-stone-300 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">برند / تولیدکننده:</label>
                  <input
                    type="text"
                    value={productForm.brand || ''}
                    onChange={e => setProductForm(prev => ({ ...prev, brand: e.target.value }))}
                    placeholder="مثال: تعاونی مرکز"
                    className="w-full min-h-[42px] p-2.5 text-xs rounded-xl border border-stone-300 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">دسته‌بندی:</label>
                  <input
                    type="text"
                    value={productForm.category || ''}
                    onChange={e => setProductForm(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full min-h-[42px] p-2.5 text-xs rounded-xl border border-stone-300 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">واحد بسته‌بندی:</label>
                  <input
                    type="text"
                    value={productForm.unit || ''}
                    onChange={e => setProductForm(prev => ({ ...prev, unit: e.target.value }))}
                    className="w-full min-h-[42px] p-2.5 text-xs rounded-xl border border-stone-300 font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">موجودی انبار:</label>
                  <input
                    type="number"
                    value={productForm.stock ?? 50}
                    onChange={e => setProductForm(prev => ({ ...prev, stock: Number(e.target.value) || 0 }))}
                    className="w-full min-h-[42px] p-2.5 text-xs rounded-xl border border-stone-300 font-bold font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-stone-50 rounded-2xl border border-stone-200">
                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1">قیمت بازار آزاد (تومان):</label>
                  <input
                    type="number"
                    value={productForm.marketPrice ?? 150000}
                    onChange={e => setProductForm(prev => ({ ...prev, marketPrice: Number(e.target.value) || 0 }))}
                    className="w-full min-h-[42px] p-2.5 text-xs rounded-xl border border-stone-300 font-bold font-mono bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-teal-800 block mb-1">قیمت تعاونی سهم اعضا (تومان) *:</label>
                  <input
                    type="number"
                    required
                    value={productForm.cooperativePrice ?? 100000}
                    onChange={e =>
                      setProductForm(prev => ({
                        ...prev,
                        cooperativePrice: Number(e.target.value) || 0,
                        memberPrice: Number(e.target.value) || 0
                      }))
                    }
                    className="w-full min-h-[42px] p-2.5 text-xs rounded-xl border border-teal-400 font-black font-mono bg-white text-teal-900"
                  />
                </div>
              </div>

              {/* Showcase Visibility, Sold Out Badge & Delivery Methods */}
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-xs font-black text-stone-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.isActive !== false}
                      onChange={e => setProductForm(prev => ({ ...prev, isActive: e.target.checked }))}
                      className="w-4 h-4 accent-[#071E17]"
                    />
                    <span>فعال در فهرست اقلام مصرفی</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-black text-rose-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(productForm.showAsSoldOutInShowcase)}
                      onChange={e => setProductForm(prev => ({ ...prev, showAsSoldOutInShowcase: e.target.checked }))}
                      className="w-4 h-4 accent-rose-600"
                    />
                    <span>نمایش به‌عنوان تمام‌شده (نشان «تمام شد»)</span>
                  </label>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-stone-200/70">
                  <span className="text-xs font-black text-stone-700 block">روش‌های ارسال مجاز برای این کالا:</span>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'in_person' as DeliveryMethodType, label: 'تحویل حضوری' },
                      { id: 'post' as DeliveryMethodType, label: 'ارسال پستی' },
                      { id: 'courier' as DeliveryMethodType, label: 'ارسال با پیک' },
                    ].map(dm => {
                      const active = (productForm.allowedDeliveryMethods || ['in_person', 'post', 'courier']).includes(dm.id);
                      return (
                        <button
                          key={dm.id}
                          type="button"
                          onClick={() => toggleDeliveryMethod(dm.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                            active ? 'bg-[#071E17] text-[#F3D078] border-[#071E17]' : 'bg-white text-stone-600 border-stone-300'
                          }`}
                        >
                          {dm.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Photo Upload & Live Preview */}
              <div className="space-y-2 p-3.5 bg-stone-50 rounded-2xl border border-stone-200">
                <label className="text-xs font-black text-stone-800 flex items-center gap-1.5">
                  <Image className="w-4 h-4 text-teal-800" />
                  تصویر و عکس محصول:
                </label>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-teal-600 bg-white shadow-xs shrink-0">
                    <img
                      src={productForm.imageUrl || READY_PHOTO_PRESETS[0].url}
                      alt="پیش‌نمایش عکس"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#071E17] text-[#F3D078] text-xs font-black flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingPhoto ? 'در حال آپلود...' : 'آپلود تصویر از دستگاه'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handlePhotoUpload(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      placeholder="یا لینک آدرس اینترنتی مستقیم عکس (URL)..."
                      value={productForm.imageUrl || ''}
                      onChange={e => setProductForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                      className="w-full p-2 text-xs rounded-xl border border-stone-300 font-mono bg-white"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pt-2 pb-1">
                  {READY_PHOTO_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setProductForm(prev => ({ ...prev, imageUrl: preset.url }))}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-all shrink-0 cursor-pointer ${
                        productForm.imageUrl === preset.url
                          ? 'bg-teal-900 text-white border-teal-900 shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <img src={preset.url} alt={preset.label} className="w-4 h-4 rounded-full object-cover" />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-stone-700 block mb-1">توضیحات و مشخصات کیفی کالا:</label>
                <textarea
                  rows={2}
                  value={productForm.description || ''}
                  onChange={e => setProductForm(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full p-2.5 text-xs rounded-xl border border-stone-300 leading-relaxed"
                />
              </div>
            </form>

            <div className="shrink-0 flex justify-end gap-2 px-5 py-3.5 border-t border-stone-200 bg-stone-50 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setIsAddModalOpen(false);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-700 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                form="consumable-product-form"
                className="min-h-[44px] px-6 py-2 rounded-xl bg-[#071E17] hover:bg-[#0B2C22] text-[#F3D078] text-xs font-black transition-all shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{editingItem ? 'ثبت و اعمال تغییرات محصول' : 'افزودن قطعی کالا'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
