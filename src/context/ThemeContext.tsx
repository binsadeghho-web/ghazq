import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  CrextioDashboardConfig,
  CrextioMobileConfig,
  CrextioTheme3Config,
  MizanDashboardConfig,
  DesignThemeType,
  MobileSectionId,
  MobileServiceShowcaseId,
  MobileDetailedShowcaseId,
  MobileServiceListTabId,
  SiteActiveSectionsConfig,
  AppSectionId,
} from '../types';
import { DEFAULT_CREXTIO_CONFIG, DEFAULT_MIZAN_CONFIG } from '../data/mockData';
import { api } from '../services/apiClient';
import {
  DEFAULT_SITE_ACTIVE_SECTIONS_CONFIG,
  normalizeSiteActiveSectionsConfig,
} from '../utils/siteActiveSections';

const STORAGE_KEY_PREFIX = 'feqh_portal_v3_';

export const CANONICAL_MOBILE_SECTION_ORDER: MobileSectionId[] = [
  'hero',
  'quick_dock',
  'status_ledger',
  'honors_showcase',
  'services_showcase',
  'services_list',
];

export const CANONICAL_MOBILE_SHOWCASE_ORDER: MobileServiceShowcaseId[] = [
  'counseling',
  'counseling_specialized',
  'courses',
  'rulings',
  'research',
  'welfare',
  'products',
  'cartable',
  'synergy',
];

export const CANONICAL_MOBILE_DETAILED_SHOWCASE_ORDER: MobileDetailedShowcaseId[] = [
  'counseling_workshops',
  'counseling_announcements',
  'counseling_booking',
  'counseling_career',
  'courses_active',
  'rulings_featured',
  'research_guidance',
  'products_featured',
  'cartable_requests',
  'synergy_wall',
  'welfare_emergency',
  'welfare_fund',
  'welfare_accommodation',
  'welfare_consumables',
  'welfare_installments',
  'welfare_recreation',
];

export const CANONICAL_MOBILE_SERVICES_LIST_ORDER: MobileServiceListTabId[] = [
  'courses',
  'counseling',
  'specialized_counseling',
  'rulings',
  'research',
  'welfare',
  'products',
  'cartable',
  'synergy',
];

export const CANONICAL_THEME3_QUICK_DOCK_ORDER: string[] = [
  'People',
  'Courses',
  'CounselingGeneral',
  'SpecializedCounseling',
  'Rulings',
  'Research',
  'Welfare',
  'Products',
  'Synergy',
  'Finance',
  'Alumni',
  'Users',
  'Admin',
  'SiteSections',
];

export function reconcileMobileOrder<T extends string>(saved: T[] | undefined, canonical: readonly T[]): T[] {
  if (!Array.isArray(saved) || saved.length === 0) {
    return [...canonical];
  }
  const canonicalSet = new Set<string>(canonical as readonly string[]);
  const filtered = saved.filter((item): item is T => canonicalSet.has(item));
  const merged = [...filtered];
  canonical.forEach(item => {
    if (!merged.includes(item)) {
      merged.push(item);
    }
  });
  return merged;
}

