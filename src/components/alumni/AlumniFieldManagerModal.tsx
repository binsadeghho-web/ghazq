import React, { useState, useEffect } from 'react';
import {
  AlumniProfileSettingsConfig,
  IdentityFieldConfig,
  IdentityFieldTabId,
  IdentityFieldType,
} from '../../types';
import {
  BUILT_IN_FIELD_KEYS,
  IDENTITY_TABS,
  resolveIdentityFieldsSchema,
} from '../../utils/identityFieldsSchema';
import { toPersianNumbers } from '../../utils/persianNumbers';
import {
  X,
  Plus,
  Trash2,
  Save,
  Lock,
  Eye,
  EyeOff,
  Sliders,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface AlumniFieldManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AlumniProfileSettingsConfig;
  onSaveSchema: (nextSchema: IdentityFieldConfig[]) => Promise<void>;
}

function generateCustomKey(label: string, existingKeys: Set<string>): string {
  const asciiSlug = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = asciiSlug ? `custom_${asciiSlug}` : `custom_field_${Date.now().toString(36)}`;
  let candidate = base;
  let counter = 1;
  while (existingKeys.has(candidate) || BUILT_IN_FIELD_KEYS.has(candidate)) {
    candidate = `${base}_${counter++}`;
  }
  return candidate;
}

