import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { User, UserRole, AppSectionId, PermissionAccessLevel } from '../../types';
import { RoleAndCustomerAccessCenter } from './RoleAndCustomerAccessCenter';
import {
  UserPermissionsMatrixModal,
  NewUserRegistrationModal,
  EditUserFullModal,
} from './UserManagementModals';
import {
  NINE_ORGANIZATIONAL_ROLES,
  DEFAULT_ROLE_POLICIES,
  getRoleMetadata,
  isSuperAdminRole,
  isReadOnlyObserverRole,
  canActorAssignTargetRole,
  canActorManageTargetUser,
} from '../../utils/rbacPolicy';
import {
  userMatchesCategory,
} from '../../utils/identityFieldsSchema';
import {
  Users,
  UserPlus,
  Search,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Lock,
  Unlock,
  Edit,
  Trash2,
  CheckCircle2,
  GraduationCap,
  Scale,
  SlidersHorizontal,
  Copy,
  Eye,
  EyeOff,
  Check,
  X,
  Smartphone,
  Send,
  Sparkles,
  Building2,
  FileText,
  Wallet,
  ToggleLeft,
  ToggleRight,
  Hash,
  Crown,
  UserCheck,
  ShoppingBag,
  Layers,
} from 'lucide-react';
import { toPersianNumbers } from '../../utils/persianNumbers';

// All application modules for fine-grained permissions matrix
export const SYSTEM_SECTIONS: { id: AppSectionId; title: string; subtitle: string; icon: any }[] = [
  { id: 'dashboard', title: 'داشبورد و شاخص‌های آماری', subtitle: 'خلاصه وضعیت، ویترین خدمات و گزارش‌های سامانه', icon: Sparkles },
  { id: 'cartable', title: 'کارتابل اداری و مکاتبات', subtitle: 'ارسال و پیگیری درخواست‌های شغلی، اداری و آموزشی', icon: FileText },
  { id: 'courses', title: 'دوره‌ها و کارگاه‌های آموزشی', subtitle: 'ثبت‌نام، سرفصل‌ها و آرشیو جلسات مجازی', icon: GraduationCap },
  { id: 'products', title: 'انتشارات، کتب و محصولات علمی', subtitle: 'خرید کتب فقهی، درس‌گفتارها و چندرسانه‌ای', icon: FileText },
  { id: 'counseling', title: 'کلینیک و نوبت‌دهی خدمات روانشناختی و مشاوره', subtitle: 'رزرو وقت مشاوره فردی و خانوادگی', icon: Users },
  { id: 'specialized_counseling', title: 'مشاوره تخصصی شغلی و تحصیلی', subtitle: 'هدایت قضایی و تحصیلی با اساتید عالی', icon: Scale },
  { id: 'research', title: 'شبکه رساله‌ها و هدایت پژوهش', subtitle: 'طرح موضوعات، پیگیری استاد راهنما و مراحل داوری', icon: Scale },
  { id: 'rulings', title: 'تالار نقد و اشتراک آراء قضایی', subtitle: 'مشاهده دادنامه‌های منتخب، ثبت رأی و نقدهای حقوقی', icon: Scale },
  { id: 'welfare', title: 'صندوق تعاون، تسهیلات و ملزومات', subtitle: 'درخواست وام قرض‌الحسنه و اقلام معیشتی تعاونی', icon: Building2 },
  { id: 'synergy', title: 'دیوار هم‌افزایی و همدلی قضایی', subtitle: 'طرح درخواست‌های هم‌افزایی شغلی با حفظ محرمانگی', icon: Users },
  { id: 'finance', title: 'امور مالی و حسابداری', subtitle: 'مدیریت درآمدها، تسویه‌ها و تراز مالی', icon: Wallet },
  { id: 'alumni', title: 'بانک جامع دانش‌آموختگان', subtitle: 'شناسنامه الکترونیک ۴ سربرگه هویتی، علمی و شغلی', icon: GraduationCap },
  { id: 'users', title: 'مدیریت کاربران و حساب‌های کاربری', subtitle: 'کنترل دسترسی‌ها، نام کاربری و رمز عبور', icon: ShieldCheck },
  { id: 'admin', title: 'مرکز مدیریت و پایش امنیت', subtitle: 'تنظیمات کلان و امنیت سامانه', icon: ShieldCheck },
];