export function resolveMobileConfig(
  incoming?: Partial<CrextioMobileConfig>,
  prev?: Partial<CrextioMobileConfig>
): Required<CrextioMobileConfig> {
  const base = (DEFAULT_CREXTIO_CONFIG.mobileConfig || {}) as Required<CrextioMobileConfig>;
  const merged: CrextioMobileConfig = {
    ...base,
    ...(prev || {}),
    ...(incoming || {}),
    hiddenShowcases: {
      ...(base.hiddenShowcases || {}),
      ...(prev?.hiddenShowcases || {}),
      ...(incoming?.hiddenShowcases || {}),
    },
    showcaseOverrides: {
      ...(base.showcaseOverrides || {}),
      ...(prev?.showcaseOverrides || {}),
      ...(incoming?.showcaseOverrides || {}),
    },
    detailedShowcaseEnabled: {
      ...(base.detailedShowcaseEnabled || {}),
      ...(prev?.detailedShowcaseEnabled || {}),
      ...(incoming?.detailedShowcaseEnabled || {}),
    },
    detailedShowcaseOverrides: {
      ...(base.detailedShowcaseOverrides || {}),
      ...(prev?.detailedShowcaseOverrides || {}),
      ...(incoming?.detailedShowcaseOverrides || {}),
    },
    hiddenServicesListItems: {
      ...(base.hiddenServicesListItems || {}),
      ...(prev?.hiddenServicesListItems || {}),
      ...(incoming?.hiddenServicesListItems || {}),
    },
  };
  const customCards =
    incoming?.customShowcaseCards !== undefined
      ? incoming.customShowcaseCards
      : prev?.customShowcaseCards !== undefined
      ? prev.customShowcaseCards
      : base.customShowcaseCards || [];

  return {
    showHeroBanner: merged.showHeroBanner !== false,
    showWelcomeQuickButtons: merged.showWelcomeQuickButtons === true,
    showHeroStats: merged.showHeroStats === true,
    showHeroPortrait: merged.showHeroPortrait !== false,
    showQuickDock: merged.showQuickDock === true,
    showStatusLedger: merged.showStatusLedger !== false,
    showHonorsShowcase: merged.showHonorsShowcase !== false,
    separateHonorsShowcase: merged.separateHonorsShowcase !== false,
    honorsShowcaseTitle: merged.honorsShowcaseTitle || 'ویترین انتصاب و افتخارات',
    showServicesShowcase: merged.showServicesShowcase !== false,
    servicesShowcaseTitle: merged.servicesShowcaseTitle || 'ویترین خدمات',
    showcaseMode: merged.showcaseMode === 'detailed' ? 'detailed' : 'simple',
    showcaseOrder: reconcileMobileOrder(merged.showcaseOrder, CANONICAL_MOBILE_SHOWCASE_ORDER),
    hiddenShowcases: merged.hiddenShowcases || {},
    showcaseOverrides: merged.showcaseOverrides || {},
    detailedShowcaseOrder: reconcileMobileOrder(
      merged.detailedShowcaseOrder,
      CANONICAL_MOBILE_DETAILED_SHOWCASE_ORDER
    ),
    detailedShowcaseEnabled: merged.detailedShowcaseEnabled || {},
    detailedShowcaseOverrides: merged.detailedShowcaseOverrides || {},
    customShowcaseCards: Array.isArray(customCards) ? customCards : [],
    showServicesList: merged.showServicesList !== false,
    showServicesListHeaderBox: merged.showServicesListHeaderBox !== false,
    servicesListTitle: merged.servicesListTitle || 'فهرست خدمات',
    servicesListOrder: reconcileMobileOrder(merged.servicesListOrder, CANONICAL_MOBILE_SERVICES_LIST_ORDER),
    hiddenServicesListItems: merged.hiddenServicesListItems || {},
    mobileSectionOrder: reconcileMobileOrder(merged.mobileSectionOrder, CANONICAL_MOBILE_SECTION_ORDER),
  };
}

