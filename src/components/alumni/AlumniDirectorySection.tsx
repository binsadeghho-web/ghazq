import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { AlumniKpiMetricId, IdentityFieldConfig, User, UserRole } from '../../types';
import { computeProfileCompletion } from '../../utils/profileCompletion';
import {
  UserDirectoryCategory,
  userMatchesCategory,
} from '../../utils/identityFieldsSchema';
import { getRoleMetadata, isOrganizationalRole } from '../../utils/rbacPolicy';
import { AlumniDigitalCardAndAdminTools } from './AlumniDigitalCardAndAdminTools';
import { AlumniKpiBar } from './AlumniKpiBar';
import { AlumniFieldManagerModal } from './AlumniFieldManagerModal';
import { AlumniExcelImportWizard } from './AlumniExcelImportWizard';
import { AlumniExcelExportModal } from './AlumniExcelExportModal';
import { AlumniDuplicatesModal } from './AlumniDuplicatesModal';
import { AlumniDossierModal } from './AlumniDossierModal';
import { AlumniRegisterModal } from './AlumniRegisterModal';
import {
  Users,
  Search,
  UserPlus,
  ShieldAlert,
  CheckCircle2,
  X,
  LayoutGrid,
  List,
  Check,
  KeyRound,
  ToggleLeft,
  ToggleRight,
  Lock,
  Sliders,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  GraduationCap,
  UserCog,
  UserCheck,
} from 'lucide-react';

interface AlumniDirectorySectionProps {
  onNavigate?: (tab: any) => void;
}

const CATEGORY_TABS: Array<{
  id: UserDirectoryCategory;
  label: string;
  defaultRole: UserRole;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'alumni', label: 'دانش‌آموختگان', defaultRole: 'alumni', icon: GraduationCap },
  { id: 'officials', label: 'مسئولین', defaultRole: 'supervisor', icon: UserCog },
  { id: 'customers', label: 'کاربران آزاد (غیردانش‌آموخته)', defaultRole: 'customer', icon: Users },
];

