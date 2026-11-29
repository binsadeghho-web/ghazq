import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Users,
  ShoppingBag,
  GraduationCap,
  BookOpen,
  Gift,
  Eye,
  EyeOff,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
  Lock,
  Check,
  Search,
  RefreshCw,
  UserCheck,
  Scale,
  FileText,
  Building2,
  Wallet,
  Crown,
} from 'lucide-react';
import {
  User,
  UserRole,
  AppSectionId,
  PermissionAccessLevel,
  UserSectionPermissions,
  RoleSubSectionPermissions,
} from '../../types';
import {
  NINE_ORGANIZATIONAL_ROLES,
  DEFAULT_ROLE_POLICIES,
  useRbacPolicies,
  isSuperAdminRole,
  canConfigureCustomerAndAlumniVisibility,
  canActorEditRolePolicy,
  canActorAssignTargetRole,
  canActorManageTargetUser,
} from '../../utils/rbacPolicy';
import { api } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';

export const ALL_CONFIGURABLE_SECTIONS: {
  id: AppSectionId;
  title: string;
  category: string;
  accentBg: string;
  accentText: string;
  icon: any;
}[] = [
  { id: 'dashboard', title: 'داشبورد و ویترین اصلی', category: 'هسته سامانه', accentBg: 'bg-emerald-50 dark:bg-emerald-950/50', accentText: 'text-emerald-700 dark:text-emerald-300', icon: Sparkles },
  { id: 'cartable', title: 'کارتابل خدمات اداری و استعلامات', category: 'خدمات اعضا', accentBg: 'bg-sky-50 dark:bg-sky-950/50', accentText: 'text-sky-700 dark:text-sky-300', icon: FileText },
  { id: 'courses', title: 'دوره‌ها و کارگاه‌های آموزشی', category: 'آموزش و پژوهش', accentBg: 'bg-violet-50 dark:bg-violet-950/50', accentText: 'text-violet-700 dark:text-violet-300', icon: GraduationCap },
  { id: 'products', title: 'کتب و محصولات انتشارات', category: 'آموزش و پژوهش', accentBg: 'bg-amber-50 dark:bg-amber-950/50', accentText: 'text-amber-700 dark:text-amber-300', icon: BookOpen },
  { id: 'counseling', title: 'خدمات روانشناختی و مشاوره', category: 'خدمات اعضا', accentBg: 'bg-teal-50 dark:bg-teal-950/50', accentText: 'text-teal-700 dark:text-teal-300', icon: Users },
  { id: 'specialized_counseling', title: 'مشاوره تخصصی شغلی و تحصیلی', category: 'خدمات اعضا', accentBg: 'bg-indigo-50 dark:bg-indigo-950/50', accentText: 'text-indigo-700 dark:text-indigo-300', icon: Scale },
  { id: 'research', title: 'خدمات پژوهشی و مقاله', category: 'آموزش و پژوهش', accentBg: 'bg-orange-50 dark:bg-orange-950/50', accentText: 'text-orange-700 dark:text-orange-300', icon: Scale },
  { id: 'rulings', title: 'تالار نقد و مباحثه آراء قضایی', category: 'آموزش و پژوهش', accentBg: 'bg-cyan-50 dark:bg-cyan-950/50', accentText: 'text-cyan-700 dark:text-cyan-300', icon: Scale },
  { id: 'welfare', title: 'تسهیلات رفاهی و تعاونی', category: 'رفاهی و مالی', accentBg: 'bg-emerald-50 dark:bg-emerald-950/50', accentText: 'text-emerald-700 dark:text-emerald-300', icon: Building2 },
  { id: 'synergy', title: 'دیوار هم‌افزایی و تجارب', category: 'خدمات اعضا', accentBg: 'bg-pink-50 dark:bg-pink-950/50', accentText: 'text-pink-700 dark:text-pink-300', icon: Users },
  { id: 'finance', title: 'امور مالی و حسابداری', category: 'رفاهی و مالی', accentBg: 'bg-amber-50 dark:bg-amber-950/50', accentText: 'text-amber-700 dark:text-amber-300', icon: Wallet },
  { id: 'alumni', title: 'بانک جامع کاربران و دانش‌آموختگان', category: 'مدیریتی', accentBg: 'bg-teal-50 dark:bg-teal-950/50', accentText: 'text-teal-700 dark:text-teal-300', icon: GraduationCap },
  { id: 'users', title: 'مدیریت کاربران و نقش‌ها', category: 'مدیریتی', accentBg: 'bg-purple-50 dark:bg-purple-950/50', accentText: 'text-purple-700 dark:text-purple-300', icon: ShieldCheck },
  { id: 'admin', title: 'مرکز مدیریت و تنظیمات کلان', category: 'مدیریتی', accentBg: 'bg-rose-50 dark:bg-rose-950/50', accentText: 'text-rose-700 dark:text-rose-300', icon: ShieldCheck },
  { id: 'site_sections', title: 'تنظیمات بخش‌های فعال سایت', category: 'مدیریتی', accentBg: 'bg-emerald-50 dark:bg-emerald-950/50', accentText: 'text-emerald-700 dark:text-emerald-300', icon: SlidersHorizontal },
];