export function resolveTheme3Config(
  incoming?: Partial<CrextioTheme3Config>,
  prev?: Partial<CrextioTheme3Config>
): Required<CrextioTheme3Config> {
  const base = (DEFAULT_CREXTIO_CONFIG.theme3Config || {}) as Required<CrextioTheme3Config>;
  const merged: CrextioTheme3Config = {
    ...base,
    ...(prev || {}),
    ...(incoming || {}),
    hiddenShowcases: {
      ...(base.hiddenShowcases || {}),
      ...(prev?.hiddenShowcases || {}),
      ...(incoming?.hiddenShowcases || {}),
    },
    showcaseOverrides: {
      ...(base.showcaseOverrides || {}),
      ...(prev?.showcaseOverrides || {}),
      ...(incoming?.showcaseOverrides || {}),
    },
    detailedShowcaseEnabled: {
      ...(base.detailedShowcaseEnabled || {}),
      ...(prev?.detailedShowcaseEnabled || {}),
      ...(incoming?.detailedShowcaseEnabled || {}),
    },
    detailedShowcaseOverrides: {
      ...(base.detailedShowcaseOverrides || {}),
      ...(prev?.detailedShowcaseOverrides || {}),
      ...(incoming?.detailedShowcaseOverrides || {}),
    },
    hiddenServicesListItems: {
      ...(base.hiddenServicesListItems || {}),
      ...(prev?.hiddenServicesListItems || {}),
      ...(incoming?.hiddenServicesListItems || {}),
    },
    hiddenQuickDockItems: {
      ...(base.hiddenQuickDockItems || {}),
      ...(prev?.hiddenQuickDockItems || {}),
      ...(incoming?.hiddenQuickDockItems || {}),
    },
    quickDockLabelOverrides: {
      ...(base.quickDockLabelOverrides || {}),
      ...(prev?.quickDockLabelOverrides || {}),
      ...(incoming?.quickDockLabelOverrides || {}),
    },
    servicesListLabelOverrides: {
      ...(base.servicesListLabelOverrides || {}),
      ...(prev?.servicesListLabelOverrides || {}),
      ...(incoming?.servicesListLabelOverrides || {}),
    },
  };

  const customCards =
    incoming?.customShowcaseCards !== undefined
      ? incoming.customShowcaseCards
      : prev?.customShowcaseCards !== undefined
      ? prev.customShowcaseCards
      : base.customShowcaseCards || [];

  const quickButtons =
    incoming?.heroQuickButtons !== undefined
      ? incoming.heroQuickButtons
      : prev?.heroQuickButtons !== undefined
      ? prev.heroQuickButtons
      : base.heroQuickButtons || [];

  return {
    showTopNavBar: merged.showTopNavBar !== false,
    showHeroBanner: merged.showHeroBanner !== false,
    showWelcomeQuickButtons: merged.showWelcomeQuickButtons !== false,
    showHeroStats: merged.showHeroStats !== false,
    showHeroPortrait: merged.showHeroPortrait !== false,
    heroTitleOverride: merged.heroTitleOverride || '',
    heroSchemeLabelOverride: merged.heroSchemeLabelOverride || '',
    heroPortraitOverride: merged.heroPortraitOverride || '',
    heroBoxScale:
      merged.heroBoxScale === 'compact' || merged.heroBoxScale === 'expanded'
        ? merged.heroBoxScale
        : 'normal',
    ledgerBoxScale:
      merged.ledgerBoxScale === 'compact' || merged.ledgerBoxScale === 'expanded'
        ? merged.ledgerBoxScale
        : 'normal',
    heroQuickButtons: Array.isArray(quickButtons) ? quickButtons : [],
    showQuickDock: merged.showQuickDock !== false,
    quickDockTitle: merged.quickDockTitle || 'درگاه‌های دسترسی سریع',
    showQuickDockMoreButton: merged.showQuickDockMoreButton !== false,
    quickDockOrder: reconcileMobileOrder(merged.quickDockOrder, CANONICAL_THEME3_QUICK_DOCK_ORDER),
    hiddenQuickDockItems: merged.hiddenQuickDockItems || {},
    quickDockLabelOverrides: merged.quickDockLabelOverrides || {},
    showStatusLedger: merged.showStatusLedger !== false,
    showLedgerBanner: merged.showLedgerBanner !== false,
    showLedgerCounters: merged.showLedgerCounters !== false,
    showLedgerCalendar: merged.showLedgerCalendar !== false,
    showHonorsShowcase: merged.showHonorsShowcase !== false,
    separateHonorsShowcase: merged.separateHonorsShowcase !== false,
    honorsShowcaseTitle: merged.honorsShowcaseTitle || 'ویترین انتصاب و افتخارات',
    honorsCardsPerRow: merged.honorsCardsPerRow === 2 || merged.honorsCardsPerRow === 4 ? merged.honorsCardsPerRow : 3,
    honorsAutoMotion: merged.honorsAutoMotion !== false,
    honorsMotionSpeedPxPerSec:
      typeof merged.honorsMotionSpeedPxPerSec === 'number' && merged.honorsMotionSpeedPxPerSec >= 8
        ? Math.min(90, merged.honorsMotionSpeedPxPerSec)
        : 22,
    showServicesShowcase: merged.showServicesShowcase !== false,
    servicesShowcaseTitle: merged.servicesShowcaseTitle || 'ویترین خدمات',
    servicesCardsPerRow: merged.servicesCardsPerRow === 2 || merged.servicesCardsPerRow === 3 ? merged.servicesCardsPerRow : 4,
    servicesAutoMotion: merged.servicesAutoMotion !== false,
    servicesMotionSpeedPxPerSec:
      typeof merged.servicesMotionSpeedPxPerSec === 'number' && merged.servicesMotionSpeedPxPerSec >= 8
        ? Math.min(90, merged.servicesMotionSpeedPxPerSec)
        : 28,
    showcaseMode: merged.showcaseMode === 'detailed' ? 'detailed' : 'simple',
    showcaseOrder: reconcileMobileOrder(merged.showcaseOrder, CANONICAL_MOBILE_SHOWCASE_ORDER),
    hiddenShowcases: merged.hiddenShowcases || {},
    showcaseOverrides: merged.showcaseOverrides || {},
    detailedShowcaseOrder: reconcileMobileOrder(
      merged.detailedShowcaseOrder,
      CANONICAL_MOBILE_DETAILED_SHOWCASE_ORDER
    ),
    detailedShowcaseEnabled: merged.detailedShowcaseEnabled || {},
    detailedShowcaseOverrides: merged.detailedShowcaseOverrides || {},
    customShowcaseCards: Array.isArray(customCards) ? customCards : [],
    showServicesList: merged.showServicesList !== false,
    showServicesListHeaderBox: merged.showServicesListHeaderBox !== false,
    servicesListTitle: merged.servicesListTitle || 'فهرست خدمات',
    showActiveWorkshopsSpotlight: merged.showActiveWorkshopsSpotlight !== false,
    workshopSpotlightMode: merged.workshopSpotlightMode === 'custom' ? 'custom' : 'auto',
    workshopSpotlightBadge: merged.workshopSpotlightBadge || 'کارگاه در حال برگزاری',
    workshopSpotlightTitle: merged.workshopSpotlightTitle || '',
    workshopSpotlightSubtitle: merged.workshopSpotlightSubtitle || '',
    workshopSpotlightCtaLabel: merged.workshopSpotlightCtaLabel || 'مشاهده و ثبت‌نام کارگاه‌ها',
    theme3Palette: merged.theme3Palette === 'sapphire_pearl' ? 'sapphire_pearl' : 'emerald_gold',
    theme3PalettePolicy: merged.theme3PalettePolicy === 'alumni_choice' ? 'alumni_choice' : 'admin_locked',
    servicesListOrder: reconcileMobileOrder(merged.servicesListOrder, CANONICAL_MOBILE_SERVICES_LIST_ORDER),
    hiddenServicesListItems: merged.hiddenServicesListItems || {},
    servicesListLabelOverrides: merged.servicesListLabelOverrides || {},
    mobileSectionOrder: reconcileMobileOrder(
      merged.theme3SectionOrder ?? merged.mobileSectionOrder,
      CANONICAL_MOBILE_SECTION_ORDER
    ),
    theme3SectionOrder: reconcileMobileOrder(
      merged.theme3SectionOrder ?? merged.mobileSectionOrder,
      CANONICAL_MOBILE_SECTION_ORDER
    ),
  };
}

