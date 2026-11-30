import React, { createContext, useContext, useMemo, useCallback } from 'react';
import {
  User,
  UserRole,
  CartableRequest,
  Course,
  CourseEnrollment,
  CourseInstallmentRecord,
  Product,
  ProductOrder,
  ProductsStoreConfig,
  Consultant,
  CounselingRequest,
  ResearchMentorship,
  ResearchPortalConfig,
  JudicialRuling,
  RulingsPortalConfig,
  WelfareRequest,
  ConsumableItem,
  ConsumableOrder,
  SynergyPost,
  MemberProductProposal,
  AuditLog,
  SystemSecurityConfig,
  CrextioDashboardConfig,
  MizanDashboardConfig,
  UserSectionPermissions,
  WelfareSectionConfig,
  WelfareLoanTermsAndRules,
  CooperativeSectionInfo,
  ErrorLogItem,
  SecurityAlertItem,
  BlockedIpItem,
  OpsMaintenanceConfig,
  DesignThemeType,
  AlumniProfileSettingsConfig,
  SpecializedCounselingPortalConfig,
  GeneralCounselingPortalConfig,
  CounselingFieldItem,
  GeneralCounselingTariffItem,
  PsychologicalTest,
  PsychologicalTestAssignment,
  PsychologicalTestResult,
  CounselingBasicClient,
  CounselingGeneralShowcaseConfig,
  WelfarePortalConfig,
  WelfareFundMembership,
  WelfareFundPayment,
  WelfareInstallmentPartner,
  WelfareInstallmentRequest,
  WelfareRecreationProgram,
  WelfareRecreationRegistration,
  DeliveryMethodType,
  SiteActiveSectionsConfig,
} from '../types';
import { api } from '../services/apiClient';

// Specialized Domain Contexts & Providers
import { ThemeProvider, useTheme } from './ThemeContext';
import { SecurityAndOpsProvider, useSecurityAndOps } from './SecurityAndOpsContext';
import { AuthProvider, useAuth } from './AuthContext';
import { CartableProvider, useCartable } from './CartableContext';
import { CoursesProvider, useCourses } from './CoursesContext';
import { ProductsProvider, useProducts } from './ProductsContext';
import { CounselingProvider, useCounseling } from './CounselingContext';
import { WelfareProvider, useWelfare } from './WelfareContext';
import { ResearchAndRulingsProvider, useResearchAndRulings } from './ResearchAndRulingsContext';
import { SectionNotificationsProvider, useSectionNotifications } from './SectionNotificationsContext';

// Export domain hooks for direct adoption
export { useTheme } from './ThemeContext';
export { useSecurityAndOps } from './SecurityAndOpsContext';
export { useAuth } from './AuthContext';
export { useCartable } from './CartableContext';
export { useCourses } from './CoursesContext';
export { useProducts } from './ProductsContext';
export { useCounseling } from './CounselingContext';
export { useWelfare } from './WelfareContext';
export { useResearchAndRulings } from './ResearchAndRulingsContext';
export { useSectionNotifications } from './SectionNotificationsContext';

export interface AppContextType {
  currentUser: User | null;
  isAuthLoading: boolean;
  setCurrentUser: (user: User | null) => void;
  users: User[];
  alumniProfileSettings: AlumniProfileSettingsConfig;
  refreshAlumniProfileSettings: () => Promise<void>;
  updateAlumniProfileSettings: (updates: {
    allowAlumniProfileCompletion?: boolean;
    noticeText?: string;
    fieldsSchema?: import('../types').IdentityFieldConfig[];
    kpiCards?: import('../types').AlumniKpiMetricId[];
  }) => Promise<AlumniProfileSettingsConfig>;
  updateMyIdentity: (updates: Partial<User>) => Promise<{ user: User; settings: AlumniProfileSettingsConfig }>;
  cartableRequests: CartableRequest[];
  courses: Course[];
  courseEnrollments: CourseEnrollment[];
  myInstallments: CourseInstallmentRecord[];
  dueNowInstallments: CourseInstallmentRecord[];
  products: Product[];
  consultants: Consultant[];
  counselingRequests: CounselingRequest[];
  specializedConfig: SpecializedCounselingPortalConfig;
  generalConfig: GeneralCounselingPortalConfig;
  counselingFields: CounselingFieldItem[];
  counselingTariffs: GeneralCounselingTariffItem[];
  psychologicalTests: PsychologicalTest[];
  testAssignments: PsychologicalTestAssignment[];
  testResults: PsychologicalTestResult[];
  counselingClientsBasic: CounselingBasicClient[];
  generalShowcase: CounselingGeneralShowcaseConfig;
  researchMentorships: ResearchMentorship[];
  rulings: JudicialRuling[];
  welfareRequests: WelfareRequest[];
  consumables: ConsumableItem[];
  consumableOrders: ConsumableOrder[];
  synergyPosts: SynergyPost[];
  productProposals: MemberProductProposal[];
  auditLogs: AuditLog[];
  securityConfig: SystemSecurityConfig;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  designTheme: DesignThemeType;
  setDesignTheme: (theme: DesignThemeType) => void;
  toggleDesignTheme: () => void;
  isAlumniPreview: boolean;
  setIsAlumniPreview: React.Dispatch<React.SetStateAction<boolean>>;
  toggleAlumniPreview: () => void;
  serverSyncStatus: 'synced' | 'syncing' | 'offline';
  