export const PERMISSION_LEVEL_DESCRIPTIONS: { level: PermissionAccessLevel; title: string; color: string; desc: string }[] = [
  { level: 'view_all', title: 'فقط ببیند', color: 'bg-blue-50 text-blue-700 border-blue-200', desc: 'مشاهده کلیه اطلاعات همه کاربران در این بخش' },
  { level: 'manage_all', title: 'هم ببیند و هم ویرایش کند', color: 'bg-emerald-50 text-emerald-800 border-emerald-300', desc: 'دسترسی کامل مدیریتی جهت مشاهده و ویرایش کل اطلاعات' },
  { level: 'view_own', title: 'منحصراً فقط اطلاعات خودش را ببیند', color: 'bg-teal-50 text-teal-800 border-teal-200', desc: 'فقط دیدن رکوردهای ثبت‌شده توسط خود کاربر بدون دسترسی به دیگران' },
  { level: 'manage_own', title: 'مستقل اطلاعات خودش را ببیند و ویرایش کند', color: 'bg-amber-50 text-amber-900 border-amber-300', desc: 'مشاهده و ویرایش داده‌های اختصاصی خود بدون دسترسی به سایر کاربران' },
  { level: 'none', title: 'عدم دسترسی (حذف از منو)', color: 'bg-rose-50 text-rose-700 border-rose-200', desc: 'بخش به طور کامل از منوی کاربر حذف و در سرور مسدود می‌شود' },
];

type UserSegmentTab = 'all' | 'officials' | 'alumni' | 'customers';

const ROLE_AVATAR_GRADIENT: Record<string, string> = {
  admin: 'from-amber-700 to-amber-900 text-amber-50',
  super_admin: 'from-amber-700 to-amber-900 text-amber-50',
  alumni_manager: 'from-emerald-700 to-teal-900 text-emerald-50',
  general_observer: 'from-slate-700 to-slate-900 text-slate-50',
  admin_finance_officer: 'from-blue-700 to-indigo-900 text-blue-50',
  education_deputy: 'from-indigo-700 to-violet-900 text-indigo-50',
  cultural_educational_officer: 'from-violet-700 to-purple-900 text-violet-50',
  research_deputy: 'from-cyan-700 to-teal-900 text-cyan-50',
  psychologist_counselor: 'from-rose-700 to-pink-900 text-rose-50',
  supervisor: 'from-teal-700 to-emerald-900 text-teal-50',
  alumni: 'from-teal-600 to-emerald-800 text-white',
  customer: 'from-orange-600 to-amber-800 text-white',
};

function resolveEffectivePasswordDisplay(u: User): string {
  if (u.password && u.password.trim()) return u.password.trim();
  const nid = (u.nationalId || '').toUpperCase();
  if (nid === 'SADEGH') return '8411';
  if (nid === 'ALI') return '1040';
  return u.phone || '123456';
}

