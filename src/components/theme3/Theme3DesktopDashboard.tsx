import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { motion } from 'motion/react';
import { useApp, useSectionNotifications } from '../../context/AppContext';
import { SectionAlertBadge } from '../common/SectionAlertBadge';
import { resolveTheme3Config, useTheme } from '../../context/ThemeContext';
import { getTheme3Palette, Theme3PaletteTokens } from './theme3Palettes';
import { api } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { calculateProfileCompletion } from '../../utils/profileCompletion';
import { formatWelcomeBannerTitle } from '../../utils/welcomeBanner';
import { DEFAULT_SHOWCASE_IMAGES, resolveShowcaseImageUrl, resolveHonorImageUrl } from '../../data/showcaseImages';
import { DEFAULT_HERO_STATS } from '../../data/mockData';
import { canViewSection, useRbacPolicies, canManageActiveSiteSections } from '../../utils/rbacPolicy';
import { isSiteSectionEnabled } from '../../utils/siteActiveSections';
import {
  AppSectionId,
  HonorAppointmentItem,
  MobileDetailedShowcaseId,
  MobileServiceListTabId,
  MobileServiceShowcaseId,
} from '../../types';
import { Theme3StudioDrawer } from './Theme3StudioDrawer';
import type { Theme3StudioTab } from './Theme3StudioPanel';
import { Theme3HeroAndLedger } from './Theme3HeroAndLedger';
import { Theme3ShowcaseDeck, Theme3VisualSlide } from './Theme3ShowcaseDecks';
import { Theme3ServicesWorkbench, Theme3FeedTabItem } from './Theme3ServicesWorkbench';
import {
  Inbox,
  GraduationCap,
  BookOpen,
  HeartHandshake,
  Compass,
  Scale,
  Gift,
  Users2,
  Users,
  ShieldCheck,
  Wallet,
  LayoutGrid,
  Calendar,
  Bell,
  Award,
  ArrowLeft,
  Sparkles,
  BookMarked,
  SlidersHorizontal,
} from 'lucide-react';

const ThemeCustomizerModal = lazy(() =>
  import('../admin/ThemeCustomizerModal').then(m => ({ default: m.ThemeCustomizerModal }))
);

interface Theme3DesktopDashboardProps {
  onNavigateTab?: (tab: string) => void;
  onNavigateDeep?: (tab: string, subTab?: string) => void;
  onOpenAllServices?: () => void;
  onBookGeneralCounseling?: () => void;
  onOpenIdentityCard: () => void;
  isAdmin: boolean;
  isRealAdmin: boolean;
  isAlumni: boolean;
  isAlumniPreview: boolean;
  onToggleAlumniPreview: () => void;
  openStudioSignal?: { nonce: number; tab?: Theme3StudioTab } | null;
  palette?: Theme3PaletteTokens;
}

const FALLBACK_HONORS: HonorAppointmentItem[] = [
  {
    id: 'honor_fallback_1',
    category: 'انتصاب قضایی',
    title: 'انتصاب جناب آقای دکتر محمدمهدی حسینی به سمت دادستان عمومی و انقلاب مرکز استان',
    honoreeName: 'جناب آقای دکتر محمدمهدی حسینی',
    positionOrAchievement: 'دادستان عمومی و انقلاب مرکز استان · دوره نهم',
    description:
      'مرکز فقه و حقوق اسلامی توفیق روزافزون ایشان را در احقاق حق و گسترش عدالت مسئلت می‌نماید.',
    dateOrLocation: 'آبان ۱۴۰۴ · قوه قضائیه',
    imageUrl: 'builtin:judicial_appointment',
    textPosition: 'bottom_right',
    scrimStrength: 'medium',
    ctaLabel: 'مشاهده بانک نخبگان',
    ctaAction: 'navigate_alumni',
  },
  {
    id: 'honor_fallback_2',
    category: 'رتبه برتر علمی',
    title: 'کسب رتبه نخست کشوری در همایش سالانه نقد آراء قضایی',
    honoreeName: 'پژوهشکده و کارگروه حقوق جزای مجمع',
    positionOrAchievement: 'برگزیده نخست تحلیل دادنامه‌های دیوان عالی کشور',
    description:
      'با اهتمام پژوهشگران و قضات عضو مجمع، مجموعه نقدهای تحلیلی کارگروه حائز امتیاز برتر کشوری شد.',
    dateOrLocation: 'مهر ۱۴۰۴ · تهران و قم',
    imageUrl: 'builtin:academic_award',
    textPosition: 'bottom_right',
    scrimStrength: 'medium',
    ctaLabel: 'ورود به تالار آراء',
    ctaAction: 'navigate_rulings',
  },
];

