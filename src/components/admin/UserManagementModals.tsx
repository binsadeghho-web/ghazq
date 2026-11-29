import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  User,
  UserRole,
  AppSectionId,
  PermissionAccessLevel,
  UserSectionPermissions,
} from '../../types';
import { api } from '../../services/apiClient';
import {
  NINE_ORGANIZATIONAL_ROLES,
  DEFAULT_ROLE_POLICIES,
  getRoleMetadata,
  canActorAssignTargetRole,
  canActorManageTargetUser,
} from '../../utils/rbacPolicy';
import { ALL_CONFIGURABLE_SECTIONS, PERMISSION_SEGMENTS } from './RoleAndCustomerAccessCenter';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  SlidersHorizontal,
  X,
  Check,
  RotateCcw,
  UserPlus,
  Edit,
  Save,
} from 'lucide-react';

/* ========================================================================
   SUB-COMPONENT 1: USER PERMISSIONS MATRIX MODAL
   ======================================================================== */
interface UserPermissionsMatrixModalProps {
  currentUser: User | null;
  user: User;
  isOpen: boolean;
  onClose: () => void;
  onSave: (permissions: UserSectionPermissions) => Promise<void>;
  onApplyToRole: (role: UserRole, permissions: UserSectionPermissions) => Promise<void>;
}