export const UserManagementModule: React.FC = () => {
  const {
    users,
    currentUser,
    createUser,
    updateUserDetails,
    deleteUser,
    toggleUserLock,
    updateUserSectionPermissions,
    updateRoleDefaultPermissions,
    refreshUsers,
    isPinUnlocked,
    setPinUnlocked,
    sendPinOtpSms,
    verifyPinOtpAndSetPin,
    verifyPin,
    alumniProfileSettings,
    updateAlumniProfileSettings,
  } = useApp();

  const [isUpdatingCompletionToggle, setIsUpdatingCompletionToggle] = useState(false);

  const handleToggleAlumniSelfService = async () => {
    if (isUpdatingCompletionToggle) return;
    setIsUpdatingCompletionToggle(true);
    try {
      const nextVal = !(alumniProfileSettings?.allowAlumniProfileCompletion ?? false);
      await updateAlumniProfileSettings({
        allowAlumniProfileCompletion: nextVal,
        noticeText: alumniProfileSettings?.noticeText,
      });
    } finally {
      setIsUpdatingCompletionToggle(false);
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [segmentTab, setSegmentTab] = useState<UserSegmentTab>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'locked' | 'suspended'>('all');

  // Selected user for Permissions modal
  const [permissionModalUser, setPermissionModalUser] = useState<User | null>(null);

  // Selected user for full profile & credentials editing
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // PIN security modal state
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'verify' | 'setup_otp'>('verify');
  const [inputPin, setInputPin] = useState('');
  const [inputOtp, setInputOtp] = useState('');
  const [newPinCode, setNewPinCode] = useState('');
  const [otpSentCode, setOtpSentCode] = useState<string | null>(null);
  const [pinFeedback, setPinFeedback] = useState<string | null>(null);

  // New user modal
  const [isNewUserModalOpen, setIsNewUserModalOpen] = useState(false);

  // Visible passwords state map
  const [showPasswordMap, setShowPasswordMap] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Category counts for the 4-tab segmentation bar
  const categoryCounts = useMemo(() => {
    return {
      all: users.length,
      officials: users.filter(u => userMatchesCategory(u, 'officials')).length,
      alumni: users.filter(u => userMatchesCategory(u, 'alumni')).length,
      customers: users.filter(u => userMatchesCategory(u, 'customers')).length,
    };
  }, [users]);

  // Filtered Users
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      if (segmentTab !== 'all' && !userMatchesCategory(user, segmentTab)) {
        return false;
      }

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        user.fullName.toLowerCase().includes(q) ||
        user.nationalId.toLowerCase().includes(q) ||
        (user.centerCode && user.centerCode.toLowerCase().includes(q)) ||
        (user.username && user.username.toLowerCase().includes(q)) ||
        (user.personnelId && user.personnelId.includes(q)) ||
        (user.roleTitle && user.roleTitle.toLowerCase().includes(q));

      const normalizedUserRole = user.role === 'super_admin' ? 'admin' : user.role;
      const matchesRole = roleFilter === 'all' || normalizedUserRole === roleFilter;

      let matchesStatus = true;
      if (statusFilter === 'active') matchesStatus = user.isActive && !user.isLocked;
      if (statusFilter === 'locked') matchesStatus = user.isLocked;
      if (statusFilter === 'suspended') matchesStatus = !user.isActive;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, segmentTab, searchQuery, roleFilter, statusFilter]);

  const togglePasswordVisibility = (userId: string) => {
    setShowPasswordMap(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const openEditUser = (user: User) => {
    setEditingUser(user);
  };

  const handleSaveEditUser = async (userId: string, updates: Partial<User>) => {
    try {
      await updateUserDetails(userId, updates);
      setEditingUser(null);
    } catch (err: any) {
      window.dispatchEvent(
        new CustomEvent('app:toast', {
          detail: { title: 'خطا در ذخیره مشخصات', message: err?.message || String(err), type: 'error' },
        })
      );
    }
  };

  const handleVerifyPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await verifyPin(inputPin);
    if (res.success) {
      setPinFeedback('احراز هویت پین امنیتی با موفقیت تایید گردید.');
      setTimeout(() => {
        setIsPinModalOpen(false);
        setPinFeedback(null);
        setInputPin('');
      }, 1000);
    } else {
      setPinFeedback(res.message);
    }
  };

  const handleSendOtp = async () => {
    const res = await sendPinOtpSms();
    setOtpSentCode(res.otpCode);
    setPinFeedback(res.message);
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await verifyPinOtpAndSetPin(inputOtp, newPinCode);
    if (res.success) {
      setPinFeedback(res.message);
      setTimeout(() => {
        setIsPinModalOpen(false);
        setPinFeedback(null);
        setInputOtp('');
        setNewPinCode('');
        setOtpSentCode(null);
      }, 1500);
    } else {
      setPinFeedback(res.message);
    }
  };

  const SEGMENT_TABS: {
    id: UserSegmentTab;
    label: string;
    subtitle: string;
    count: number;
    icon: any;
    activeClass: string;
    badgeClass: string;
  }[] = [
    {
      id: 'all',
      label: 'همه کاربران سامانه',
      subtitle: 'کلیه حساب‌های ثبت‌شده',
      count: categoryCounts.all,
      icon: Layers,
      activeClass: 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100 shadow-sm',
      badgeClass: 'bg-white/20 dark:bg-stone-900/15 text-white dark:text-stone-900',
    },
    {
      id: 'officials',
      label: 'مسئولین و مدیران سامانه',
      subtitle: 'ادمین اصلی، مدیر دانش‌آموختگان و معاونین',
      count: categoryCounts.officials,
      icon: Crown,
      activeClass: 'bg-indigo-700 text-white border-indigo-700 shadow-sm',
      badgeClass: 'bg-white/20 text-white',
    },
    {
      id: 'alumni',
      label: 'دانش‌آموختگان مرکز',
      subtitle: 'قضات و دانش‌آموختگان رسمی',
      count: categoryCounts.alumni,
      icon: GraduationCap,
      activeClass: 'bg-emerald-700 text-white border-emerald-700 shadow-sm',
      badgeClass: 'bg-white/20 text-white',
    },
    {
      id: 'customers',
      label: 'کاربران آزاد (مشتری)',
      subtitle: 'متقاضیان دوره‌ها، کتب و مشاوره',
      count: categoryCounts.customers,
      icon: ShoppingBag,
      activeClass: 'bg-amber-600 text-white border-amber-600 shadow-sm',
      badgeClass: 'bg-white/20 text-white',
    },
  ];

  return (
    <div className="space-y-5 text-stone-900 dark:text-stone-100 font-sans" dir="rtl">
      {/* ========================================================================
          TOP COMPACT EXECUTIVE BAR: SECURITY PIN + ALUMNI SELF-SERVICE TOGGLE
          ======================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Card 1: Admin Security PIN */}
        <div className="bg-gradient-to-l from-slate-900 via-emerald-950 to-teal-950 text-white p-4 rounded-2xl shadow-xs border border-emerald-800/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0 border border-emerald-400/30">
              <KeyRound className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-black text-xs sm:text-sm text-white">پین امنیتی نمایش رمزهای عبور</h3>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  {isPinUnlocked ? 'بازگشایی فعال' : 'قفل امنیتی'}
                </span>
              </div>
              <p className="text-[11px] text-stone-300 mt-0.5 truncate">
                مشاهده و ویرایش مستقیم نام کاربری و رمز عبور اعضا + بازنشانی پیامکی OTP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setPinModalMode('setup_otp');
                setIsPinModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-bold transition-all border border-white/15 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-300" />
              <span>تغییر پین (OTP)</span>
            </button>

            <button
              type="button"
              onClick={() => setPinUnlocked(!isPinUnlocked)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isPinUnlocked
                  ? 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-400/30'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isPinUnlocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span>{isPinUnlocked ? 'قفل رمزها' : 'بازگشایی'}</span>
            </button>
          </div>
        </div>

        {/* Card 2: Alumni Self-Service Profile Completion Toggle */}
        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200/90 dark:border-stone-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                alumniProfileSettings?.allowAlumniProfileCompletion
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                  : 'bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-500'
              }`}
            >
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-xs sm:text-sm font-black text-stone-900 dark:text-stone-100">
                  مجوز تکمیل شناسنامه توسط دانش‌آموختگان
                </h4>
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${
                    alumniProfileSettings?.allowAlumniProfileCompletion
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                  }`}
                >
                  {alumniProfileSettings?.allowAlumniProfileCompletion ? 'فعال' : 'غیرفعال'}
                </span>
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                ویرایش فیلدهای غیرثابت توسط خود دانش‌آموخته در «کارت اطلاعات هویتی من»
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isUpdatingCompletionToggle}
            onClick={handleToggleAlumniSelfService}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-black transition-all shrink-0 self-end sm:self-center whitespace-nowrap cursor-pointer ${
              alumniProfileSettings?.allowAlumniProfileCompletion
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                : 'bg-stone-800 hover:bg-emerald-700 text-white'
            } disabled:opacity-50`}
          >
            {alumniProfileSettings?.allowAlumniProfileCompletion ? (
              <>
                <ToggleRight className="w-4 h-4 text-emerald-200" />
                <span>تکمیل اطلاعات: روشن</span>
              </>
            ) : (
              <>
                <ToggleLeft className="w-4 h-4 text-stone-300" />
                <span>تکمیل اطلاعات: خاموش</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ========================================================================
          COMMAND CENTER FOR 9 ORGANIZATIONAL ROLES & CUSTOMER SHOWCASE
          ======================================================================== */}
      <RoleAndCustomerAccessCenter
        currentUser={currentUser}
        users={users}
        onRefreshUsers={refreshUsers}
      />

      {/* ========================================================================
          USERS DIRECTORY & SEGMENTATION SECTION
          ======================================================================== */}
      <div className="bg-white dark:bg-stone-900 rounded-3xl border border-stone-200/90 dark:border-stone-800 shadow-xs overflow-hidden">
        {/* Top Directory Header & 4-Way Category Segmentation Tabs */}
        <div className="p-4 sm:p-5 border-b border-stone-200/80 dark:border-stone-800 bg-gradient-to-l from-stone-50/90 via-white to-emerald-50/30 dark:from-stone-900 dark:via-stone-900 dark:to-emerald-950/15 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100">
                  جدول جامع مدیریت کاربران، اعتبارسنجی و سطوح دسترسی
                </h3>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black tabular-nums">
                  {toPersianNumbers(filteredUsers.length)} کاربر در نمای فعلی
                </span>
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                تفکیک ساختاریافته مسئولین سامانه، دانش‌آموختگان و مشتریان آزاد با قابلیت تغییر آنی نقش و ماتریس دسترسی
              </p>
            </div>

            {!isReadOnlyObserverRole(currentUser?.role) && (
              <button
                type="button"
                onClick={() => setIsNewUserModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-xs inline-flex items-center gap-2 self-start sm:self-auto shrink-0 transition-all active:scale-95 whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>افزودن کاربر جدید</span>
              </button>
            )}
          </div>

          {/* 4 Category Segmentation Tabs (تفکیک مسئولین، دانش‌آموختگان و سایر کاربران) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {SEGMENT_TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = segmentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSegmentTab(tab.id)}
                  className={`p-3 rounded-2xl border text-right transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    isActive
                      ? tab.activeClass
                      : 'bg-stone-50/90 dark:bg-stone-800/60 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 border-stone-200/80 dark:border-stone-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-white/15 text-current'
                          : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200/70 dark:border-stone-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black truncate">{tab.label}</div>
                      <div
                        className={`text-[10px] truncate ${
                          isActive ? 'opacity-85' : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {tab.subtitle}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-xs font-black tabular-nums shrink-0 ${
                      isActive
                        ? tab.badgeClass
                        : 'bg-stone-200/75 dark:bg-stone-700 text-stone-800 dark:text-stone-200'
                    }`}
                  >
                    {toPersianNumbers(tab.count)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Secondary Filters Row */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-1">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="جستجوی سریع بر اساس نام، کد ملی، کد مرکز، نام کاربری یا عنوان شغلی..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pr-9 pl-4 py-2 bg-stone-50 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 font-bold"
              />
              <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* 9-Role Filter Select */}
              <div className="flex items-center gap-1.5 bg-stone-50 dark:bg-stone-800/80 px-3 py-1.5 rounded-xl text-xs border border-stone-200 dark:border-stone-700">
                <span className="text-stone-500 dark:text-stone-400 font-bold whitespace-nowrap">فیلتر نقش:</span>
                <select
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value as 'all' | UserRole)}
                  className="bg-transparent font-black text-stone-900 dark:text-stone-100 focus:outline-none cursor-pointer"
                >
                  <option value="all">همه ۱۰ نقش ({toPersianNumbers(users.length)})</option>
                  {NINE_ORGANIZATIONAL_ROLES.map(r => (
                    <option key={r.id} value={r.id}>
                      نقش {toPersianNumbers(r.number)}: {r.shortTitle}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5 bg-stone-50 dark:bg-stone-800/80 px-3 py-1.5 rounded-xl text-xs border border-stone-200 dark:border-stone-700">
                <span className="text-stone-500 dark:text-stone-400 font-bold whitespace-nowrap">وضعیت:</span>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className="bg-transparent font-black text-stone-900 dark:text-stone-100 focus:outline-none cursor-pointer"
                >
                  <option value="all">همه وضعیت‌ها</option>
                  <option value="active">فعال و مجاز</option>
                  <option value="locked">قفل‌شده</option>
                  <option value="suspended">تعلیق‌شده</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================
            USER MANAGEMENT TABLE (REDESIGNED WITH PERSIAN TABULAR-NUMS & HIERARCHY)
            ======================================================================== */}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs text-stone-800 dark:text-stone-200">
            <thead className="bg-stone-100/90 dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 font-black border-b border-stone-200 dark:border-stone-700 text-[11px]">
              <tr>
                <th className="py-3.5 px-4 pr-5">نام و جایگاه سازمانی</th>
                <th className="py-3.5 px-4">کد ملی و کد مرکز</th>
                <th className="py-3.5 px-4">نام کاربری</th>
                <th className="py-3.5 px-4">رمز ورود</th>
                <th className="py-3.5 px-4">سطح / نقش سازمانی</th>
                <th className="py-3.5 px-4 text-center pl-5">مدیریت حساب و سطح دسترسی</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80 font-medium">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-stone-500 dark:text-stone-400 font-bold">
                    هیچ کاربری با فیلترهای انتخاب‌شده در این دسته‌بندی یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(u => {
                  const isCurrentActive = currentUser?.id === u.id;
                  const isPasswordRevealed = showPasswordMap[u.id] || false;
                  const displayUsername = u.username || u.nationalId;
                  const displayPassword = resolveEffectivePasswordDisplay(u);
                  const roleMeta = getRoleMetadata(u.role);
                  const avatarGradient =
                    ROLE_AVATAR_GRADIENT[u.role] || 'from-emerald-700 to-teal-900 text-white';

                  const canEditTarget = canActorManageTargetUser(currentUser, u, 'edit_profile');
                  const canChangeTargetRole = canActorManageTargetUser(currentUser, u, 'change_role');
                  const canEditTargetPerms = canActorManageTargetUser(currentUser, u, 'edit_permissions');
                  const canDeleteTarget = canActorManageTargetUser(currentUser, u, 'lock_or_delete');

                  const isOfficialRow = userMatchesCategory(u, 'officials');

                  return (
                    <tr
                      key={u.id}
                      className={`transition-colors ${
                        u.isLocked
                          ? 'bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-50/70'
                          : isOfficialRow
                          ? 'hover:bg-indigo-50/35 dark:hover:bg-indigo-950/20'
                          : 'hover:bg-emerald-50/35 dark:hover:bg-emerald-950/20'
                      }`}
                    >
                      {/* COLUMN 1: نام و جایگاه سازمانی */}
                      <td className="py-3.5 px-4 pr-5">
                        <div className="flex items-center gap-3">
                          {u.profilePictureUrl ? (
                            <img
                              src={u.profilePictureUrl}
                              alt={u.fullName}
                              className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-2xs border border-stone-200 dark:border-stone-700"
                            />
                          ) : (
                            <div
                              className={`w-10 h-10 rounded-xl bg-gradient-to-br ${avatarGradient} flex items-center justify-center font-black text-xs shadow-2xs shrink-0`}
                            >
                              {u.avatarText || u.fullName.slice(0, 2)}
                            </div>
                          )}
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-black text-stone-900 dark:text-stone-100 text-sm">
                                {u.fullName}
                              </span>
                              {isCurrentActive && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 text-[10px] font-black border border-emerald-200 dark:border-emerald-800">
                                  شما
                                </span>
                              )}
                              {u.isLocked && (
                                <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-black border border-rose-200">
                                  قفل‌شده
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-stone-500 dark:text-stone-400 font-semibold line-clamp-1">
                              {u.siteTitle
                                ? `${u.siteTitle} · ${u.roleTitle || roleMeta.shortTitle}`
                                : u.roleTitle || roleMeta.title}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* COLUMN 2: کد ملی (با فونت استاندارد فارسی و اعداد هم‌عرض) و کد مرکز */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            dir="ltr"
                            className="font-sans tabular-nums tracking-wider font-black text-stone-900 dark:text-stone-100 text-sm bg-stone-100/90 dark:bg-stone-800 px-2.5 py-0.5 rounded-lg border border-stone-200/80 dark:border-stone-700"
                          >
                            {toPersianNumbers(u.nationalId)}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(u.nationalId, `nid_${u.id}`)}
                            className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                            title="کپی کد ملی"
                          >
                            {copiedKey === `nid_${u.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="text-[11px] font-sans tabular-nums font-bold text-stone-500 dark:text-stone-400 mt-1 flex items-center gap-1">
                          <Hash className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          <span>کد مرکز: {toPersianNumbers(u.centerCode || '---')}</span>
                        </div>
                      </td>

                      {/* COLUMN 3: نام کاربری */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            dir="ltr"
                            className="font-sans tabular-nums tracking-wide font-extrabold text-emerald-900 dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/50 px-2.5 py-1 rounded-lg border border-emerald-200/70 dark:border-emerald-800/70 text-xs"
                          >
                            {toPersianNumbers(displayUsername)}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(displayUsername, `un_${u.id}`)}
                            className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                            title="کپی نام کاربری"
                          >
                            {copiedKey === `un_${u.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* COLUMN 4: رمز ورود */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {isPinUnlocked ? (
                            <>
                              <span
                                dir="ltr"
                                className="font-sans tabular-nums tracking-wider font-extrabold text-slate-900 dark:text-slate-100 bg-stone-100 dark:bg-stone-800 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 text-xs"
                              >
                                {isPasswordRevealed ? toPersianNumbers(displayPassword) : '••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(u.id)}
                                className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                                title={isPasswordRevealed ? 'مخفی‌سازی رمز' : 'نمایش آشکار رمز'}
                              >
                                {isPasswordRevealed ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => copyToClipboard(displayPassword, `pw_${u.id}`)}
                                className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                                title="کپی رمز عبور"
                              >
                                {copiedKey === `pw_${u.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setPinModalMode('verify');
                                setIsPinModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 text-[11px] font-bold inline-flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
                            >
                              <Lock className="w-3 h-3 text-amber-700" />
                              <span>نیازمند پین</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* COLUMN 5: سطح / نقش سازمانی */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-black inline-flex items-center gap-1 w-fit border ${roleMeta.badgeColor}`}
                          >
                            <span>نقش {toPersianNumbers(roleMeta.number)}:</span>
                            <span>{roleMeta.shortTitle}</span>
                          </span>
                          {canChangeTargetRole && (
                            <select
                              value={u.role === 'super_admin' ? 'admin' : u.role}
                              onChange={async e => {
                                const nextRole = e.target.value as UserRole;
                                const nextMeta = getRoleMetadata(nextRole);
                                const defPerms = DEFAULT_ROLE_POLICIES[nextRole]?.sectionPermissions;
                                await updateUserDetails(u.id, {
                                  role: nextRole,
                                  roleTitle: nextMeta.title,
                                  sectionPermissions: defPerms,
                                });
                              }}
                              className="px-2 py-1 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] font-bold text-stone-700 dark:text-stone-200 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer w-fit"
                            >
                              {NINE_ORGANIZATIONAL_ROLES.filter(r =>
                                canActorAssignTargetRole(currentUser?.role, r.id)
                              ).map(r => (
                                <option key={r.id} value={r.id}>
                                  تغییر به: {r.shortTitle}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </td>

                      {/* COLUMN 6: مدیریت حساب و تنظیم سطح دسترسی */}
                      <td className="py-3.5 px-4 pl-5 text-center">
                        {!canEditTarget && !canEditTargetPerms ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>
                              {isSuperAdminRole(u.role)
                                ? 'محافظت‌شده (ادمین اصلی)'
                                : 'محافظت‌شده (مدیر دانش‌آموختگان)'}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1.5">
                            {canEditTarget && (
                              <button
                                type="button"
                                onClick={() => openEditUser(u)}
                                className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-extrabold text-[11px] flex items-center gap-1 transition-all active:scale-95 whitespace-nowrap cursor-pointer"
                                title="ویرایش مشخصات، نام کاربری و رمز عبور"
                              >
                                <Edit className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                                <span>ویرایش</span>
                              </button>
                            )}

                            {canEditTargetPerms && (
                              <button
                                type="button"
                                onClick={() => setPermissionModalUser(u)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-[11px] shadow-2xs flex items-center gap-1 transition-all active:scale-95 whitespace-nowrap cursor-pointer"
                                title="تنظیم تفصیلی دسترسی‌های این کاربر در تمام بخش‌های سامانه"
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-200" />
                                <span>سطح دسترسی</span>
                              </button>
                            )}

                            {canEditTarget && (
                              <button
                                type="button"
                                onClick={() => toggleUserLock(u.id)}
                                className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                                  u.isLocked
                                    ? 'bg-rose-100 text-rose-800 hover:bg-rose-200 border border-rose-200'
                                    : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300'
                                }`}
                                title={
                                  u.isLocked
                                    ? 'حساب قفل است (برای رفع قفل کلیک کنید)'
                                    : 'قفل کردن موقت حساب'
                                }
                              >
                                {u.isLocked ? (
                                  <Unlock className="w-3.5 h-3.5 text-rose-700" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}

                            {canDeleteTarget && !isCurrentActive && (
                              <button
                                type="button"
                                onClick={() => {
                                  deleteUser(u.id);
                                  window.dispatchEvent(
                                    new CustomEvent('app:toast', {
                                      detail: {
                                        title: 'حذف نرم حساب کاربری',
                                        message: `حساب کاربری [${u.fullName}] بایگانی شد.`,
                                        type: 'info',
                                      },
                                    })
                                  );
                                }}
                                className="p-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-stone-400 hover:text-rose-700 transition-colors cursor-pointer"
                                title="حذف حساب"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================
          MODAL 1: PERMISSIONS MATRIX MODAL
          ======================================================================== */}
      {permissionModalUser && (
        <UserPermissionsMatrixModal
          user={permissionModalUser}
          currentUser={currentUser}
          isOpen={!!permissionModalUser}
          onClose={() => setPermissionModalUser(null)}
          onSave={async permissions => {
            await updateUserSectionPermissions(permissionModalUser.id, permissions);
            setPermissionModalUser(null);
          }}
          onApplyToRole={async (role, permissions) => {
            await updateRoleDefaultPermissions(role, permissions);
            const meta = getRoleMetadata(role);
            window.dispatchEvent(
              new CustomEvent('app:toast', {
                detail: {
                  title: 'اعمال الگوی دسترسی نقش',
                  message: `الگوی دسترسی با موفقیت برای کلیه کاربران دارای نقش «${meta.shortTitle}» اعمال گردید.`,
                  type: 'success',
                },
              })
            );
            setPermissionModalUser(null);
          }}
        />
      )}

      {/* ========================================================================
          MODAL 2: EDIT FULL USER DETAILS & PROFILE MODAL
          ======================================================================== */}
      {editingUser && (
        <EditUserFullModal
          user={editingUser}
          currentUser={currentUser}
          isOpen={!!editingUser}
          onClose={() => setEditingUser(null)}
          onSave={handleSaveEditUser}
        />
      )}

      {/* ========================================================================
          MODAL 3: SECURITY PIN & SMS OTP MODAL
          ======================================================================== */}
      {isPinModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-1 sm:p-4 overflow-hidden"
          dir="rtl"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-stone-900 rounded-t-[26px] sm:rounded-3xl w-full max-w-md max-h-[92dvh] flex flex-col border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 sm:p-5 flex items-center justify-between gap-2 border-b border-stone-200 dark:border-stone-800 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-800 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-sm text-stone-900 dark:text-stone-100 truncate">
                    {pinModalMode === 'verify'
                      ? 'ورود پین کد امنیتی مدیر'
                      : 'فعال‌سازی / تغییر پین کد با پیامک'}
                  </h3>
                  <p className="text-xs text-stone-500 truncate">
                    حفاظت از پایگاه داده و اطلاعات هویتی اعضا
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPinModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-500 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 flex-1 min-h-0 overflow-y-auto space-y-4">
              {pinFeedback && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{pinFeedback}</span>
                </div>
              )}

              {pinModalMode === 'verify' ? (
                <form onSubmit={handleVerifyPinSubmit} className="space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-stone-700 dark:text-stone-300">
                      پین کد امنیتی را وارد فرمایید:
                    </label>
                    <input
                      type="password"
                      maxLength={8}
                      required
                      value={inputPin}
                      onChange={e => setInputPin(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-center font-sans tabular-nums text-lg font-bold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      placeholder="••••••"
                    />
                    <p className="text-[11px] text-stone-500">
                      پین کد پیش‌فرض تستی:{' '}
                      <code className="font-sans tabular-nums font-bold text-emerald-800">123456</code>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPinModalMode('setup_otp');
                        setPinFeedback(null);
                      }}
                      className="text-emerald-700 font-bold hover:underline cursor-pointer"
                    >
                      فراموشی پین / پیامک OTP
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold shadow-xs cursor-pointer"
                    >
                      تایید پین کد
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSaveNewPin} className="space-y-4 text-xs">
                  <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 text-[11px] space-y-1.5">
                    <p className="font-bold flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-blue-700" />
                      ارسال کد تایید پیامکی به موبایل مدیر ({toPersianNumbers('09121112233')}):
                    </p>
                    <p className="text-blue-800">
                      جهت برقراری بالاترین استاندارد امنیتی، کد ۶ رقمی به شماره همراه راهبر ارسال می‌گردد.
                    </p>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      className="mt-2 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>ارسال پیامک تایید (SMS OTP)</span>
                    </button>
                  </div>

                  {otpSentCode && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                      پیامک دریافتی در تلفن مدیر:{' '}
                      <strong className="font-sans tabular-nums text-sm bg-amber-200 px-2 py-0.5 rounded-md">
                        {otpSentCode}
                      </strong>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="font-bold text-stone-700 dark:text-stone-300">
                      کد تایید پیامکی (۶ رقم):
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={inputOtp}
                      onChange={e => setInputOtp(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-center font-sans tabular-nums font-bold text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      placeholder="123456"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-stone-700 dark:text-stone-300">
                      تعیین پین کد جدید امنیتی مدیر:
                    </label>
                    <input
                      type="password"
                      required
                      maxLength={8}
                      value={newPinCode}
                      onChange={e => setNewPinCode(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-2xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-center font-sans tabular-nums font-bold text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      placeholder="مثال: 654321"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPinModalMode('verify');
                        setPinFeedback(null);
                      }}
                      className="text-stone-500 font-bold hover:underline cursor-pointer"
                    >
                      بازگشت به ورود پین
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold shadow-xs cursor-pointer"
                    >
                      ثبت و فعال‌سازی پین کد
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* ========================================================================
          MODAL 4: NEW USER REGISTRATION MODAL
          ======================================================================== */}
      {isNewUserModalOpen && (
        <NewUserRegistrationModal
          isOpen={isNewUserModalOpen}
          currentUser={currentUser}
          onClose={() => setIsNewUserModalOpen(false)}
          onRegister={async newUser => {
            await createUser(newUser);
            setIsNewUserModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