export const CANONICAL_DASHBOARD_SECTION_ORDER = [
  'dashboard_banners',
  'top_vip_row',
  'status_widget',
  'events_calendar',
  'honors_showcase',
  'unified_showcase',
  'bento_grid',
  'rulings_showcase',
  'research_promo',
  'course_showcase',
  'counseling_promo',
  'counseling_general_showcase',
  'welfare_showcase',
  'multimedia_showcase',
  'books_showcase',
];

/**
 * Ensures new or accidentally dropped showcase sections (such as 'research_promo' or 'rulings_showcase')
 * are automatically reconciled into saved sectionOrder arrays without clobbering admin's custom order.
 */
export function reconcileDashboardSectionOrder(savedOrder?: string[]): string[] {
  if (!Array.isArray(savedOrder) || savedOrder.length === 0) {
    return [...CANONICAL_DASHBOARD_SECTION_ORDER];
  }
  const merged = [...savedOrder];
  CANONICAL_DASHBOARD_SECTION_ORDER.forEach((key, canonicalIdx) => {
    if (!merged.includes(key)) {
      // Insert right after the previous canonical item if present, or near its natural index
      const prevCanonical = canonicalIdx > 0 ? CANONICAL_DASHBOARD_SECTION_ORDER[canonicalIdx - 1] : null;
      const prevPos = prevCanonical ? merged.indexOf(prevCanonical) : -1;
      if (prevPos !== -1) {
        merged.splice(prevPos + 1, 0, key);
      } else {
        merged.splice(Math.min(canonicalIdx, merged.length), 0, key);
      }
    }
  });
  return merged;
}

export interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  designTheme: DesignThemeType;
  setDesignTheme: (theme: DesignThemeType) => void;
  toggleDesignTheme: () => void;
  isAlumniPreview: boolean;
  setIsAlumniPreview: React.Dispatch<React.SetStateAction<boolean>>;
  toggleAlumniPreview: () => void;
  crextioConfig: CrextioDashboardConfig;
  updateCrextioConfig: (updates: Partial<CrextioDashboardConfig>) => void;
  resetCrextioConfig: () => void;
  mizanConfig: MizanDashboardConfig;
  updateMizanConfig: (updates: Partial<MizanDashboardConfig>) => void;
  resetMizanConfig: () => void;
  userTheme3Palette: 'emerald_gold' | 'sapphire_pearl' | null;
  setUserTheme3Palette: (palette: 'emerald_gold' | 'sapphire_pearl') => Promise<void>;
  siteActiveSections: SiteActiveSectionsConfig;
  refreshSiteActiveSections: () => Promise<void>;
  updateSiteActiveSections: (
    sections: Partial<Record<string, { enabled: boolean; reason?: string }>>
  ) => Promise<SiteActiveSectionsConfig>;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(`${STORAGE_KEY_PREFIX}theme`);
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        localStorage.setItem(`${STORAGE_KEY_PREFIX}theme`, next);
      }
      return next;
    });
  }, []);

  const [crextioConfig, setCrextioConfig] = useState<CrextioDashboardConfig>(DEFAULT_CREXTIO_CONFIG);
  const [mizanConfig, setMizanConfig] = useState<MizanDashboardConfig>(DEFAULT_MIZAN_CONFIG);
  const [siteActiveSections, setSiteActiveSections] = useState<SiteActiveSectionsConfig>(
    DEFAULT_SITE_ACTIVE_SECTIONS_CONFIG
  );
  const siteActiveSectionsVersionRef = React.useRef<number>(1);
  const crextioVersionRef = React.useRef<number>(1);
  const mizanVersionRef = React.useRef<number>(1);
  const crextioStateRef = React.useRef<CrextioDashboardConfig>(DEFAULT_CREXTIO_CONFIG);
  const mizanStateRef = React.useRef<MizanDashboardConfig>(DEFAULT_MIZAN_CONFIG);
  const crextioSavingRef = React.useRef<boolean>(false);
  const crextioQueuedRef = React.useRef<boolean>(false);

  const flushCrextioSaveQueue = useCallback(() => {
    if (crextioSavingRef.current) {
      crextioQueuedRef.current = true;
      return;
    }
    crextioSavingRef.current = true;
    crextioQueuedRef.current = false;

    const latestConfig = crextioStateRef.current;
    const baseVer = crextioVersionRef.current || (latestConfig as any)._baseVersion || 1;

    api.saveThemeConfig({
      _target: 'crextio',
      _baseVersion: baseVer,
      config: latestConfig,
    }).then(res => {
      if (res?.version) {
        crextioVersionRef.current = Number(res.version);
        setCrextioConfig(curr => {
          const updated = { ...curr, _baseVersion: res.version };
          crextioStateRef.current = updated;
          return updated;
        });
      }
    }).catch((err: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('app:toast', {
            detail: {
              message: err?.message || 'خطا در ذخیره تنظیمات تم در پایگاه داده',
              type: 'error',
            },
          })
        );
      }
    }).finally(() => {
      crextioSavingRef.current = false;
      if (crextioQueuedRef.current) {
        flushCrextioSaveQueue();
      }
    });
  }, []);

  const applyCrextioConfigPayload = useCallback((incoming: Partial<CrextioDashboardConfig>, version?: number) => {
    setCrextioConfig(prev => {
      const reconciledOrder = reconcileDashboardSectionOrder(incoming.dashboardSectionOrder ?? prev.dashboardSectionOrder);
      const next: CrextioDashboardConfig = {
        ...DEFAULT_CREXTIO_CONFIG,
        ...prev,
        ...incoming,

        navigationConfig: {
          ...(prev.navigationConfig || {}),
          ...(incoming.navigationConfig || {}),
        },
        mobileConfig: resolveMobileConfig(incoming.mobileConfig, prev.mobileConfig),
        theme3Config: resolveTheme3Config(incoming.theme3Config, prev.theme3Config),
        dashboardSectionOrder: reconciledOrder,
        showResearchPromoShowcase:
          incoming.showResearchPromoShowcase !== undefined
            ? incoming.showResearchPromoShowcase
            : (prev.showResearchPromoShowcase ?? true),
        ...(version ? { _baseVersion: version } : {}),
      };
      crextioStateRef.current = next;
      if (version) crextioVersionRef.current = Number(version);
      return next;
    });
  }, []);

  const applyMizanConfigPayload = useCallback((incoming: Partial<MizanDashboardConfig>, version?: number) => {
    setMizanConfig(prev => {
      const next: MizanDashboardConfig = {
        ...DEFAULT_MIZAN_CONFIG,
        ...prev,
        ...incoming,
      };
      mizanStateRef.current = next;
      if (version) mizanVersionRef.current = Number(version);
      return next;
    });
  }, []);

  const siteActiveSectionsStateRef = React.useRef<SiteActiveSectionsConfig>(
    DEFAULT_SITE_ACTIVE_SECTIONS_CONFIG
  );

  const emitUnfrozenSectionsIfNeeded = useCallback(
    (prevCfg: SiteActiveSectionsConfig, nextCfg: SiteActiveSectionsConfig) => {
      if (typeof window === 'undefined') return;
      const unfrozenIds: string[] = [];
      Object.entries(nextCfg.sections || {}).forEach(([secId, entry]) => {
        const wasFrozen = prevCfg.sections?.[secId as AppSectionId]?.enabled === false;
        if (wasFrozen && entry?.enabled !== false) {
          unfrozenIds.push(secId);
        }
      });
      if (unfrozenIds.length > 0) {
        window.dispatchEvent(
          new CustomEvent('app:sections_unfrozen', { detail: { sectionIds: unfrozenIds } })
        );
      }
    },
    []
  );

  const applySiteActiveSectionsPayload = useCallback(
    (incoming?: Partial<SiteActiveSectionsConfig> | null) => {
      if (!incoming) return;
      const normalized = normalizeSiteActiveSectionsConfig(incoming);
      const prevCfg = siteActiveSectionsStateRef.current;
      siteActiveSectionsVersionRef.current = Number(normalized.version || 1);
      siteActiveSectionsStateRef.current = normalized;
      setSiteActiveSections(normalized);
      emitUnfrozenSectionsIfNeeded(prevCfg, normalized);
    },
    [emitUnfrozenSectionsIfNeeded]
  );

  const refreshSiteActiveSections = useCallback(async () => {
    try {
      const res = await api.getSiteActiveSections();
      if (res) {
        applySiteActiveSectionsPayload(res);
      }
    } catch {}
  }, [applySiteActiveSectionsPayload]);

  const updateSiteActiveSections = useCallback(
    async (sections: Partial<Record<string, { enabled: boolean; reason?: string }>>) => {
      const expectedVersion = Number(siteActiveSectionsVersionRef.current || 1);
      try {
        const res = await api.updateSiteActiveSections({
          sections,
          expectedVersion,
        });
        const normalized = normalizeSiteActiveSectionsConfig(res.config);
        const prevCfg = siteActiveSectionsStateRef.current;
        siteActiveSectionsVersionRef.current = Number(normalized.version || expectedVersion + 1);
        siteActiveSectionsStateRef.current = normalized;
        setSiteActiveSections(normalized);
        emitUnfrozenSectionsIfNeeded(prevCfg, normalized);
        return normalized;
      } catch (err: any) {
        if (err?.problem?.status === 409) {
          await refreshSiteActiveSections();
        }
        throw err;
      }
    },
    [emitUnfrozenSectionsIfNeeded, refreshSiteActiveSections]
  );

  const refreshDashboardConfig = useCallback(async () => {
    try {
      const res: any = await api.getThemeConfig();
      if (!res) return;
      if (res.crextio) {
        applyCrextioConfigPayload(res.crextio, res.version || 1);
      }
      if (res.mizan) {
        applyMizanConfigPayload(res.mizan, res.mizanVersion || 1);
      }
    } catch {}
  }, [applyCrextioConfigPayload, applyMizanConfigPayload]);

  useEffect(() => {
    refreshDashboardConfig();
    refreshSiteActiveSections();

    let sseUnsubscribe: (() => void) | null = null;
    const connectThemeSse = () => {
      if (sseUnsubscribe) {
        sseUnsubscribe();
        sseUnsubscribe = null;
      }
      const token = typeof window !== 'undefined' ? localStorage.getItem('feqh_access_token') : null;
      if (!token) return;
      sseUnsubscribe = api.subscribeToEvents(event => {
        if (event.type === 'admin.active_sections_updated') {
          const envelope = event.data?.data?.updates || event.data?.data || event.data;
          if (envelope && typeof envelope === 'object') {
            applySiteActiveSectionsPayload(envelope as SiteActiveSectionsConfig);
          }
          return;
        }
        if (event.type === 'admin.theme_updated' || event.type === 'admin.dashboard_config_updated') {
          const envelope = event.data?.data?.updates || event.data?.data || event.data;
          const ver = event.data?.data?.version || envelope?.version;
          const target = envelope?.target;
          const config = envelope?.config || envelope;

          if (config && typeof config === 'object') {
            if (target === 'mizan' || (config.mizan && !config.crextio)) {
              const mizanPayload = config.mizan || envelope?.mizan || config;
              applyMizanConfigPayload(mizanPayload, ver);
            } else if (config.crextio || config.mizan) {
              if (config.crextio && !crextioSavingRef.current && !crextioQueuedRef.current) {
                applyCrextioConfigPayload(config.crextio, ver);
              }
              if (config.mizan) applyMizanConfigPayload(config.mizan, ver);
            } else if (!crextioSavingRef.current && !crextioQueuedRef.current) {
              applyCrextioConfigPayload(config, ver);
            }
          }
        }
      });
    };

    connectThemeSse();

    const handleAuthOrRoleSync = () => {
      refreshDashboardConfig();
      refreshSiteActiveSections();
      connectThemeSse();
    };
    window.addEventListener('app:auth_changed', handleAuthOrRoleSync);
    window.addEventListener('app:role_switched', handleAuthOrRoleSync);

    return () => {
      window.removeEventListener('app:auth_changed', handleAuthOrRoleSync);
      window.removeEventListener('app:role_switched', handleAuthOrRoleSync);
      if (sseUnsubscribe) sseUnsubscribe();
    };
  }, [
    refreshDashboardConfig,
    refreshSiteActiveSections,
    applySiteActiveSectionsPayload,
    applyCrextioConfigPayload,
    applyMizanConfigPayload,
  ]);

  const updateCrextioConfig = useCallback((updates: Partial<CrextioDashboardConfig>) => {
    const prev = crextioStateRef.current;
    const next: CrextioDashboardConfig = {
      ...prev,
      ...updates,
      navigationConfig:
        updates.navigationConfig !== undefined
          ? { ...(prev.navigationConfig || {}), ...updates.navigationConfig }
          : prev.navigationConfig,
      mobileConfig: resolveMobileConfig(updates.mobileConfig, prev.mobileConfig),
      theme3Config: resolveTheme3Config(updates.theme3Config, prev.theme3Config),
      dashboardSectionOrder: reconcileDashboardSectionOrder(updates.dashboardSectionOrder ?? prev.dashboardSectionOrder),
    };
    crextioStateRef.current = next;
    setCrextioConfig(next);
    flushCrextioSaveQueue();
  }, [flushCrextioSaveQueue]);

  const resetCrextioConfig = useCallback(() => {
    const baseVer = crextioVersionRef.current || 1;
    const next: CrextioDashboardConfig = {
      ...DEFAULT_CREXTIO_CONFIG,
      _baseVersion: baseVer,
    };
    crextioStateRef.current = next;
    setCrextioConfig(next);
    flushCrextioSaveQueue();
  }, [flushCrextioSaveQueue]);

  const updateMizanConfig = useCallback((updates: Partial<MizanDashboardConfig>) => {
    const prev = mizanStateRef.current;
    const next: MizanDashboardConfig = { ...prev, ...updates };
    mizanStateRef.current = next;
    setMizanConfig(next);

    const baseVer = mizanVersionRef.current || 1;
    api.saveThemeConfig({
      _target: 'mizan',
      _baseVersion: baseVer,
      config: next,
    }).then(res => {
      if (res?.version) {
        mizanVersionRef.current = Number(res.version);
      }
    }).catch((err: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('app:toast', {
            detail: {
              message: err?.message || 'خطا در ذخیره تنظیمات تم در پایگاه داده',
              type: 'error',
            },
          })
        );
      }
    });
  }, []);

  const resetMizanConfig = useCallback(() => {
    mizanStateRef.current = DEFAULT_MIZAN_CONFIG;
    setMizanConfig(DEFAULT_MIZAN_CONFIG);
    const baseVer = mizanVersionRef.current || 1;
    api.saveThemeConfig({
      _target: 'mizan',
      _baseVersion: baseVer,
      config: DEFAULT_MIZAN_CONFIG,
    }).then(res => {
      if (res?.version) {
        mizanVersionRef.current = Number(res.version);
      }
    }).catch((err: any) => {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('app:toast', {
            detail: {
              message: err?.message || 'خطا در بازنشانی تنظیمات تم در پایگاه داده',
              type: 'error',
            },
          })
        );
      }
    });
  }, []);

  const [designTheme, setDesignThemeState] = useState<DesignThemeType>('crextio');
  const [isAlumniPreview, setIsAlumniPreview] = useState<boolean>(false);
  const [userTheme3Palette, setUserTheme3PaletteState] = useState<'emerald_gold' | 'sapphire_pearl' | null>(null);
  const userThemePrefVersionRef = React.useRef<number | undefined>(undefined);

  const loadUserThemePreference = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('feqh_access_token') : null;
    if (!token) {
      setUserTheme3PaletteState(null);
      userThemePrefVersionRef.current = undefined;
      return;
    }
    try {
      const pref = await api.getMyThemePreference();
      userThemePrefVersionRef.current = typeof pref?.version === 'number' ? pref.version : undefined;
      if (pref?.hasCustomSelection && (pref.theme3Palette === 'emerald_gold' || pref.theme3Palette === 'sapphire_pearl')) {
        setUserTheme3PaletteState(pref.theme3Palette);
      } else {
        setUserTheme3PaletteState(null);
      }
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    loadUserThemePreference();
    window.addEventListener('app:auth_changed', loadUserThemePreference);
    return () => window.removeEventListener('app:auth_changed', loadUserThemePreference);
  }, [loadUserThemePreference]);

  const setUserTheme3Palette = useCallback(async (palette: 'emerald_gold' | 'sapphire_pearl') => {
    const prevPalette = userTheme3Palette;
    setUserTheme3PaletteState(palette);
    try {
      const res = await api.updateMyThemePreference(palette, userThemePrefVersionRef.current);
      if (typeof res?.version === 'number') {
        userThemePrefVersionRef.current = res.version;
      }
    } catch (err: any) {
      setUserTheme3PaletteState(prevPalette);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('app:toast', {
            detail: { message: err?.message || 'خطا در ذخیره پالت انتخابی', type: 'error' },
          })
        );
      }
    }
  }, [userTheme3Palette]);

  const toggleAlumniPreview = useCallback(() => {
    setIsAlumniPreview(prev => !prev);
  }, []);

  const setDesignTheme = useCallback((newTheme: DesignThemeType) => {
    setDesignThemeState(newTheme);
  }, []);

  const toggleDesignTheme = useCallback(() => {
    setDesignThemeState(prev =>
      prev === 'portal' ? 'crextio' : prev === 'crextio' ? 'theme3' : 'portal'
    );
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const value = useMemo<ThemeContextType>(() => ({
    theme,
    toggleTheme,
    designTheme,
    setDesignTheme,
    toggleDesignTheme,
    isAlumniPreview,
    setIsAlumniPreview,
    toggleAlumniPreview,
    crextioConfig,
    updateCrextioConfig,
    resetCrextioConfig,
    mizanConfig,
    updateMizanConfig,
    resetMizanConfig,
    userTheme3Palette,
    setUserTheme3Palette,
    siteActiveSections,
    refreshSiteActiveSections,
    updateSiteActiveSections,
  }), [
    theme,
    toggleTheme,
    designTheme,
    setDesignTheme,
    toggleDesignTheme,
    isAlumniPreview,
    toggleAlumniPreview,
    crextioConfig,
    updateCrextioConfig,
    resetCrextioConfig,
    mizanConfig,
    updateMizanConfig,
    resetMizanConfig,
    userTheme3Palette,
    setUserTheme3Palette,
    siteActiveSections,
    refreshSiteActiveSections,
    updateSiteActiveSections,
  ]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