export const UserPermissionsMatrixModal: React.FC<UserPermissionsMatrixModalProps> = ({
  currentUser,
  user,
  onClose,
  onSave,
  onApplyToRole,
}) => {
  const defaultRolePerms = DEFAULT_ROLE_POLICIES[user.role]?.sectionPermissions || {};

  const [permissions, setPermissions] = useState<UserSectionPermissions>(() => {
    const initial: UserSectionPermissions = {};
    for (const sec of ALL_CONFIGURABLE_SECTIONS) {
      initial[sec.id] =
        user.sectionPermissions?.[sec.id] ||
        defaultRolePerms[sec.id] ||
        (sec.id === 'dashboard' ? 'view_all' : 'none');
    }
    return initial;
  });

  const [saving, setSaving] = useState(false);

  const handleLevelChange = (sectionId: AppSectionId, level: PermissionAccessLevel) => {
    setPermissions(prev => ({
      ...prev,
      [sectionId]: level,
    }));
  };

  const applyAdminPreset = () => {
    const allManage: UserSectionPermissions = {};
    ALL_CONFIGURABLE_SECTIONS.forEach(s => {
      allManage[s.id] = 'manage_all';
    });
    setPermissions(allManage);
  };

  const applySupervisorPreset = () => {
    setPermissions({
      dashboard: 'view_all',
      cartable: 'manage_all',
      courses: 'manage_all',
      products: 'manage_all',
      counseling: 'manage_all',
      specialized_counseling: 'manage_all',
      research: 'manage_all',
      rulings: 'manage_all',
      welfare: 'manage_all',
      synergy: 'manage_all',
      finance: 'view_all',
      alumni: 'manage_all',
      users: 'view_all',
      admin: 'view_all',
      site_sections: 'none',
    });
  };

  const applyAlumniPreset = () => {
    setPermissions({
      dashboard: 'view_all',
      cartable: 'manage_own',
      courses: 'manage_own',
      products: 'manage_own',
      counseling: 'manage_own',
      specialized_counseling: 'manage_own',
      research: 'manage_own',
      rulings: 'manage_own',
      welfare: 'manage_own',
      synergy: 'manage_own',
      finance: 'none',
      alumni: 'none',
      users: 'none',
      admin: 'none',
      site_sections: 'none',
    });
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave(permissions);
    setSaving(false);
  };

  const roleMeta = getRoleMetadata(user.role);

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-1 sm:p-4 overflow-hidden" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-3xl w-full max-w-4xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#071E17] text-[#F3D078] flex items-center justify-center shadow-xs shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 truncate">
                  تنظیم سطح دسترسی اختصاصی کاربر: «{user.fullName}»
                </h3>
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 truncate tabular-nums">
                نقش فعلی: {roleMeta.title} · کد ملی: {toPersianNumbers(user.nationalId)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 flex items-center justify-center text-stone-500 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Presets Bar */}
        <div className="px-5 py-2.5 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 text-xs overflow-x-auto shrink-0">
          <span className="font-bold text-stone-600 dark:text-stone-300 whitespace-nowrap shrink-0">
            الگوهای آماده دسترسی:
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={applyAdminPreset}
              className="px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-900 dark:text-purple-200 border border-purple-200 dark:border-purple-800 font-bold hover:bg-purple-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              دسترسی کامل مدیریتی
            </button>
            <button
              type="button"
              onClick={applySupervisorPreset}
              className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-200 border border-teal-200 dark:border-teal-800 font-bold hover:bg-teal-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              مسئول اجرایی خدمات
            </button>
            <button
              type="button"
              onClick={applyAlumniPreset}
              className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 font-bold hover:bg-emerald-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              دانش‌آموخته مرکز
            </button>
          </div>
        </div>

        {/* Permissions Segmented List */}
        <div className="p-4 sm:p-5 overflow-y-auto overscroll-y-contain space-y-2 flex-1 min-h-0 bg-[#F8F7F2] dark:bg-stone-950/60">
          {ALL_CONFIGURABLE_SECTIONS.map((section, idx) => {
            const currentLevel = permissions[section.id] || 'none';
            const SectionIcon = section.icon;
            const isSiteSectionsRestricted =
              section.id === 'site_sections' &&
              user.role !== 'admin' &&
              user.role !== 'super_admin' &&
              user.role !== 'alumni_manager';

            return (
              <div
                key={section.id}
                className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[11px] font-bold text-stone-400 tabular-nums w-5 text-center shrink-0">
                    {toPersianNumbers(idx + 1)}
                  </span>
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${section.accentBg} ${section.accentText}`}>
                    <SectionIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-stone-900 dark:text-stone-100 text-xs truncate">
                      {section.title}
                    </h4>
                    <p className="text-[10px] text-stone-500 dark:text-stone-400">
                      {section.category}
                    </p>
                  </div>
                </div>

                {/* 5-Way Color-Coded Segmented Bar */}
                <div className="flex flex-wrap items-center gap-1 bg-[#F5F4EE] dark:bg-stone-800 p-1 rounded-xl border border-stone-200 dark:border-stone-700">
                  {PERMISSION_SEGMENTS.map(seg => {
                    const isSelected = currentLevel === seg.value;
                    return (
                      <button
                        key={seg.value}
                        type="button"
                        disabled={isSiteSectionsRestricted && seg.value !== 'none'}
                        title={seg.fullLabel}
                        onClick={() => handleLevelChange(section.id, seg.value)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected ? seg.activeClass : seg.inactiveClass
                        } disabled:opacity-40`}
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

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-950 border-t border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs shrink-0">
          {user.role !== 'admin' &&
            user.role !== 'super_admin' &&
            (currentUser?.role === 'admin' ||
              currentUser?.role === 'super_admin' ||
              user.role !== 'alumni_manager') && (
              <button
                type="button"
                onClick={() => onApplyToRole(user.role, permissions)}
                className="text-stone-700 dark:text-stone-300 hover:text-emerald-800 dark:hover:text-emerald-400 font-extrabold flex items-center gap-1.5 underline cursor-pointer text-[11px]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>تعمیم این الگو به کلیه کاربران نقش «{roleMeta.title}»</span>
              </button>
            )}

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end mr-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 font-bold cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره سطح دسترسی کاربر'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

/* ========================================================================
   SUB-COMPONENT 2: NEW USER REGISTRATION MODAL
   ======================================================================== */
interface NewUserModalProps {
  currentUser: User | null;
  isOpen: boolean;
  onClose: () => void;
  onRegister: (newUser: any) => Promise<void>;
}

export const NewUserRegistrationModal: React.FC<NewUserModalProps> = ({
  currentUser,
  onClose,
  onRegister,
}) => {
  const assignableRoles = NINE_ORGANIZATIONAL_ROLES.filter(r =>
    canActorAssignTargetRole(currentUser?.role, r.id)
  );

  const [isUsernameEdited, setIsUsernameEdited] = useState(false);
  const [isPasswordEdited, setIsPasswordEdited] = useState(false);

  const [formData, setFormData] = useState({
    fullName: '',
    nationalId: '',
    centerCode: '',
    phone: '',
    username: '',
    password: '',
    role: 'alumni' as UserRole,
    roleTitle: 'دانش‌آموختگان',
    siteTitle: '',
    profilePictureUrl: '',
    organization: 'مرکز فقه و حقوق اسلامی',
    graduationYear: '۱۴۰۲',
    judicialGrade: 8,
    courtBranch: 'شعبه دادگاه عمومی و تجدیدنظر',
    province: 'تهران',
  });

  const [loading, setLoading] = useState(false);
  const [uploadingPic, setUploadingPic] = useState(false);

  const handleNationalIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData(prev => ({
      ...prev,
      nationalId: val,
      username: isUsernameEdited ? prev.username : val,
    }));
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData(prev => ({
      ...prev,
      phone: val,
      password: isPasswordEdited ? prev.password : val,
    }));
  };

  const handleProfilePicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPic(true);
    const reader = new FileReader();
    reader.onload = async evt => {
      const base64 = evt.target?.result as string;
      try {
        const res = await api.uploadProfilePicture(base64, file.name);
        if (res.success && res.url) {
          setFormData(prev => ({ ...prev, profilePictureUrl: res.url }));
        }
      } catch (err: any) {
        window.dispatchEvent(
          new CustomEvent('app:toast', {
            detail: { title: 'خطا در آپلود تصویر', message: err?.message || String(err), type: 'error' },
          })
        );
      } finally {
        setUploadingPic(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const isAlumni = formData.role === 'alumni';
    const username = formData.username.trim() || formData.nationalId.trim();
    const password = formData.password.trim() || formData.phone.trim();
    const defPerms = DEFAULT_ROLE_POLICIES[formData.role]?.sectionPermissions;

    await onRegister({
      ...formData,
      username,
      password,
      siteTitle: formData.siteTitle.trim() || formData.roleTitle,
      hasAccount: true,
      avatarText: formData.fullName.slice(0, 2),
      isActive: true,
      personnelId: String(Math.floor(100000 + Math.random() * 900000)),
      judicialGrade: isAlumni ? Number(formData.judicialGrade) || 1 : 0,
      graduationYear: isAlumni ? formData.graduationYear : '-',
      sectionPermissions: defPerms,
    });

    setLoading(false);
  };

  const isAlumni = formData.role === 'alumni';

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-1 sm:p-4 overflow-hidden" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-3xl w-full max-w-2xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shadow-xs shrink-0">
              <UserPlus className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-stone-900 dark:text-stone-100 truncate">
                ایجاد کاربر و حساب کاربری جدید
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                ثبت مستقیم در پایگاه داده با تخصیص نقش و سطح دسترسی پیش‌فرض
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 flex items-center justify-center text-stone-500 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          id="new-user-reg-form"
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 overflow-y-auto overscroll-y-contain space-y-4 flex-1 min-h-0 text-xs"
        >
          {/* Role Selector respecting Super Admin vs Alumni Manager hierarchy */}
          <div className="space-y-1.5 p-3 rounded-xl bg-[#F8F7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800">
            <label className="font-extrabold text-stone-800 dark:text-stone-200 block">
              انتخاب نقش سازمانی کاربر:
            </label>
            <select
              value={formData.role}
              onChange={e => {
                const nextRole = e.target.value as UserRole;
                const meta = getRoleMetadata(nextRole);
                setFormData(prev => ({
                  ...prev,
                  role: nextRole,
                  roleTitle: meta.title,
                  judicialGrade: nextRole === 'alumni' ? 8 : 0,
                }));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-extrabold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              {assignableRoles.map(r => (
                <option key={r.id} value={r.id}>
                  نقش {toPersianNumbers(r.number)}: {r.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">نام و نام خانوادگی:</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold text-stone-900 dark:text-stone-100"
                placeholder="مثال: دکتر مهدی حسینی"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">کد ملی:</label>
              <input
                type="text"
                required
                value={formData.nationalId}
                onChange={handleNationalIdChange}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
                placeholder="0012345678"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-emerald-900 dark:text-emerald-300">کد مرکز (اختصاصی):</label>
              <input
                type="text"
                value={formData.centerCode}
                onChange={e => setFormData({ ...formData, centerCode: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 font-sans tabular-nums font-bold text-emerald-950 dark:text-emerald-200"
                placeholder="MRK-1403-101"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">شماره تلفن همراه:</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={handlePhoneChange}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
                placeholder="09121112233"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-bold text-stone-700 dark:text-stone-300">نام کاربری ورود:</label>
                {isUsernameEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsUsernameEdited(false);
                      setFormData(prev => ({ ...prev, username: prev.nationalId }));
                    }}
                    className="text-[10px] text-emerald-700 hover:underline font-bold cursor-pointer"
                  >
                    همگام با کد ملی
                  </button>
                )}
              </div>
              <input
                type="text"
                value={formData.username}
                onChange={e => {
                  setIsUsernameEdited(true);
                  setFormData(prev => ({ ...prev, username: e.target.value }));
                }}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
                placeholder="پیش‌فرض: همان کد ملی"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-bold text-stone-700 dark:text-stone-300">رمز عبور ورود:</label>
                {isPasswordEdited && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPasswordEdited(false);
                      setFormData(prev => ({ ...prev, password: prev.phone }));
                    }}
                    className="text-[10px] text-emerald-700 hover:underline font-bold cursor-pointer"
                  >
                    همگام با موبایل
                  </button>
                )}
              </div>
              <input
                type="text"
                value={formData.password}
                onChange={e => {
                  setIsPasswordEdited(true);
                  setFormData(prev => ({ ...prev, password: e.target.value }));
                }}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
                placeholder="پیش‌فرض: همان شماره همراه"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">عنوان و سمت سازمانی:</label>
              <input
                type="text"
                value={formData.roleTitle}
                onChange={e => setFormData({ ...formData, roleTitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">سازمان یا نهاد متبوع:</label>
              <input
                type="text"
                value={formData.organization}
                onChange={e => setFormData({ ...formData, organization: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1 sm:col-span-2 p-3 rounded-xl bg-stone-100/80 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 flex items-center justify-between gap-3">
              <span className="font-bold text-stone-700 dark:text-stone-300">تصویر پروفایل کاربر (اختیاری):</span>
              <label className="px-3.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs cursor-pointer transition-colors">
                <span>{uploadingPic ? 'در حال آپلود...' : 'انتخاب تصویر'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPic}
                  onChange={handleProfilePicUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </form>

        <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-950 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 font-bold text-xs cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="submit"
            form="new-user-reg-form"
            disabled={loading}
            className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-extrabold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Check className="w-4 h-4" />
            <span>{loading ? 'در حال ثبت...' : 'ایجاد حساب کاربری'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

/* ========================================================================
   SUB-COMPONENT 3: EDIT FULL USER DETAILS MODAL
   ======================================================================== */
interface EditUserFullModalProps {
  currentUser: User | null;
  user: User;
  isOpen: boolean;
  onClose: () => void;
  onSave: (userId: string, updates: Partial<User>) => Promise<void>;
}

export const EditUserFullModal: React.FC<EditUserFullModalProps> = ({
  currentUser,
  user,
  onClose,
  onSave,
}) => {
  const canChangeRole = canActorManageTargetUser(currentUser, user, 'change_role');
  const assignableRoles = NINE_ORGANIZATIONAL_ROLES.filter(r =>
    canActorAssignTargetRole(currentUser?.role, r.id)
  );

  const [formData, setFormData] = useState({
    fullName: user.fullName || '',
    nationalId: user.nationalId || '',
    centerCode: user.centerCode || '',
    phone: user.phone || '',
    username: user.username || user.nationalId || '',
    password: '',
    role: ((user.role === 'super_admin' ? 'admin' : user.role) || 'alumni') as UserRole,
    roleTitle: user.roleTitle || '',
    siteTitle: user.siteTitle || '',
    profilePictureUrl: user.profilePictureUrl || '',
    organization: user.organization || 'قوه قضائیه',
    graduationYear: user.graduationYear || '۱۴۰۰',
    judicialGrade: user.judicialGrade || 8,
    courtBranch: user.courtBranch || '',
    province: user.province || 'تهران',
    isActive: user.isActive !== undefined ? user.isActive : true,
  });

  const [loading, setLoading] = useState(false);
  const [uploadingPic, setUploadingPic] = useState(false);

  const handleProfilePicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPic(true);
    const reader = new FileReader();
    reader.onload = async evt => {
      const base64 = evt.target?.result as string;
      try {
        const res = await api.uploadProfilePicture(base64, file.name);
        if (res.success && res.url) {
          setFormData(prev => ({ ...prev, profilePictureUrl: res.url }));
        }
      } catch (err: any) {
        window.dispatchEvent(
          new CustomEvent('app:toast', {
            detail: { title: 'خطا در آپلود تصویر', message: err?.message || String(err), type: 'error' },
          })
        );
      } finally {
        setUploadingPic(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const isAlumni = formData.role === 'alumni';
    const payload: Record<string, any> = {
      ...formData,
      siteTitle: formData.siteTitle.trim() || formData.roleTitle,
      avatarText: formData.fullName.slice(0, 2),
      judicialGrade: isAlumni ? Number(formData.judicialGrade) || 1 : 0,
      graduationYear: isAlumni ? formData.graduationYear : '-',
    };
    if (!canChangeRole) {
      delete payload.role;
    }
    if (!formData.password || !formData.password.trim()) {
      delete payload.password;
    } else {
      payload.password = formData.password.trim();
    }

    await onSave(user.id, payload);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-1 sm:p-4 overflow-hidden" dir="rtl">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-3xl w-full max-w-2xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Edit className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-stone-900 dark:text-stone-100 truncate">
                ویرایش مشخصات، نام کاربری و رمز عبور: «{user.fullName}»
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                تغییرات مستقیماً در پایگاه داده ذخیره می‌شود
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-800 flex items-center justify-center text-stone-500 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          id="edit-user-full-form"
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 overflow-y-auto overscroll-y-contain space-y-4 flex-1 min-h-0 text-xs"
        >
          {canChangeRole && (
            <div className="space-y-1.5 p-3 rounded-xl bg-[#F8F7F2] dark:bg-stone-950/60 border border-stone-200 dark:border-stone-800">
              <label className="font-extrabold text-stone-800 dark:text-stone-200 block">
                نقش سازمانی کاربر:
              </label>
              <select
                value={formData.role}
                onChange={e => {
                  const nextRole = e.target.value as UserRole;
                  const meta = getRoleMetadata(nextRole);
                  setFormData(prev => ({
                    ...prev,
                    role: nextRole,
                    roleTitle: meta.title,
                  }));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-extrabold text-stone-900 dark:text-stone-100"
              >
                {assignableRoles.map(r => (
                  <option key={r.id} value={r.id}>
                    نقش {toPersianNumbers(r.number)}: {r.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">نام و نام خانوادگی:</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">کد ملی:</label>
              <input
                type="text"
                required
                value={formData.nationalId}
                onChange={e => setFormData({ ...formData, nationalId: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-amber-900 dark:text-amber-300">کد مرکز:</label>
              <input
                type="text"
                value={formData.centerCode}
                onChange={e => setFormData({ ...formData, centerCode: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 font-sans tabular-nums font-bold text-amber-950 dark:text-amber-200"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">شماره تلفن همراه:</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-bold text-stone-700 dark:text-stone-300">نام کاربری ورود:</label>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, username: prev.nationalId }))}
                  className="text-[10px] text-amber-700 hover:underline font-bold cursor-pointer"
                >
                  همسان با کد ملی
                </button>
              </div>
              <input
                type="text"
                value={formData.username}
                onChange={e => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="font-bold text-stone-700 dark:text-stone-300">رمز عبور جدید (اختیاری):</label>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, password: prev.phone }))}
                  className="text-[10px] text-amber-700 hover:underline font-bold cursor-pointer"
                >
                  همسان با موبایل
                </button>
              </div>
              <input
                type="text"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                placeholder="خالی = بدون تغییر رمز فعلی"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-sans tabular-nums font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">سمت و عنوان سازمانی:</label>
              <input
                type="text"
                value={formData.roleTitle}
                onChange={e => setFormData({ ...formData, roleTitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-stone-700 dark:text-stone-300">سازمان یا نهاد متبوع:</label>
              <input
                type="text"
                value={formData.organization}
                onChange={e => setFormData({ ...formData, organization: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-1 sm:col-span-2 p-3 rounded-xl bg-stone-100/80 dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 flex items-center justify-between gap-3">
              <span className="font-bold text-stone-700 dark:text-stone-300">تصویر پروفایل:</span>
              <label className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer transition-colors">
                <span>{uploadingPic ? 'در حال آپلود...' : 'تغییر تصویر'}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPic}
                  onChange={handleProfilePicUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </form>

        <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-950 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-200 font-bold text-xs cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="submit"
            form="edit-user-full-form"
            disabled={loading}
            className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'در حال ثبت...' : 'ذخیره تغییرات کاربر'}</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
