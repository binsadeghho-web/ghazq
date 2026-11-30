import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Smartphone,
  Laptop,
  Download,
  X,
  Share,
  PlusSquare,
  MoreVertical,
  CheckCircle2,
  WifiOff,
  Copy,
  Check,
  Sparkles,
  MonitorDown,
  ExternalLink,
} from 'lucide-react';
import { usePWA } from '../../context/PWAContext';

export interface PWAInstallButtonProps {
  variant?: 'header' | 'compact' | 'dashboard' | 'menu' | 'login';
  className?: string;
  onAfterClick?: () => void;
}

/**
 * Custom bespoke compact PWA install emblem icon (device + downward install arrow + spark)
 */
const PWAInstallEmblemIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* App Frame */}
    <rect
      x="3.5"
      y="3.5"
      width="17"
      height="17"
      rx="5"
      fill="rgba(255,255,255,0.18)"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    {/* Install Down Arrow */}
    <path
      d="M12 7.5V14.5M12 14.5L9.2 11.7M12 14.5L14.8 11.7"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Base Tray */}
    <path
      d="M8.5 16.8H15.5"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* Corner Spark */}
    <circle cx="18.5" cy="5.5" r="2.1" fill="#FEF08A" />
  </svg>
);

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  className = '',
  onAfterClick,
}) => {
  const { isInstalled, canNativePrompt, isInstalling, triggerInstall, openGuide } = usePWA();

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (onAfterClick) onAfterClick();
    if (canNativePrompt) {
      await triggerInstall();
    } else {
      openGuide();
    }
  };

  if (variant === 'login') {
    return (
      <div className={`relative group ${className}`}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-0.5 rounded-2xl pwa-prism-bg pwa-halo-breathe blur-[6px]"
        />
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalling}
          className="pwa-prism-bg pwa-heartbeat relative w-full py-2.5 px-3.5 rounded-2xl text-white border border-white/50 text-xs font-black flex items-center justify-between gap-2.5 shadow-lg overflow-hidden cursor-pointer whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/30 to-transparent luxury-sheen"
          />
          <span className="relative z-10 flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-black/20 border border-white/35 flex items-center justify-center shrink-0">
              <PWAInstallEmblemIcon className="w-4 h-4 text-white" />
            </span>
            <span className="truncate drop-shadow-xs">نصب نرم‌افزار روی گوشی و لپ‌تاپ</span>
          </span>
          <span className="relative z-10 px-2.5 py-1 rounded-xl bg-white text-[#071E17] text-[10.5px] font-black shrink-0 flex items-center gap-1 shadow-xs">
            <Download className="w-3 h-3" />
            <span>نصب</span>
          </span>
        </button>
      </div>
    );
  }

  if (variant === 'menu') {
    return (
      <div className={`relative group ${className}`}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-0.5 rounded-xl pwa-prism-bg pwa-halo-breathe blur-[5px]"
        />
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalling}
          className="pwa-prism-bg relative w-full py-2.5 px-3 rounded-xl text-white border border-white/45 text-xs font-black flex items-center justify-between gap-2 shadow-md overflow-hidden cursor-pointer whitespace-nowrap"
        >
          <span className="relative z-10 flex items-center gap-2">
            <PWAInstallEmblemIcon className="w-4 h-4 text-white shrink-0" />
            <span className="drop-shadow-xs">نصب بر روی گوشی و لپ‌تاپ</span>
          </span>
          <span className="relative z-10 px-2 py-0.5 rounded-md bg-white text-[#071E17] text-[10px] font-black shadow-2xs">
            نصب
          </span>
        </button>
      </div>
    );
  }

  if (variant === 'dashboard') {
    return (
      <div className={`relative inline-flex group shrink-0 ${className}`}>
        {/* Rainbow Glowing Aura that breathes/beats */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-2xl pwa-prism-bg pwa-halo-breathe blur-[7px]"
        />
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalling}
          title="نصب اپلیکیشن سامانه بر روی گوشی و لپ‌تاپ"
          aria-label="نصب اپلیکیشن بر روی گوشی و لپ‌تاپ"
          className="pwa-prism-bg pwa-heartbeat relative inline-flex items-center gap-2 px-3 py-1.5 min-h-[42px] rounded-2xl text-white border border-white/55 shadow-[0_8px_24px_-4px_rgba(37,99,235,0.45)] overflow-hidden cursor-pointer whitespace-nowrap shrink-0"
        >
          {/* Glossy Light Sweep */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-12 bg-gradient-to-r from-transparent via-white/35 to-transparent luxury-sheen"
          />

          {/* Custom App Emblem */}
          <span className="relative z-10 w-7 h-7 rounded-xl bg-black/22 border border-white/40 flex items-center justify-center shrink-0 shadow-inner">
            <PWAInstallEmblemIcon className="w-4 h-4 text-white" />
          </span>

          {/* Crisp Compact Label with «نصب» prominently written */}
          <span className="relative z-10 flex flex-col items-start leading-tight text-right">
            <span className="flex items-center gap-1.5 text-xs font-black tracking-tight drop-shadow-xs">
              <span>نصب</span>
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-200 animate-ping" aria-hidden="true" />
            </span>
            <span className="text-[9.5px] font-bold text-white/95 drop-shadow-xs">
              گوشی و لپ‌تاپ
            </span>
          </span>
        </button>
      </div>
    );
  }

  // 'header' or 'compact': Super compact special rainbow icon badge with «نصب» written clearly on it
  return (
    <div className={`relative inline-flex group shrink-0 ${className}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-0.5 rounded-xl pwa-prism-bg pwa-halo-breathe blur-[5px]"
      />
      <button
        type="button"
        onClick={handleClick}
        disabled={isInstalling}
        title="نصب اپلیکیشن سامانه بر روی گوشی و لپ‌تاپ"
        aria-label="نصب اپلیکیشن"
        className="pwa-prism-bg pwa-heartbeat relative inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 min-h-[38px] sm:min-h-[40px] rounded-xl text-white border border-white/50 text-xs font-black shadow-md overflow-hidden cursor-pointer whitespace-nowrap shrink-0"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/35 to-transparent luxury-sheen"
        />
        <PWAInstallEmblemIcon className="relative z-10 w-4 h-4 text-white shrink-0 drop-shadow-xs" />
        <span className="relative z-10 font-black tracking-tight drop-shadow-xs">نصب</span>
        <span className="relative z-10 hidden xl:inline text-[10px] font-bold text-white/95 bg-black/20 px-1.5 py-0.5 rounded-md border border-white/25">
          گوشی / لپ‌تاپ
        </span>
      </button>
    </div>
  );
};

export const PWAInstallGuideModal: React.FC = () => {
  const {
    isGuideOpen,
    closeGuide,
    canNativePrompt,
    isInstalling,
    triggerInstall,
    deviceInfo,
    isInstalled,
  } = usePWA();

  const [activeTab, setActiveTab] = useState<'mobile' | 'desktop'>(() =>
    deviceInfo.isMobile ? 'mobile' : 'desktop'
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (isGuideOpen) {
      setActiveTab(deviceInfo.isMobile ? 'mobile' : 'desktop');
    }
  }, [isGuideOpen, deviceInfo.isMobile]);

  const currentHref = typeof window !== 'undefined' ? window.location.href : '/';
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  const handleCopyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(currentOrigin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Clipboard restricted
    }
  };

  if (isInstalled && !isGuideOpen) {
    return null;
  }

  return (
    <AnimatePresence>
      {isGuideOpen && (
        <div
          className="fixed inset-0 z-[85] flex items-end sm:items-center justify-center p-0 sm:p-4"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeGuide}
            className="fixed inset-0 bg-stone-950/65 backdrop-blur-sm"
          />

          {/* Modal Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full sm:max-w-lg bg-[#FCFCF9] rounded-t-3xl sm:rounded-3xl border border-[#DFD8C4] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            {/* Obsidian-Emerald Header */}
            <div className="bg-gradient-to-l from-[#071E17] via-[#0B2B21] to-[#113D30] px-5 py-4 text-[#FCFCF9] flex items-center justify-between gap-3 shrink-0 border-b border-[#D4AF37]/35">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="آیکون سامانه دانش‌آموختگان فقه و قضا"
                  className="w-12 h-12 rounded-2xl border border-[#F3D078]/45 shadow-md shrink-0 bg-[#071E17]"
                />
                <div className="min-w-0">
                  <h2
                    id="pwa-install-modal-title"
                    className="text-sm sm:text-base font-black text-[#F8DF9C] truncate"
                  >
                    نصب نسخه اپلیکیشن بر روی گوشی و لپ‌تاپ
                  </h2>
                  <p className="text-[11px] text-emerald-100/85 font-medium truncate mt-0.5">
                    سامانه جامع دانش‌آموختگان فقه و قضا (PWA)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeGuide}
                aria-label="بستن پنجره نصب"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-50 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-stone-800">
              {/* Direct Native One-Click Install CTA when supported */}
              {canNativePrompt && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>نصب سریع با یک کلیک روی این دستگاه فعال است</span>
                    </div>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      هم‌اکنون می‌توانید نسخه مستقل سامانه را مستقیماً به دستگاه خود اضافه کنید.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isInstalling}
                    onClick={triggerInstall}
                    className="pwa-prism-bg px-4 py-2.5 min-h-[42px] rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md transition-all shrink-0 cursor-pointer whitespace-nowrap disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isInstalling ? 'در حال نصب...' : 'نصب مستقیم نرم‌افزار'}</span>
                  </button>
                </div>
              )}

              {/* Embedded Frame Helpful Banner with direct standalone-tab anchor & Copy URL */}
              {deviceInfo.isInIframe && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300/90 space-y-2.5 text-xs text-amber-950">
                  <p className="leading-relaxed font-semibold text-[11.5px]">
                    شما در حال مشاهده سامانه داخل قاب پیش‌نمایش هستید؛ به همین دلیل مرورگر آیکون نصب کنار نوار آدرس را مخفی می‌کند. برای فعال شدن نصب مستقیم مرورگر، سامانه را در یک برگه مستقل باز کنید:
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={currentHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#071E17] hover:bg-[#0D3227] text-[#F3D078] text-[11px] font-black transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>باز کردن در پنجره مستقیم مرورگر</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyOrigin}
                      className="px-3 py-2 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 text-[11px] font-black flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedUrl ? 'لینک کپی شد' : 'کپی لینک سامانه'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Device Selector Tabs */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EFEADB] border border-[#E0D8C3]">
                <button
                  type="button"
                  onClick={() => setActiveTab('mobile')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'mobile'
                      ? 'bg-[#071E17] text-[#F3D078] shadow-sm'
                      : 'text-[#3E5048] hover:text-[#071E17]'
                  }`}
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>نصب روی گوشی</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('desktop')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'desktop'
                      ? 'bg-[#071E17] text-[#F3D078] shadow-sm'
                      : 'text-[#3E5048] hover:text-[#071E17]'
                  }`}
                >
                  <Laptop className="w-4 h-4 shrink-0" />
                  <span>نصب روی لپ‌تاپ</span>
                </button>
              </div>

              {activeTab === 'mobile' ? (
                <div className="space-y-3">
                  {/* Android Chrome Instructions */}
                  <div
                    className={`p-4 rounded-2xl border space-y-2.5 ${
                      deviceInfo.isAndroid
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : 'bg-[#F7F4EC] border-[#E4DEC9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-black text-[#071E17] flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>گوشی اندروید (Chrome / Edge / Samsung)</span>
                      </h3>
                      {deviceInfo.isAndroid && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-bold whitespace-nowrap">
                          دستگاه فعلی شما
                        </span>
                      )}
                    </div>
                    <ol className="space-y-2 text-xs text-stone-700 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۱
                        </span>
                        <span>
                          در مرورگر <strong>Google Chrome</strong>، منوی سه‌نقطه (
                          <MoreVertical className="w-3.5 h-3.5 inline text-stone-700" />) بالای صفحه را باز کنید.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۲
                        </span>
                        <span>
                          گزینه <strong>«نصب برنامه» (Install app)</strong> یا <strong>«افزودن به صفحه اصلی»</strong> را بزنید.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۳
                        </span>
                        <span>
                          روی <strong>Install / نصب</strong> بزنید تا آیکون سامانه به صفحه اصلی گوشی اضافه شود.
                        </span>
                      </li>
                    </ol>
                  </div>

                  {/* iOS Safari Instructions */}
                  <div
                    className={`p-4 rounded-2xl border space-y-2.5 ${
                      deviceInfo.isIOS
                        ? 'bg-amber-50/70 border-amber-300'
                        : 'bg-[#F7F4EC] border-[#E4DEC9]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-black text-[#071E17] flex items-center gap-2">
                        <Share className="w-4 h-4 text-[#9A6B19] shrink-0" />
                        <span>آیفون و آیپد (مرورگر Safari)</span>
                      </h3>
                      {deviceInfo.isIOS && (
                        <span className="px-2 py-0.5 rounded-md bg-[#9A6B19] text-white text-[10px] font-bold whitespace-nowrap">
                          دستگاه فعلی شما
                        </span>
                      )}
                    </div>
                    <ol className="space-y-2 text-xs text-stone-700 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۱
                        </span>
                        <span>
                          ابتدا آدرس سامانه را در مرورگر <strong>Safari</strong> باز کنید.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۲
                        </span>
                        <span>
                          دکمه اشتراک‌گذاری (<strong>Share</strong> <Share className="w-3.5 h-3.5 inline text-[#0C4A38]" />) در نوار پایین صفحه را لمس کنید.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۳
                        </span>
                        <span>
                          به پایین اسکرول کرده و گزینه{' '}
                          <strong>«Add to Home Screen / افزودن به صفحه اصلی»</strong> (
                          <PlusSquare className="w-3.5 h-3.5 inline text-[#0C4A38]" />) و سپس <strong>Add</strong> را بزنید.
                        </span>
                      </li>
                    </ol>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Desktop Chrome / Edge */}
                  <div className="p-4 rounded-2xl bg-[#F7F4EC] border border-[#E4DEC9] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-black text-[#071E17] flex items-center gap-2">
                        <Laptop className="w-4 h-4 text-[#0C4A38] shrink-0" />
                        <span>لپ‌تاپ و کامپیوتر (Chrome / Edge در ویندوز و مک)</span>
                      </h3>
                      {deviceInfo.isDesktop && (
                        <span className="px-2 py-0.5 rounded-md bg-[#071E17] text-[#F3D078] text-[10px] font-bold whitespace-nowrap">
                          دستگاه فعلی شما
                        </span>
                      )}
                    </div>
                    <ol className="space-y-2 text-xs text-stone-700 leading-relaxed">
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۱
                        </span>
                        <span>
                          در نوار آدرس بالای مرورگر Chrome یا Edge، روی آیکون <strong>نصب اپلیکیشن</strong> (نماد مانیتور با فلش پایین{' '}
                          <MonitorDown className="w-3.5 h-3.5 inline text-[#0C4A38]" />) کلیک کنید.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۲
                        </span>
                        <span>
                          یا از منوی سه‌نقطه (<MoreVertical className="w-3.5 h-3.5 inline text-stone-700" />) بالای مرورگر، وارد{' '}
                          <strong>Cast, save, and share ← Install page as app</strong> (در Edge بخش <strong>Apps</strong>) شوید.
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#071E17] text-[#F3D078] text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ۳
                        </span>
                        <span>
                          گزینه <strong>Install</strong> را تایید کنید تا میانبر اختصاصی سامانه در دسکتاپ و منوی Start/Applications ساخته شود.
                        </span>
                      </li>
                    </ol>
                  </div>

                  {/* Benefits Summary */}
                  <div className="p-3.5 rounded-2xl bg-white border border-[#E4DEC9] space-y-2">
                    <div className="text-xs font-black text-[#071E17]">ویژگی‌های نسخه نصب‌شده (PWA):</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-stone-600">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>اجرا در پنجره مستقل و تمام‌صفحه</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>دسترسی سریع از دسکتاپ و موبایل</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>به‌روزرسانی خودکار بدون نیاز به دانلود مجدد</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>پشتیبانی کش آفلاین صفحات و آیکون‌ها</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3 bg-[#F4F0E5] border-t border-[#E0D8C3] flex items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-[#525E58] font-semibold">
                سازگار با اندروید، iOS، ویندوز و مک
              </span>
              <button
                type="button"
                onClick={closeGuide}
                className="px-4 py-2 rounded-xl bg-[#071E17] hover:bg-[#0D3227] text-[#F3D078] text-xs font-black transition-colors cursor-pointer"
              >
                بستن راهنما
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = usePWA();

  if (isOnline) {
    return null;
  }

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-5 right-4 z-[75] flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#071E17]/95 text-[#F8DF9C] border border-[#D4AF37]/50 shadow-2xl text-xs font-bold backdrop-blur-md"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>اتصال اینترنت قطع است — در حال نمایش داده‌های ذخیره‌شده</span>
    </div>
  );
};
