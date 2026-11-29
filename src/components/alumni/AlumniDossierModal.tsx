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
import { computeProfileCompletion } from '../../utils/profileCompletion';
import { NINE_ORGANIZATIONAL_ROLES } from '../../utils/rbacPolicy';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  X,
  Save,
  Printer,
  CheckCircle2,
  UserPlus,
  ShieldCheck,
  GraduationCap,
  Building2,
  Briefcase,
} from 'lucide-react';

interface AlumniDossierModalProps {
  alumni: User;
  isOpen: boolean;
  onClose: () => void;
  settings: AlumniProfileSettingsConfig;
  onSave: (data: Partial<User>) => Promise<void>;
  onOpenCreateAccount: () => void;
}

const TAB_ICON_MAP: Record<IdentityFieldTabId, React.ComponentType<{ className?: string }>> = {
  identity: ShieldCheck,
  academic: GraduationCap,
  association: Building2,
  career: Briefcase,
};

export const AlumniDossierModal: React.FC<AlumniDossierModalProps> = ({
  alumni,
  onClose,
  settings,
  onSave,
  onOpenCreateAccount,
}) => {
  const [activeTab, setActiveTab] = useState<IdentityFieldTabId>('identity');
  const [saving, setSaving] = useState(false);

  const schema = useMemo(() => resolveIdentityFieldsSchema(settings), [settings]);

  const [formData, setFormData] = useState<Partial<User>>({
    fullName: alumni.fullName,
    nationalId: alumni.nationalId,
    centerCode: alumni.centerCode || '',
    phone: alumni.phone || '',
    siteTitle: alumni.siteTitle || '',
    role: alumni.role,
    roleTitle: alumni.roleTitle || '',
    email: alumni.email || '',
    fatherName: alumni.fatherName || '',
    idNumber: alumni.idNumber || '',
    birthDate: alumni.birthDate || '',
    maritalStatus: alumni.maritalStatus || 'متاهل',
    childrenCount: alumni.childrenCount ?? 0,
    residentialAddress: alumni.residentialAddress || '',
    academicDegree: alumni.academicDegree || '',
    seminaryLevel: alumni.seminaryLevel || '',
    seminarySchool: alumni.seminarySchool || '',
    universityDegree: alumni.universityDegree || '',
    universityName: alumni.universityName || '',
    fieldOfStudy: alumni.fieldOfStudy || '',
    graduationYear: alumni.graduationYear || '',
    thesisTitle: alumni.thesisTitle || '',
    supervisorProfessor: alumni.supervisorProfessor || '',
    academicHonors: alumni.academicHonors || '',
    associationMembershipDate: alumni.associationMembershipDate || '',
    associationResponsibility: alumni.associationResponsibility || '',
    membershipStatus: alumni.membershipStatus || 'active',
    internalNotes: alumni.internalNotes || '',
    employmentStatus: alumni.employmentStatus || 'شاغل قضایی',
    personnelId: alumni.personnelId || '',
    judicialGrade: alumni.judicialGrade ?? 8,
    courtBranch: alumni.courtBranch || '',
    province: alumni.province || '',
    organization: alumni.organization || '',
    currentJudicialPost: alumni.currentJudicialPost || '',
    serviceYears: alumni.serviceYears ?? 0,
    judicialSpecialty: alumni.judicialSpecialty || '',
    customFields: { ...(alumni.customFields || {}) },
  });

  const handleFieldChange = (field: IdentityFieldConfig, val: any) => {
    setFormData(prev => setUserFieldValue(prev, field, val));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(formData);
    } finally {
      setSaving(false);
    }
  };

  const hasAccount = alumni.hasAccount !== false;
  const visibleTabFields = schema.filter(f => f.enabled && f.tab === activeTab);
  const completion = computeProfileCompletion(
    {
      ...alumni,
      ...formData,
      customFields: {
        ...(alumni.customFields || {}),
        ...(formData.customFields || {}),
      },
    },
    settings
  );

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
            {alumni.profilePictureUrl ? (
              <img
                src={alumni.profilePictureUrl}
                alt={alumni.fullName}
                className="w-11 h-11 rounded-xl object-cover shrink-0 border border-stone-200"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-emerald-800 text-white flex items-center justify-center font-black text-base shrink-0">
                {alumni.avatarText || alumni.fullName.slice(0, 2)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black truncate">
                  پرونده جامع: {alumni.fullName}
                </h3>
                {hasAccount ? (
                  <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>دارای حساب کاربری</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenCreateAccount}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>ایجاد کاربری</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums truncate">
                کد ملی: {toPersianNumbers(alumni.nationalId)} · کد مرکز: {formData.centerCode || 'ثبت‌نشده'} · تکمیل پرونده: {toPersianNumbers(completion.percent)}٪
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="p-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 cursor-pointer hidden sm:flex"
              title="چاپ شناسنامه"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center text-stone-500 dark:text-stone-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4 Tabs Navigation */}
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

        {/* Body */}
        <form
          id="alumni-dossier-form"
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs"
        >
          {activeTab === 'identity' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-stone-200 dark:border-stone-800">
              <div className="space-y-1">
                <label className="font-bold text-stone-600 dark:text-stone-300">گروه و نقش کاربری:</label>
                <select
                  value={formData.role || 'alumni'}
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
                <label className="font-bold text-stone-600 dark:text-stone-300">عنوان نقش / سمت خلاصه:</label>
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
                      {!(field.options || []).includes(String(val || '')) && (
                        <option value="">انتخاب کنید...</option>
                      )}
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
          </div>
        </form>

        {/* Footer */}
        <div className="px-4 py-3.5 sm:px-6 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-stone-500 dark:text-stone-400 hidden sm:inline">
            * تغییرات با کنترل هم‌زمانی (OCC) در پایگاه داده MySQL ذخیره می‌شود.
          </span>
          <div className="flex items-center gap-2 mr-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              form="alumni-dossier-form"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره تغییرات پرونده'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
