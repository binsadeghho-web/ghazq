import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SynergyPost } from '../types';
import { api } from '../services/apiClient';
import { useAuth } from './AuthContext';
import { useCartable } from './CartableContext';
import { useCourses } from './CoursesContext';
import { useProducts } from './ProductsContext';
import { useCounseling } from './CounselingContext';
import { useWelfare } from './WelfareContext';
import { useResearchAndRulings } from './ResearchAndRulingsContext';
import {
  computeUserSectionNotifications,
  mapThemeNavIdToNotifiableSections,
  NotifiableSectionId,
  SectionNotificationItem,
} from '../utils/sectionNotifications';

export interface SectionNotificationsContextType {
  allNotifications: SectionNotificationItem[];
  unreadNotifications: SectionNotificationItem[];
  totalUnreadCount: number;
  unreadCountBySection: Record<NotifiableSectionId, number>;
  hasAlertBySection: Record<NotifiableSectionId, boolean>;
  getNavAlertCount: (themeNavId: string) => number;
  activePopup: SectionNotificationItem | null;
  markSectionSeen: (sectionOrNavId: string) => void;
  markNotificationSeen: (signature: string) => void;
  markAllSeen: () => void;
  dismissPopup: (signature: string) => void;
  registerSectionNavigator: (navigatorFn: (sectionId: NotifiableSectionId) => void) => () => void;
  navigateToSection: (sectionId: NotifiableSectionId) => void;
  refreshSynergyNotifications: () => Promise<void>;
}

const SectionNotificationsContext = createContext<SectionNotificationsContextType | undefined>(undefined);

const STORAGE_PREFIX = 'section_notif_seen_v1_';

