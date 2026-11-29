import { AlumniProfileSettingsConfig, IdentityFieldConfig, IdentityFieldTabId, User } from '../types';
import { getUserFieldValue, IDENTITY_TABS, resolveIdentityFieldsSchema } from './identityFieldsSchema';

export interface ProfileFieldMetric {
  key: string;
  label: string;
  section: 'core' | IdentityFieldTabId;
  sectionTitle: string;
  isCoreLocked?: boolean;
  filled: boolean;
}

export interface ProfileCompletionReport {
  percent: number;
  percentage: number;
  filledCount: number;
  totalCount: number;
  coreFilledCount: number;
  coreTotalCount: number;
  missingLabels: string[];
  sections: Array<{
    id: 'core' | IdentityFieldTabId;
    title: string;
    filledCount: number;
    totalCount: number;
    percent: number;
  }>;
  fields: ProfileFieldMetric[];
}

function isFieldFilled(val: unknown): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'number') return !Number.isNaN(val) && val > 0;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed.length > 0 && trimmed !== '---' && trimmed !== '-';
  }
  if (Array.isArray(val)) return val.length > 0;
  return Boolean(val);
}

const SECTION_TITLE_MAP: Record<string, string> = {
  core: 'مشخصات پایه هویتی (ثابت)',
  identity: 'اطلاعات شناسنامه‌ای و سکونتی',
  academic: 'سوابق علمی و حوزوی',
  association: 'سوابق در مرکز فقه و حقوق اسلامی',
  career: 'اطلاعات شغلی و قضایی',
};

export function computeProfileCompletion(
  user: User | null | undefined,
  settingsOrSchema?: AlumniProfileSettingsConfig | IdentityFieldConfig[] | null
): ProfileCompletionReport {
  const schema = resolveIdentityFieldsSchema(settingsOrSchema).filter(f => f.enabled);

  if (!user) {
    return {
      percent: 0,
      percentage: 0,
      filledCount: 0,
      totalCount: schema.length,
      coreFilledCount: 0,
      coreTotalCount: schema.filter(f => f.isCoreLocked).length,
      missingLabels: schema.map(f => f.label),
      sections: [],
      fields: [],
    };
  }

  const fields: ProfileFieldMetric[] = schema.map(def => {
    const section: 'core' | IdentityFieldTabId = def.isCoreLocked ? 'core' : def.tab;
    const rawVal = getUserFieldValue(user, def);
    return {
      key: def.key,
      label: def.label,
      section,
      sectionTitle: SECTION_TITLE_MAP[section] || SECTION_TITLE_MAP.identity,
      isCoreLocked: def.isCoreLocked,
      filled: isFieldFilled(rawVal),
    };
  });

  const totalCount = fields.length;
  const filledCount = fields.filter(f => f.filled).length;
  const percent = totalCount > 0 ? Math.round((filledCount / totalCount) * 100) : 0;

  const coreFields = fields.filter(f => f.isCoreLocked);
  const coreFilledCount = coreFields.filter(f => f.filled).length;

  const sectionOrder: Array<{ id: ProfileFieldMetric['section']; title: string }> = [
    { id: 'core', title: SECTION_TITLE_MAP.core },
    ...IDENTITY_TABS.map(t => ({ id: t.id, title: SECTION_TITLE_MAP[t.id] })),
  ];

  const sections = sectionOrder.map(sec => {
    const secFields = fields.filter(f => f.section === sec.id);
    const secFilled = secFields.filter(f => f.filled).length;
    const secTotal = secFields.length;
    return {
      id: sec.id,
      title: sec.title,
      filledCount: secFilled,
      totalCount: secTotal,
      percent: secTotal > 0 ? Math.round((secFilled / secTotal) * 100) : 100,
    };
  });

  const missingLabels = fields
    .filter(f => !f.filled && !f.isCoreLocked)
    .map(f => f.label);

  return {
    percent,
    percentage: percent,
    filledCount,
    totalCount,
    coreFilledCount,
    coreTotalCount: coreFields.length,
    missingLabels,
    sections,
    fields,
  };
}

export const calculateProfileCompletion = computeProfileCompletion;
