import React, { useState, useMemo } from 'react';
import {
  AlumniProfileSettingsConfig,
  IdentityFieldConfig,
  IdentityFieldTabId,
  User,
  UserRole,
} from '../../types';
import {
  IDENTITY_TABS,
  getUserFieldValue,
  resolveIdentityFieldsSchema,
  setUserFieldValue,
} from '../../utils/identityFieldsSchema';
import { NINE_ORGANIZATIONAL_ROLES } from '../../utils/rbacPolicy';
import { apiClient } from '../../services/apiClient';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  X,
  UserPlus,
  Check,
  Upload,
  Image,
  ShieldCheck,
  GraduationCap,
  Building2,
  Briefcase,
} from 'lucide-react';

interface AlumniRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AlumniProfileSettingsConfig;
  defaultRole?: UserRole;
  onRegister: (data: any) => Promise<void>;
}

const TAB_ICON_MAP: Record<IdentityFieldTabId, React.ComponentType<{ className?: string }>> = {
  identity: ShieldCheck,
  academic: GraduationCap,
  association: Building2,
  career: Briefcase,
};

export const AlumniRegisterModal: React.FC<AlumniRegisterModalProps> = ({
  isOpen,
  onClose,
  settings,
  defaultRole = 'alumni',
  onRegister,
}) => {
  const [activeTab, setActiveTab] = useState<IdentityFieldTabId>('identity');
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(() => resolveIdentityFieldsSchema(settings), [settings]);

  const [formData, setFormData] = useState<Partial<User> & { role: UserRole }>({
    role: defaultRole,
    roleTitle: defaultRole === 'customer' ? 'کاربر آزاد' : 'دانش‌آموخته قضایی',
    fullName: '',
    siteTitle: '',
    profilePictureUrl: '',
    nationalId: '',
    centerCode: '',
    phone: '',
    email: '',
    fatherName: '',
    idNumber: '',
    birthDate: '',
    maritalStatus: 'متاهل',
    childrenCount: 0,
    residentialAddress: '',
    academicDegree: '',
    seminaryLevel: '',
    seminarySchool: '',
    universityDegree: '',
    universityName: '',
    fieldOfStudy: '',
    graduationYear: '',
    thesisTitle: '',
    supervisorProfessor: '',
    academicHonors: '',
    associationMembershipDate: '',
    associationResponsibility: '',
    membershipStatus: 'active',
    internalNotes: '',
    employmentStatus: 'شاغل قضایی',
    personnelId: '',
    judicialGrade: 7,
    courtBranch: '',
    province: '',
    organization: '',
    currentJudicialPost: '',
    serviceYears: 0,
    judicialSpecialty: '',
    customFields: {},
  });

  if (!isOpen) return null;

  const visibleTabFields = schema.filter(f => f.enabled && f.tab === activeTab);

  const handleFieldChange = (field: IdentityFieldConfig, val: any) => {
    setFormData(prev => setUserFieldValue(prev, field, val) as Partial<User> & { role: UserRole });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const reader = new FileReader();
      reader.onload = async event => {
        const base64 = event.target?.result as string;
        if (!base64) {
          setUploadingImage(false);
          return;
        }
        const res = await apiClient.uploadProfilePicture(base64, file.name);
        if (res.success && res.url) {
          setFormData(prev => ({ ...prev, profilePictureUrl: res.url }));
          setFormError(null);
        } else {
          setFormError('خطا در بارگذاری تصویر پروفایل');
        }
        setUploadingImage(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName?.trim() || !formData.nationalId?.trim()) {
      setFormError('لطفاً حداقل نام و نام خانوادگی و کد ملی را وارد فرمایید.');
      setActiveTab('identity');
      return;
    }
    setFormError(null);
    setLoading(true);
    try {
      await onRegister({
        ...formData,
        username: formData.nationalId.trim(),
        password: formData.phone?.trim() || '09121112233',
        role: formData.role || 'alumni',
        roleTitle:
          formData.roleTitle?.trim() ||
          (formData.role === 'customer'
            ? 'کاربر آزاد'
            : `${formData.academicDegree || 'دانش‌آموخته'} · پایه ${toPersianNumbers(
                formData.judicialGrade || 7
              )}`),
        avatarText: formData.fullName.trim().slice(0, 2),
        isActive: true,
        hasAccount: false,
      });
    } catch (err: any) {
      setFormError(err?.message || 'خطا در ثبت پرونده کاربر جدید');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-1 sm:p-5 overflow-hidden"
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl w-full max-w-4xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] text-stone-900 dark:text-stone-100"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black truncate">
                ثبت پرونده جدید در سامانه کاربران و دانش‌آموختگان
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                تکمیل مشخصات بر اساس ساختار فیلدهای پویا (۴ سربرگ)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center text-stone-500 dark:text-stone-300 shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Tabs */}
        <div className="flex items-center border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 sm:px-6 overflow-x-auto gap-2 text-xs font-bold shrink-0">
          {IDENTITY_TABS.map(tab => {
            const TabIcon = TAB_ICON_MAP[tab.id];
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'border-emerald-800 dark:border-emerald-400 text-emerald-900 dark:text-emerald-300 font-black'
                    : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                <TabIcon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <form
          id="alumni-register-form"
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs"
        >
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold">
              {formError}
            </div>
          )}

          {activeTab === 'identity' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-stone-200 dark:border-stone-800">
              <div className="space-y-1">
                <label className="font-bold text-stone-700 dark:text-stone-300">دسته‌بندی و نقش کاربر:</label>
                <select
                  value={formData.role}
                  onChange={e => setFormData(prev => ({ ...prev, role: e.target.value as UserRole }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold"
                >
                  {NINE_ORGANIZATIONAL_ROLES.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-stone-700 dark:text-stone-300">عنوان سمت / توضیح نقش:</label>
                <input
                  type="text"
                  value={formData.roleTitle || ''}
                  onChange={e => setFormData(prev => ({ ...prev, roleTitle: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleTabFields.map(field => {
              const val = getUserFieldValue(formData, field);
              const isWide = field.type === 'textarea';
              return (
                <div
                  key={field.key}
                  className={`space-y-1.5 ${isWide ? 'sm:col-span-2 lg:col-span-3' : ''}`}
                >
                  <label className="font-bold text-stone-700 dark:text-stone-300 block">
                    {field.label}
                    {field.required && <span className="text-rose-600 mr-1">*</span>}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      required={field.required}
                      value={val ?? (field.options?.[0] || '')}
                      onChange={e => handleFieldChange(field, e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold"
                    >
                      {(field.options || []).map(opt => (
                        <option key={opt} value={opt}>
                          {opt === 'active'
                            ? 'عضو پیوسته و فعال'
                            : opt === 'alumni_council'
                            ? 'عضو شورای نخبگان و راهبری'
                            : opt === 'honorary'
                            ? 'عضو افتخاری'
                            : opt}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea
                      rows={2}
                      required={field.required}
                      value={val ?? ''}
                      onChange={e => handleFieldChange(field, e.target.value)}
                      placeholder={field.placeholder || ''}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-medium"
                    />
                  ) : field.type === 'number' ? (
                    <input
                      type="number"
                      min={field.key === 'judicialGrade' ? 1 : 0}
                      max={field.key === 'judicialGrade' ? 11 : undefined}
                      required={field.required}
                      value={val ?? 0}
                      onChange={e => handleFieldChange(field, e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold tabular-nums"
                    />
                  ) : (
                    <input
                      type={field.key === 'email' ? 'email' : 'text'}
                      required={field.required}
                      value={val ?? ''}
                      onChange={e => handleFieldChange(field, e.target.value)}
                      placeholder={field.placeholder || ''}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold ${
                        field.key === 'nationalId' || field.key === 'phone' || field.key === 'centerCode'
                          ? 'font-mono'
                          : ''
                      }`}
                    />
                  )}
                </div>
              );
            })}

            {activeTab === 'identity' && (
              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3 bg-[#F5F4EE] dark:bg-stone-800/50 p-4 rounded-xl border border-stone-200 dark:border-stone-700">
                <label className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                  <Image className="w-4 h-4 text-emerald-700" />
                  <span>تصویر نمایه (اختیاری):</span>
                </label>
                <div className="flex items-center gap-4 pt-1">
                  {formData.profilePictureUrl ? (
                    <img
                      src={formData.profilePictureUrl}
                      alt="نمایه"
                      className="w-14 h-14 rounded-xl object-cover border border-emerald-700"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-stone-200 dark:bg-stone-700 flex items-center justify-center text-stone-400">
                      <Upload className="w-5 h-5" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="block w-full text-xs text-stone-600 dark:text-stone-300 file:ml-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-800 file:text-white cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="px-4 py-3.5 sm:px-6 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="submit"
            form="alumni-register-form"
            disabled={loading}
            className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>{loading ? 'در حال ثبت...' : 'ثبت در پایگاه داده'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
