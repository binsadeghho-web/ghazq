import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { IdentityFieldConfig, IdentityFieldTabId, User } from '../../types';
import { computeProfileCompletion } from '../../utils/profileCompletion';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  IDENTITY_TABS,
  getUserFieldValue,
  resolveIdentityFieldsSchema,
  setUserFieldValue,
} from '../../utils/identityFieldsSchema';
import { api } from '../../services/apiClient';
import {
  IdCard,
  Lock,
  ShieldCheck,
  GraduationCap,
  Building2,
  Briefcase,
  CheckCircle2,
  X,
  Save,
  Sparkles,
  Upload,
  AlertTriangle,
  Award,
} from 'lucide-react';

interface AlumniIdentityCardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TAB_ICON_MAP: Record<IdentityFieldTabId, React.ComponentType<{ className?: string }>> = {
  identity: ShieldCheck,
  academic: GraduationCap,
  association: Building2,
  career: Briefcase,
};

export const AlumniIdentityCardModal: React.FC<AlumniIdentityCardModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { currentUser, alumniProfileSettings, updateMyIdentity, refreshAlumniProfileSettings } = useApp();
  const [activeTab, setActiveTab] = useState<IdentityFieldTabId>('identity');
  const [saving, setSaving] = useState(false);
  const [uploadingPic, setUploadingPic] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [formData, setFormData] = useState<Partial<User>>({});

  const schema = useMemo(
    () => resolveIdentityFieldsSchema(alumniProfileSettings),
    [alumniProfileSettings]
  );

  useEffect(() => {
    if (isOpen && currentUser) {
      refreshAlumniProfileSettings();
      setFormData({
        siteTitle: currentUser.siteTitle || '',
        profilePictureUrl: currentUser.profilePictureUrl || '',
        fatherName: currentUser.fatherName || '',
        idNumber: currentUser.idNumber || '',
        birthDate: currentUser.birthDate || '',
        maritalStatus: currentUser.maritalStatus || 'متاهل',
        childrenCount: currentUser.childrenCount ?? 0,
        email: currentUser.email || '',
        residentialAddress: currentUser.residentialAddress || '',
        academicDegree: currentUser.academicDegree || '',
        seminaryLevel: currentUser.seminaryLevel || '',
        seminarySchool: currentUser.seminarySchool || '',
        universityDegree: currentUser.universityDegree || '',
        universityName: currentUser.universityName || '',
        fieldOfStudy: currentUser.fieldOfStudy || '',
        graduationYear: currentUser.graduationYear || '',
        thesisTitle: currentUser.thesisTitle || '',
        supervisorProfessor: currentUser.supervisorProfessor || '',
        academicHonors: currentUser.academicHonors || '',
        associationMembershipDate: currentUser.associationMembershipDate || '',
        associationResponsibility: currentUser.associationResponsibility || '',
        membershipStatus: currentUser.membershipStatus || 'active',
        internalNotes: currentUser.internalNotes || '',
        employmentStatus: currentUser.employmentStatus || 'شاغل قضایی',
        personnelId: currentUser.personnelId || '',
        judicialGrade: currentUser.judicialGrade ?? 8,
        courtBranch: currentUser.courtBranch || '',
        province: currentUser.province || '',
        organization: currentUser.organization || '',
        currentJudicialPost: currentUser.currentJudicialPost || '',
        serviceYears: currentUser.serviceYears ?? 0,
        judicialSpecialty: currentUser.judicialSpecialty || '',
        customFields: { ...(currentUser.customFields || {}) },
      });
      setFeedback(null);
    }
  }, [isOpen, currentUser, refreshAlumniProfileSettings]);

  if (!isOpen || !currentUser) return null;

  const isStaff =
    currentUser.role !== 'alumni' &&
    currentUser.role !== 'customer';
  const isEditingAllowed = isStaff || alumniProfileSettings.allowAlumniProfileCompletion !== false;

  const previewUser: User = {
    ...currentUser,
    ...formData,
    customFields: {
      ...(currentUser.customFields || {}),
      ...(formData.customFields || {}),
    },
  };
  const report = computeProfileCompletion(previewUser, alumniProfileSettings);

  const visibleTabFields = schema.filter(
    f => f.enabled && !f.isCoreLocked && f.tab === activeTab
  );

  const handleFieldChange = (field: IdentityFieldConfig, val: any) => {
    setFormData(prev => setUserFieldValue(prev, field, val));
  };

  const handleProfilePicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !isEditingAllowed) return;

    setUploadingPic(true);
    const reader = new FileReader();
    reader.onload = async evt => {
      const base64 = evt.target?.result as string;
      try {
        const res = await api.uploadProfilePicture(base64, file.name);
        if (res.success && res.url) {
          setFormData(prev => ({ ...prev, profilePictureUrl: res.url }));
          setFeedback({ type: 'success', message: 'تصویر نمایه بارگذاری شد. جهت ثبت نهایی دکمه ذخیره را بزنید.' });
        }
      } catch (err: any) {
        setFeedback({ type: 'error', message: err?.message || 'خطا در بارگذاری تصویر نمایه' });
      } finally {
        setUploadingPic(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditingAllowed) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateMyIdentity(formData);
      setFeedback({
        type: 'success',
        message: 'اطلاعات کارت هویتی شما با موفقیت در پایگاه داده MySQL ذخیره و همگام‌سازی گردید.',
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'خطا در ذخیره تغییرات کارت اطلاعات هویتی',
      });
    } finally {
      setSaving(false);
    }
  };

  const ringCirc = 2 * Math.PI * 20;
  const ringOff = ringCirc * (1 - Math.max(0, Math.min(100, report.percent)) / 100);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-md flex items-end sm:items-center justify-center p-1 sm:p-5 overflow-hidden"
        dir="rtl"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          onClick={e => e.stopPropagation()}
          className="bg-[#FCFCFA] rounded-t-[28px] sm:rounded-[32px] w-full max-w-4xl border border-stone-200 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh] text-stone-900"
        >
          {/* Executive Digital Identity Card Header */}
          <div className="shrink-0 relative overflow-hidden bg-gradient-to-l from-[#071E17] via-[#0B2B21] to-[#113B2E] text-white px-4 py-4 sm:px-6 sm:py-5 border-b border-amber-400/25">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-l from-transparent via-amber-300/70 to-transparent"
            />
            <div className="flex items-center justify-between gap-3 relative z-10">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  {formData.profilePictureUrl || currentUser.profilePictureUrl ? (
                    <img
                      src={formData.profilePictureUrl || currentUser.profilePictureUrl}
                      alt={currentUser.fullName}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover shadow-md border-2 border-[#F3D078]/80"
                    />
                  ) : (
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#F3D078]/15 border border-[#F3D078]/45 text-[#F3D078] flex items-center justify-center font-black text-lg shadow-md">
                      <IdCard className="w-6 h-6 sm:w-7 sm:h-7" />
                    </div>
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-1 -left-1 w-5 h-5 rounded-lg bg-[#F3D078] text-[#071E17] flex items-center justify-center shadow"
                  >
                    <Award className="w-3 h-3" />
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm sm:text-lg font-black text-white truncate">
                      کارت اطلاعات هویتی من
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-black bg-[#F3D078]/20 text-[#F3D078] border border-[#F3D078]/40 tabular-nums shrink-0">
                      کد مرکز: {toPersianNumbers(currentUser.centerCode || 'ثبت‌نشده')}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-emerald-100/80 mt-0.5 font-medium truncate">
                    {currentUser.fullName} · وضعیت پرونده: {toPersianNumbers(report.filledCount)} از {toPersianNumbers(report.totalCount)} مورد فعال
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:flex items-center gap-2.5 bg-white/10 border border-white/15 rounded-2xl px-3 py-1.5">
                  <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                    <svg className="w-11 h-11 -rotate-90" viewBox="0 0 48 48">
                      <circle cx="24" cy="24" r="20" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="4" />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke="#F3D078"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={ringCirc}
                        strokeDashoffset={ringOff}
                      />
                    </svg>
                    <span className="absolute text-[10px] font-black text-[#F3D078] tabular-nums">
                      {toPersianNumbers(report.percent)}٪
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-emerald-100/75 block">تکمیل پرونده</span>
                    <span className="text-xs font-black text-white">شناسه رسمی مرکز</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="بستن"
                  className="shrink-0 w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>

          {/* 4 Tabs Navigation */}
          <div className="shrink-0 flex items-center border-b border-stone-200 bg-white px-4 sm:px-6 overflow-x-auto scrollbar-none gap-2 text-xs font-bold">
            {IDENTITY_TABS.map(tab => {
              const TabIcon = TAB_ICON_MAP[tab.id];
              const countInTab = schema.filter(f => f.enabled && !f.isCoreLocked && f.tab === tab.id).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-3 px-3 border-b-2 flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'border-emerald-800 text-emerald-900 font-black'
                      : 'border-transparent text-stone-500 hover:text-stone-800'
                  }`}
                >
                  <TabIcon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span className="text-[10px] font-bold text-stone-400 tabular-nums">
                    ({toPersianNumbers(countInTab)})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Form Body */}
          <form
            id="alumni-identity-form"
            onSubmit={handleSubmit}
            className="p-4 sm:p-6 overflow-y-auto overscroll-y-contain space-y-4 flex-1 min-h-0 text-xs"
          >
            {!isEditingAllowed ? (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-black">ویرایش اطلاعات هویتی در حال حاضر توسط مدیر دانش‌آموختگان غیرفعال است.</p>
                  <p className="text-[11px] text-rose-700">
                    شما می‌توانید مشخصات ثبت‌شده خود را مشاهده فرمایید. در صورت نیاز به اصلاح اطلاعات، از طریق کارتابل درخواست خود را ارسال نمایید.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-950 text-xs flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  {alumniProfileSettings.noticeText ||
                    'امکان تکمیل و به‌روزرسانی اطلاعات تکمیلی توسط دانش‌آموختگان فعال است. چهار مشخصه پایه هویتی (نام، کد ملی، تلفن همراه و کد مرکز) ثابت و غیرقابل ویرایش هستند.'}
                </span>
              </div>
            )}

            {feedback && (
              <div
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-800 text-white border-emerald-700'
                    : 'bg-rose-100 text-rose-900 border-rose-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  className="text-[11px] underline opacity-80 hover:opacity-100 cursor-pointer"
                >
                  بستن
                </button>
              </div>
            )}

            {/* 4 CORE LOCKED FIELDS BOX */}
            <div className="p-3.5 rounded-2xl bg-[#F5F4EE] border border-stone-200 space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-black text-stone-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>مشخصات پایه هویتی و کد مرکز (ثابت)</span>
                </span>
                <span className="text-[10px] font-bold text-stone-600">
                  تغییر صرفاً توسط مسئول پرونده
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-stone-200/80">
                  <span className="text-[10px] font-bold text-stone-500 block">نام و نام خانوادگی:</span>
                  <span className="font-black text-stone-900 mt-0.5 block truncate">
                    {currentUser.fullName}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-stone-200/80">
                  <span className="text-[10px] font-bold text-stone-500 block">کد ملی:</span>
                  <span className="font-mono font-black text-stone-900 mt-0.5 block tabular-nums">
                    {toPersianNumbers(currentUser.nationalId)}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white border border-stone-200/80">
                  <span className="text-[10px] font-bold text-stone-500 block">شماره همراه:</span>
                  <span className="font-mono font-black text-stone-900 mt-0.5 block tabular-nums">
                    {toPersianNumbers(currentUser.phone || '---')}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300/90">
                  <span className="text-[10px] font-bold text-amber-800 block">کد مرکز:</span>
                  <span className="font-mono font-black text-amber-950 mt-0.5 block tabular-nums">
                    {toPersianNumbers(currentUser.centerCode || 'تخصیص نیافته')}
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Fields Grid for Active Tab */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleTabFields.map(field => {
                const val = getUserFieldValue(formData, field);
                const fieldEditable = isEditingAllowed && (isStaff || field.editableByAlumni !== false);
                const isWide = field.type === 'textarea';

                return (
                  <div
                    key={field.key}
                    className={`space-y-1.5 ${isWide ? 'sm:col-span-2 lg:col-span-3' : ''}`}
                  >
                    <label className="font-bold text-stone-700 flex items-center justify-between gap-1">
                      <span>
                        {field.label}
                        {field.required && <span className="text-rose-600 mr-1">*</span>}
                      </span>
                      {!fieldEditable && (
                        <span className="text-[10px] text-stone-400 font-normal flex items-center gap-0.5">
                          <Lock className="w-3 h-3" />
                          <span>فقط مشاهده</span>
                        </span>
                      )}
                    </label>

                    {field.type === 'select' ? (
                      <select
                        disabled={!fieldEditable}
                        required={field.required && fieldEditable}
                        value={val ?? (field.options?.[0] || '')}
                        onChange={e => handleFieldChange(field, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] border border-stone-200 font-bold text-stone-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-700"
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
                        disabled={!fieldEditable}
                        required={field.required && fieldEditable}
                        value={val ?? ''}
                        onChange={e => handleFieldChange(field, e.target.value)}
                        placeholder={field.placeholder || ''}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] border border-stone-200 font-medium text-stone-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      />
                    ) : field.type === 'number' ? (
                      <input
                        type="number"
                        min={field.key === 'judicialGrade' ? 1 : 0}
                        max={field.key === 'judicialGrade' ? 11 : undefined}
                        disabled={!fieldEditable}
                        required={field.required && fieldEditable}
                        value={val ?? 0}
                        onChange={e => handleFieldChange(field, e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] border border-stone-200 font-bold text-stone-900 tabular-nums disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-700"
                      />
                    ) : (
                      <input
                        type={field.key === 'email' ? 'email' : 'text'}
                        disabled={!fieldEditable}
                        required={field.required && fieldEditable}
                        value={val ?? ''}
                        onChange={e => handleFieldChange(field, e.target.value)}
                        placeholder={field.placeholder || ''}
                        className={`w-full px-3.5 py-2.5 rounded-xl bg-[#F5F4EE] border border-stone-200 font-bold text-stone-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-emerald-700 ${
                          field.key === 'email' || field.key === 'birthDate' || field.key === 'graduationYear'
                            ? 'font-mono'
                            : ''
                        }`}
                      />
                    )}
                  </div>
                );
              })}

              {/* Profile picture uploader inside Identity tab */}
              {activeTab === 'identity' && isEditingAllowed && (
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3 pt-1">
                  <label className="font-bold text-stone-700">تصویر نمایه شخصی:</label>
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F5F4EE] border border-stone-200">
                    <label className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center gap-2 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingPic ? 'در حال بارگذاری...' : 'انتخاب تصویر جدید'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPic}
                        onChange={handleProfilePicUpload}
                        className="hidden"
                      />
                    </label>
                    {formData.profilePictureUrl ? (
                      <span className="text-[11px] text-emerald-800 font-bold">تصویر بارگذاری‌شده آماده ذخیره است</span>
                    ) : (
                      <span className="text-[11px] text-stone-500">فرمت‌های مجاز: JPG, PNG, WebP</span>
                    )}
                  </div>
                </div>
              )}

              {visibleTabFields.length === 0 && (
                <div className="sm:col-span-2 lg:col-span-3 p-6 text-center rounded-2xl bg-[#F5F4EE] border border-stone-200 text-stone-500">
                  در این سربرگ در حال حاضر فیلد فعالی تعریف نشده است.
                </div>
              )}
            </div>
          </form>

          {/* Pinned Modal Footer */}
          <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-4 border-t border-stone-200 bg-[#F5F4EE] flex items-center justify-between gap-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <span className="text-[11px] text-stone-500 font-medium hidden sm:inline">
              {isEditingAllowed
                ? '* کلیه اطلاعات تکمیلی با کنترل هم‌زمانی در پایگاه داده ذخیره می‌شود.'
                : '* کارت هویتی در حالت فقط خواندنی قرار دارد.'}
            </span>
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 min-h-[42px] rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
              {isEditingAllowed && (
                <button
                  type="submit"
                  form="alumni-identity-form"
                  disabled={saving}
                  className="flex-1 sm:flex-none px-6 py-2.5 min-h-[42px] rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'در حال ذخیره‌سازی...' : 'ذخیره تغییرات'}</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