export const PERMISSION_SEGMENTS: {
  value: PermissionAccessLevel;
  shortLabel: string;
  fullLabel: string;
  activeClass: string;
  inactiveClass: string;
}[] = [
  {
    value: 'manage_all',
    shortLabel: 'ویرایش کامل',
    fullLabel: 'مشاهده و ویرایش کامل (کل اطلاعات)',
    activeClass: 'bg-emerald-700 text-white border-emerald-700 shadow-2xs',
    inactiveClass: 'text-stone-600 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-800',
  },
  {
    value: 'view_all',
    shortLabel: 'فقط مشاهده',
    fullLabel: 'فقط مشاهده کل اطلاعات (بدون ویرایش)',
    activeClass: 'bg-sky-700 text-white border-sky-700 shadow-2xs',
    inactiveClass: 'text-stone-600 dark:text-stone-300 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-800',
  },
  {
    value: 'manage_own',
    shortLabel: 'ویرایش خود',
    fullLabel: 'مشاهده و ثبت/ویرایش اطلاعات خود',
    activeClass: 'bg-amber-600 text-white border-amber-600 shadow-2xs',
    inactiveClass: 'text-stone-600 dark:text-stone-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-800',
  },
  {
    value: 'view_own',
    shortLabel: 'مشاهده خود',
    fullLabel: 'فقط مشاهده اطلاعات شخصی خود',
    activeClass: 'bg-teal-700 text-white border-teal-700 shadow-2xs',
    inactiveClass: 'text-stone-600 dark:text-stone-300 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:text-teal-800',
  },
  {
    value: 'none',
    shortLabel: 'عدم دسترسی',
    fullLabel: 'عدم دسترسی (حذف کامل از منو و مسدود در سرور)',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-2xs',
    inactiveClass: 'text-stone-600 dark:text-stone-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700',
  },
];

const ROLE_CARD_PALETTES: Record<
  string,
  {
    cardBg: string;
    selectedBg: string;
    numBadge: string;
    selectedNumBadge: string;
    titleColor: string;
    countText: string;
  }
