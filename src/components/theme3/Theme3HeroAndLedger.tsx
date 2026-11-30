import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Scale,
  ArrowLeft,
  LayoutGrid,
  Users2,
  Bell,
  ChevronLeft,
  Inbox,
  GraduationCap,
  Calendar,
  ChevronUp,
  ChevronDown,
  SlidersHorizontal,
  Award,
  Eye,
  EyeOff,
  CheckCircle2,
  Clock3,
} from 'lucide-react';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { PWAInstallButton } from '../pwa/PWAInstallUI';
import { DEFAULT_SHOWCASE_IMAGES, handleImageErrorFallback } from '../../data/showcaseImages';
import type { CrextioHeroStatItem, Theme3BoxScale, User } from '../../types';
import type { Theme3StudioTab } from './Theme3StudioPanel';
import type { Theme3PaletteTokens } from './theme3Palettes';
import { THEME3_PALETTES } from './theme3Palettes';

interface QuickBtnItem {
  id: string;
  label: string;
  targetNav: string;
  visible?: boolean;
}

interface Theme3HeroAndLedgerProps {
  showHero: boolean;
  showStatusLedger: boolean;
  showLedgerBanner?: boolean;
  showLedgerCounters?: boolean;
  showLedgerCalendar?: boolean;
  heroBoxScale?: Theme3BoxScale;
  ledgerBoxScale?: Theme3BoxScale;
  showHeroPortrait: boolean;
  showWelcomeQuickButtons: boolean;
  showHeroStats: boolean;
  heroPortraitSrc: string;
  welcomeTitle: string;
  heroSchemeLabel?: string;
  currentUser: User | null;
  isAlumni: boolean;
  completionPct: number;
  quickHeroBtns: QuickBtnItem[];
  heroStats: CrextioHeroStatItem[];
  onOpenIdentityCard: () => void;
  onNavigateTab?: (tab: string) => void;
  onOpenAllServices?: () => void;
  banners: any[];
  events: any[];
  widgetConfig: {
    showStatusSummaryWidget: boolean;
    showEventsCalendarWidget: boolean;
  };
  totalActiveRequests: number;
  myEnrolledCourses: number;
  isRealAdmin: boolean;
  isAlumniPreview: boolean;
  onOpenStudio?: (tab: Theme3StudioTab) => void;
  onOpenHonorsEditor?: () => void;
  onToggleAlumniPreview?: () => void;
  palette?: Theme3PaletteTokens;
}