export const AlumniDirectorySection: React.FC<AlumniDirectorySectionProps> = () => {
  const {
    users,
    currentUser,
    refreshUsers,
    createUser,
    updateUserDetails,
    createAccountForAlumnus,
    alumniProfileSettings,
    updateAlumniProfileSettings,
  } = useApp();

  // Top-level section tabs: Directory (DEFAULT) vs Privacy Matrix
  const [sectionTab, setSectionTab] = useState<'directory' | 'privacy'>('directory');
  // 3-way user category segmentation
  const [categoryTab, setCategoryTab] = useState<UserDirectoryCategory>('alumni');

  const [searchQuery, setSearchQuery] = useState('');
  const [degreeFilter, setDegreeFilter] = useState<string>('all');
  const [provinceFilter, setProvinceFilter] = useState<string>('all');
  const [accountFilter, setAccountFilter] = useState<'all' | 'has_account' | 'no_account'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Modals state
  const [selectedAlumni, setSelectedAlumni] = useState<User | null>(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isFieldManagerOpen, setIsFieldManagerOpen] = useState(false);
  const [isExcelImportOpen, setIsExcelImportOpen] = useState(false);
  const [isExcelExportOpen, setIsExcelExportOpen] = useState(false);
  const [isDuplicatesOpen, setIsDuplicatesOpen] = useState(false);
  const [createAccountAlumnus, setCreateAccountAlumnus] = useState<User | null>(null);

  const [notification, setNotification] = useState<string | null>(null);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [isEditingNotice, setIsEditingNotice] = useState(false);
  const [noticeTextDraft, setNoticeTextDraft] = useState(alumniProfileSettings?.noticeText || '');

  const [accForm, setAccForm] = useState({
    username: '',
    password: '',
    roleTitle: '',
  });

  const isAllowed = isOrganizationalRole(currentUser?.role);

  const categoryCounts = useMemo(
    () => ({
      alumni: users.filter(u => userMatchesCategory(u, 'alumni')).length,
      officials: users.filter(u => userMatchesCategory(u, 'officials')).length,
      customers: users.filter(u => userMatchesCategory(u, 'customers')).length,
    }),
    [users]
  );

  const categoryUsers = useMemo(
    () => users.filter(u => userMatchesCategory(u, categoryTab)),
    [users, categoryTab]
  );

  const provinces = useMemo(
    () => Array.from(new Set(categoryUsers.map(u => u.province).filter(Boolean))) as string[],
    [categoryUsers]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categoryUsers.filter(u => {
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.nationalId.includes(q) ||
        (u.phone && u.phone.includes(q)) ||
        (u.centerCode && u.centerCode.toLowerCase().includes(q)) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.personnelId && u.personnelId.includes(q)) ||
        (u.courtBranch && u.courtBranch.toLowerCase().includes(q)) ||
        (u.province && u.province.toLowerCase().includes(q)) ||
        (u.roleTitle && u.roleTitle.toLowerCase().includes(q));

      const matchesDegree =
        degreeFilter === 'all' || (u.academicDegree && u.academicDegree.includes(degreeFilter));
      const matchesProvince = provinceFilter === 'all' || u.province === provinceFilter;

      const hasAcc = u.hasAccount !== false;
      const matchesAccount =
        accountFilter === 'all' ||
        (accountFilter === 'has_account' ? hasAcc : !hasAcc);

      return matchesSearch && matchesDegree && matchesProvince && matchesAccount;
    });
  }, [categoryUsers, searchQuery, degreeFilter, provinceFilter, accountFilter]);

  if (!isAllowed) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto mt-6 font-sans" dir="rtl">
        <div className="p-8 text-center bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-stone-900 dark:text-stone-100">
            حفاظت کامل از حریم خصوصی کاربران و دانش‌آموختگان
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            طبق سیاست محرمانگی مرکز، مشاهده پرونده سایر اعضا صرفاً برای مدیران و مسئولین مجاز امکان‌پذیر است.
          </p>
        </div>
      </div>
    );
  }

  const notify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(prev => (prev === msg ? null : prev));
    }, 5000);
  };

  const handleToggleAlumniSelfService = async () => {
    if (isUpdatingSettings) return;
    setIsUpdatingSettings(true);
    try {
      const nextVal = !(alumniProfileSettings?.allowAlumniProfileCompletion ?? false);
      await updateAlumniProfileSettings({
        allowAlumniProfileCompletion: nextVal,
        noticeText: noticeTextDraft || alumniProfileSettings?.noticeText,
      });
      notify(
        nextVal
          ? 'تکمیل اطلاعات کارت هویتی توسط اعضا فعال شد.'
          : 'تکمیل اطلاعات کارت هویتی توسط اعضا غیرفعال شد.'
      );
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const handleSaveNoticeText = async () => {
    if (isUpdatingSettings) return;
    setIsUpdatingSettings(true);
    try {
      await updateAlumniProfileSettings({
        allowAlumniProfileCompletion: alumniProfileSettings?.allowAlumniProfileCompletion ?? false,
        noticeText: noticeTextDraft,
      });
      setIsEditingNotice(false);
      notify('پیام راهنمای کارت اطلاعات هویتی ذخیره شد.');
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const handleSaveKpiCards = async (kpiCards: AlumniKpiMetricId[]) => {
    await updateAlumniProfileSettings({ kpiCards });
    notify('چیدمان و شاخص‌های آماری صفحه با موفقیت در پایگاه داده ذخیره گردید.');
  };

  const handleSaveFieldsSchema = async (fieldsSchema: IdentityFieldConfig[]) => {
    await updateAlumniProfileSettings({ fieldsSchema });
    notify('ساختار فیلدهای پرونده و کارت هویتی در پایگاه داده به‌روزرسانی شد.');
  };

  const openCreateAccountModal = (alumnus: User) => {
    setCreateAccountAlumnus(alumnus);
    setAccForm({
      username: alumnus.nationalId,
      password: alumnus.phone || '09121112233',
      roleTitle: alumnus.roleTitle || 'دانش‌آموخته قضایی',
    });
  };

  const handleCreateAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createAccountAlumnus) return;
    await createAccountForAlumnus(createAccountAlumnus.id, accForm.username, accForm.password);
    notify(
      `حساب کاربری رسمی برای «${createAccountAlumnus.fullName}» با نام کاربری ${accForm.username} صادر و فعال گردید.`
    );
    setCreateAccountAlumnus(null);
  };

  const activeCategoryMeta = CATEGORY_TABS.find(c => c.id === categoryTab) || CATEGORY_TABS[0];

  return (
    <div className="space-y-4 text-stone-900 dark:text-stone-100 font-sans" dir="rtl">
      {/* Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="px-4 py-3 rounded-xl bg-emerald-800 text-white flex items-center justify-between gap-3 text-xs font-bold"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>{notification}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="p-1 rounded-lg hover:bg-emerald-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Executive Header + Top-level Section Tabs */}
      <div className="bg-white dark:bg-stone-900 px-5 py-4 rounded-2xl border border-stone-200 dark:border-stone-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#071E17] text-[#F3D078] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black truncate">
              کاربران و دانش‌آموختگان
            </h2>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
              مدیریت پرونده ۴ سربرگه، ساختار فیلدها، ورود و خروجی اکسل و کنترل محرمانگی اعضا
            </p>
          </div>
        </div>

        {/* Section-Level Switch: Directory (Default) vs Privacy Matrix */}
        <div className="flex items-center gap-1.5 bg-[#F5F4EE] dark:bg-stone-800 p-1 rounded-xl border border-stone-200 dark:border-stone-700 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setSectionTab('directory')}
            className={`px-3.5 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              sectionTab === 'directory'
                ? 'bg-emerald-800 text-white'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>فهرست کاربران و دانش‌آموختگان</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('privacy')}
            className={`px-3.5 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              sectionTab === 'privacy'
                ? 'bg-emerald-800 text-white'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>کنترل محرمانگی دانش‌آموختگان</span>
          </button>
        </div>
      </div>

      {/* TAB 2: Separate Privacy Control Matrix Tab */}
      {sectionTab === 'privacy' ? (
        <AlumniDigitalCardAndAdminTools
          currentUser={currentUser}
          selectedUserForCard={selectedAlumni}
          isOfficial={isAllowed}
        />
      ) : (
        /* TAB 1 (DEFAULT): Main Directory Experience */
        <div className="space-y-4">
          {/* Compact Customizable KPI Stats Bar */}
          <AlumniKpiBar
            users={users}
            settings={alumniProfileSettings}
            onSaveKpiCards={handleSaveKpiCards}
          />

          {/* Toolbar: 3-Way Category Segmentation + Action Tools */}
          <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3.5">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3.5 border-b border-stone-200 dark:border-stone-800">
              {/* 3 Segmented Category Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 bg-[#F5F4EE] dark:bg-stone-800 p-1 rounded-xl border border-stone-200 dark:border-stone-700">
                {CATEGORY_TABS.map(tab => {
                  const Icon = tab.icon;
                  const active = categoryTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryTab(tab.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#071E17] text-[#F3D078]'
                          : 'text-stone-600 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-stone-700/70'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          active ? 'text-emerald-200' : 'text-stone-400'
                        }`}
                      >
                        ({toPersianNumbers(categoryCounts[tab.id])})
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setIsFieldManagerOpen(true)}
                  className="px-3 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 hover:border-emerald-700 border border-stone-200 dark:border-stone-700 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>مدیریت فیلدها</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsExcelImportOpen(true)}
                  className="px-3 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 hover:border-emerald-700 border border-stone-200 dark:border-stone-700 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>ورود از اکسل</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsExcelExportOpen(true)}
                  className="px-3 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 hover:border-emerald-700 border border-stone-200 dark:border-stone-700 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                  <span>خروجی اکسل</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDuplicatesOpen(true)}
                  className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 hover:border-amber-600 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-300 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                  <span>پایش تکراری‌ها</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsRegisterOpen(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>ثبت پرونده جدید</span>
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
              <div className="relative flex-1 min-w-[240px]">
                <input
                  type="text"
                  placeholder="جستجوی نام، کد ملی، شماره همراه، کد مرکز، شعبه یا سمت..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pr-9 pl-4 py-2 bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-700 font-medium"
                />
                <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
              </div>

              <div className="flex items-center gap-2 flex-wrap text-xs">
                <select
                  value={accountFilter}
                  onChange={e => setAccountFilter(e.target.value as any)}
                  className="px-3 py-2 bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl font-bold"
                >
                  <option value="all">وضعیت حساب: همه</option>
                  <option value="has_account">دارای حساب کاربری</option>
                  <option value="no_account">فاقد حساب کاربری</option>
                </select>

                {categoryTab === 'alumni' && (
                  <>
                    <select
                      value={degreeFilter}
                      onChange={e => setDegreeFilter(e.target.value)}
                      className="px-3 py-2 bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl font-bold"
                    >
                      <option value="all">همه مقاطع علمی</option>
                      <option value="دکتری">دکتری تخصصی</option>
                      <option value="سطح ۴">سطح ۴ حوزه</option>
                      <option value="کارشناسی ارشد">کارشناسی ارشد</option>
                    </select>

                    <select
                      value={provinceFilter}
                      onChange={e => setProvinceFilter(e.target.value)}
                      className="px-3 py-2 bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl font-bold"
                    >
                      <option value="all">همه استان‌ها</option>
                      {provinces.map(p => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </>
                )}

                <div className="flex items-center bg-[#F5F4EE] dark:bg-stone-800 p-1 rounded-xl border border-stone-200 dark:border-stone-700">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400'
                        : 'text-stone-500'
                    }`}
                    title="نمای جدولی"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-white dark:bg-stone-900 text-emerald-800 dark:text-emerald-400'
                        : 'text-stone-500'
                    }`}
                    title="نمای کارتی"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Compact Self-Service Identity Card Bar */}
          <div className="bg-white dark:bg-stone-900 px-4 py-3 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-2.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <KeyRound className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <div>
                  <span className="font-black">امکان تکمیل «کارت اطلاعات هویتی من» توسط دانش‌آموختگان:</span>
                  <span
                    className={`mr-2 font-black ${
                      alumniProfileSettings?.allowAlumniProfileCompletion
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {alumniProfileSettings?.allowAlumniProfileCompletion ? 'فعال' : 'غیرفعال (فقط مشاهده)'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setNoticeTextDraft(alumniProfileSettings?.noticeText || '');
                    setIsEditingNotice(prev => !prev);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold cursor-pointer"
                >
                  ویرایش پیام راهنما
                </button>
                <button
                  type="button"
                  disabled={isUpdatingSettings}
                  onClick={handleToggleAlumniSelfService}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-black text-white cursor-pointer disabled:opacity-50 ${
                    alumniProfileSettings?.allowAlumniProfileCompletion
                      ? 'bg-emerald-800 hover:bg-emerald-900'
                      : 'bg-stone-700 hover:bg-emerald-800'
                  }`}
                >
                  {alumniProfileSettings?.allowAlumniProfileCompletion ? (
                    <ToggleRight className="w-4 h-4 text-emerald-300" />
                  ) : (
                    <ToggleLeft className="w-4 h-4 text-stone-300" />
                  )}
                  <span>
                    {alumniProfileSettings?.allowAlumniProfileCompletion
                      ? 'غیرفعال‌سازی ویرایش اعضا'
                      : 'فعال‌سازی ویرایش اعضا'}
                  </span>
                </button>
              </div>
            </div>

            {isEditingNotice && (
              <div className="pt-2.5 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={noticeTextDraft}
                  onChange={e => setNoticeTextDraft(e.target.value)}
                  placeholder="متن راهنمای بالای کارت اطلاعات هویتی من..."
                  className="flex-1 bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveNoticeText}
                  disabled={isUpdatingSettings}
                  className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-black cursor-pointer"
                >
                  ذخیره پیام
                </button>
              </div>
            )}
          </div>

          {/* Directory Results */}
          {filteredUsers.length === 0 ? (
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-10 text-center space-y-2">
              <Users className="w-9 h-9 text-stone-300 dark:text-stone-600 mx-auto" />
              <p className="text-sm font-black">هیچ پرونده‌ای در این دسته با فیلتر فعلی یافت نشد</p>
              <p className="text-xs text-stone-500">
                عبارت جستجو یا دسته‌بندی بالا را تغییر دهید یا پرونده جدیدی ثبت نمایید.
              </p>
            </div>
          ) : viewMode === 'table' ? (
            <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[#F5F4EE] dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 font-black border-b border-stone-200 dark:border-stone-800">
                    <tr>
                      <th className="py-3.5 px-4">نام و سمت</th>
                      <th className="py-3.5 px-4">کد ملی / کد مرکز</th>
                      <th className="py-3.5 px-4">شماره همراه</th>
                      <th className="py-3.5 px-4">نقش و وضعیت</th>
                      <th className="py-3.5 px-4">تکمیل پرونده</th>
                      <th className="py-3.5 px-4">وضعیت حساب</th>
                      <th className="py-3.5 px-4 text-center">پرونده</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                    {filteredUsers.map(member => {
                      const hasAccount = member.hasAccount !== false;
                      const pct = computeProfileCompletion(member, alumniProfileSettings).percent;
                      const roleMeta = getRoleMetadata(member.role);

                      return (
                        <tr
                          key={member.id}
                          className="hover:bg-stone-50/90 dark:hover:bg-stone-800/40 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              {member.profilePictureUrl ? (
                                <img
                                  src={member.profilePictureUrl}
                                  alt={member.fullName}
                                  className="w-9 h-9 rounded-xl object-cover shrink-0 border border-stone-200"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-black text-xs shrink-0">
                                  {member.avatarText || member.fullName.slice(0, 2)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-black text-stone-900 dark:text-stone-100 truncate">
                                  {member.fullName}
                                </p>
                                <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate max-w-[220px]">
                                  {member.currentJudicialPost || member.roleTitle || roleMeta.title}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-4 font-mono tabular-nums">
                            <div className="font-bold text-stone-900 dark:text-stone-100">
                              {toPersianNumbers(member.nationalId)}
                            </div>
                            <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                              {member.centerCode || '---'}
                            </div>
                          </td>

                          <td className="py-3 px-4 font-mono font-bold tabular-nums text-stone-700 dark:text-stone-300">
                            {toPersianNumbers(member.phone || '---')}
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-bold text-stone-800 dark:text-stone-200">
                              {roleMeta.shortTitle || roleMeta.title}
                            </div>
                            {member.province && (
                              <div className="text-[11px] text-stone-500 dark:text-stone-400">
                                {member.province}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 tabular-nums">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
                                <div
                                  className="h-full bg-emerald-700 rounded-full"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="font-black text-emerald-800 dark:text-emerald-400">
                                {toPersianNumbers(pct)}٪
                              </span>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            {hasAccount ? (
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>حساب فعال</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openCreateAccountModal(member)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                              >
                                <UserPlus className="w-3 h-3" />
                                <span>ایجاد کاربری</span>
                              </button>
                            )}
                          </td>

                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => setSelectedAlumni(member)}
                              className="px-3 py-1.5 rounded-lg bg-[#F5F4EE] dark:bg-stone-800 hover:bg-emerald-800 hover:text-white border border-stone-200 dark:border-stone-700 text-xs font-bold transition-colors cursor-pointer"
                            >
                              پرونده ۴ سربرگ
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Single-Elevation Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredUsers.map(member => {
                const hasAccount = member.hasAccount !== false;
                const pct = computeProfileCompletion(member, alumniProfileSettings).percent;
                const roleMeta = getRoleMetadata(member.role);

                return (
                  <div
                    key={member.id}
                    className={`bg-white dark:bg-stone-900 p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-3.5 ${
                      hasAccount
                        ? 'border-stone-200 dark:border-stone-800 hover:border-emerald-700/60'
                        : 'border-rose-300 dark:border-rose-800/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {member.profilePictureUrl ? (
                          <img
                            src={member.profilePictureUrl}
                            alt={member.fullName}
                            className="w-11 h-11 rounded-xl object-cover shrink-0 border border-stone-200"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-[#071E17] text-[#F3D078] flex items-center justify-center font-black text-sm shrink-0">
                            {member.avatarText || member.fullName.slice(0, 2)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="font-black text-sm truncate">{member.fullName}</h3>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                            {member.currentJudicialPost || member.roleTitle || roleMeta.title}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-black text-emerald-800 dark:text-emerald-400 tabular-nums shrink-0">
                        {toPersianNumbers(pct)}٪
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] border-t border-b border-stone-100 dark:border-stone-800 py-2.5">
                      <div className="text-stone-500 dark:text-stone-400">
                        کد ملی:{' '}
                        <span className="font-mono font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                          {toPersianNumbers(member.nationalId)}
                        </span>
                      </div>
                      <div className="text-stone-500 dark:text-stone-400">
                        همراه:{' '}
                        <span className="font-mono font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                          {toPersianNumbers(member.phone || '---')}
                        </span>
                      </div>
                      <div className="text-stone-500 dark:text-stone-400 truncate">
                        کد مرکز:{' '}
                        <span className="font-mono font-bold text-emerald-800 dark:text-emerald-400">
                          {member.centerCode || '---'}
                        </span>
                      </div>
                      <div className="text-stone-500 dark:text-stone-400 truncate">
                        استان:{' '}
                        <span className="font-bold text-stone-900 dark:text-stone-100">
                          {member.province || '---'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {hasAccount ? (
                        <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>حساب فعال</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openCreateAccountModal(member)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>ایجاد کاربری</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedAlumni(member)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold cursor-pointer"
                      >
                        مشاهده پرونده
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quick Create Account Modal */}
      {createAccountAlumnus && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-3"
          dir="rtl"
          onClick={() => setCreateAccountAlumnus(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-white dark:bg-stone-900 rounded-2xl w-full max-w-md border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden text-stone-900 dark:text-stone-100"
          >
            <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
              <div className="min-w-0">
                <h3 className="font-black text-sm truncate">صدور و فعال‌سازی حساب کاربری</h3>
                <p className="text-xs text-stone-500 truncate">{createAccountAlumnus.fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setCreateAccountAlumnus(null)}
                className="w-8 h-8 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form id="alumni-create-account-form" onSubmit={handleCreateAccountSubmit} className="p-5 space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="font-bold">نام کاربری (کد ملی):</label>
                <input
                  type="text"
                  required
                  value={accForm.username}
                  onChange={e => setAccForm({ ...accForm, username: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-mono font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold">رمز عبور اولیه (تلفن همراه):</label>
                <input
                  type="text"
                  required
                  value={accForm.password}
                  onChange={e => setAccForm({ ...accForm, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-mono font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold">عنوان سمت:</label>
                <input
                  type="text"
                  value={accForm.roleTitle}
                  onChange={e => setAccForm({ ...accForm, roleTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold"
                />
              </div>
            </form>

            <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateAccountAlumnus(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                form="alumni-create-account-form"
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>تایید و ایجاد حساب</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modular Modals */}
      {selectedAlumni && (
        <AlumniDossierModal
          alumni={selectedAlumni}
          isOpen={!!selectedAlumni}
          onClose={() => setSelectedAlumni(null)}
          settings={alumniProfileSettings}
          onSave={async updatedFields => {
            await updateUserDetails(selectedAlumni.id, updatedFields);
            notify(`پرونده «${selectedAlumni.fullName}» با موفقیت به‌روزرسانی شد.`);
            setSelectedAlumni(null);
          }}
          onOpenCreateAccount={() => {
            const target = selectedAlumni;
            setSelectedAlumni(null);
            openCreateAccountModal(target);
          }}
        />
      )}

      {isRegisterOpen && (
        <AlumniRegisterModal
          isOpen={isRegisterOpen}
          onClose={() => setIsRegisterOpen(false)}
          settings={alumniProfileSettings}
          defaultRole={activeCategoryMeta.defaultRole}
          onRegister={async newMember => {
            await createUser(newMember);
            notify(`پرونده «${newMember.fullName}» با موفقیت در پایگاه داده ثبت شد.`);
            setIsRegisterOpen(false);
          }}
        />
      )}

      <AlumniFieldManagerModal
        isOpen={isFieldManagerOpen}
        onClose={() => setIsFieldManagerOpen(false)}
        settings={alumniProfileSettings}
        onSaveSchema={handleSaveFieldsSchema}
      />

      <AlumniExcelImportWizard
        isOpen={isExcelImportOpen}
        onClose={() => setIsExcelImportOpen(false)}
        existingUsers={users}
        settings={alumniProfileSettings}
        onImported={refreshUsers}
        onOpenDuplicates={() => setIsDuplicatesOpen(true)}
      />

      <AlumniExcelExportModal
        isOpen={isExcelExportOpen}
        onClose={() => setIsExcelExportOpen(false)}
        filteredUsers={filteredUsers}
        allUsers={users}
        settings={alumniProfileSettings}
        categoryLabel={activeCategoryMeta.label}
      />

      <AlumniDuplicatesModal
        isOpen={isDuplicatesOpen}
        onClose={() => setIsDuplicatesOpen(false)}
        currentUserId={currentUser?.id}
        onDeduplicated={async count => {
          await refreshUsers();
          notify(`تعداد ${toPersianNumbers(count)} رکورد تکراری با موفقیت حذف نرم شد.`);
        }}
      />
    </div>
  );
};