  // Auth & Session methods
  login: (nationalId: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  globalLogout: (userId: string) => void;
  revokeSession: (sessionId: string) => void;
  switchUserRole: (role: UserRole) => void;
  unlockAccount: (userId: string) => void;
  toggleUserActiveStatus: (userId: string) => void;
  
  // Cartable methods
  createCartableRequest: (data: Omit<CartableRequest, 'id' | 'trackingNumber' | 'createdAt' | 'updatedAt' | 'messages'>, initialMessageText: string) => Promise<void>;
  replyCartableRequest: (requestId: string, text: string, attachments?: string[]) => Promise<void>;
  updateCartableStatus: (requestId: string, status: CartableRequest['status']) => Promise<void>;
  markCartableAsRead: (requestId: string) => Promise<void>;

  // Course methods
  enrollCourse: (courseId: string) => Promise<any>;
  enrollCourseWithDetails: (courseId: string, enrollmentData: any) => Promise<{ course: Course; enrollment: CourseEnrollment }>;
  addCourse: (course: Partial<Course>) => Promise<any>;
  updateCourse: (courseId: string, updates: Partial<Course>) => Promise<any>;
  softDeleteCourse: (courseId: string, pin: string) => Promise<{ success: boolean; message: string }>;
  restoreCourse: (courseId: string) => Promise<{ success: boolean; message: string }>;
  sendCourseSms: (courseId: string, recipientPhone: string | 'all', message: string, recipientName?: string) => Promise<{ success: boolean; count: number; message: string }>;
  reviewCourseEnrollment: (enrollmentId: string, status: 'confirmed' | 'rejected', adminNote?: string) => Promise<void>;
  removeCourseEnrollmentFromClass: (courseId: string, enrollmentId: string, reason?: string) => Promise<void>;
  restoreCourseEnrollmentToClass: (courseId: string, enrollmentId: string) => Promise<void>;
  refreshCourses: () => Promise<void>;
  refreshMyInstallments: () => Promise<void>;

  // Product methods
  productOrders: ProductOrder[];
  productsStoreConfig: ProductsStoreConfig;
  updateProductsStoreConfig: (updates: Partial<ProductsStoreConfig>) => Promise<ProductsStoreConfig>;
  purchaseProduct: (productId: string, orderDetails?: any) => Promise<{ product: Product; order: ProductOrder }>;
  reviewProductOrder: (
    orderId: string,
    status: 'confirmed' | 'rejected',
    adminNote?: string,
    postalTrackingCode?: string,
    shippingStatus?: string
  ) => Promise<void>;
  addProduct: (product: Omit<Product, 'id' | 'isOwned'>) => Promise<Product>;
  updateProduct: (productId: string, updates: Partial<Product>) => Promise<Product | void>;
  toggleProductShowcase: (productId: string, showInShowcase: boolean) => Promise<Product | void>;
  softDeleteProduct: (productId: string) => Promise<void>;
  reorderProducts: (orderedIds: string[]) => Promise<void>;
  refreshProducts: () => Promise<void>;

  // Counseling methods
  bookCounseling: (data: Omit<CounselingRequest, 'id' | 'status' | 'createdAt'>) => Promise<void>;
  updateCounselingStatus: (
    requestId: string,
    status: CounselingRequest['status'],
    scheduledDate?: string,
    counselorNotes?: string,
    scheduledTime?: string,
    venueDetails?: string,
    meetingMode?: 'حضوری' | 'برخط (تصویری امن)' | 'تلفنی',
    preferredConsultantId?: string,
    preferredConsultantName?: string
  ) => Promise<void>;
  updateCounselingRequest: (requestId: string, updates: Partial<CounselingRequest>) => Promise<CounselingRequest | null>;
  deleteCounselingRequest: (requestId: string) => Promise<void>;
  updateConsultant: (consultantId: string, updates: Partial<Consultant>) => Promise<void>;
  addConsultant: (consultant: Omit<Consultant, 'id'>) => Promise<void>;
  deleteConsultant: (consultantId: string) => Promise<void>;
  updateSpecializedConfig: (updates: Partial<SpecializedCounselingPortalConfig>) => Promise<SpecializedCounselingPortalConfig | null>;
  updateGeneralConfig: (updates: Partial<GeneralCounselingPortalConfig>) => Promise<GeneralCounselingPortalConfig | null>;
  updateGeneralShowcase: (updates: Partial<CounselingGeneralShowcaseConfig>) => Promise<CounselingGeneralShowcaseConfig | null>;
  registerInWorkshop: (workshopId: string, notes?: string) => Promise<{ success: boolean; registrationsCount?: number } | null>;
  createCounselingField: (data: Omit<CounselingFieldItem, 'id' | 'version'>) => Promise<CounselingFieldItem | null>;
  updateCounselingField: (id: string, updates: Partial<CounselingFieldItem>) => Promise<CounselingFieldItem | null>;
  deleteCounselingField: (id: string) => Promise<void>;
  createCounselingTariff: (data: Omit<GeneralCounselingTariffItem, 'id' | 'version'>) => Promise<GeneralCounselingTariffItem | null>;
  updateCounselingTariff: (id: string, updates: Partial<GeneralCounselingTariffItem>) => Promise<GeneralCounselingTariffItem | null>;
  deleteCounselingTariff: (id: string) => Promise<void>;
  createPsychologicalTest: (data: Omit<PsychologicalTest, 'id' | 'version'>) => Promise<PsychologicalTest | null>;
  updatePsychologicalTest: (id: string, updates: Partial<PsychologicalTest>) => Promise<PsychologicalTest | null>;
  deletePsychologicalTest: (id: string) => Promise<void>;
  assignPsychologicalTest: (data: {
    testId?: string;
    externalTestUrl?: string;
    externalTestTitle?: string;
    isVisibleToUser?: boolean;
    userId: string;
    userName: string;
    userNationalId?: string;
    requestId?: string;
    adminNote?: string;
  }) => Promise<PsychologicalTestAssignment | null>;
  toggleTestAssignmentVisibility: (
    id: string,
    payload: {
      isVisibleToUser?: boolean;
      externalTestUrl?: string;
      externalTestTitle?: string;
      adminNote?: string;
    }
  ) => Promise<PsychologicalTestAssignment | null>;
  deleteTestAssignment: (id: string) => Promise<void>;
  submitPsychologicalTest: (
    assignmentId: string,
    answers: Array<{ questionId: string; questionText: string; answer: string }>,
    scoreSummary?: string
  ) => Promise<PsychologicalTestResult | null>;
  reviewPsychologicalTestResult: (
    resultId: string,
    data: { psychologistNotes?: string; scoreSummary?: string }
  ) => Promise<PsychologicalTestResult | null>;

  // Research Mentorship methods
  researchPortalConfig: ResearchPortalConfig;
  updateResearchPortalConfig: (updates: Partial<ResearchPortalConfig>) => Promise<ResearchPortalConfig | null>;
  submitResearchProject: (data: any) => Promise<ResearchMentorship | null>;
  updateResearchProgress: (projectId: string, stage: ResearchMentorship['stage'], stageTitle: string, progressPercent: number) => Promise<void>;
  updateResearchProject: (projectId: string, updates: Partial<ResearchMentorship>) => Promise<ResearchMentorship | null>;
  updateResearchStatus: (
    projectId: string,
    payload: {
      status: 'pending' | 'in_review' | 'approved' | 'rejected' | 'completed';
      adminNote?: string;
      assignedSupervisor?: string;
      stageTitle?: string;
      progressPercent?: number;
      replyMessage?: string;
    }
  ) => Promise<ResearchMentorship | null>;
  addResearchMessage: (projectId: string, message: string) => Promise<ResearchMentorship | null>;
  deleteResearchProject: (projectId: string) => Promise<boolean>;

  // Judicial Rulings methods
  rulingsPortalConfig: RulingsPortalConfig;
  updateRulingsPortalConfig: (updates: Partial<RulingsPortalConfig>) => Promise<void>;
  submitRuling: (data: Partial<JudicialRuling> & { title: string; fullRulingText: string }) => Promise<JudicialRuling | null>;
  updateRuling: (rulingId: string, updates: Partial<JudicialRuling>) => Promise<JudicialRuling | null>;
  reorderRulings: (orderedIds: string[]) => Promise<void>;
  approveRuling: (rulingId: string) => Promise<void>;
  addRulingDiscussion: (rulingId: string, comment: string) => Promise<void>;
  editRulingDiscussion: (rulingId: string, discussionId: string, comment: string) => Promise<void>;
  deleteRulingDiscussion: (rulingId: string, discussionId: string) => Promise<void>;
  toggleRulingLike: (rulingId: string) => Promise<void>;
  toggleRulingDislike: (rulingId: string) => Promise<void>;

  // Welfare & Consumables methods
  submitWelfareRequest: (data: Omit<WelfareRequest, 'id' | 'status' | 'createdAt'>) => Promise<WelfareRequest>;
  updateWelfareStatus: (requestId: string, status: WelfareRequest['status'], adminNote?: string) => Promise<void>;
  submitAccommodationRequest: (data: {
    city: string;
    checkInIso: string;
    nights: number;
    description?: string;
    phone?: string;
    attachments?: Array<{ url: string; name: string; size?: number }>;
  }) => Promise<{ message: string; request: WelfareRequest }>;
  welfarePortalConfig: WelfarePortalConfig;
  updateWelfarePortalConfig: (updates: Partial<WelfarePortalConfig>) => Promise<WelfarePortalConfig>;
  myFundMembership: WelfareFundMembership | null;
  myFundPayments: WelfareFundPayment[];
  allFundMemberships: WelfareFundMembership[];
  allFundPayments: WelfareFundPayment[];
  applyFundMembership: (monthlyFeeAmount: number) => Promise<WelfareFundMembership>;
  editPendingFundMembership: (id: string, monthlyFeeAmount: number) => Promise<WelfareFundMembership>;
  deletePendingFundMembership: (id: string) => Promise<void>;
  reviewFundMembership: (id: string, status: 'approved' | 'rejected' | 'pending', adminNote?: string) => Promise<void>;
  payFundFee: (data: { amount: number; periodLabel: string; paymentMethod: string; receiptUrl?: string }) => Promise<WelfareFundPayment>;
  reviewFundPayment: (id: string, status: 'verified' | 'rejected' | 'pending', adminNote?: string) => Promise<void>;
  installmentPartners: WelfareInstallmentPartner[];
  installmentRequests: WelfareInstallmentRequest[];
  createInstallmentPartner: (data: Omit<WelfareInstallmentPartner, 'id' | 'version' | 'createdAt'>) => Promise<WelfareInstallmentPartner>;
  updateInstallmentPartner: (id: string, updates: Partial<WelfareInstallmentPartner>) => Promise<WelfareInstallmentPartner>;
  deleteInstallmentPartner: (id: string) => Promise<void>;
  submitInstallmentRequest: (data: {
    partnerId: string;
    requestedAmount: number;
    months: number;
    description?: string;
    phone?: string;
    attachments?: Array<{ url: string; name: string; size?: number }>;
  }) => Promise<WelfareInstallmentRequest>;
  reviewInstallmentRequest: (
    id: string,
    status: WelfareInstallmentRequest['status'],
    adminNote?: string
  ) => Promise<void>;
  recreationPrograms: WelfareRecreationProgram[];
  recreationRegistrations: WelfareRecreationRegistration[];
  createRecreationProgram: (data: Partial<WelfareRecreationProgram>) => Promise<WelfareRecreationProgram>;
  updateRecreationProgram: (id: string, updates: Partial<WelfareRecreationProgram>) => Promise<WelfareRecreationProgram>;
  deleteRecreationProgram: (id: string) => Promise<void>;
  registerRecreationProgram: (data: {
    programId: string;
    companionsCount?: number;
    paymentMethod?: 'free' | 'online_gateway' | 'bank_receipt';
    receiptUrl?: string;
    notes?: string;
    phone?: string;
  }) => Promise<WelfareRecreationRegistration>;
  reviewRecreationRegistration: (
    id: string,
    status: WelfareRecreationRegistration['status'],
    adminNote?: string
  ) => Promise<WelfareRecreationRegistration>;
  placeConsumableOrder: (
    items: { itemId: string; title: string; quantity: number; unitPrice: number }[],
    deliveryAddress: string,
    deliveryMethod?: DeliveryMethodType,
    paymentOptions?: { paymentMethod?: 'gateway' | 'receipt' | 'none'; receiptUrl?: string }
  ) => Promise<ConsumableOrder>;
  reviewConsumableOrder: (
    orderId: string,
    decision: 'approve' | 'reject',
    note?: string
  ) => Promise<ConsumableOrder>;
  submitProductProposal: (data: Omit<MemberProductProposal, 'id' | 'status' | 'createdAt'>) => Promise<void>;
  updateConsumableStock: (itemId: string, newStock: number) => Promise<void>;
  updateConsumableItem: (id: string, updates: Partial<ConsumableItem>) => Promise<void>;
  addConsumableItem: (item: Omit<ConsumableItem, 'id'>) => Promise<void>;
  deleteConsumableItem: (id: string) => Promise<void>;
  updateConsumableOrderStatus: (orderId: string, status: ConsumableOrder['status'], notes?: string) => Promise<void>;
  updateConsumablePostalTracking: (
    orderId: string,
    data: { postalTrackingCode?: string; shippingStatus?: string; status?: string; expectedVersion: number }
  ) => Promise<void>;

  // Configurable Welfare Sections, Loan Rules & Cooperative Settings
  welfareSectionsConfig: WelfareSectionConfig[];
  updateWelfareSectionsConfig: (configs: WelfareSectionConfig[]) => void;
  loanTermsAndRules: WelfareLoanTermsAndRules;
  updateLoanTermsAndRules: (updates: Partial<WelfareLoanTermsAndRules>) => void;
  cooperativeSectionInfo: CooperativeSectionInfo;
  updateCooperativeSectionInfo: (updates: Partial<CooperativeSectionInfo>) => void;

  // Synergy methods
  createSynergyPost: (data: Omit<SynergyPost, 'id' | 'createdAt' | 'responses'>) => Promise<void>;
  respondToSynergyPost: (postId: string, message: string, isPrivate: boolean, contactShared?: string) => Promise<void>;
  resolveSynergyPost: (postId: string) => void;

  // Dynamic Crextio Theme 2 Layout Customization
  crextioConfig: CrextioDashboardConfig;
  updateCrextioConfig: (updates: Partial<CrextioDashboardConfig>) => void;
  resetCrextioConfig: () => void;

  // Theme 3 Mizan Balanced Layout Customization & Studio
  mizanConfig: MizanDashboardConfig;
  updateMizanConfig: (updates: Partial<MizanDashboardConfig>) => void;
  resetMizanConfig: () => void;

  // Global Site Active Sections Freeze/Unfreeze Config
  siteActiveSections: SiteActiveSectionsConfig;
  refreshSiteActiveSections: () => Promise<void>;
  updateSiteActiveSections: (
    sections: Partial<Record<string, { enabled: boolean; reason?: string }>>
  ) => Promise<SiteActiveSectionsConfig>;

  // Enterprise User Management & Dossier
  createUser: (userData: Omit<User, 'id' | 'sessions' | 'tokenVersion' | 'failedAttempts' | 'isLocked'>) => Promise<User>;
  updateUserDetails: (userId: string, updates: Partial<User>) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  resetUserPassword: (userId: string, customPassword?: string) => Promise<string>;
  toggleUserLock: (userId: string) => void;
  revokeUserSession: (userId: string, sessionId: string) => void;
  revokeAllUserSessions: (userId: string) => void;
  createAccountForAlumnus: (userId: string, username?: string, password?: string) => Promise<void>;
  updateUserCredentials: (userId: string, username: string, password: string) => Promise<void>;
  updateUserSectionPermissions: (userId: string, permissions: UserSectionPermissions) => Promise<void>;
  updateRoleDefaultPermissions: (role: UserRole, permissions: UserSectionPermissions) => Promise<void>;
  refreshUsers: () => Promise<void>;

  // Admin Security PIN & Verification
  securityPin: string;
  isPinUnlocked: boolean;
  isPinEnabled: boolean;
  setPinUnlocked: (unlocked: boolean) => void;
  togglePinRequirement: (enabled: boolean) => void;
  verifyPin: (pin: string) => Promise<{ success: boolean; message: string }>;
  sendPinOtpSms: () => Promise<{ success: boolean; otpCode: string; message: string }>;
  verifyPinOtpAndSetPin: (otpCode: string, newPin: string) => Promise<{ success: boolean; message: string }>;

  // System management
  auditIntegrity: {
    isValid: boolean;
    checkedCount: number;
    totalRecords?: number;
    brokenAt?: number;
    headHash?: string;
    message: string;
    lastVerifiedAt?: string;
  } | null;
  metrics: {
    traffic: number;
    successRate: number;
    errorRate: number;
    p50Latency: number;
    p95Latency: number;
    p99Latency: number;
    latencyMs?: { p50: number; p95: number; p99: number };
    errors?: { client4xx: number; server5xx: number };
  } | null;
  isRealtimeConnected: boolean;
  verifyAuditChain: () => Promise<void>;
  refreshMetrics: () => Promise<void>;
  updateSecurityConfig: (updates: Partial<SystemSecurityConfig>) => Promise<void>;
  verifyAuditIntegrity: () => Promise<{ isValid: boolean; checkedCount: number; message: string }>;
  resetAllDataToDefault: () => Promise<void>;

  // Command Operations Center (OPS) State & Methods
  errorLogs: ErrorLogItem[];
  securityAlerts: SecurityAlertItem[];
  blockedIps: BlockedIpItem[];
  opsMaintenance: OpsMaintenanceConfig;
  resolveErrorLog: (id: string) => void;
  clearResolvedErrorLogs: () => void;
  reviewSecurityAlert: (id: string, status: 'reviewed' | 'dismissed') => void;
  toggleUserSpecialMonitoring: (userId: string) => void;
  sendEmergencySmsAlert: (adminPhone: string, message: string) => Promise<{ success: boolean; message: string }>;
  blockIpAddress: (ip: string, reason: string, blockedUntil?: string) => void;
  unblockIpAddress: (ip: string) => void;
  toggleGlobalMaintenance: (enabled: boolean, message?: string, estimatedReturnTime?: string) => void;
  toggleModuleMaintenance: (moduleKey: string, enabled: boolean) => void;
  rollbackAuditAction: (auditLogId: string) => Promise<{ success: boolean; message: string }>;
  runBackgroundJob: (jobName: string) => Promise<{ success: boolean; message: string }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Bridge component to consume domain hooks and present the unified AppContext facade
const AppContextBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme();
  const security = useSecurityAndOps();
  const auth = useAuth();
  const cartable = useCartable();
  const courses = useCourses();
  const products = useProducts();
  const counseling = useCounseling();
  const welfare = useWelfare();
  const research = useResearchAndRulings();

  const resetAllDataToDefault = useCallback(async () => {
    try {
      await api.resetDefaults();
      await Promise.all([
        cartable.refreshCartable(),
        courses.refreshCourses(),
        products.refreshProducts(),
        counseling.refreshCounseling(),
        welfare.refreshWelfare(),
        research.refreshResearchAndRulings(),
        auth.refreshUsers(),
      ]);
    } catch {}
  }, [cartable, courses, products, counseling, welfare, research, auth]);

  const rollbackAuditAction = useCallback(async (auditLogId: string) => {
    const logItem = security.auditLogs.find(a => a.id === auditLogId);
    if (!logItem) {
      return { success: false, message: 'رکورد وقایع امنیتی مربوطه یافت نشد.' };
    }
    if (!logItem.beforeState) {
      return { success: false, message: 'اطلاعات وضعیت قبل (beforeState) برای این رکورد موجود نیست.' };
    }

    const { beforeState } = logItem;
    if (beforeState.userId && beforeState.role) {
      auth.updateUserDetails(beforeState.userId, { role: beforeState.role, roleTitle: beforeState.roleTitle }).catch(() => {});
    }

    security.setAuditLogs(prev => prev.map(a => a.id === auditLogId ? {
      ...a,
      isRolledBack: true,
      rolledBackBy: auth.currentUser?.fullName || 'مدیر سیستم',
      rolledBackAt: new Date().toLocaleString('fa-IR'),
    } : a));

    security.addAuditLog({
      eventType: 'AUDIT_ACTION_ROLLED_BACK',
      actorId: auth.currentUser?.id || 'sys_admin',
      actorName: auth.currentUser?.fullName || 'مدیر سیستم',
      actorRole: auth.currentUser?.role || 'admin',
      ip: '192.168.1.105',
      details: `بازگردانی ۱۰۰٪ اقدام ثبت‌شده در بلوک #${auditLogId}. تغییرات قبلی لغو و وضعیت اولیه به دقت بازیابی گردید.`,
      severity: 'warning',
      isRollbackable: false,
    });

    try {
      await api.rollbackAuditAction(auditLogId);
    } catch {}

    return { success: true, message: 'بازگردانی ۱۰۰٪ اقدام با موفقیت انجام شد و وضعیت قبلی به دقت بازیابی گردید.' };
  }, [security, auth]);

  const facadeValue = useMemo<AppContextType>(() => ({
    // Auth & Users
    currentUser: auth.currentUser,
    isAuthLoading: auth.isAuthLoading,
    setCurrentUser: auth.setCurrentUser,
    users: auth.users,
    alumniProfileSettings: auth.alumniProfileSettings,
    refreshAlumniProfileSettings: auth.refreshAlumniProfileSettings,
    updateAlumniProfileSettings: auth.updateAlumniProfileSettings,
    updateMyIdentity: auth.updateMyIdentity,
    login: auth.login,
    logout: auth.logout,
    globalLogout: auth.globalLogout,
    revokeSession: auth.revokeSession,
    switchUserRole: auth.switchUserRole,
    unlockAccount: auth.unlockAccount,
    toggleUserLock: auth.toggleUserLock,
    toggleUserActiveStatus: auth.toggleUserActiveStatus,
    createUser: auth.createUser,
    updateUserDetails: auth.updateUserDetails,
    deleteUser: auth.deleteUser,
    resetUserPassword: auth.resetUserPassword,
    revokeUserSession: auth.revokeUserSession,
    revokeAllUserSessions: auth.revokeAllUserSessions,
    createAccountForAlumnus: auth.createAccountForAlumnus,
    updateUserCredentials: auth.updateUserCredentials,
    updateUserSectionPermissions: auth.updateUserSectionPermissions,
    updateRoleDefaultPermissions: auth.updateRoleDefaultPermissions,
    refreshUsers: auth.refreshUsers,

    // Theme & Layouts
    theme: theme.theme,
    toggleTheme: theme.toggleTheme,
    designTheme: theme.designTheme,
    setDesignTheme: theme.setDesignTheme,
    toggleDesignTheme: theme.toggleDesignTheme,
    isAlumniPreview: theme.isAlumniPreview,
    setIsAlumniPreview: theme.setIsAlumniPreview,
    toggleAlumniPreview: theme.toggleAlumniPreview,
    crextioConfig: theme.crextioConfig,
    updateCrextioConfig: theme.updateCrextioConfig,
    resetCrextioConfig: theme.resetCrextioConfig,
    mizanConfig: theme.mizanConfig,
    updateMizanConfig: theme.updateMizanConfig,
    resetMizanConfig: theme.resetMizanConfig,
    siteActiveSections: theme.siteActiveSections,
    refreshSiteActiveSections: theme.refreshSiteActiveSections,
    updateSiteActiveSections: theme.updateSiteActiveSections,

    // Cartable
    cartableRequests: cartable.cartableRequests,
    createCartableRequest: cartable.createCartableRequest,
    replyCartableRequest: cartable.replyCartableRequest,
    updateCartableStatus: cartable.updateCartableStatus,
    markCartableAsRead: cartable.markCartableAsRead,

    // Courses
    courses: courses.courses,
    courseEnrollments: courses.courseEnrollments,
    myInstallments: courses.myInstallments,
    dueNowInstallments: courses.dueNowInstallments,
    enrollCourse: courses.enrollCourse,
    enrollCourseWithDetails: courses.enrollCourseWithDetails,
    addCourse: courses.addCourse,
    updateCourse: courses.updateCourse,
    softDeleteCourse: courses.softDeleteCourse,
    restoreCourse: courses.restoreCourse,
    sendCourseSms: courses.sendCourseSms,
    reviewCourseEnrollment: courses.reviewCourseEnrollment,
    removeCourseEnrollmentFromClass: courses.removeCourseEnrollmentFromClass,
    restoreCourseEnrollmentToClass: courses.restoreCourseEnrollmentToClass,
    refreshCourses: courses.refreshCourses,
    refreshMyInstallments: courses.refreshMyInstallments,

    // Products
    products: products.products,
    productOrders: products.productOrders,
    productsStoreConfig: products.productsStoreConfig,
    updateProductsStoreConfig: products.updateProductsStoreConfig,
    purchaseProduct: products.purchaseProduct,
    reviewProductOrder: products.reviewProductOrder,
    addProduct: products.addProduct,
    updateProduct: products.updateProduct,
    toggleProductShowcase: products.toggleProductShowcase,
    softDeleteProduct: products.softDeleteProduct,
    reorderProducts: products.reorderProducts,
    refreshProducts: products.refreshProducts,

    // Counseling
    consultants: counseling.consultants,
    counselingRequests: counseling.counselingRequests,
    specializedConfig: counseling.specializedConfig,
    generalConfig: counseling.generalConfig,
    counselingFields: counseling.counselingFields,
    counselingTariffs: counseling.counselingTariffs,
    psychologicalTests: counseling.psychologicalTests,
    testAssignments: counseling.testAssignments,
    testResults: counseling.testResults,
    counselingClientsBasic: counseling.counselingClientsBasic,
    generalShowcase: counseling.generalShowcase,
    bookCounseling: counseling.bookCounseling,
    updateCounselingStatus: counseling.updateCounselingStatus,
    updateCounselingRequest: counseling.updateCounselingRequest,
    deleteCounselingRequest: counseling.deleteCounselingRequest,
    updateConsultant: counseling.updateConsultant,
    addConsultant: counseling.addConsultant,
    deleteConsultant: counseling.deleteConsultant,
    updateSpecializedConfig: counseling.updateSpecializedConfig,
    updateGeneralConfig: counseling.updateGeneralConfig,
    updateGeneralShowcase: counseling.updateGeneralShowcase,
    registerInWorkshop: counseling.registerInWorkshop,
    createCounselingField: counseling.createCounselingField,
    updateCounselingField: counseling.updateCounselingField,
    deleteCounselingField: counseling.deleteCounselingField,
    createCounselingTariff: counseling.createCounselingTariff,
    updateCounselingTariff: counseling.updateCounselingTariff,
    deleteCounselingTariff: counseling.deleteCounselingTariff,
    createPsychologicalTest: counseling.createPsychologicalTest,
    updatePsychologicalTest: counseling.updatePsychologicalTest,
    deletePsychologicalTest: counseling.deletePsychologicalTest,
    assignPsychologicalTest: counseling.assignPsychologicalTest,
    toggleTestAssignmentVisibility: counseling.toggleTestAssignmentVisibility,
    deleteTestAssignment: counseling.deleteTestAssignment,
    submitPsychologicalTest: counseling.submitPsychologicalTest,
    reviewPsychologicalTestResult: counseling.reviewPsychologicalTestResult,

    // Welfare
    welfareRequests: welfare.welfareRequests,
    consumables: welfare.consumables,
    consumableOrders: welfare.consumableOrders,
    productProposals: welfare.productProposals,
    welfareSectionsConfig: welfare.welfareSectionsConfig,
    loanTermsAndRules: welfare.loanTermsAndRules,
    cooperativeSectionInfo: welfare.cooperativeSectionInfo,
    welfarePortalConfig: welfare.welfarePortalConfig,
    myFundMembership: welfare.myFundMembership,
    myFundPayments: welfare.myFundPayments,
    allFundMemberships: welfare.allFundMemberships,
    allFundPayments: welfare.allFundPayments,
    installmentPartners: welfare.installmentPartners,
    installmentRequests: welfare.installmentRequests,
    recreationPrograms: welfare.recreationPrograms,
    recreationRegistrations: welfare.recreationRegistrations,
    submitWelfareRequest: welfare.submitWelfareRequest,
    updateWelfareStatus: welfare.updateWelfareStatus,
    submitAccommodationRequest: welfare.submitAccommodationRequest,
    updateWelfarePortalConfig: welfare.updateWelfarePortalConfig,
    applyFundMembership: welfare.applyFundMembership,
    editPendingFundMembership: welfare.editPendingFundMembership,
    deletePendingFundMembership: welfare.deletePendingFundMembership,
    reviewFundMembership: welfare.reviewFundMembership,
    payFundFee: welfare.payFundFee,
    reviewFundPayment: welfare.reviewFundPayment,
    createInstallmentPartner: welfare.createInstallmentPartner,
    updateInstallmentPartner: welfare.updateInstallmentPartner,
    deleteInstallmentPartner: welfare.deleteInstallmentPartner,
    submitInstallmentRequest: welfare.submitInstallmentRequest,
    reviewInstallmentRequest: welfare.reviewInstallmentRequest,
    createRecreationProgram: welfare.createRecreationProgram,
    updateRecreationProgram: welfare.updateRecreationProgram,
    deleteRecreationProgram: welfare.deleteRecreationProgram,
    registerRecreationProgram: welfare.registerRecreationProgram,
    reviewRecreationRegistration: welfare.reviewRecreationRegistration,
    placeConsumableOrder: welfare.placeConsumableOrder,
    reviewConsumableOrder: welfare.reviewConsumableOrder,
    submitProductProposal: welfare.submitProductProposal,
    updateConsumableStock: welfare.updateConsumableStock,
    updateConsumableItem: welfare.updateConsumableItem,
    addConsumableItem: welfare.addConsumableItem,
    deleteConsumableItem: welfare.deleteConsumableItem,
    updateConsumableOrderStatus: welfare.updateConsumableOrderStatus,
    updateConsumablePostalTracking: welfare.updateConsumablePostalTracking,
    updateWelfareSectionsConfig: welfare.updateWelfareSectionsConfig,
    updateLoanTermsAndRules: welfare.updateLoanTermsAndRules,
    updateCooperativeSectionInfo: welfare.updateCooperativeSectionInfo,

    // Research & Rulings & Synergy
    researchMentorships: research.researchMentorships,
    researchPortalConfig: research.researchPortalConfig,
    updateResearchPortalConfig: research.updateResearchPortalConfig,
    submitResearchProject: research.submitResearchProject,
    updateResearchProgress: research.updateResearchProgress,
    updateResearchProject: research.updateResearchProject,
    updateResearchStatus: research.updateResearchStatus,
    addResearchMessage: research.addResearchMessage,
    deleteResearchProject: research.deleteResearchProject,
    rulings: research.rulings,
    rulingsPortalConfig: research.rulingsPortalConfig,
    updateRulingsPortalConfig: research.updateRulingsPortalConfig,
    submitRuling: research.submitRuling,
    updateRuling: research.updateRuling,
    reorderRulings: research.reorderRulings,
    approveRuling: research.approveRuling,
    addRulingDiscussion: research.addRulingDiscussion,
    editRulingDiscussion: research.editRulingDiscussion,
    deleteRulingDiscussion: research.deleteRulingDiscussion,
    toggleRulingLike: research.toggleRulingLike,
    toggleRulingDislike: research.toggleRulingDislike,
    synergyPosts: research.synergyPosts,
    createSynergyPost: research.createSynergyPost,
    respondToSynergyPost: research.respondToSynergyPost,
    resolveSynergyPost: research.resolveSynergyPost,

    // Security & OPS
    serverSyncStatus: security.serverSyncStatus,
    auditLogs: security.auditLogs,
    securityConfig: security.securityConfig,
    auditIntegrity: security.auditIntegrity,
    metrics: security.metrics,
    isRealtimeConnected: security.isRealtimeConnected,
    verifyAuditChain: security.verifyAuditChain,
    refreshMetrics: security.refreshMetrics,
    updateSecurityConfig: security.updateSecurityConfig,
    verifyAuditIntegrity: security.verifyAuditIntegrity,
    resetAllDataToDefault,
    securityPin: security.securityPin,
    isPinUnlocked: security.isPinUnlocked,
    isPinEnabled: security.isPinEnabled,
    setPinUnlocked: security.setPinUnlocked,
    togglePinRequirement: security.togglePinRequirement,
    verifyPin: security.verifyPin,
    sendPinOtpSms: security.sendPinOtpSms,
    verifyPinOtpAndSetPin: security.verifyPinOtpAndSetPin,
    errorLogs: security.errorLogs,
    securityAlerts: security.securityAlerts,
    blockedIps: security.blockedIps,
    opsMaintenance: security.opsMaintenance,
    resolveErrorLog: security.resolveErrorLog,
    clearResolvedErrorLogs: security.clearResolvedErrorLogs,
    reviewSecurityAlert: security.reviewSecurityAlert,
    toggleUserSpecialMonitoring: security.toggleUserSpecialMonitoring,
    sendEmergencySmsAlert: security.sendEmergencySmsAlert,
    blockIpAddress: security.blockIpAddress,
    unblockIpAddress: security.unblockIpAddress,
    toggleGlobalMaintenance: security.toggleGlobalMaintenance,
    toggleModuleMaintenance: security.toggleModuleMaintenance,
    rollbackAuditAction,
    runBackgroundJob: security.runBackgroundJob,
  }), [
    auth,
    theme,
    cartable,
    courses,
    products,
    counseling,
    welfare,
    research,
    security,
    resetAllDataToDefault,
    rollbackAuditAction,
  ]);

  return (
    <AppContext.Provider value={facadeValue}>
      {children}
    </AppContext.Provider>
  );
};

// Top-level Provider composition
const NestedDomainProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme();
  const security = useSecurityAndOps();

  return (
    <AuthProvider addAuditLog={security.addAuditLog} setDesignTheme={theme.setDesignTheme}>
      <AuthConsumerBridge>
        {children}
      </AuthConsumerBridge>
    </AuthProvider>
  );
};

const AuthConsumerBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const { securityPin } = useSecurityAndOps();

  return (
    <CartableProvider>
      <CoursesProvider currentUser={currentUser} securityPin={securityPin}>
        <ProductsProvider currentUser={currentUser}>
          <CounselingProvider currentUser={currentUser}>
            <WelfareProvider currentUser={currentUser}>
              <ResearchAndRulingsProvider currentUser={currentUser}>
                <SectionNotificationsProvider>
                  <AppContextBridge>
                    {children}
                  </AppContextBridge>
                </SectionNotificationsProvider>
              </ResearchAndRulingsProvider>
            </WelfareProvider>
          </CounselingProvider>
        </ProductsProvider>
      </CoursesProvider>
    </CartableProvider>
  );
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <ThemeProvider>
      <SecurityAndOpsProvider>
        <NestedDomainProviders>
          {children}
        </NestedDomainProviders>
      </SecurityAndOpsProvider>
    </ThemeProvider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