function readSeenSet(userId?: string): Set<string> {
  if (!userId || typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function writeSeenSet(userId: string | undefined, signatures: Set<string>) {
  if (!userId || typeof window === 'undefined') return;
  try {
    const trimmed = Array.from(signatures).slice(-350);
    window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

export const SectionNotificationsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const { cartableRequests } = useCartable();
  const { courseEnrollments, dueNowInstallments } = useCourses();
  const { productOrders } = useProducts();
  const { counselingRequests, testAssignments, testResults } = useCounseling();
  const {
    welfareRequests,
    installmentRequests,
    recreationRegistrations,
    myFundMembership,
    myFundPayments,
  } = useWelfare();
  const { researchMentorships, synergyPosts } = useResearchAndRulings();

  const [mySynergyPosts, setMySynergyPosts] = useState<SynergyPost[]>([]);
  const [seenSignatures, setSeenSignatures] = useState<Set<string>>(() => readSeenSet(currentUser?.id));
  const [sessionDismissedSigs, setSessionDismissedSigs] = useState<Set<string>>(() => new Set());
  const navigatorRef = useRef<((sectionId: NotifiableSectionId) => void) | null>(null);

  useEffect(() => {
    setSeenSignatures(readSeenSet(currentUser?.id));
    setSessionDismissedSigs(new Set());
  }, [currentUser?.id]);

  const refreshSynergyNotifications = useCallback(async () => {
    if (!currentUser) {
      setMySynergyPosts([]);
      return;
    }
    try {
      const posts = await api.getMySynergyPosts();
      if (Array.isArray(posts)) {
        setMySynergyPosts(posts);
      }
    } catch {
      // Fail quietly if background request cannot complete
    }
  }, [currentUser]);

  // Load user's own synergy posts when user logs in, on synergy mutations, or every 30s
  useEffect(() => {
    refreshSynergyNotifications();
    if (!currentUser) return;

    const timer = window.setInterval(refreshSynergyNotifications, 30000);
    const unsubscribe = api.subscribeToEvents((event) => {
      if (event.type.startsWith('synergy.')) {
        refreshSynergyNotifications();
      }
    });

    return () => {
      window.clearInterval(timer);
      unsubscribe();
    };
  }, [currentUser, refreshSynergyNotifications, synergyPosts.length]);

  const allNotifications = useMemo(
    () =>
      computeUserSectionNotifications({
        currentUser,
        cartableRequests,
        counselingRequests,
        testAssignments,
        testResults,
        courseEnrollments,
        dueNowInstallments,
        mySynergyPosts,
        researchMentorships,
        productOrders,
        welfareRequests,
        installmentRequests,
        recreationRegistrations,
        myFundMembership,
        myFundPayments,
      }),
    [
      currentUser,
      cartableRequests,
      counselingRequests,
      testAssignments,
      testResults,
      courseEnrollments,
      dueNowInstallments,
      mySynergyPosts,
      researchMentorships,
      productOrders,
      welfareRequests,
      installmentRequests,
      recreationRegistrations,
      myFundMembership,
      myFundPayments,
    ]
  );

  const unreadNotifications = useMemo(
    () => allNotifications.filter((n) => !seenSignatures.has(n.signature)),
    [allNotifications, seenSignatures]
  );

  const unreadCountBySection = useMemo(() => {
    const counts: Record<NotifiableSectionId, number> = {
      cartable: 0,
      counseling: 0,
      specialized_counseling: 0,
      courses: 0,
      synergy: 0,
      research: 0,
      products: 0,
      welfare: 0,
    };
    for (const n of unreadNotifications) {
      counts[n.sectionId] = (counts[n.sectionId] || 0) + 1;
    }
    return counts;
  }, [unreadNotifications]);

  const hasAlertBySection = useMemo(
    () => ({
      cartable: unreadCountBySection.cartable > 0,
      counseling: unreadCountBySection.counseling > 0,
      specialized_counseling: unreadCountBySection.specialized_counseling > 0,
      courses: unreadCountBySection.courses > 0,
      synergy: unreadCountBySection.synergy > 0,
      research: unreadCountBySection.research > 0,
      products: unreadCountBySection.products > 0,
      welfare: unreadCountBySection.welfare > 0,
    }),
    [unreadCountBySection]
  );

  const getNavAlertCount = useCallback(
    (themeNavId: string) => {
      const mapped = mapThemeNavIdToNotifiableSections(themeNavId);
      return mapped.reduce((sum, secId) => sum + (unreadCountBySection[secId] || 0), 0);
    },
    [unreadCountBySection]
  );

  const markNotificationSeen = useCallback(
    (signature: string) => {
      if (!signature) return;
      setSeenSignatures((prev) => {
        if (prev.has(signature)) return prev;
        const next = new Set(prev);
        next.add(signature);
        writeSeenSet(currentUser?.id, next);
        return next;
      });
    },
    [currentUser?.id]
  );

  const markSectionSeen = useCallback(
    (sectionOrNavId: string) => {
      const sectionIds = mapThemeNavIdToNotifiableSections(sectionOrNavId);
      if (sectionIds.length === 0) return;
      const targetSigs = allNotifications
        .filter((n) => sectionIds.includes(n.sectionId))
        .map((n) => n.signature);
      if (targetSigs.length === 0) return;

      setSeenSignatures((prev) => {
        let changed = false;
        const next = new Set(prev);
        for (const sig of targetSigs) {
          if (!next.has(sig)) {
            next.add(sig);
            changed = true;
          }
        }
        if (changed) {
          writeSeenSet(currentUser?.id, next);
          return next;
        }
        return prev;
      });
    },
    [allNotifications, currentUser?.id]
  );

  const markAllSeen = useCallback(() => {
    if (allNotifications.length === 0) return;
    setSeenSignatures((prev) => {
      const next = new Set(prev);
      for (const n of allNotifications) next.add(n.signature);
      writeSeenSet(currentUser?.id, next);
      return next;
    });
  }, [allNotifications, currentUser?.id]);

  const dismissPopup = useCallback((signature: string) => {
    setSessionDismissedSigs((prev) => {
      const next = new Set(prev);
      next.add(signature);
      return next;
    });
  }, []);

  const activePopup = useMemo(() => {
    if (!currentUser) return null;
    return unreadNotifications.find((n) => !sessionDismissedSigs.has(n.signature)) || null;
  }, [currentUser, unreadNotifications, sessionDismissedSigs]);

  const registerSectionNavigator = useCallback((navigatorFn: (sectionId: NotifiableSectionId) => void) => {
    navigatorRef.current = navigatorFn;
    return () => {
      if (navigatorRef.current === navigatorFn) {
        navigatorRef.current = null;
      }
    };
  }, []);

  const navigateToSection = useCallback(
    (sectionId: NotifiableSectionId) => {
      markSectionSeen(sectionId);
      if (navigatorRef.current) {
        navigatorRef.current(sectionId);
      } else if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('app:navigate-section', { detail: { sectionId } }));
      }
    },
    [markSectionSeen]
  );

  const value = useMemo<SectionNotificationsContextType>(
    () => ({
      allNotifications,
      unreadNotifications,
      totalUnreadCount: unreadNotifications.length,
      unreadCountBySection,
      hasAlertBySection,
      getNavAlertCount,
      activePopup,
      markSectionSeen,
      markNotificationSeen,
      markAllSeen,
      dismissPopup,
      registerSectionNavigator,
      navigateToSection,
      refreshSynergyNotifications,
    }),
    [
      allNotifications,
      unreadNotifications,
      unreadCountBySection,
      hasAlertBySection,
      getNavAlertCount,
      activePopup,
      markSectionSeen,
      markNotificationSeen,
      markAllSeen,
      dismissPopup,
      registerSectionNavigator,
      navigateToSection,
      refreshSynergyNotifications,
    ]
  );

  return (
    <SectionNotificationsContext.Provider value={value}>
      {children}
    </SectionNotificationsContext.Provider>
  );
};

export const useSectionNotifications = (): SectionNotificationsContextType => {
  const ctx = useContext(SectionNotificationsContext);
  if (!ctx) {
    throw new Error('useSectionNotifications must be used within a SectionNotificationsProvider');
  }
  return ctx;
};