export const Theme3HeroAndLedger: React.FC<Theme3HeroAndLedgerProps> = ({
  showHero,
  showStatusLedger,
  showLedgerBanner = true,
  showLedgerCounters = true,
  showLedgerCalendar = true,
  heroBoxScale = 'normal',
  ledgerBoxScale = 'normal',
  showHeroPortrait,
  showWelcomeQuickButtons,
  showHeroStats,
  heroPortraitSrc,
  welcomeTitle,
  heroSchemeLabel,
  currentUser,
  isAlumni,
  completionPct,
  quickHeroBtns,
  heroStats,
  onOpenIdentityCard,
  onNavigateTab,
  onOpenAllServices,
  banners,
  events,
  widgetConfig,
  totalActiveRequests,
  myEnrolledCourses,
  isRealAdmin,
  isAlumniPreview,
  onOpenStudio,
  onOpenHonorsEditor,
  onToggleAlumniPreview,
  palette = THEME3_PALETTES.emerald_gold,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [calendarExpanded, setCalendarExpanded] = useState(false);

  const activeBanners = banners.filter(b => b.isActive);
  const safeBannerIdx = activeBanners.length > 0 ? bannerIdx % activeBanners.length : 0;
  const topBanner = showLedgerBanner ? activeBanners[safeBannerIdx] : undefined;

  const showCountersBlock = showLedgerCounters && widgetConfig.showStatusSummaryWidget !== false;
  const showCalendarBlock =
    showLedgerCalendar && widgetConfig.showEventsCalendarWidget !== false && events.length > 0;

  const hasLedgerContent =
    showStatusLedger && Boolean(topBanner || showCountersBlock || showCalendarBlock);

  if (!showHero && !hasLedgerContent && !isRealAdmin) return null;

  const completionClamped = Math.max(0, Math.min(100, completionPct));
  const ringCircumference = 2 * Math.PI * 14;
  const ringOffset = ringCircumference * (1 - completionClamped / 100);

  // Unified Proportional Scaling: outer box dimensions (width, height, padding) AND inner contents scale together
  const isHeroCompact = heroBoxScale === 'compact';
  const isHeroExpanded = heroBoxScale === 'expanded';
  const isLedgerCompact = ledgerBoxScale === 'compact';
  const isLedgerExpanded = ledgerBoxScale === 'expanded';

  // Width allocation in 12-col grid (shrinks/expands the actual Hero box alongside its content)
  const heroColClass = hasLedgerContent
    ? isHeroCompact
      ? 'lg:col-span-5'
      : isHeroExpanded
      ? 'lg:col-span-8'
      : 'lg:col-span-7'
    : isHeroCompact
    ? 'lg:col-span-7'
    : isHeroExpanded
    ? 'lg:col-span-12'
    : 'lg:col-span-10';

  const ledgerColClass = showHero
    ? isHeroCompact
      ? 'lg:col-span-7'
      : isHeroExpanded
      ? 'lg:col-span-4'
      : 'lg:col-span-5'
    : 'lg:col-span-12';

  const heroPadClass = isHeroCompact
    ? 'p-3.5 xl:p-4 gap-2.5'
    : isHeroExpanded
    ? 'p-6 xl:p-8 gap-6 min-h-[330px]'
    : 'p-5 xl:p-6.5 gap-4.5';

  const portraitSizeClass = isHeroCompact
    ? 'w-10 h-10 xl:w-11 xl:h-11 rounded-[12px]'
    : isHeroExpanded
    ? 'w-16 h-16 xl:w-20 xl:h-20 rounded-[20px]'
    : 'w-14 h-14 xl:w-16 xl:h-16 rounded-[18px]';

  const headlineClass = isHeroCompact
    ? 'text-base xl:text-[18px] leading-[1.35]'
    : isHeroExpanded
    ? 'text-2xl xl:text-[29px] leading-[1.38]'
    : 'text-xl xl:text-[24px] leading-[1.4]';

  return (
    <div className="space-y-3">
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-5 ${isHeroCompact ? 'items-start' : 'items-stretch'}`}>
        {/* HERO / MEMBER PASS */}
        {showHero && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{
              background: palette.heroGradient,
              borderColor: palette.heroBorder,
              boxShadow: palette.heroShadow,
            }}
            className={`${heroColClass} relative overflow-hidden ${
              isHeroCompact ? 'rounded-[22px] self-start' : 'rounded-[28px]'
            } text-white ${heroPadClass} border flex flex-col justify-between`}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 luxury-lattice-bg opacity-65" />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-12 top-0 h-px"
              style={{ background: palette.heroAccentLine }}
            />

            <div className={`relative z-10 ${isHeroCompact ? 'space-y-2.5' : isHeroExpanded ? 'space-y-5' : 'space-y-4.5'}`}>
              {/* Top Member Pass Identity Bar */}
              <div className="flex items-center justify-between gap-2.5">
                <div className={`flex items-center ${isHeroCompact ? 'gap-2' : 'gap-3'} min-w-0`}>
                  {showHeroPortrait && (
                    <div
                      className={`relative p-[2px] ${isHeroCompact ? 'rounded-[14px]' : 'rounded-[20px]'} shrink-0 shadow-md`}
                      style={{ background: palette.heroCtaBg }}
                    >
                      {heroPortraitSrc && !heroImgFailed ? (
                        <img
                          src={heroPortraitSrc}
                          alt={currentUser?.fullName || 'تصویر کاربر'}
                          referrerPolicy="no-referrer"
                          onError={e => {
                            const fallback = DEFAULT_SHOWCASE_IMAGES.hero_portrait;
                            if (fallback && e.currentTarget.src !== fallback) {
                              handleImageErrorFallback(e, fallback);
                            } else {
                              setHeroImgFailed(true);
                            }
                          }}
                          className={`${portraitSizeClass} object-cover object-top bg-black/30`}
                        />
                      ) : (
                        <div
                          className={`${portraitSizeClass} bg-black/35 flex items-center justify-center font-black ${
                            isHeroCompact ? 'text-xs' : 'text-base'
                          }`}
                          style={{ color: palette.heroAccentText }}
                        >
                          {currentUser?.avatarText || 'ف'}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div
                      className={`flex items-center gap-1.5 ${isHeroCompact ? 'text-[10px]' : 'text-xs'} font-bold`}
                      style={{ color: palette.heroAccentText }}
                    >
                      <Scale className={`${isHeroCompact ? 'w-3 h-3' : 'w-3.5 h-3.5'} shrink-0`} />
                      <span className="truncate">{heroSchemeLabel || 'طرح میزان'}</span>
                      <span aria-hidden="true" className="opacity-45">·</span>
                      <span className="opacity-90 truncate tabular-nums" style={{ color: palette.heroSubText }}>
                        دوره {toPersianNumbers(currentUser?.graduationYear || '۱۳۹۵')}
                      </span>
                    </div>
                    <p className={`${isHeroCompact ? 'text-xs' : 'text-sm'} text-white/90 font-semibold truncate mt-0.5`}>
                      {currentUser?.roleTitle || (isAlumni ? 'دانش‌آموخته مجمع' : 'مدیر سامانه')}
                    </p>
                  </div>
                </div>

                {currentUser && (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={onOpenIdentityCard}
                    style={{
                      borderColor: palette.heroAccentText ? `${palette.heroAccentText}55` : palette.heroBorder,
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.05) 100%)',
                    }}
                    className={`group flex items-center ${
                      isHeroCompact
                        ? 'gap-2 px-2.5 py-1.5 min-h-[38px] rounded-xl text-[10.5px]'
                        : 'gap-2.5 px-3.5 py-2 min-h-[50px] rounded-2xl text-xs'
                    } border backdrop-blur-sm font-black text-white shadow-sm transition-all cursor-pointer shrink-0`}
                    aria-label="کارت اطلاعات هویتی من"
                  >
                    <div className="relative shrink-0 flex items-center justify-center">
                      <svg className={`${isHeroCompact ? 'w-6 h-6' : 'w-8 h-8'} -rotate-90`} viewBox="0 0 34 34" aria-hidden="true">
                        <circle
                          cx="17"
                          cy="17"
                          r="14"
                          fill="none"
                          stroke="rgba(255,255,255,0.18)"
                          strokeWidth="2.5"
                        />
                        <motion.circle
                          cx="17"
                          cy="17"
                          r="14"
                          fill="none"
                          stroke={palette.heroAccentText}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeDasharray={ringCircumference}
                          initial={{ strokeDashoffset: ringCircumference }}
                          animate={{ strokeDashoffset: ringOffset }}
                          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black tabular-nums" style={{ color: palette.heroAccentText }}>
                        {toPersianNumbers(completionPct)}٪
                      </span>
                    </div>
                    <div className="text-right leading-tight">
                      <span className="block text-[10px] font-black tracking-tight" style={{ color: palette.heroAccentText }}>
                        کارت اطلاعات هویتی من
                      </span>
                      <span className={`block tabular-nums ${isHeroCompact ? 'text-[9.5px]' : 'text-[10.5px]'} text-white/85 font-semibold mt-0.5`}>
                        {currentUser.centerCode ? `کد ${toPersianNumbers(currentUser.centerCode)}` : 'مشاهده و تکمیل'}
                      </span>
                    </div>
                  </motion.button>
                )}
              </div>

              {/* Editorial Welcome Headline + Compact Rainbow PWA Install Badge */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="space-y-1 min-w-0 flex-1">
                  <h1 className={`${headlineClass} font-black text-white tracking-tight text-balance`}>
                    {welcomeTitle}
                  </h1>
                  {currentUser?.organization && !isHeroCompact && (
                    <p className={`${isHeroExpanded ? 'text-[13px]' : 'text-xs'} font-medium truncate opacity-85`} style={{ color: palette.heroSubText }}>
                      {currentUser.organization}
                    </p>
                  )}
                </div>
                <PWAInstallButton variant="dashboard" />
              </div>

              {/* Quick Action Buttons */}
              {showWelcomeQuickButtons && (
                <div className={`flex flex-wrap items-center ${isHeroCompact ? 'gap-1.5' : 'gap-2'} pt-0.5`}>
                  {quickHeroBtns.length > 0 ? (
                    <>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onNavigateTab?.(quickHeroBtns[0].targetNav)}
                        style={{ background: palette.heroCtaBg, color: palette.heroCtaText }}
                        className={`${
                          isHeroCompact
                            ? 'min-h-[34px] px-3.5 py-1.5 text-[11px] rounded-xl'
                            : isHeroExpanded
                            ? 'min-h-[48px] px-6 py-3 text-[13px] rounded-2xl'
                            : 'min-h-[44px] px-5 py-2.5 text-xs rounded-2xl'
                        } font-black flex items-center justify-center gap-2 shadow-lg shadow-black/25 cursor-pointer whitespace-nowrap`}
                      >
                        <span>{quickHeroBtns[0].label}</span>
                        <ArrowLeft className={`${isHeroCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'} shrink-0`} />
                      </motion.button>
                      {quickHeroBtns[1] ? (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onNavigateTab?.(quickHeroBtns[1].targetNav)}
                          style={{
                            backgroundColor: palette.heroSecondaryBtnBg,
                            borderColor: palette.heroSecondaryBtnBorder,
                          }}
                          className={`${
                            isHeroCompact
                              ? 'min-h-[34px] px-3 py-1.5 text-[11px] rounded-xl'
                              : isHeroExpanded
                              ? 'min-h-[48px] px-5 py-3 text-[13px] rounded-2xl'
                              : 'min-h-[44px] px-4 py-2.5 text-xs rounded-2xl'
                          } hover:bg-white/18 border text-white font-bold flex items-center justify-center cursor-pointer whitespace-nowrap`}
                        >
                          <span>{quickHeroBtns[1].label}</span>
                        </motion.button>
                      ) : (
                        onOpenAllServices && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={onOpenAllServices}
                            style={{
                              backgroundColor: palette.heroSecondaryBtnBg,
                              borderColor: palette.heroSecondaryBtnBorder,
                            }}
                            className={`${
                              isHeroCompact
                                ? 'min-h-[34px] px-3 py-1.5 text-[11px] rounded-xl'
                                : isHeroExpanded
                                ? 'min-h-[48px] px-5 py-3 text-[13px] rounded-2xl'
                                : 'min-h-[44px] px-4 py-2.5 text-xs rounded-2xl'
                            } hover:bg-white/18 border text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
                          >
                            <LayoutGrid className={`${isHeroCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'}`} style={{ color: palette.heroAccentText }} />
                            <span>همه خدمات</span>
                          </motion.button>
                        )
                      )}
                    </>
                  ) : (
                    <>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onNavigateTab?.('People')}
                        style={{ background: palette.heroCtaBg, color: palette.heroCtaText }}
                        className={`${
                          isHeroCompact
                            ? 'min-h-[34px] px-3.5 py-1.5 text-[11px] rounded-xl'
                            : isHeroExpanded
                            ? 'min-h-[48px] px-6 py-3 text-[13px] rounded-2xl'
                            : 'min-h-[44px] px-5 py-2.5 text-xs rounded-2xl'
                        } font-black flex items-center justify-center gap-2 shadow-lg shadow-black/25 cursor-pointer whitespace-nowrap`}
                      >
                        <span>کارتابل و پیگیری</span>
                        <ArrowLeft className={`${isHeroCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'} shrink-0`} />
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onNavigateTab?.('Synergy')}
                        style={{
                          backgroundColor: palette.heroSecondaryBtnBg,
                          borderColor: palette.heroSecondaryBtnBorder,
                        }}
                        className={`${
                          isHeroCompact
                            ? 'min-h-[34px] px-3 py-1.5 text-[11px] rounded-xl'
                            : isHeroExpanded
                            ? 'min-h-[48px] px-5 py-3 text-[13px] rounded-2xl'
                            : 'min-h-[44px] px-4 py-2.5 text-xs rounded-2xl'
                        } hover:bg-white/18 border text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap`}
                      >
                        <Users2 className={`${isHeroCompact ? 'w-3.5 h-3.5' : 'w-4 h-4'}`} style={{ color: palette.heroAccentText }} />
                        <span>هم‌افزایی</span>
                      </motion.button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Stats Row */}
            {showHeroStats && heroStats.length > 0 && (
              <div
                style={{ borderColor: palette.heroStatBorder }}
                className={`relative z-10 ${isHeroCompact ? 'pt-2.5' : isHeroExpanded ? 'pt-5' : 'pt-4'} border-t grid grid-cols-3 gap-3 text-center`}
              >
                {heroStats.map((stat, statIdx) => (
                  <div
                    key={stat.id}
                    className={`min-w-0 ${statIdx > 0 ? 'border-r border-white/10 pr-3' : ''}`}
                  >
                    <p
                      className={`${
                        isHeroCompact
                          ? 'text-sm xl:text-base'
                          : isHeroExpanded
                          ? 'text-xl xl:text-2xl'
                          : 'text-lg xl:text-xl'
                      } font-black tabular-nums tracking-tight`}
                      style={{ color: palette.heroAccentText }}
                    >
                      {toPersianNumbers(stat.val.toLocaleString('fa-IR'))}
                    </p>
                    <p
                      className={`${isHeroCompact ? 'text-[10px]' : 'text-[11px]'} font-medium truncate mt-0.5 opacity-85`}
                      style={{ color: palette.heroSubText }}
                    >
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </motion.section>
        )}

        {/* BEAUTIFIED STATUS & EVENTS LEDGER CARD (Item 2 + Item 10 Sizing) */}
        {hasLedgerContent && (
          <section
            aria-label="وضعیت جاری و تقویم"
            style={{
              backgroundColor: palette.cardBg,
              borderColor: palette.cardBorder,
              boxShadow: palette.cardShadow,
            }}
            className={`${ledgerColClass} rounded-[28px] border overflow-hidden flex flex-col justify-between`}
          >
            {/* Subtle Top Accent Ribbon */}
            <div
              aria-hidden="true"
              className="h-1 w-full shrink-0"
              style={{ background: palette.heroCtaBg }}
            />

            {/* Header & Live Pill */}
            <div
              style={{ borderColor: palette.cardBorder, backgroundColor: palette.cardMutedBg }}
              className={`${
                isLedgerCompact ? 'px-4 py-2.5' : 'px-5 py-3.5'
              } border-b flex items-center justify-between gap-2`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: palette.primaryButtonBg, color: palette.primaryButtonText }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-[13px] font-black truncate" style={{ color: palette.cardHeadingText }}>
                    وضعیت فعال و رویدادهای پیش‌رو
                  </h3>
                </div>
              </div>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black border shrink-0"
                style={{
                  backgroundColor: palette.accentBadgeBg,
                  color: palette.accentBadgeText,
                  borderColor: palette.accentBadgeBorder,
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>به‌روزرسانی زنده</span>
              </span>
            </div>

            <div className="flex-1 flex flex-col justify-between divide-y divide-stone-100">
              {/* Top Alert Banner */}
              {topBanner && (
                <div
                  style={{ backgroundColor: palette.cardMutedBg }}
                  className={`${isLedgerCompact ? 'px-4 py-2.5' : 'px-5 py-3.5'} flex items-center justify-between gap-2.5`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{
                        backgroundColor: palette.accentBadgeBg,
                        color: palette.accentBadgeText,
                        borderColor: palette.accentBadgeBorder,
                      }}
                    >
                      <Bell className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black truncate" style={{ color: palette.cardHeadingText }}>
                        {topBanner.title}
                      </p>
                      <p className="text-[11px] line-clamp-1 mt-0.5" style={{ color: palette.cardSubText }}>
                        {topBanner.message}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeBanners.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setBannerIdx(i => (i + 1) % activeBanners.length)}
                        style={{ borderColor: palette.cardBorder, color: palette.cardHeadingText }}
                        className="w-8 h-8 rounded-xl bg-white border flex items-center justify-center hover:bg-stone-50 cursor-pointer"
                        aria-label="اطلاعیه بعدی"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {topBanner.actionTab && (
                      <button
                        type="button"
                        onClick={() => onNavigateTab?.(topBanner.actionTab)}
                        style={{
                          backgroundColor: palette.primaryButtonBg,
                          color: palette.primaryButtonText,
                        }}
                        className="px-3 py-1.5 min-h-[32px] rounded-xl text-[11px] font-black cursor-pointer whitespace-nowrap hover:opacity-90"
                      >
                        {topBanner.actionLabel || 'مشاهده'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Beautified Tactile Metric Cards */}
              {showCountersBlock && (
                <div
                  className={`${
                    isLedgerCompact ? 'p-3 gap-2.5' : isLedgerExpanded ? 'p-5 gap-3.5' : 'p-4 gap-3'
                  } grid grid-cols-2 flex-1 items-stretch`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateTab?.('People')}
                    style={{ borderColor: palette.cardBorder, backgroundColor: palette.cardMutedBg }}
                    className={`${
                      isLedgerCompact ? 'p-3' : 'p-4'
                    } rounded-2xl border text-right flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 transition-all cursor-pointer group shadow-2xs`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="w-9 h-9 rounded-xl bg-emerald-600/12 text-emerald-800 border border-emerald-600/20 flex items-center justify-center shrink-0">
                        <Inbox className="w-4 h-4" />
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 text-[10px] font-black">
                        جاری
                      </span>
                    </div>
                    <div>
                      <span
                        className={`${
                          isLedgerCompact ? 'text-2xl' : 'text-3xl'
                        } font-black tabular-nums leading-none block`}
                        style={{ color: palette.cardHeadingText }}
                      >
                        {toPersianNumbers(totalActiveRequests)}
                      </span>
                      <span className="text-[11px] font-extrabold mt-1.5 block truncate" style={{ color: palette.cardSubText }}>
                        پرونده و نوبت فعال
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateTab?.('Courses')}
                    style={{ borderColor: palette.cardBorder, backgroundColor: palette.cardMutedBg }}
                    className={`${
                      isLedgerCompact ? 'p-3' : 'p-4'
                    } rounded-2xl border text-right flex flex-col justify-between gap-2.5 hover:-translate-y-0.5 transition-all cursor-pointer group shadow-2xs`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-800 border border-amber-500/25 flex items-center justify-center shrink-0">
                        <GraduationCap className="w-4 h-4" />
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200/80 text-[10px] font-black">
                        آموزشی
                      </span>
                    </div>
                    <div>
                      <span
                        className={`${
                          isLedgerCompact ? 'text-2xl' : 'text-3xl'
                        } font-black tabular-nums leading-none block`}
                        style={{ color: palette.cardHeadingText }}
                      >
                        {toPersianNumbers(myEnrolledCourses)}
                      </span>
                      <span className="text-[11px] font-extrabold mt-1.5 block truncate" style={{ color: palette.cardSubText }}>
                        دوره ثبت‌نام‌شده
                      </span>
                    </div>
                  </button>
                </div>
              )}

              {/* Beautified Events Calendar Strip */}
              {showCalendarBlock && (
                <div>
                  <button
                    type="button"
                    onClick={() => events.length > 1 && setCalendarExpanded(v => !v)}
                    className={`w-full ${
                      isLedgerCompact ? 'px-4 py-2.5' : 'px-5 py-3.5'
                    } flex items-center justify-between gap-3 text-right hover:bg-stone-50/70 transition-colors cursor-pointer`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: palette.accentBadgeBg,
                          color: palette.accentBadgeText,
                          borderColor: palette.accentBadgeBorder,
                        }}
                      >
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black truncate" style={{ color: palette.cardHeadingText }}>
                          {events[0].title}
                        </p>
                        <p className="text-[11px] mt-0.5 flex items-center gap-1.5 truncate tabular-nums" style={{ color: palette.cardSubText }}>
                          <Clock3 className="w-3 h-3 shrink-0 opacity-75" />
                          <span>{toPersianNumbers(events[0].eventDate)}</span>
                          {events[0].eventTime && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{toPersianNumbers(events[0].eventTime)}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    {events.length > 1 && (
                      <span
                        className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 tabular-nums border"
                        style={{
                          backgroundColor: palette.accentBadgeBg,
                          color: palette.accentBadgeText,
                          borderColor: palette.accentBadgeBorder,
                        }}
                      >
                        <span>{toPersianNumbers(events.length)} رویداد</span>
                        {calendarExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </span>
                    )}
                  </button>

                  <AnimatePresence initial={false}>
                    {calendarExpanded && events.length > 1 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        style={{ backgroundColor: palette.cardMutedBg, borderColor: palette.cardBorder }}
                        className="px-5 pb-3 pt-1 border-t divide-y divide-stone-100 overflow-hidden"
                      >
                        {events.slice(1, 5).map(ev => (
                          <div key={ev.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold truncate" style={{ color: palette.cardHeadingText }}>
                              {ev.title}
                            </span>
                            <span
                              className="px-2 py-0.5 rounded-lg text-[10px] font-black shrink-0 tabular-nums border"
                              style={{
                                backgroundColor: palette.cardBg,
                                color: palette.accentBadgeText,
                                borderColor: palette.accentBadgeBorder,
                              }}
                            >
                              {toPersianNumbers(ev.eventDate)}
                            </span>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Admin Compact Controls directly under Hero */}
      {isRealAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          {!isAlumniPreview && onOpenStudio && (
            <>
              <button
                type="button"
                onClick={() => onOpenStudio('layout')}
                style={{
                  backgroundColor: palette.primaryButtonBg,
                  color: palette.primaryButtonText,
                  borderColor: palette.heroBorder,
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer border whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>تنظیمات کامل تم ۳</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenStudio('hero_dock')}
                className="flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-white border border-stone-200/90 text-stone-800 hover:bg-stone-50 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" />
                <span>ویرایش دسترسی‌ها و سایز باکس‌ها</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenStudio('honors')}
                className="flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-white border border-stone-200/90 text-stone-800 hover:bg-stone-50 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5 text-amber-600" />
                <span>مدیریت افتخارات (تا ۵ مورد)</span>
              </button>
            </>
          )}
          {!isAlumniPreview && onOpenHonorsEditor && (
            <button
              type="button"
              onClick={onOpenHonorsEditor}
              className="flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-white border border-stone-200/90 text-stone-800 hover:bg-stone-50 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5 text-emerald-700" />
              <span>سفارشی‌ساز کلی تم و منوها</span>
            </button>
          )}
          {onToggleAlumniPreview && (
            <button
              type="button"
              onClick={onToggleAlumniPreview}
              className={`flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition-colors cursor-pointer border whitespace-nowrap ${
                isAlumniPreview
                  ? 'bg-amber-500 text-stone-950 border-amber-600'
                  : 'bg-white border-stone-200/90 text-stone-700 hover:bg-stone-50'
              }`}
            >
              {isAlumniPreview ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span>{isAlumniPreview ? 'خروج از پیش‌نمایش' : 'نمای دانش‌آموخته'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