export const AlumniFieldManagerModal: React.FC<AlumniFieldManagerModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSchema,
}) => {
  const [activeTab, setActiveTab] = useState<IdentityFieldTabId>('identity');
  const [fields, setFields] = useState<IdentityFieldConfig[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New custom field builder state
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<IdentityFieldType>('text');
  const [newOptionsText, setNewOptionsText] = useState('');
  const [newEditableByAlumni, setNewEditableByAlumni] = useState(true);
  const [newRequired, setNewRequired] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFields(resolveIdentityFieldsSchema(settings));
      setErrorMsg(null);
      setNewLabel('');
      setNewOptionsText('');
      setNewType('text');
      setNewEditableByAlumni(true);
      setNewRequired(false);
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const tabFields = fields.filter(f => f.tab === activeTab);

  const handleToggleEnabled = (key: string) => {
    setFields(prev =>
      prev.map(f => {
        if (f.key !== key || f.isCoreLocked) return f;
        return { ...f, enabled: !f.enabled };
      })
    );
  };

  const handleToggleEditable = (key: string) => {
    setFields(prev =>
      prev.map(f => {
        if (f.key !== key || f.isCoreLocked) return f;
        return { ...f, editableByAlumni: !f.editableByAlumni };
      })
    );
  };

  const handleLabelChange = (key: string, label: string) => {
    setFields(prev =>
      prev.map(f => {
        if (f.key !== key) return f;
        return { ...f, label };
      })
    );
  };

  const handleToggleRequired = (key: string) => {
    setFields(prev =>
      prev.map(f => {
        if (f.key !== key || f.isCoreLocked) return f;
        return { ...f, required: !f.required };
      })
    );
  };

  const handleDeleteCustomField = (key: string) => {
    setFields(prev => prev.filter(f => f.key !== key));
  };

  const handleAddCustomField = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) {
      setErrorMsg('لطفاً عنوان فیلد جدید را وارد نمایید.');
      return;
    }
    const existingKeys = new Set(fields.map(f => f.key));
    const newKey = generateCustomKey(trimmed, existingKeys);
    const options =
      newType === 'select'
        ? newOptionsText
            .split(/[,،\n]/)
            .map(s => s.trim())
            .filter(Boolean)
        : undefined;

    if (newType === 'select' && (!options || options.length === 0)) {
      setErrorMsg('برای فیلد از نوع لیست کشویی، حداقل یک گزینه (جداشده با ویرگول) وارد کنید.');
      return;
    }

    const maxOrder = fields.reduce((max, f) => Math.max(max, f.order || 0), 0);
    const created: IdentityFieldConfig = {
      key: newKey,
      label: trimmed,
      tab: activeTab,
      type: newType,
      enabled: true,
      isCustom: true,
      isCoreLocked: false,
      editableByAlumni: newEditableByAlumni,
      required: newRequired,
      options,
      order: maxOrder + 1,
    };

    setFields(prev => [...prev, created]);
    setNewLabel('');
    setNewOptionsText('');
    setErrorMsg(null);
  };

  const handleSave = async () => {
    const emptyLabel = fields.find(f => !f.label.trim());
    if (emptyLabel) {
      setErrorMsg('عنوان هیچ فیلدی نمی‌تواند خالی باشد.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSaveSchema(fields);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'خطا در ذخیره ساختار فیلدها');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-1 sm:p-4 overflow-hidden"
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-stone-900 rounded-t-3xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 w-full max-w-4xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden text-stone-900 dark:text-stone-100"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#F5F4EE] dark:bg-stone-800/70 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black">
                مدیریت فیلدهای پرونده و کارت اطلاعات هویتی
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                افزودن فیلد دلخواه یا غیرفعال‌سازی فیلدهای غیرضروری با ذخیره‌سازی کامل در پایگاه داده MySQL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl hover:bg-stone-200 dark:hover:bg-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex items-center border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 sm:px-6 overflow-x-auto gap-2 text-xs font-bold shrink-0">
          {IDENTITY_TABS.map(tab => {
            const total = fields.filter(f => f.tab === tab.id).length;
            const enabled = fields.filter(f => f.tab === tab.id && f.enabled).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-3 border-b-2 whitespace-nowrap cursor-pointer transition-colors ${
                  activeTab === tab.id
                    ? 'border-emerald-800 dark:border-emerald-400 text-emerald-900 dark:text-emerald-300 font-black'
                    : 'border-transparent text-stone-500 hover:text-stone-800 dark:hover:text-stone-200'
                }`}
              >
                {tab.label}{' '}
                <span className="text-[10px] text-stone-400 tabular-nums">
                  ({toPersianNumbers(enabled)}/{toPersianNumbers(total)})
                </span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Add New Custom Field Form */}
          <div className="p-4 rounded-xl bg-[#F5F4EE] dark:bg-stone-800/50 border border-stone-200 dark:border-stone-700 space-y-3">
            <h4 className="font-black text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>افزودن فیلد جدید در سربرگ فعلی ({IDENTITY_TABS.find(t => t.id === activeTab)?.shortLabel})</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5 space-y-1">
                <label className="text-[11px] font-bold text-stone-600 dark:text-stone-300 block">
                  عنوان فیلد جدید:
                </label>
                <input
                  type="text"
                  value={newLabel}
                  onChange={e => setNewLabel(e.target.value)}
                  placeholder="مثال: شماره پرونده قضایی قدیم، تاریخ حکم..."
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-bold"
                />
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label className="text-[11px] font-bold text-stone-600 dark:text-stone-300 block">
                  نوع داده:
                </label>
                <select
                  value={newType}
                  onChange={e => setNewType(e.target.value as IdentityFieldType)}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-bold"
                >
                  <option value="text">متن کوتاه</option>
                  <option value="number">عددی</option>
                  <option value="date">تاریخ (شمسی)</option>
                  <option value="textarea">متن چندخطی</option>
                  <option value="select">لیست انتخابی</option>
                </select>
              </div>

              <div className="sm:col-span-4 flex items-center gap-3 flex-wrap py-1">
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={newEditableByAlumni}
                    onChange={e => setNewEditableByAlumni(e.target.checked)}
                    className="rounded border-stone-300 text-emerald-700"
                  />
                  <span>قابل ویرایش در کارت هویتی</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-bold">
                  <input
                    type="checkbox"
                    checked={newRequired}
                    onChange={e => setNewRequired(e.target.checked)}
                    className="rounded border-stone-300 text-emerald-700"
                  />
                  <span>اجباری</span>
                </label>
              </div>
            </div>

            {newType === 'select' && (
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-stone-600 dark:text-stone-300 block">
                  گزینه‌های لیست انتخابی (با ویرگول جدا کنید):
                </label>
                <input
                  type="text"
                  value={newOptionsText}
                  onChange={e => setNewOptionsText(e.target.value)}
                  placeholder="مثال: گزینه اول، گزینه دوم، گزینه سوم"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700"
                />
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAddCustomField}
                className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن به فهرست فیلدها</span>
              </button>
            </div>
          </div>

          {/* Fields Table */}
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#F5F4EE] dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 font-black border-b border-stone-200 dark:border-stone-800">
                <tr>
                  <th className="py-2.5 px-3">عنوان نمایشی فیلد</th>
                  <th className="py-2.5 px-3">نوع</th>
                  <th className="py-2.5 px-3 text-center">نمایش در پرونده</th>
                  <th className="py-2.5 px-3 text-center">ویرایش توسط عضو</th>
                  <th className="py-2.5 px-3 text-center">الزامی</th>
                  <th className="py-2.5 px-3 text-center">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {tabFields.map(field => (
                  <tr
                    key={field.key}
                    className={!field.enabled ? 'opacity-55 bg-stone-50/70 dark:bg-stone-900/40' : ''}
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={field.label}
                          disabled={field.isCoreLocked}
                          onChange={e => handleLabelChange(field.key, e.target.value)}
                          className="w-full max-w-[260px] px-2.5 py-1.5 rounded-lg bg-[#FCFCFA] dark:bg-stone-800 border border-stone-200 dark:border-stone-700 font-bold disabled:opacity-75"
                        />
                        {field.isCustom && (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                            سفارشی
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-stone-500 dark:text-stone-400 font-medium">
                      {field.type === 'text'
                        ? 'متنی'
                        : field.type === 'number'
                        ? 'عددی'
                        : field.type === 'date'
                        ? 'تاریخ'
                        : field.type === 'textarea'
                        ? 'چندخطی'
                        : 'انتخابی'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {field.isCoreLocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-400">
                          <Lock className="w-3 h-3" />
                          <span>ثابت</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleEnabled(field.key)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            field.enabled
                              ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-400'
                          }`}
                        >
                          {field.enabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span>{field.enabled ? 'فعال' : 'مخفی'}</span>
                        </button>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {field.isCoreLocked ? (
                        <span className="text-[11px] text-stone-400">قفل پایه</span>
                      ) : (
                        <input
                          type="checkbox"
                          checked={field.editableByAlumni !== false}
                          onChange={() => handleToggleEditable(field.key)}
                          className="rounded border-stone-300 text-emerald-700 cursor-pointer"
                        />
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {field.isCoreLocked ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 mx-auto" />
                      ) : (
                        <input
                          type="checkbox"
                          checked={Boolean(field.required)}
                          onChange={() => handleToggleRequired(field.key)}
                          className="rounded border-stone-300 text-emerald-700 cursor-pointer"
                        />
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {field.isCustom ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomField(field.key)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="حذف فیلد سفارشی"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-stone-400">فیلد پایه</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
            نکته: با مخفی‌کردن فیلدهای پایه (کسر فیلد)، داده‌های قبلی ثبت‌شده در پایگاه داده دست‌نخورده باقی می‌مانند و در صورت فعال‌سازی مجدد دوباره نمایش داده می‌شوند. فیلدهای سفارشی جدید نیز در ستون JSON پایگاه داده MySQL ذخیره و در ورود/خروجی اکسل لحاظ می‌شوند.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#F5F4EE] dark:bg-stone-800/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 font-bold text-xs cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'در حال ذخیره در دیتابیس...' : 'ذخیره نهایی ساختار فیلدها'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