> = {
  admin: {
    cardBg: 'bg-purple-50/70 dark:bg-purple-950/25 border-purple-200 dark:border-purple-800/70 hover:border-purple-400',
    selectedBg: 'bg-gradient-to-br from-purple-900 via-indigo-950 to-slate-900 text-white border-purple-500 ring-2 ring-purple-500/30',
    numBadge: 'bg-purple-100 dark:bg-purple-900/70 text-purple-900 dark:text-purple-200',
    selectedNumBadge: 'bg-amber-400 text-stone-950',
    titleColor: 'text-purple-950 dark:text-purple-100',
    countText: 'text-purple-700 dark:text-purple-300',
  },
  general_observer: {
    cardBg: 'bg-sky-50/70 dark:bg-sky-950/25 border-sky-200 dark:border-sky-800/70 hover:border-sky-400',
    selectedBg: 'bg-gradient-to-br from-sky-900 via-cyan-950 to-slate-900 text-white border-sky-500 ring-2 ring-sky-500/30',
    numBadge: 'bg-sky-100 dark:bg-sky-900/70 text-sky-900 dark:text-sky-200',
    selectedNumBadge: 'bg-sky-300 text-stone-950',
    titleColor: 'text-sky-950 dark:text-sky-100',
    countText: 'text-sky-700 dark:text-sky-300',
  },
  alumni_manager: {
    cardBg: 'bg-emerald-50/80 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400',
    selectedBg: 'bg-gradient-to-br from-emerald-900 via-teal-950 to-slate-900 text-white border-emerald-500 ring-2 ring-emerald-500/30',
    numBadge: 'bg-emerald-100 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-200',
    selectedNumBadge: 'bg-amber-400 text-stone-950',
    titleColor: 'text-emerald-950 dark:text-emerald-100',
    countText: 'text-emerald-700 dark:text-emerald-300',
  },
  admin_finance_officer: {
    cardBg: 'bg-amber-50/75 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800/70 hover:border-amber-400',
    selectedBg: 'bg-gradient-to-br from-amber-900 via-stone-900 to-slate-900 text-white border-amber-500 ring-2 ring-amber-500/30',
    numBadge: 'bg-amber-100 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200',
    selectedNumBadge: 'bg-amber-300 text-stone-950',
    titleColor: 'text-amber-950 dark:text-amber-100',
    countText: 'text-amber-800 dark:text-amber-300',
  },
  education_deputy: {
    cardBg: 'bg-indigo-50/70 dark:bg-indigo-950/25 border-indigo-200 dark:border-indigo-800/70 hover:border-indigo-400',
    selectedBg: 'bg-gradient-to-br from-indigo-900 via-blue-950 to-slate-900 text-white border-indigo-500 ring-2 ring-indigo-500/30',
    numBadge: 'bg-indigo-100 dark:bg-indigo-900/70 text-indigo-900 dark:text-indigo-200',
    selectedNumBadge: 'bg-indigo-300 text-stone-950',
    titleColor: 'text-indigo-950 dark:text-indigo-100',
    countText: 'text-indigo-700 dark:text-indigo-300',
  },
  cultural_educational_officer: {
    cardBg: 'bg-teal-50/75 dark:bg-teal-950/25 border-teal-200 dark:border-teal-800/70 hover:border-teal-400',
    selectedBg: 'bg-gradient-to-br from-teal-900 via-emerald-950 to-slate-900 text-white border-teal-500 ring-2 ring-teal-500/30',
    numBadge: 'bg-teal-100 dark:bg-teal-900/70 text-teal-900 dark:text-teal-200',
    selectedNumBadge: 'bg-teal-300 text-stone-950',
    titleColor: 'text-teal-950 dark:text-teal-100',
    countText: 'text-teal-700 dark:text-teal-300',
  },
  research_deputy: {
    cardBg: 'bg-orange-50/75 dark:bg-orange-950/25 border-orange-200 dark:border-orange-800/70 hover:border-orange-400',
    selectedBg: 'bg-gradient-to-br from-orange-900 via-amber-950 to-slate-900 text-white border-orange-500 ring-2 ring-orange-500/30',
    numBadge: 'bg-orange-100 dark:bg-orange-900/70 text-orange-900 dark:text-orange-200',
    selectedNumBadge: 'bg-orange-300 text-stone-950',
    titleColor: 'text-orange-950 dark:text-orange-100',
    countText: 'text-orange-800 dark:text-orange-300',
  },
  psychologist_counselor: {
    cardBg: 'bg-fuchsia-50/70 dark:bg-fuchsia-950/25 border-fuchsia-200 dark:border-fuchsia-800/70 hover:border-fuchsia-400',
    selectedBg: 'bg-gradient-to-br from-fuchsia-900 via-purple-950 to-slate-900 text-white border-fuchsia-500 ring-2 ring-fuchsia-500/30',
    numBadge: 'bg-fuchsia-100 dark:bg-fuchsia-900/70 text-fuchsia-900 dark:text-fuchsia-200',
    selectedNumBadge: 'bg-fuchsia-300 text-stone-950',
    titleColor: 'text-fuchsia-950 dark:text-fuchsia-100',
    countText: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
  alumni: {
    cardBg: 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/60 hover:border-emerald-400',
    selectedBg: 'bg-gradient-to-br from-[#071E17] via-emerald-900 to-teal-950 text-white border-emerald-500 ring-2 ring-emerald-500/30',
    numBadge: 'bg-emerald-100 dark:bg-emerald-900/70 text-emerald-900 dark:text-emerald-200',
    selectedNumBadge: 'bg-[#F3D078] text-stone-950',
    titleColor: 'text-emerald-950 dark:text-emerald-100',
    countText: 'text-emerald-700 dark:text-emerald-300',
  },
  customer: {
    cardBg: 'bg-rose-50/70 dark:bg-rose-950/25 border-rose-200 dark:border-rose-800/70 hover:border-rose-400',
    selectedBg: 'bg-gradient-to-br from-rose-900 via-pink-950 to-slate-900 text-white border-rose-500 ring-2 ring-rose-500/30',
    numBadge: 'bg-rose-100 dark:bg-rose-900/70 text-rose-900 dark:text-rose-200',
    selectedNumBadge: 'bg-rose-300 text-stone-950',
    titleColor: 'text-rose-950 dark:text-rose-100',
    countText: 'text-rose-700 dark:text-rose-300',
  },
};

interface RoleAndCustomerAccessCenterProps {
  currentUser: User | null;
  users: User[];
  onRefreshUsers: () => Promise<void>;
}

export const RoleAndCustomerAccessCenter: React.FC<RoleAndCustomerAccessCenterProps> = ({
  currentUser,
  users,
  onRefreshUsers,
}) => {
  const { rolePolicies, refreshPolicies } = useRbacPolicies();
  const isSuperAdmin = isSuperAdminRole(currentUser?.role);
  const canManageCustomerAndAlumni = canConfigureCustomerAndAlumniVisibility(currentUser);

  const [activeTab, setActiveTab] = useState<'roles_matrix' | 'customer_showcase' | 'bulk_assign'>('roles_matrix');
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    isSuperAdmin ? 'alumni_manager' : 'admin_finance_officer'
  );
  const [savingSectionId, setSavingSectionId] = useState<string | null>(null);
  const [savingRole, setSavingRole] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Customer Item Visibility State
  const [customerCourses, setCustomerCourses] = useState<
    Array<{ id: string; title: string; instructor: string; price: number; visibleToCustomer: boolean }>
  >([]);
  const [customerProducts, setCustomerProducts] = useState<
    Array<{ id: string; title: string; formatTitle: string; price: number; visibleToCustomer: boolean }>
  >([]);
  const [customerConsumables, setCustomerConsumables] = useState<
    Array<{ id: string; title: string; category: string; cooperativePrice: number; visibleToCustomer: boolean }>
  >([]);
  const [loadingCustomerItems, setLoadingCustomerItems] = useState(false);

  // Bulk Role Assignment State
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [targetBulkRole, setTargetBulkRole] = useState<UserRole>(
    isSuperAdmin ? 'alumni_manager' : 'education_deputy'
  );
  const [bulkSearch, setBulkSearch] = useState('');
  const [applyingBulk, setApplyingBulk] = useState(false);

  const loadCustomerVisibilityItems = useCallback(async () => {
    setLoadingCustomerItems(true);
    try {
      const res = await api.getRbacPolicies();
      if (res?.customerVisibility) {
        setCustomerCourses(res.customerVisibility.courses || []);
        setCustomerProducts(res.customerVisibility.products || []);
        setCustomerConsumables(res.customerVisibility.consumables || []);
      }
    } catch {
      // Fallback
    } finally {
      setLoadingCustomerItems(false);
    }
  }, []);

  useEffect(() => {
    loadCustomerVisibilityItems();
  }, [loadCustomerVisibilityItems]);

  const currentRolePolicy =
    rolePolicies[selectedRole] || DEFAULT_ROLE_POLICIES[selectedRole] || DEFAULT_ROLE_POLICIES.alumni;

  const canEditSelectedRole = canActorEditRolePolicy(currentUser?.role, selectedRole);

  // Quick stats for the selected role's permissions
  const roleStats = useMemo(() => {
    let fullEdit = 0;
    let viewOnly = 0;
    let ownScope = 0;
    let blocked = 0;
    for (const sec of ALL_CONFIGURABLE_SECTIONS) {
      const lvl = currentRolePolicy.sectionPermissions?.[sec.id] || 'none';
      if (lvl === 'manage_all') fullEdit++;
      else if (lvl === 'view_all') viewOnly++;
      else if (lvl === 'manage_own' || lvl === 'view_own') ownScope++;
      else blocked++;
    }
    return { fullEdit, viewOnly, ownScope, blocked };
  }, [currentRolePolicy]);

  if (!canManageCustomerAndAlumni && !isSuperAdmin) {
    return null;
  }

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleUpdateRoleSectionPermission = async (
    sectionId: AppSectionId,
    level: PermissionAccessLevel
  ) => {
    if (!canEditSelectedRole) return;
    setSavingRole(true);
    setSavingSectionId(sectionId);
    try {
      const nextSections: UserSectionPermissions = {
        ...currentRolePolicy.sectionPermissions,
        [sectionId]: level,
      };
      const res = await api.updateRbacRolePolicy(selectedRole, {
        sectionPermissions: nextSections as Record<string, string>,
        subSectionPermissions: currentRolePolicy.subSectionPermissions as Record<string, boolean>,
      });
      await refreshPolicies();
      await onRefreshUsers();
      showToast(res.message || 'سطح دسترسی نقش با موفقیت در پایگاه داده ذخیره شد.');
    } catch (err: any) {
      showToast(`خطا: ${err?.message || err}`);
    } finally {
      setSavingRole(false);
      setSavingSectionId(null);
    }
  };

  const handleUpdateRoleSubSection = async (
    subKey: keyof RoleSubSectionPermissions,
    enabled: boolean
  ) => {
    if (!canEditSelectedRole) return;
    setSavingRole(true);
    try {
      const nextSub: RoleSubSectionPermissions = {
        ...(currentRolePolicy.subSectionPermissions || {
          welfare_loans: true,
          welfare_accommodations: true,
          welfare_cooperative: true,
        }),
        [subKey]: enabled,
      };
      const res = await api.updateRbacRolePolicy(selectedRole, {
        sectionPermissions: currentRolePolicy.sectionPermissions as Record<string, string>,
        subSectionPermissions: nextSub as Record<string, boolean>,
      });
      await refreshPolicies();
      showToast(res.message || 'دسترسی زیربخش رفاهی ذخیره شد.');
    } catch (err: any) {
      showToast(`خطا: ${err?.message || err}`);
    } finally {
      setSavingRole(false);
    }
  };

  const handleApplyResearchDeputyStrictPreset = async () => {
    if (!canActorEditRolePolicy(currentUser?.role, 'research_deputy')) return;
    setSavingRole(true);
    try {
      const strictResearchPermissions: UserSectionPermissions = {
        dashboard: 'view_all',
        cartable: 'none',
        courses: 'none',
        products: 'none',
        counseling: 'manage_all',
        specialized_counseling: 'manage_all',
        research: 'manage_all',
        rulings: 'none',
        welfare: 'none',
        synergy: 'none',
        finance: 'none',
        alumni: 'none',
        users: 'none',
        admin: 'none',
        site_sections: 'none',
      };
      await api.updateRbacRolePolicy('research_deputy', {
        sectionPermissions: strictResearchPermissions as Record<string, string>,
      });
      await refreshPolicies();
      await onRefreshUsers();
      showToast('معاون پژوهشی منحصراً به «خدمات پژوهشی» و «مشاوره تخصصی» محدود شد.');
    } catch (err: any) {
      showToast(`خطا: ${err?.message || err}`);
    } finally {
      setSavingRole(false);
    }
  };

  const handleRestoreRoleDefault = async () => {
    if (!canEditSelectedRole) return;
    setSavingRole(true);
    try {
      const def = DEFAULT_ROLE_POLICIES[selectedRole];
      await api.updateRbacRolePolicy(selectedRole, {
        sectionPermissions: def.sectionPermissions as Record<string, string>,
        subSectionPermissions: def.subSectionPermissions as Record<string, boolean>,
      });
      await refreshPolicies();
      await onRefreshUsers();
      showToast(`دسترسی‌های پیش‌فرض نقش «${def.roleTitle}» بازنشانی گردید.`);
    } catch (err: any) {
      showToast(`خطا: ${err?.message || err}`);
    } finally {
      setSavingRole(false);
    }
  };

  const handleToggleItemVisibility = async (
    entityType: 'course' | 'product' | 'consumable',
    itemId: string,
    nextVisible: boolean
  ) => {
    try {
      const res = await api.toggleCustomerItemVisibility({
        entityType,
        itemId,
        visibleToCustomer: nextVisible,
      });
      if (entityType === 'course') {
        setCustomerCourses(prev =>
          prev.map(c => (c.id === itemId ? { ...c, visibleToCustomer: nextVisible } : c))
        );
      } else if (entityType === 'product') {
        setCustomerProducts(prev =>
          prev.map(p => (p.id === itemId ? { ...p, visibleToCustomer: nextVisible } : p))
        );
      } else if (entityType === 'consumable') {
        setCustomerConsumables(prev =>
          prev.map(w => (w.id === itemId ? { ...w, visibleToCustomer: nextVisible } : w))
        );
      }
      showToast(res.message);
    } catch (err: any) {
      showToast(`خطا در تغییر نمایش آیتم: ${err?.message || err}`);
    }
  };

  const handleBulkAssignRole = async () => {
    if (selectedUserIds.length === 0) {
      showToast('لطفاً ابتدا حداقل یک کاربر را از فهرست انتخاب نمایید.');
      return;
    }
    setApplyingBulk(true);
    try {
      const roleMeta = NINE_ORGANIZATIONAL_ROLES.find(r => r.id === targetBulkRole);
      const res = await api.bulkAssignUsersRole({
        userIds: selectedUserIds,
        role: targetBulkRole,
        roleTitle: roleMeta?.title,
        applyRoleDefaultPermissions: true,
      });
      setSelectedUserIds([]);
      await onRefreshUsers();
      showToast(res.message);
    } catch (err: any) {
      showToast(`خطا در تخصیص گروهی نقش: ${err?.message || err}`);
    } finally {
      setApplyingBulk(false);
    }
  };

  const assignableRoles = NINE_ORGANIZATIONAL_ROLES.filter(r =>
    canActorAssignTargetRole(currentUser?.role, r.id)
  );

  const filteredBulkUsers = users.filter(u => {
    if (!canActorManageTargetUser(currentUser, u, 'change_role')) return false;
    if (!bulkSearch.trim()) return true;
    const q = bulkSearch.toLowerCase();
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.nationalId.includes(q) ||
      (u.roleTitle && u.roleTitle.toLowerCase().includes(q))
    );
  });

  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xs p-4 sm:p-5 space-y-4" dir="rtl">
      {/* Compact Header & Navigation Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#071E17] via-emerald-900 to-teal-900 text-[#F3D078] flex items-center justify-center shadow-xs shrink-0">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100">
              مرکز فرماندهی نقش‌های سازمانی، سطوح دسترسی و ویترین مشتریان
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
              ادمین اصلی و مدیر دانش‌آموختگان بالاترین سطح دسترسی را دارند؛ تعیین مدیر دانش‌آموختگان و تغییر دسترسی او منحصراً در اختیار ادمین اصلی است.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F4EE] dark:bg-stone-800 p-1 rounded-xl border border-stone-200 dark:border-stone-700 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('roles_matrix')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'roles_matrix'
                ? 'bg-[#071E17] text-[#F3D078] shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-700'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ماتریس نقش‌ها و دسترسی‌ها</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('customer_showcase')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'customer_showcase'
                ? 'bg-[#071E17] text-[#F3D078] shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-700'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>ویترین کاربران مشتری</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bulk_assign')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'bulk_assign'
                ? 'bg-[#071E17] text-[#F3D078] shadow-2xs'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-700'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>تخصیص گروهی نقش</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 text-xs font-extrabold flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              className="text-emerald-700 dark:text-emerald-300 hover:underline text-[11px] cursor-pointer"
            >
              بستن
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================
          TAB 1: COMPACT COLOR-CODED ROLE CARDS & SEGMENTED ACCESS MATRIX
          ======================================================================== */}
      {activeTab === 'roles_matrix' && (
        <div className="space-y-4">
          {/* Compact 5-Column Grid of Organizational Roles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {NINE_ORGANIZATIONAL_ROLES.map(roleItem => {
              const count = users.filter(u =>
                roleItem.id === 'admin'
                  ? u.role === 'admin' || u.role === 'super_admin'
                  : u.role === roleItem.id
              ).length;
              const isSelected = selectedRole === roleItem.id;
              const palette = ROLE_CARD_PALETTES[roleItem.id] || ROLE_CARD_PALETTES.alumni;
              const isRoleEditable = canActorEditRolePolicy(currentUser?.role, roleItem.id);

              return (
                <button
                  key={roleItem.id}
                  type="button"
                  onClick={() => setSelectedRole(roleItem.id)}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isSelected ? palette.selectedBg : palette.cardBg
                  }`}
                >
                  <div className="flex items-center justify-between w-full gap-1">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-md tabular-nums ${
                        isSelected ? palette.selectedNumBadge : palette.numBadge
                      }`}
                    >
                      نقش {toPersianNumbers(roleItem.number)}
                    </span>
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        isSelected ? 'text-white/90' : palette.countText
                      }`}
                    >
                      {toPersianNumbers(count)} نفر
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between gap-1">
                      <p
                        className={`text-xs font-black truncate ${
                          isSelected ? 'text-white' : palette.titleColor
                        }`}
                      >
                        {roleItem.shortTitle}
                      </p>
                      {!isRoleEditable && (
                        <Lock
                          className={`w-3 h-3 shrink-0 ${
                            isSelected ? 'text-amber-300' : 'text-stone-400'
                          }`}
                        />
                      )}
                    </div>
                    <p
                      className={`text-[10px] leading-snug line-clamp-1 ${
                        isSelected ? 'text-stone-200' : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {roleItem.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Role Policy Matrix Panel */}
          <div className="p-4 rounded-2xl bg-[#F8F7F2] dark:bg-stone-950/70 border border-stone-200 dark:border-stone-800 space-y-4">
            {/* Panel Header + Summary Metrics + Actions */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-stone-200 dark:border-stone-800 pb-3.5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <h4 className="text-sm font-black text-stone-900 dark:text-stone-100">
                    تنظیم سطح دسترسی بخش‌ها برای نقش: «{currentRolePolicy.roleTitle}»
                  </h4>
                  <span className="text-xs text-stone-500 dark:text-stone-400 font-semibold tabular-nums">
                    · {toPersianNumbers(roleStats.fullEdit)} ویرایش کامل · {toPersianNumbers(roleStats.viewOnly)} فقط مشاهده · {toPersianNumbers(roleStats.ownScope)} شخصی · {toPersianNumbers(roleStats.blocked)} مسدود
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  {selectedRole === 'admin' || selectedRole === 'super_admin'
                    ? 'ادمین اصلی (سوپر ادمین) بالاترین مقام سامانه است و دسترسی او به تمامی بخش‌ها کامل و غیرقابل محدودسازی است.'
                    : selectedRole === 'alumni_manager' && !isSuperAdmin
                    ? 'مدیر دانش‌آموختگان دارای دسترسی کامل در سامانه است؛ تغییر میزان دسترسی مدیر دانش‌آموختگان منحصراً در اختیار ادمین اصلی است.'
                    : 'با کلیک روی هر یک از ۵ کلید رنگی مقابل هر بخش، سطح دسترسی این نقش بلافاصله در پایگاه داده ثبت و بدون رفرش روی منوی کاربران اعمال می‌شود.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {selectedRole === 'research_deputy' && canEditSelectedRole && (
                  <button
                    type="button"
                    onClick={handleApplyResearchDeputyStrictPreset}
                    disabled={savingRole}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>محدودسازی به «پژوهش و مشاوره»</span>
                  </button>
                )}

                {canEditSelectedRole && (
                  <button
                    type="button"
                    onClick={handleRestoreRoleDefault}
                    disabled={savingRole}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 border border-stone-300 dark:border-stone-700 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>بازنشانی به پیش‌فرض این نقش</span>
                  </button>
                )}
              </div>
            </div>

            {/* Granular Welfare Sub-Section Controls */}
            {(selectedRole === 'customer' || selectedRole === 'alumni' || canEditSelectedRole) && (
              <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-emerald-200/80 dark:border-emerald-900/50 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-xs font-black text-stone-900 dark:text-stone-100">
                      دسترسی تفکیکی زیربخش‌های «تسهیلات و رفاهیات» برای این نقش:
                    </span>
                    <span className="text-[11px] text-stone-500 dark:text-stone-400 mr-2">
                      (وام قرض‌الحسنه · اسکان زیارتی · تعاونی مصرف)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'welfare_loans' as const, title: 'وام قرض‌الحسنه' },
                    { key: 'welfare_accommodations' as const, title: 'اسکان زیارتی' },
                    { key: 'welfare_cooperative' as const, title: 'تعاونی مصرف' },
                  ].map(sub => {
                    const isEnabled =
                      currentRolePolicy.subSectionPermissions?.[sub.key] !== false;
                    return (
                      <button
                        key={sub.key}
                        type="button"
                        disabled={!canEditSelectedRole || savingRole}
                        onClick={() => handleUpdateRoleSubSection(sub.key, !isEnabled)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                          isEnabled
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                            : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                        } disabled:opacity-50`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isEnabled ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                        <span>{sub.title}:</span>
                        <span>{isEnabled ? 'مجاز' : 'مسدود'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Redesigned Interactive Segmented Matrix Rows */}
            <div className="space-y-2">
              {ALL_CONFIGURABLE_SECTIONS.map((sec, idx) => {
                const Icon = sec.icon;
                const currentLevel: PermissionAccessLevel =
                  currentRolePolicy.sectionPermissions?.[sec.id] || 'none';
                const isDashboardLocked = sec.id === 'dashboard';
                const isSiteSectionsRestricted =
                  sec.id === 'site_sections' &&
                  selectedRole !== 'admin' &&
                  selectedRole !== 'super_admin' &&
                  selectedRole !== 'alumni_manager';
                const rowDisabled =
                  !canEditSelectedRole ||
                  savingRole ||
                  isDashboardLocked ||
                  isSiteSectionsRestricted;

                return (
                  <div
                    key={sec.id}
                    className={`px-3.5 py-2.5 rounded-xl bg-white dark:bg-stone-900 border transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${
                      currentLevel === 'none'
                        ? 'border-rose-200/80 dark:border-rose-900/50 bg-rose-50/20 dark:bg-rose-950/15'
                        : 'border-stone-200/90 dark:border-stone-800 hover:border-emerald-400/70'
                    }`}
                  >
                    {/* Section Identity */}
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-[11px] font-bold text-stone-400 tabular-nums w-5 text-center shrink-0">
                        {toPersianNumbers(idx + 1)}
                      </span>
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          currentLevel === 'none'
                            ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                            : `${sec.accentBg} ${sec.accentText}`
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-black text-stone-900 dark:text-stone-100 truncate">
                            {sec.title}
                          </p>
                          <span className="text-[10px] text-stone-400 dark:text-stone-500 font-semibold hidden sm:inline">
                            · {sec.category}
                          </span>
                          {savingSectionId === sec.id && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                              در حال ذخیره...
                            </span>
                          )}
                        </div>
                        {isSiteSectionsRestricted && (
                          <p className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold">
                            این بخش منحصراً ویژه ادمین اصلی و مدیر دانش‌آموختگان است
                          </p>
                        )}
                      </div>
                    </div>

                    {/* 5-Way Color-Coded Segmented Access Control */}
                    <div className="flex flex-wrap items-center gap-1 bg-[#F5F4EE] dark:bg-stone-800/90 p-1 rounded-xl border border-stone-200/80 dark:border-stone-700">
                      {PERMISSION_SEGMENTS.map(seg => {
                        const isSelected = currentLevel === seg.value;
                        const disallowedForObserver =
                          selectedRole === 'general_observer' &&
                          (seg.value === 'manage_all' || seg.value === 'manage_own');

                        return (
                          <button
                            key={seg.value}
                            type="button"
                            title={seg.fullLabel}
                            disabled={rowDisabled || disallowedForObserver}
                            onClick={() =>
                              handleUpdateRoleSectionPermission(sec.id, seg.value)
                            }
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                              isSelected ? seg.activeClass : seg.inactiveClass
                            } disabled:opacity-40 disabled:cursor-not-allowed`}
                          >
                            {seg.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          TAB 2: CUSTOMER ITEM-LEVEL VISIBILITY (COURSES, PRODUCTS, CONSUMABLES)
          ======================================================================== */}
      {activeTab === 'customer_showcase' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-amber-950 dark:text-amber-200">
                تعیین دوره‌ها، کتب و کالاهای قابل مشاهده برای «کاربران مشتری»
              </h4>
              <p className="text-[11px] text-amber-900/80 dark:text-amber-300/80">
                ادمین اصلی و مدیر دانش‌آموختگان مشخص می‌کنند کدام دوره، کتاب یا کالای تعاونی برای «کاربران مشتری» قابل مشاهده و خرید باشد.
              </p>
            </div>
            <button
              type="button"
              onClick={loadCustomerVisibilityItems}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-stone-800 hover:bg-amber-100 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingCustomerItems ? 'animate-spin' : ''}`} />
              <span>به‌روزرسانی</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Column 1: Courses */}
            <div className="p-3.5 rounded-2xl bg-[#F8F7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 space-y-2.5">
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-2">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-violet-700 dark:text-violet-400" />
                  <h5 className="text-xs font-black text-stone-900 dark:text-stone-100">
                    دوره‌های آموزشی ({toPersianNumbers(customerCourses.length)})
                  </h5>
                </div>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {customerCourses.map(c => (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded-xl bg-white dark:bg-stone-900 border flex items-center justify-between gap-2 ${
                      c.visibleToCustomer ? 'border-emerald-200 dark:border-emerald-800/70' : 'border-rose-200 dark:border-rose-900/60 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-stone-900 dark:text-stone-100 truncate">{c.title}</p>
                      <p className="text-[10px] text-stone-500 truncate tabular-nums">
                        {c.instructor} · {toPersianNumbers(c.price.toLocaleString())} تومان
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleItemVisibility('course', c.id, !c.visibleToCustomer)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
                        c.visibleToCustomer
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      {c.visibleToCustomer ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{c.visibleToCustomer ? 'باز' : 'مخفی'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Products */}
            <div className="p-3.5 rounded-2xl bg-[#F8F7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 space-y-2.5">
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <h5 className="text-xs font-black text-stone-900 dark:text-stone-100">
                    کتب و محصولات ({toPersianNumbers(customerProducts.length)})
                  </h5>
                </div>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {customerProducts.map(p => (
                  <div
                    key={p.id}
                    className={`p-2.5 rounded-xl bg-white dark:bg-stone-900 border flex items-center justify-between gap-2 ${
                      p.visibleToCustomer ? 'border-emerald-200 dark:border-emerald-800/70' : 'border-rose-200 dark:border-rose-900/60 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-stone-900 dark:text-stone-100 truncate">{p.title}</p>
                      <p className="text-[10px] text-stone-500 truncate tabular-nums">
                        {p.formatTitle} · {toPersianNumbers(p.price.toLocaleString())} تومان
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleItemVisibility('product', p.id, !p.visibleToCustomer)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
                        p.visibleToCustomer
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      {p.visibleToCustomer ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{p.visibleToCustomer ? 'باز' : 'مخفی'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 3: Welfare Consumables */}
            <div className="p-3.5 rounded-2xl bg-[#F8F7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 space-y-2.5">
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-2">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <h5 className="text-xs font-black text-stone-900 dark:text-stone-100">
                    اقلام تعاونی رفاهی ({toPersianNumbers(customerConsumables.length)})
                  </h5>
                </div>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {customerConsumables.map(w => (
                  <div
                    key={w.id}
                    className={`p-2.5 rounded-xl bg-white dark:bg-stone-900 border flex items-center justify-between gap-2 ${
                      w.visibleToCustomer ? 'border-emerald-200 dark:border-emerald-800/70' : 'border-rose-200 dark:border-rose-900/60 opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-stone-900 dark:text-stone-100 truncate">{w.title}</p>
                      <p className="text-[10px] text-stone-500 truncate tabular-nums">
                        {w.category} · {toPersianNumbers(w.cooperativePrice.toLocaleString())} تومان
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleItemVisibility('consumable', w.id, !w.visibleToCustomer)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
                        w.visibleToCustomer
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      {w.visibleToCustomer ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{w.visibleToCustomer ? 'باز' : 'مخفی'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          TAB 3: BULK ROLE ASSIGNMENT (RESPECTING SUPER ADMIN vs ALUMNI MANAGER HIERARCHY)
          ======================================================================== */}
      {activeTab === 'bulk_assign' && (
        <div className="space-y-3.5">
          <div className="p-3.5 rounded-xl bg-[#F8F7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[220px] flex-1">
                <input
                  type="text"
                  value={bulkSearch}
                  onChange={e => setBulkSearch(e.target.value)}
                  placeholder="جستجوی نام یا کد ملی کاربران جهت تخصیص گروهی نقش..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100"
                />
                <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-700 dark:text-stone-300">نقش مقصد:</span>
                <select
                  value={targetBulkRole}
                  onChange={e => setTargetBulkRole(e.target.value as UserRole)}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-extrabold text-stone-900 dark:text-stone-100"
                >
                  {assignableRoles.map(r => (
                    <option key={r.id} value={r.id}>
                      نقش {toPersianNumbers(r.number)}: {r.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleBulkAssignRole}
              disabled={applyingBulk || selectedUserIds.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold flex items-center gap-2 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <UserCheck className="w-4 h-4" />
              <span>
                اعمال نقش به {toPersianNumbers(selectedUserIds.length)} کاربر انتخاب‌شده
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-72 overflow-y-auto p-0.5">
            {filteredBulkUsers.map(u => {
              const isChecked = selectedUserIds.includes(u.id);
              const meta = NINE_ORGANIZATIONAL_ROLES.find(r =>
                r.id === (u.role === 'super_admin' ? 'admin' : u.role)
              );

              return (
                <div
                  key={u.id}
                  onClick={() => {
                    setSelectedUserIds(prev =>
                      prev.includes(u.id) ? prev.filter(id => id !== u.id) : [...prev, u.id]
                    );
                  }}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                    isChecked
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-1 ring-emerald-500/30'
                      : 'bg-white dark:bg-stone-900 hover:bg-stone-50 dark:hover:bg-stone-800 border-stone-200 dark:border-stone-800'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-stone-900 dark:text-stone-100 truncate">{u.fullName}</p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 font-sans tabular-nums">
                      کد ملی: {toPersianNumbers(u.nationalId)} · {meta?.shortTitle || u.roleTitle}
                    </p>
                  </div>

                  <div
                    className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                      isChecked
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800'
                    }`}
                  >
                    {isChecked && <Check className="w-3.5 h-3.5" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