export const Theme3DesktopDashboard: React.FC<Theme3DesktopDashboardProps> = ({
  onNavigateTab,
  onNavigateDeep,
  onOpenAllServices,
  onBookGeneralCounseling,
  onOpenIdentityCard,
  isAdmin,
  isRealAdmin,
  isAlumni,
  isAlumniPreview,
  onToggleAlumniPreview,
  openStudioSignal,
  palette: incomingPalette,
}) => {
  const {
    currentUser,
    courses,
    rulings,
    products,
    consultants,
    counselingFields,
    researchMentorships,
    cartableRequests,
    counselingRequests,
    welfareRequests,
    consumables,
    welfarePortalConfig,
    myFundMembership,
    installmentPartners,
    recreationPrograms,
    synergyPosts,
    crextioConfig,
    updateCrextioConfig,
    generalShowcase,
    alumniProfileSettings,
    siteActiveSections,
  } = useApp();
  const { getNavAlertCount, markSectionSeen } = useSectionNotifications();
  const { rolePolicies } = useRbacPolicies();

  const [banners, setBanners] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [widgetConfig, setWidgetConfig] = useState<{
    showStatusSummaryWidget: boolean;
    showEventsCalendarWidget: boolean;
  }>({
    showStatusSummaryWidget: true,
    showEventsCalendarWidget: true,
  });
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [studioInitialTab, setStudioInitialTab] = useState<Theme3StudioTab>('layout');
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  useEffect(() => {
    if (openStudioSignal && openStudioSignal.nonce > 0 && isAdmin) {
      if (openStudioSignal.tab) setStudioInitialTab(openStudioSignal.tab);
      setIsStudioOpen(true);
    }
  }, [openStudioSignal, isAdmin]);

  useEffect(() => {
    let active = true;
    const loadWidgets = async () => {
      try {
        const data = await api.getDashboardWidgetsData();
        if (!active || !data) return;
        if (Array.isArray(data.banners)) setBanners(data.banners);
        if (Array.isArray(data.events)) setEvents(data.events);
        if (data.widgetConfig) setWidgetConfig(data.widgetConfig);
      } catch {}
    };
    loadWidgets();

    const handleLocalSync = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail) return;
      if (detail.banners) setBanners(detail.banners);
      if (detail.events) setEvents(detail.events);
      if (detail.widgetConfig) setWidgetConfig(detail.widgetConfig);
    };
    window.addEventListener('dashboard-widgets-sync', handleLocalSync);

    const unsub = api.subscribeToEvents(ev => {
      if (ev.type.startsWith('dashboard.')) {
        loadWidgets();
      }
    });

    return () => {
      active = false;
      window.removeEventListener('dashboard-widgets-sync', handleLocalSync);
      unsub();
    };
  }, []);

  const { userTheme3Palette } = useTheme();
  const t3 = useMemo(
    () => resolveTheme3Config(crextioConfig.theme3Config),
    [crextioConfig.theme3Config]
  );
  const palette = useMemo(
    () =>
      incomingPalette ||
      getTheme3Palette(
        t3.theme3PalettePolicy === 'alumni_choice' && userTheme3Palette
          ? userTheme3Palette
          : t3.theme3Palette
      ),
    [incomingPalette, t3.theme3PalettePolicy, t3.theme3Palette, userTheme3Palette]
  );

  const completionPct = calculateProfileCompletion(currentUser, alumniProfileSettings).percentage;
  const welcomeTitle = formatWelcomeBannerTitle(
    t3.heroTitleOverride?.trim() ? t3.heroTitleOverride : crextioConfig.heroTitle,
    crextioConfig.heroGreetingPrefix,
    currentUser
  );

  const heroPortraitSrc =
    (t3.heroPortraitOverride?.trim() ? t3.heroPortraitOverride : '') ||
    currentUser?.profilePictureUrl ||
    crextioConfig.showcaseImageOverrides?.hero_portrait ||
    resolveShowcaseImageUrl('hero_portrait', crextioConfig.showcaseImageOverrides);

  const heroStats = (crextioConfig.heroStatsConfig || DEFAULT_HERO_STATS)
    .filter(s => s.isVisible !== false)
    .slice(0, 3);

  const quickHeroBtns = (t3.heroQuickButtons || [])
    .filter(b => {
      if (
        isAlumni &&
        (b.targetNav === 'Alumni' ||
          b.targetNav === 'Users' ||
          b.targetNav === 'Admin' ||
          b.targetNav === 'SiteSections' ||
          b.targetNav === 'Setting' ||
          b.targetNav === 'Finance')
      ) {
        return false;
      }
      if (!isSiteSectionEnabled(b.targetNav, siteActiveSections)) {
        return false;
      }
      return b.visible !== false;
    })
    .slice(0, 2);

  const effectiveStaff = !isAlumni;

  const launcherCandidatesMap: Record<
    string,
    {
      id: string;
      sectionId: AppSectionId;
      label: string;
      icon: any;
      accentColor: string;
    }
  > = {
    People: { id: 'People', sectionId: 'cartable', label: 'کارتابل', icon: Inbox, accentColor: 'text-emerald-800' },
    Courses: { id: 'Courses', sectionId: 'courses', label: 'دوره‌ها', icon: GraduationCap, accentColor: 'text-teal-800' },
    CounselingGeneral: {
      id: 'CounselingGeneral',
      sectionId: 'counseling',
      label: 'مشاوره و سلامت',
      icon: HeartHandshake,
      accentColor: 'text-rose-700',
    },
    SpecializedCounseling: {
      id: 'SpecializedCounseling',
      sectionId: 'specialized_counseling',
      label: 'مشاوره قضا',
      icon: Compass,
      accentColor: 'text-amber-700',
    },
    Rulings: { id: 'Rulings', sectionId: 'rulings', label: 'تالار آراء', icon: Scale, accentColor: 'text-amber-800' },
    Research: { id: 'Research', sectionId: 'research', label: 'پژوهش', icon: BookOpen, accentColor: 'text-emerald-700' },
    Welfare: { id: 'Welfare', sectionId: 'welfare', label: 'رفاهیات', icon: Gift, accentColor: 'text-teal-700' },
    Products: { id: 'Products', sectionId: 'products', label: 'انتشارات', icon: BookMarked, accentColor: 'text-indigo-700' },
    Synergy: { id: 'Synergy', sectionId: 'synergy', label: 'هم‌افزایی', icon: Users2, accentColor: 'text-violet-700' },
    Finance: { id: 'Finance', sectionId: 'finance', label: 'امور مالی', icon: Wallet, accentColor: 'text-emerald-800' },
    Alumni: { id: 'Alumni', sectionId: 'alumni', label: 'کاربران و دانش‌آموختگان', icon: Award, accentColor: 'text-teal-800' },
    Users: { id: 'Users', sectionId: 'users', label: 'کاربران', icon: Users, accentColor: 'text-indigo-800' },
    Admin: { id: 'Admin', sectionId: 'admin', label: 'مدیریت', icon: ShieldCheck, accentColor: 'text-stone-800' },
    SiteSections: {
      id: 'SiteSections',
      sectionId: 'site_sections',
      label: 'بخش‌های فعال سایت',
      icon: SlidersHorizontal,
      accentColor: 'text-emerald-700',
    },
  };

  const canManageSiteSections = canManageActiveSiteSections(currentUser, isAlumniPreview);
  const permittedDock = t3.quickDockOrder
    .map(id => {
      const base = launcherCandidatesMap[id];
      if (!base) return null;
      if (t3.hiddenQuickDockItems?.[id]) return null;
      const customLabel = t3.quickDockLabelOverrides?.[id]?.trim();
      return {
        ...base,
        label: customLabel || base.label,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .filter(item => {
      if (
        !effectiveStaff &&
        (item.sectionId === 'alumni' ||
          item.sectionId === 'users' ||
          item.sectionId === 'admin' ||
          item.sectionId === 'site_sections' ||
          item.sectionId === 'finance')
      ) {
        return false;
      }
      if (item.sectionId === 'site_sections' && !canManageSiteSections) {
        return false;
      }
      if (!isSiteSectionEnabled(item.sectionId, siteActiveSections)) {
        return false;
      }
      return canViewSection(currentUser, item.sectionId, rolePolicies);
    });

  const myCartableActive = cartableRequests.filter(
    r =>
      (r.applicantId === currentUser?.id || effectiveStaff) &&
      (r.status === 'pending' || r.status === 'in_progress' || r.status === 'need_info')
  ).length;
  const myCounselingActive = counselingRequests.filter(
    r =>
      (r.applicantId === currentUser?.id || effectiveStaff) &&
      (r.status === 'pending' || r.status === 'scheduled')
  ).length;
  const myWelfareActive = welfareRequests.filter(
    r =>
      (r.applicantId === currentUser?.id || effectiveStaff) &&
      (r.status === 'pending' || r.status === 'approved')
  ).length;
  const totalActiveRequests = myCartableActive + myCounselingActive + myWelfareActive;
  const myEnrolledCourses = courses.filter(c => c.isEnrolled).length;

  const honorsList = useMemo(() => {
    if (!Array.isArray(crextioConfig.honorsItems) || crextioConfig.honorsItems.length === 0) {
      return FALLBACK_HONORS;
    }
    return crextioConfig.honorsItems.filter(h =>
      Boolean(
        h.title?.trim() ||
          h.honoreeName?.trim() ||
          h.positionOrAchievement?.trim() ||
          h.description?.trim()
      )
    );
  }, [crextioConfig.honorsItems]);

  const activeCourses = courses.filter(c => !c.isDeleted).slice(0, 4);
  const activeWorkshopCourses = courses.filter(
    c =>
      !c.isDeleted &&
      c.courseScope === 'counseling_workshop' &&
      (c.status === 'enrolling' || c.status === 'ongoing')
  );
  const activeShowcaseWorkshops = (generalShowcase.workshops || []).filter(w => w.isActive !== false);
  const activeWorkshops = activeShowcaseWorkshops;
  const activeAnnouncements = (generalShowcase.announcements || []).filter(a => a.isActive !== false);
  const combinedWorkshopsCount = activeShowcaseWorkshops.length + activeWorkshopCourses.length;
  const featuredRulings = rulings.filter(r => r.isVisibleToAlumni !== false).slice(0, 4);
  const featuredProducts = products.filter(p => !p.isDeleted).slice(0, 4);
  const generalConsultants = consultants.filter(c => c.counselingType !== 'specialized_career');
  const specializedConsultants = consultants.filter(c => c.counselingType === 'specialized_career');
  const generalFieldsList = counselingFields.filter(
    f => f.counselingType !== 'specialized_career' && f.isActive !== false
  );
  const specializedFieldsList = counselingFields.filter(
    f => f.counselingType === 'specialized_career' && f.isActive !== false
  );
  const activeConsumables = consumables.filter(c => c.stock > 0 && c.isActive !== false);

  const navigateDeep = (tab: string, subTab?: string) => {
    if (onNavigateDeep) {
      onNavigateDeep(tab, subTab);
    } else {
      onNavigateTab?.(tab);
    }
  };

  const handleHonorCta = (item: HonorAppointmentItem) => {
    if (!item.ctaAction || item.ctaAction === 'none') {
      onNavigateTab?.(isAlumni ? 'Courses' : 'Alumni');
      return;
    }
    if (item.ctaAction === 'navigate_alumni') {
      onNavigateTab?.(isAlumni ? 'Courses' : 'Alumni');
    } else if (item.ctaAction === 'navigate_rulings') {
      onNavigateTab?.('Rulings');
    } else if (item.ctaAction === 'navigate_research') {
      onNavigateTab?.('Research');
    } else if (item.ctaAction === 'external_link' && item.ctaUrl) {
      window.open(item.ctaUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const honorDeckSlides = useMemo<Theme3VisualSlide[]>(() => {
    if (!t3.showHonorsShowcase) {
      return [];
    }
    return honorsList.slice(0, 5).map((honor, hIdx) => ({
      id: `honor_${honor.id}`,
      kicker: `${honor.category}${honor.dateOrLocation ? ` · ${honor.dateOrLocation}` : ''}`,
      title: honor.title,
      subtitle: honor.honoreeName || honor.positionOrAchievement || '',
      metaText: honor.positionOrAchievement || 'انتصابات و افتخارات نخبگان',
      ctaLabel: honor.ctaLabel || 'مشاهده جزئیات',
      imageUrl: resolveHonorImageUrl(honor.imageUrl, hIdx),
      accentGradient: 'from-[#071E17] via-[#0F3528] to-[#174636]',
      icon: Award,
      onPress: () => handleHonorCta(honor),
    }));
  }, [t3.showHonorsShowcase, honorsList]);

  const serviceDeckSlides = useMemo<Theme3VisualSlide[]>(() => {
    const orderedSlides: Theme3VisualSlide[] = [];
    if (!t3.separateHonorsShowcase && honorDeckSlides.length > 0) {
      orderedSlides.push(...honorDeckSlides);
    }

    const applySlideOverride = (
      base: Theme3VisualSlide,
      ov?: { kicker?: string; title?: string; subtitle?: string; metaText?: string; ctaLabel?: string; imageUrl?: string }
    ): Theme3VisualSlide => {
      if (!ov) return base;
      return {
        ...base,
        kicker: ov.kicker?.trim() ? ov.kicker : base.kicker,
        title: ov.title?.trim() ? ov.title : base.title,
        subtitle: ov.subtitle?.trim() ? ov.subtitle : base.subtitle,
        metaText: ov.metaText?.trim() ? ov.metaText : base.metaText,
        ctaLabel: ov.ctaLabel?.trim() ? ov.ctaLabel : base.ctaLabel,
        imageUrl: ov.imageUrl?.trim() ? ov.imageUrl : base.imageUrl,
      };
    };

    if (t3.showcaseMode === 'detailed') {
      const welfareMods = welfarePortalConfig?.modulesConfig;
      const isWelfareSlideEnabled = (
        modKey:
          | 'emergency_loan'
          | 'qarzolhasaneh_fund'
          | 'accommodation'
          | 'consumables'
          | 'installment_sales'
          | 'recreation_tourism',
        detailedId: MobileDetailedShowcaseId
      ): boolean => {
        const modCfg = welfareMods?.[modKey];
        if (modCfg && modCfg.enabled === false) return false;
        return t3.detailedShowcaseEnabled?.[detailedId] !== false;
      };

      const detailedMap: Record<MobileDetailedShowcaseId, Theme3VisualSlide | null> = {
        counseling_workshops:
          t3.detailedShowcaseEnabled?.counseling_workshops !== false &&
          isSiteSectionEnabled('counseling', siteActiveSections)
            ? {
                id: 'detailed_counseling_workshops',
                kicker: `کارگاه‌های روانشناختی · ${toPersianNumbers(combinedWorkshopsCount)} کارگاه فعال`,
                title: 'کارگاه‌های تخصصی سلامت روان و خانواده',
                subtitle:
                  activeWorkshops[0]?.title ||
                  activeWorkshopCourses[0]?.title ||
                  'ثبت‌نام فوری کارگاه‌های آنلاین و حضوری مرکز',
                metaText: 'خدمات روانشناختی و مشاوره',
                ctaLabel: 'مشاهده کارگاه‌ها',
                imageUrl:
                  activeWorkshops[0]?.bannerUrl ||
                  activeWorkshopCourses[0]?.coverImage ||
                  resolveShowcaseImageUrl('counseling_general_showcase', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#161B2F] via-[#1B2B45] to-[#08221A]',
                icon: GraduationCap,
                onPress: () => navigateDeep('CounselingGeneral', 'workshops'),
              }
            : null,
        counseling_announcements:
          t3.detailedShowcaseEnabled?.counseling_announcements !== false &&
          isSiteSectionEnabled('counseling', siteActiveSections)
            ? {
                id: 'detailed_counseling_announcements',
                kicker: `اطلاعیه‌های روانشناختی · ${toPersianNumbers(activeAnnouncements.length)} فراخوان`,
                title: activeAnnouncements[0]?.title || 'اطلاعیه‌ها و برنامه‌های کلینیک مشاوره',
                subtitle:
                  activeAnnouncements[0]?.subtitle ||
                  'برنامه نشست‌های روانشناختی، غربالگری و فراخوان‌های جدید',
                metaText: 'اطلاع‌رسانی کلینیک مشاوره',
                ctaLabel: 'مشاهده اطلاعیه‌ها',
                imageUrl:
                  activeAnnouncements[0]?.bannerUrl ||
                  resolveShowcaseImageUrl('counseling_general_showcase', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#281C14] via-[#3A271B] to-[#0D251D]',
                icon: Bell,
                onPress: () => navigateDeep('CounselingGeneral', 'announcements'),
              }
            : null,
        counseling_booking:
          t3.detailedShowcaseEnabled?.counseling_booking !== false &&
          isSiteSectionEnabled('counseling', siteActiveSections)
            ? {
                id: 'detailed_counseling_booking',
                kicker: 'کلینیک سلامت روان و خانواده',
                title: crextioConfig.counselingGeneralShowcaseTitle || 'رزرو وقت خدمات روانشناختی و مشاوره',
                subtitle: 'مشاوره فردی، زوج‌درمانی، پیش از ازدواج و سنجش‌های روان‌شناختی',
                metaText: `${toPersianNumbers(generalConsultants.length)} روان‌شناس و مشاور فعال`,
                ctaLabel: 'رزرو نوبت',
                imageUrl: resolveShowcaseImageUrl(
                  'counseling_general_showcase',
                  crextioConfig.showcaseImageOverrides
                ),
                accentGradient: 'from-[#1D1528] via-[#2B1F3A] to-[#0E2921]',
                icon: HeartHandshake,
                onPress: () =>
                  onBookGeneralCounseling
                    ? onBookGeneralCounseling()
                    : navigateDeep('CounselingGeneral', 'booking'),
              }
            : null,
        counseling_career:
          t3.detailedShowcaseEnabled?.counseling_career !== false &&
          isSiteSectionEnabled('specialized_counseling', siteActiveSections)
            ? {
                id: 'detailed_counseling_career',
                kicker: 'هدایت شغلی و ارتقای قضایی',
                title: crextioConfig.counselingPromoTitle || 'مشاوره شغلی قضا',
                subtitle: 'گفت‌وگوی محرمانه با قضات پیشکسوت دیوان عالی و ارتقای پایه',
                metaText: `${toPersianNumbers(specializedConsultants.length)} استاد و قاضی پیشکسوت`,
                ctaLabel: 'دریافت مشاوره',
                imageUrl: resolveShowcaseImageUrl('counseling_promo', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#182230] via-[#243247] to-[#0B241B]',
                icon: Compass,
                onPress: () => navigateDeep('SpecializedCounseling'),
              }
            : null,
        courses_active:
          t3.detailedShowcaseEnabled?.courses_active !== false &&
          isSiteSectionEnabled('courses', siteActiveSections)
            ? {
                id: 'detailed_courses_active',
                kicker: `آموزش عالی · ${toPersianNumbers(courses.length)} دوره`,
                title: crextioConfig.courseShowcaseTitle || 'دوره‌ها و کارگاه‌های تخصصی مرکز فقه و حقوق اسلامی',
                subtitle: activeCourses[0]?.title || 'دوره‌های مهارتی و آرشیو صوتی جلسات',
                metaText: `${toPersianNumbers(myEnrolledCourses)} دوره ثبت‌نامی شما`,
                ctaLabel: 'گالری دوره‌ها',
                imageUrl: resolveShowcaseImageUrl('course_showcase', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#082224] via-[#0E3A3D] to-[#071E17]',
                icon: GraduationCap,
                onPress: () => navigateDeep('Courses'),
              }
            : null,
        rulings_featured:
          t3.detailedShowcaseEnabled?.rulings_featured !== false &&
          isSiteSectionEnabled('rulings', siteActiveSections)
            ? {
                id: 'detailed_rulings_featured',
                kicker: `مباحثات قضایی · ${toPersianNumbers(rulings.length)} دادنامه`,
                title: crextioConfig.rulingsShowcaseTitle || 'تالار نقد و مباحثه آراء قضایی',
                subtitle: featuredRulings[0]?.title || 'بررسی استدلال‌های حقوقی و تبادل نظر قضات',
                metaText: 'نقد تحلیلی دیوان عالی',
                ctaLabel: 'ورود به تالار',
                imageUrl: resolveShowcaseImageUrl('rulings_showcase', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#1F180D] via-[#342611] to-[#142921]',
                icon: Scale,
                onPress: () => navigateDeep('Rulings'),
              }
            : null,
        research_guidance:
          t3.detailedShowcaseEnabled?.research_guidance !== false &&
          isSiteSectionEnabled('research', siteActiveSections)
            ? {
                id: 'detailed_research_guidance',
                kicker: `معاونت پژوهش · ${toPersianNumbers(researchMentorships.length)} پرونده`,
                title: crextioConfig.researchPromoTitle || 'راهبری پژوهش‌ها، رساله‌ها و مقالات',
                subtitle: 'اساتید معین طراز اول، گرنت پژوهشی و تسهیل اسکان مطالعاتی',
                metaText: 'حمایت تخصصی تا دفاع',
                ctaLabel: 'میز پژوهش',
                imageUrl: resolveShowcaseImageUrl('research_promo', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#0A1F2C] via-[#123344] to-[#071E17]',
                icon: BookOpen,
                onPress: () => navigateDeep('Research'),
              }
            : null,
        welfare_emergency:
          isSiteSectionEnabled('welfare', siteActiveSections) &&
          isWelfareSlideEnabled('emergency_loan', 'welfare_emergency')
          ? {
              id: 'detailed_welfare_emergency',
              kicker: 'رفاهیات · تسهیلات اضطراری',
              title: 'درخواست تسهیلات اضطراری',
              subtitle: 'ثبت سریع درخواست وام اضطراری با ثبت مبلغ و علت درخواست',
              metaText: 'بررسی توسط مدیریت رفاهی',
              ctaLabel: 'ثبت درخواست',
              imageUrl: resolveShowcaseImageUrl('welfare_showcase', crextioConfig.showcaseImageOverrides),
              accentGradient: 'from-[#0C2621] via-[#133C33] to-[#071E17]',
              icon: Gift,
              onPress: () => navigateDeep('Welfare', 'emergency_loan'),
            }
          : null,
        welfare_fund:
          isSiteSectionEnabled('welfare', siteActiveSections) &&
          isWelfareSlideEnabled('qarzolhasaneh_fund', 'welfare_fund')
          ? {
              id: 'detailed_welfare_fund',
              kicker: 'رفاهیات · صندوق حامی',
              title: 'صندوق قرض‌الحسنه مجتمع فقه و حقوق اسلامی',
              subtitle: 'عضویت در صندوق، واریز حق عضویت ماهانه و مشاهده سوابق پرداخت',
              metaText: 'صندوق قرض‌الحسنه اعضا',
              ctaLabel: 'ورود به صندوق',
              imageUrl: resolveShowcaseImageUrl('welfare_showcase', crextioConfig.showcaseImageOverrides),
              accentGradient: 'from-[#0B231C] via-[#12382D] to-[#071E17]',
              icon: Wallet,
              onPress: () => navigateDeep('Welfare', 'qarzolhasaneh_fund'),
            }
          : null,
        welfare_accommodation:
          isSiteSectionEnabled('welfare', siteActiveSections) &&
          isWelfareSlideEnabled('accommodation', 'welfare_accommodation')
          ? {
              id: 'detailed_welfare_accommodation',
              kicker: 'رفاهیات · زائرسرا و اسکان',
              title: 'اسکان در قم و سایر شهرها',
              subtitle: 'انتخاب شهر، تعداد شب و رزرو آنلاین با تقویم شمسی',
              metaText: 'هماهنگی مستقیم با تماس ادمین',
              ctaLabel: 'رزرو اسکان',
              imageUrl: resolveShowcaseImageUrl('welfare_showcase', crextioConfig.showcaseImageOverrides),
              accentGradient: 'from-[#10262A] via-[#16383E] to-[#071E17]',
              icon: Calendar,
              onPress: () => navigateDeep('Welfare', 'accommodation'),
            }
          : null,
        welfare_consumables:
          isSiteSectionEnabled('welfare', siteActiveSections) &&
          isWelfareSlideEnabled('consumables', 'welfare_consumables')
          ? {
              id: 'detailed_welfare_consumables',
              kicker: `رفاهیات · ${toPersianNumbers(activeConsumables.length)} قلم فعال`,
              title: 'تهیه اقلام مصرفی و فروشگاه تعاونی',
              subtitle: 'سفارش اقلام مصرفی با نرخ تعاونی و انتخاب روش ارسال',
              metaText: 'حضوری، پستی و پیک',
              ctaLabel: 'مشاهده کالاها',
              imageUrl: resolveShowcaseImageUrl('welfare_showcase', crextioConfig.showcaseImageOverrides),
              accentGradient: 'from-[#1B2418] via-[#263621] to-[#071E17]',
              icon: Gift,
              onPress: () => navigateDeep('Welfare', 'consumables'),
            }
          : null,
        welfare_installments:
          isSiteSectionEnabled('welfare', siteActiveSections) &&
          isWelfareSlideEnabled('installment_sales', 'welfare_installments')
          ? {
              id: 'detailed_welfare_installments',
              kicker: 'رفاهیات · خرید اقساطی',
              title: 'فروش اقساطی (سرای ایرانی، آمال و ...)',
              subtitle: 'مشاهده سقف اعتبار، شرایط اقساط و ثبت درخواست اعتبار خرید',
              metaText: 'فروشگاه‌های طرف قرارداد',
              ctaLabel: 'مشاهده شرایط',
              imageUrl: resolveShowcaseImageUrl('welfare_showcase', crextioConfig.showcaseImageOverrides),
              accentGradient: 'from-[#221A12] via-[#36281A] to-[#0E241C]',
              icon: Gift,
              onPress: () => navigateDeep('Welfare', 'installment_sales'),
            }
          : null,
        welfare_recreation:
          isSiteSectionEnabled('welfare', siteActiveSections) &&
          isWelfareSlideEnabled('recreation_tourism', 'welfare_recreation')
          ? (() => {
              const activePrograms = (recreationPrograms || []).filter(p => p.isActive !== false);
              const firstProgram = activePrograms[0];
              const rawCover = firstProgram?.coverImage;
              const safeCover =
                rawCover && rawCover.trim() && !rawCover.includes('unsplash.com')
                  ? rawCover
                  : '/assets/recreation/default.jpg';
              return {
                id: 'detailed_welfare_recreation',
                kicker: `رفاهیات · ${toPersianNumbers(activePrograms.length)} برنامه فعال`,
                title: 'تفریحی و گردشگری (تورها و اردوها)',
                subtitle:
                  firstProgram?.title ||
                  'مشاهده اطلاعیه‌ها، ظرفیت، هزینه، شیوه ثبت‌نام و ثبت‌نام تورها',
                metaText: 'تور، اردو و سفرهای خانوادگی',
                ctaLabel: 'مشاهده برنامه‌ها',
                imageUrl: safeCover,
                accentGradient: 'from-[#092822] via-[#103D33] to-[#071E17]',
                icon: Compass,
                onPress: () => navigateDeep('Welfare', 'recreation_tourism'),
              };
            })()
          : null,
        products_featured:
          t3.detailedShowcaseEnabled?.products_featured !== false &&
          isSiteSectionEnabled('products', siteActiveSections)
            ? {
                id: 'detailed_products_featured',
                kicker: `نشر و رسانه علمی · ${toPersianNumbers(products.length)} اثر`,
                title: crextioConfig.booksShowcaseTitle || 'کتاب‌ها، نشست‌ها و درس‌گفتارهای چندرسانه‌ای',
                subtitle: featuredProducts[0]?.title || 'موسوعه‌های فقهی، آثار مرجع و فایل‌های صوتی جلسات',
                metaText: 'دسترسی آنی به فایل و سفارش فیزیکی',
                ctaLabel: 'نمایشگاه آثار',
                imageUrl: resolveShowcaseImageUrl('books_showcase', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#161B30] via-[#212947] to-[#0A221A]',
                icon: BookMarked,
                onPress: () => navigateDeep('Products'),
              }
            : null,
        cartable_requests:
          t3.detailedShowcaseEnabled?.cartable_requests !== false &&
          isSiteSectionEnabled('cartable', siteActiveSections)
            ? {
                id: 'detailed_cartable_requests',
                kicker: `دبیرخانه و پیگیری · ${toPersianNumbers(myCartableActive)} پرونده در جریان`,
                title: 'کارتابل درخواست‌ها و مکاتبات اداری',
                subtitle:
                  cartableRequests[0]?.title ||
                  'ثبت درخواست رسمی، ارسال به کمیسیون‌های تخصصی و دریافت کد رهگیری',
                metaText: `${toPersianNumbers(cartableRequests.length)} مکاتبه ثبت‌شده`,
                ctaLabel: 'ورود به کارتابل',
                imageUrl: resolveShowcaseImageUrl('cartable_showcase', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#071E17] via-[#0F3528] to-[#174636]',
                icon: Inbox,
                onPress: () => navigateDeep('People'),
              }
            : null,
        synergy_wall:
          t3.detailedShowcaseEnabled?.synergy_wall !== false &&
          isSiteSectionEnabled('synergy', siteActiveSections)
            ? {
                id: 'detailed_synergy_wall',
                kicker: `شبکه نخبگان · ${toPersianNumbers(synergyPosts.length)} ایده و گفتگو`,
                title: 'تالار و دیوار هم‌افزایی و همکاری علمی',
                subtitle:
                  synergyPosts[0]?.title ||
                  'همفکری قضایی، مشارکت در طرح‌های پژوهشی و تبادل تجربیات اجرایی',
                metaText: 'پیشنهاد و هم‌فکری آزاد اعضا',
                ctaLabel: 'ورود به هم‌افزایی',
                imageUrl: resolveShowcaseImageUrl('synergy_showcase', crextioConfig.showcaseImageOverrides),
                accentGradient: 'from-[#181B38] via-[#242B52] to-[#0D251E]',
                icon: Users2,
                onPress: () => navigateDeep('Synergy'),
              }
            : null,
      };

      t3.detailedShowcaseOrder.forEach(dId => {
        const baseSlide = detailedMap[dId];
        if (!baseSlide) return;
        orderedSlides.push(applySlideOverride(baseSlide, t3.detailedShowcaseOverrides?.[dId]));
      });
    } else {
      const mapById: Record<MobileServiceShowcaseId, Theme3VisualSlide | null> = {
        counseling: {
          id: 'counseling_deck',
          kicker: `خدمات روانشناختی و مشاوره · ${toPersianNumbers(combinedWorkshopsCount)} کارگاه`,
          title: crextioConfig.counselingGeneralShowcaseTitle || 'خدمات روانشناختی و مشاوره',
          subtitle:
            activeWorkshops[0]?.title ||
            'مشاوره فردی، تحکیم خانواده، ازدواج، کودک و سنجش‌های روان‌شناختی',
          metaText: `${toPersianNumbers(generalConsultants.length)} روان‌شناس و مشاور فعال`,
          ctaLabel: 'رزرو نوبت',
          imageUrl: resolveShowcaseImageUrl(
            'counseling_general_showcase',
            crextioConfig.showcaseImageOverrides
          ),
          accentGradient: 'from-[#1D1528] via-[#2B1F3A] to-[#0E2921]',
          icon: HeartHandshake,
          onPress: () =>
            onBookGeneralCounseling
              ? onBookGeneralCounseling()
              : navigateDeep('CounselingGeneral', 'booking'),
        },
        counseling_specialized: {
          id: 'specialized_counseling_deck',
          kicker: 'هدایت شغلی و ارتقای قضایی',
          title: crextioConfig.counselingPromoTitle || 'مشاوره شغلی قضا',
          subtitle: 'گفت‌وگوی محرمانه با قضات پیشکسوت دیوان عالی، ارتقای پایه و اختبار',
          metaText: `${toPersianNumbers(specializedConsultants.length)} استاد و قاضی پیشکسوت`,
          ctaLabel: 'دریافت مشاوره',
          imageUrl: resolveShowcaseImageUrl(
            'counseling_promo',
            crextioConfig.showcaseImageOverrides
          ),
          accentGradient: 'from-[#182230] via-[#243247] to-[#0B241B]',
          icon: Compass,
          onPress: () => navigateDeep('SpecializedCounseling'),
        },
        courses: {
          id: 'courses_deck',
          kicker: `آموزش عالی و کارگاه‌ها · ${toPersianNumbers(courses.length)} دوره`,
          title: crextioConfig.courseShowcaseTitle || 'دوره‌ها و نشست‌های تخصصی مرکز فقه و حقوق اسلامی',
          subtitle: activeCourses[0]?.title || 'کارگاه‌های مهارت‌افزایی و آرشیو صوتی جلسات',
          metaText: `${toPersianNumbers(myEnrolledCourses)} دوره ثبت‌نامی شما`,
          ctaLabel: 'گالری دوره‌ها',
          imageUrl: resolveShowcaseImageUrl('course_showcase', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#082224] via-[#0E3A3D] to-[#071E17]',
          icon: GraduationCap,
          onPress: () => navigateDeep('Courses'),
        },
        rulings: {
          id: 'rulings_deck',
          kicker: `مباحثات قضایی · ${toPersianNumbers(rulings.length)} دادنامه`,
          title: crextioConfig.rulingsShowcaseTitle || 'تالار نقد و مباحثه آراء قضایی',
          subtitle:
            featuredRulings[0]?.title ||
            'بررسی استدلال‌های حقوقی و تبادل نظر قضات و نخبگان بر روی آراء منتخب',
          metaText: 'نقد تحلیلی دیوان عالی و تجدیدنظر',
          ctaLabel: 'ورود به تالار',
          imageUrl: resolveShowcaseImageUrl('rulings_showcase', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#1F180D] via-[#342611] to-[#142921]',
          icon: Scale,
          onPress: () => navigateDeep('Rulings'),
        },
        research: {
          id: 'research_deck',
          kicker: `معاونت پژوهش · ${toPersianNumbers(researchMentorships.length)} پرونده`,
          title: crextioConfig.researchPromoTitle || 'راهبری پژوهش‌ها، رساله‌ها و مقالات',
          subtitle: 'اساتید معین طراز اول، گرنت پژوهشی و تسهیل اسکان مطالعاتی در قم',
          metaText: 'حمایت تخصصی تا مرحله دفاع',
          ctaLabel: 'میز پژوهش',
          imageUrl: resolveShowcaseImageUrl('research_promo', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#0A1F2C] via-[#123344] to-[#071E17]',
          icon: BookOpen,
          onPress: () => navigateDeep('Research'),
        },
        welfare: {
          id: 'welfare_deck',
          kicker: 'صندوق حامی و تعاونی مصرف',
          title: crextioConfig.welfareShowcaseTitle || 'تسهیلات قرض‌الحسنه، اقامتگاه‌ها و رفاهیات',
          subtitle: 'تسهیلات اضطراری، صندوق قرض‌الحسنه، اسکان، اقلام مصرفی و فروش اقساطی',
          metaText: 'تسهیلات ویژه دانش‌آموختگان',
          ctaLabel: 'میز رفاهیات',
          imageUrl: resolveShowcaseImageUrl('welfare_showcase', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#0C2621] via-[#133C33] to-[#071E17]',
          icon: Gift,
          onPress: () => navigateDeep('Welfare'),
        },
        products: {
          id: 'products_deck',
          kicker: `نشر و رسانه علمی · ${toPersianNumbers(products.length)} اثر`,
          title: crextioConfig.booksShowcaseTitle || 'کتاب‌ها، نشست‌ها و درس‌گفتارهای چندرسانه‌ای',
          subtitle: featuredProducts[0]?.title || 'موسوعه‌های فقهی، آثار مرجع و فایل‌های صوتی جلسات',
          metaText: 'دسترسی آنی به فایل و سفارش فیزیکی',
          ctaLabel: 'نمایشگاه آثار',
          imageUrl: resolveShowcaseImageUrl('books_showcase', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#161B30] via-[#212947] to-[#0A221A]',
          icon: BookMarked,
          onPress: () => navigateDeep('Products'),
        },
        cartable: {
          id: 'cartable_deck',
          kicker: `مکاتبات و پیگیری اداری · ${toPersianNumbers(myCartableActive)} پرونده فعال`,
          title: 'کارتابل درخواست‌ها و مکاتبات رسمی',
          subtitle:
            cartableRequests[0]?.title ||
            'ارسال مستقیم درخواست به دبیرخانه و کمیسیون‌ها و رهگیری آنی وضعیت',
          metaText: `${toPersianNumbers(cartableRequests.length)} مکاتبه ثبت‌شده`,
          ctaLabel: 'ورود به کارتابل',
          imageUrl: resolveShowcaseImageUrl('cartable_showcase', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#071E17] via-[#0F3528] to-[#174636]',
          icon: Inbox,
          onPress: () => navigateDeep('People'),
        },
        synergy: {
          id: 'synergy_deck',
          kicker: `شبکه همفکری نخبگان · ${toPersianNumbers(synergyPosts.length)} ایده`,
          title: 'تالار و دیوار هم‌افزایی و همکاری علمی',
          subtitle:
            synergyPosts[0]?.title ||
            'طرح ایده‌های علمی، پیشنهاد نشست‌ها و همکاری میان دانش‌آموختگان',
          metaText: 'گفت‌وگو و هم‌افزایی اعضا',
          ctaLabel: 'مشاهده تالار',
          imageUrl: resolveShowcaseImageUrl('synergy_showcase', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#181B38] via-[#242B52] to-[#0D251E]',
          icon: Users2,
          onPress: () => navigateDeep('Synergy'),
        },
      };

      const simpleSectionMap: Record<MobileServiceShowcaseId, AppSectionId> = {
        counseling: 'counseling',
        counseling_specialized: 'specialized_counseling',
        courses: 'courses',
        rulings: 'rulings',
        research: 'research',
        welfare: 'welfare',
        products: 'products',
        cartable: 'cartable',
        synergy: 'synergy',
      };

      t3.showcaseOrder.forEach(scId => {
        if (t3.hiddenShowcases[scId]) return;
        if (!isSiteSectionEnabled(simpleSectionMap[scId], siteActiveSections)) return;
        const slide = mapById[scId];
        if (slide) {
          orderedSlides.push(applySlideOverride(slide, t3.showcaseOverrides?.[scId]));
        }
      });
    }

    (t3.customShowcaseCards || [])
      .filter(c => c.enabled && isSiteSectionEnabled(c.targetView, siteActiveSections))
      .forEach(customCard => {
        orderedSlides.push({
          id: `custom_${customCard.id}`,
          kicker: customCard.kicker || 'ویترین ویژه',
          title: customCard.title,
          subtitle: customCard.subtitle,
          metaText: customCard.metaText || 'دسترسی مستقیم',
          ctaLabel: customCard.ctaLabel || 'مشاهده جزئیات',
          imageUrl:
            customCard.imageUrl ||
            resolveShowcaseImageUrl('counseling_general_showcase', crextioConfig.showcaseImageOverrides),
          accentGradient: 'from-[#0B231D] via-[#133B30] to-[#071E17]',
          icon: Sparkles,
          onPress: () => navigateDeep(customCard.targetView, customCard.subTab),
        });
      });

    return orderedSlides;
  }, [
    t3,
    welfarePortalConfig,
    honorDeckSlides,
    crextioConfig,
    siteActiveSections,
    activeWorkshops,
    activeWorkshopCourses,
    activeAnnouncements,
    combinedWorkshopsCount,
    generalConsultants.length,
    specializedConsultants.length,
    courses.length,
    activeCourses,
    myEnrolledCourses,
    rulings.length,
    featuredRulings,
    researchMentorships.length,
    activeConsumables.length,
    recreationPrograms,
    products.length,
    featuredProducts,
    cartableRequests,
    myCartableActive,
    synergyPosts,
  ]);

  const feedTabs = useMemo<Theme3FeedTabItem[]>(() => {
    const metaMap: Record<
      MobileServiceListTabId,
      { label: string; icon: any; sectionId: AppSectionId }
    > = {
      courses: {
        label: 'دوره‌ها و کارگاه‌ها',
        icon: GraduationCap,
        sectionId: 'courses',
      },
      counseling: {
        label: 'خدمات روانشناختی و مشاوره',
        icon: HeartHandshake,
        sectionId: 'counseling',
      },
      specialized_counseling: {
        label: 'مشاوره شغلی قضا',
        icon: Compass,
        sectionId: 'specialized_counseling',
      },
      rulings: {
        label: 'تالار نقد آراء',
        icon: Scale,
        sectionId: 'rulings',
      },
      research: {
        label: 'خدمات پژوهشی',
        icon: BookOpen,
        sectionId: 'research',
      },
      welfare: {
        label: 'رفاهیات و تسهیلات',
        icon: Gift,
        sectionId: 'welfare',
      },
      products: {
        label: 'کتاب و رسانه',
        icon: BookMarked,
        sectionId: 'products',
      },
      cartable: {
        label: 'کارتابل درخواست‌ها',
        icon: Inbox,
        sectionId: 'cartable',
      },
      synergy: {
        label: 'دیوار هم‌افزایی',
        icon: Users2,
        sectionId: 'synergy',
      },
    };

    const list: Theme3FeedTabItem[] = [];
    t3.servicesListOrder.forEach(tabId => {
      if (t3.hiddenServicesListItems[tabId]) return;
      const meta = metaMap[tabId];
      if (!meta) return;
      if (!isSiteSectionEnabled(meta.sectionId, siteActiveSections)) return;
      if (!canViewSection(currentUser, meta.sectionId, rolePolicies)) return;
      const customLabel = t3.servicesListLabelOverrides?.[tabId]?.trim();
      list.push({ id: tabId, label: customLabel || meta.label, icon: meta.icon });
    });
    return list;
  }, [
    t3.servicesListOrder,
    t3.hiddenServicesListItems,
    t3.servicesListLabelOverrides,
    currentUser,
    rolePolicies,
    siteActiveSections,
  ]);

  const [activeFeedTab, setActiveFeedTab] = useState<MobileServiceListTabId>('courses');
  const resolvedFeedTab: MobileServiceListTabId = feedTabs.some(t => t.id === activeFeedTab)
    ? activeFeedTab
    : feedTabs[0]?.id || 'courses';

  const renderQuickDock = () => {
    if (!t3.showQuickDock || permittedDock.length === 0) return null;

    const tileToneMap: Record<string, string> = {
      People: 'from-emerald-50 to-white border-emerald-200/80',
      Courses: 'from-teal-50 to-white border-teal-200/80',
      CounselingGeneral: 'from-rose-50 to-white border-rose-200/80',
      SpecializedCounseling: 'from-amber-50 to-white border-amber-200/80',
      Rulings: 'from-[#FBF4DC] to-white border-amber-200/85',
      Research: 'from-emerald-50 to-white border-teal-200/80',
      Welfare: 'from-pink-50 to-white border-pink-200/80',
      Products: 'from-indigo-50 to-white border-indigo-200/80',
      Synergy: 'from-sky-50 to-white border-sky-200/80',
    };

    return (
      <section aria-label={t3.quickDockTitle || 'درگاه‌های دسترسی سریع'} className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#071E17] to-[#113D30] text-[#F3D078] flex items-center justify-center border border-[#F3D078]/35">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <h2 className="text-[15px] font-black text-stone-900">
              {t3.quickDockTitle || 'درگاه‌های دسترسی سریع'}
            </h2>
          </div>
          {t3.showQuickDockMoreButton && onOpenAllServices && (
            <button
              type="button"
              onClick={onOpenAllServices}
              className="flex items-center gap-1 text-xs font-black text-emerald-800 hover:text-emerald-950 min-h-[36px] px-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>همه بخش‌ها</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-10 gap-3 bg-white/75 backdrop-blur-sm rounded-[26px] p-4 border border-[#DFD8C4]/85 shadow-[0_12px_30px_-22px_rgba(7,30,23,0.18)]">
          {permittedDock.slice(0, t3.showQuickDockMoreButton ? 9 : 10).map((item, dIdx) => {
            const Icon = item.icon;
            const dockAlertCount = getNavAlertCount(item.id);
            const hasCountBadge = item.id === 'People' && totalActiveRequests > 0;
            const toneCls = tileToneMap[item.id] || 'from-stone-50 to-white border-stone-200/85';
            return (
              <motion.button
                key={item.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(dIdx * 0.025, 0.2), duration: 0.22 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  markSectionSeen(item.id);
                  onNavigateTab?.(item.id);
                }}
                className="flex flex-col items-center gap-2 cursor-pointer group focus:outline-none p-1.5 rounded-2xl hover:bg-[#FAF8F2] transition-colors"
              >
                <div
                  className={`relative w-14 h-14 rounded-[20px] bg-gradient-to-br ${toneCls} border shadow-[0_10px_20px_-14px_rgba(7,30,23,0.22)] flex items-center justify-center transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon className={`w-6 h-6 stroke-[2.1] ${item.accentColor}`} />
                  {dockAlertCount > 0 ? (
                    <SectionAlertBadge count={dockAlertCount} variant="icon-corner" />
                  ) : hasCountBadge ? (
                    <span className="absolute -top-1 -left-1 min-w-[20px] h-5 px-1 rounded-full bg-gradient-to-br from-[#071E17] to-[#113D30] text-[#F3D078] border border-[#F3D078]/40 text-[10px] font-black flex items-center justify-center tabular-nums shadow-xs">
                      {toPersianNumbers(totalActiveRequests)}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] font-bold text-stone-800 text-center leading-tight line-clamp-1 w-full">
                  {item.label}
                </span>
              </motion.button>
            );
          })}

          {t3.showQuickDockMoreButton && onOpenAllServices && (
            <motion.button
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.94 }}
              onClick={onOpenAllServices}
              className="flex flex-col items-center gap-2 cursor-pointer group focus:outline-none p-1.5 rounded-2xl hover:bg-[#FAF8F2] transition-colors"
            >
              <div className="relative overflow-hidden w-14 h-14 rounded-[20px] bg-gradient-to-br from-[#071E17] to-[#113D30] border border-[#F3D078]/40 text-[#F3D078] shadow-md flex items-center justify-center group-hover:scale-105 transition-transform">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-[#F3D078]/20 to-transparent luxury-sheen"
                />
                <LayoutGrid className="relative z-10 w-6 h-6 stroke-[2]" />
              </div>
              <span className="text-[11px] font-extrabold text-emerald-950 text-center leading-tight whitespace-nowrap">
                بیشتر
              </span>
            </motion.button>
          )}
        </div>
      </section>
    );
  };

  // Build ordered blocks respecting theme3SectionOrder while pairing hero + status_ledger cleanly in top 12-col grid
  const orderedSections = t3.theme3SectionOrder;
  const heroAndLedgerRendered = useMemo(() => (
    <Theme3HeroAndLedger
      showHero={t3.showHeroBanner}
      showStatusLedger={t3.showStatusLedger}
      showLedgerBanner={t3.showLedgerBanner}
      showLedgerCounters={t3.showLedgerCounters}
      showLedgerCalendar={t3.showLedgerCalendar}
      showHeroPortrait={t3.showHeroPortrait}
      showWelcomeQuickButtons={t3.showWelcomeQuickButtons}
      showHeroStats={t3.showHeroStats}
      heroBoxScale={t3.heroBoxScale}
      ledgerBoxScale={t3.ledgerBoxScale}
      palette={palette}
      heroPortraitSrc={heroPortraitSrc || ''}
      welcomeTitle={welcomeTitle}
      heroSchemeLabel={
        t3.heroSchemeLabelOverride?.trim()
          ? t3.heroSchemeLabelOverride
          : crextioConfig.heroSchemeLabel
      }
      currentUser={currentUser}
      isAlumni={isAlumni}
      completionPct={completionPct}
      quickHeroBtns={quickHeroBtns}
      heroStats={heroStats}
      onOpenIdentityCard={onOpenIdentityCard}
      onNavigateTab={onNavigateTab}
      onOpenAllServices={onOpenAllServices}
      banners={banners}
      events={events}
      widgetConfig={widgetConfig}
      totalActiveRequests={totalActiveRequests}
      myEnrolledCourses={myEnrolledCourses}
      isRealAdmin={isRealAdmin}
      isAlumniPreview={isAlumniPreview}
      onOpenStudio={tab => {
        setStudioInitialTab(tab);
        setIsStudioOpen(true);
      }}
      onOpenHonorsEditor={() => {
        setStudioInitialTab('honors');
        setIsStudioOpen(true);
      }}
      onToggleAlumniPreview={onToggleAlumniPreview}
    />
  ), [
    t3,
    palette,
    crextioConfig.heroSchemeLabel,
    heroPortraitSrc,
    welcomeTitle,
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
    onToggleAlumniPreview,
  ]);

  let hasEmittedTopPair = false;

  return (
    <div className="space-y-6 pb-4" dir="rtl">
      {orderedSections.map(secId => {
        if (secId === 'hero' || secId === 'status_ledger') {
          if (hasEmittedTopPair) return null;
          hasEmittedTopPair = true;
          return <React.Fragment key="theme3_hero_ledger_pair">{heroAndLedgerRendered}</React.Fragment>;
        }
        if (secId === 'quick_dock') {
          return <React.Fragment key="theme3_quick_dock">{renderQuickDock()}</React.Fragment>;
        }
        if (secId === 'honors_showcase') {
          if (!t3.separateHonorsShowcase || !t3.showHonorsShowcase) return null;
          return (
            <Theme3ShowcaseDeck
              key="theme3_honors_deck"
              title={t3.honorsShowcaseTitle || 'ویترین انتصاب و افتخارات'}
              headerIcon={Award}
              slides={honorDeckSlides}
              fallbackImageUrl={DEFAULT_SHOWCASE_IMAGES.honors_showcase}
              cardsPerPageDesktop={t3.honorsCardsPerRow}
              goldBorderAccent={true}
              variant="honors"
              autoMotion={t3.honorsAutoMotion}
              motionSpeedPxPerSec={t3.honorsMotionSpeedPxPerSec}
              palette={palette}
            />
          );
        }
        if (secId === 'services_showcase') {
          if (!t3.showServicesShowcase) return null;
          return (
            <Theme3ShowcaseDeck
              key="theme3_services_deck"
              title={t3.servicesShowcaseTitle || 'ویترین خدمات'}
              headerIcon={Sparkles}
              slides={serviceDeckSlides}
              fallbackImageUrl={DEFAULT_SHOWCASE_IMAGES.unified_showcase || DEFAULT_SHOWCASE_IMAGES.course_showcase || ''}
              cardsPerPageDesktop={t3.servicesCardsPerRow}
              variant="services"
              autoMotion={t3.servicesAutoMotion}
              motionSpeedPxPerSec={t3.servicesMotionSpeedPxPerSec}
              palette={palette}
            />
          );
        }
        if (secId === 'services_list') {
          if (!t3.showServicesList) return null;
          return (
            <Theme3ServicesWorkbench
              key="theme3_services_workbench"
              title={t3.servicesListTitle || 'فهرست خدمات'}
              feedTabs={feedTabs}
              resolvedFeedTab={resolvedFeedTab}
              onSelectTab={setActiveFeedTab}
              showServicesListHeaderBox={t3.showServicesListHeaderBox}
              showActiveWorkshopsSpotlight={
                t3.showActiveWorkshopsSpotlight && isSiteSectionEnabled('counseling', siteActiveSections)
              }
              workshopSpotlightMode={t3.workshopSpotlightMode}
              workshopSpotlightBadge={t3.workshopSpotlightBadge}
              workshopSpotlightTitle={t3.workshopSpotlightTitle}
              workshopSpotlightSubtitle={t3.workshopSpotlightSubtitle}
              workshopSpotlightCtaLabel={t3.workshopSpotlightCtaLabel}
              palette={palette}
              combinedWorkshopsCount={combinedWorkshopsCount}
              activeWorkshops={activeWorkshops}
              activeWorkshopCourses={activeWorkshopCourses}
              crextioConfig={crextioConfig}
              courses={courses}
              activeCourses={activeCourses}
              generalConsultants={generalConsultants}
              specializedConsultants={specializedConsultants}
              generalFieldsList={generalFieldsList}
              specializedFieldsList={specializedFieldsList}
              rulings={rulings}
              featuredRulings={featuredRulings}
              researchMentorships={researchMentorships}
              products={products}
              featuredProducts={featuredProducts}
              cartableRequests={cartableRequests}
              myCartableActive={myCartableActive}
              synergyPosts={synergyPosts}
              welfarePortalConfig={welfarePortalConfig}
              myFundMembership={myFundMembership}
              installmentPartners={installmentPartners}
              activeConsumables={activeConsumables}
              recreationPrograms={recreationPrograms}
              currentUser={currentUser}
              onNavigateTab={onNavigateTab}
              navigateDeep={navigateDeep}
              onBookGeneralCounseling={onBookGeneralCounseling}
            />
          );
        }
        return null;
      })}

      {/* Theme 3 Independent Live Studio & Base Customizer */}
      <Theme3StudioDrawer
        isOpen={isStudioOpen && isAdmin}
        initialTab={studioInitialTab}
        onClose={() => setIsStudioOpen(false)}
        onOpenAdvancedModal={() => setIsCustomizerOpen(true)}
        crextioConfig={crextioConfig}
        updateCrextioConfig={updateCrextioConfig}
      />

      <Suspense fallback={null}>
        <ThemeCustomizerModal
          isOpen={isCustomizerOpen && isAdmin}
          onClose={() => setIsCustomizerOpen(false)}
        />
      </Suspense>
    </div>
  );
};
