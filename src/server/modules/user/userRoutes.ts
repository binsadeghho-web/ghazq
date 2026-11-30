import { Router, Request, Response } from 'express';
import { getCurrentUser } from '../../platform/sessionAuth';
import { AuthorizationPolicy, isOrganizationalUserRole } from '../../platform/authorization';
import { AppError } from '../../platform/errors';
import { userRepository } from './userRepository';
import { adminSettingsRepo } from '../admin/adminSettingsRepository';
import { sanitizeUserForApi } from '../admin/adminModule';
import { extractExpectedVersion } from '../../platform/httpUtils';
import { outbox } from '../../platform/outbox';
import { auditChain } from '../../platform/auditChain';
import { AlumniKpiMetricId, AlumniProfileSettingsConfig, IdentityFieldConfig } from '../../../types';
import { normalizeDigits } from '../../platform/persianNormalizer';
import {
  DEFAULT_ALUMNI_KPI_CARDS,
  DEFAULT_IDENTITY_FIELDS_SCHEMA,
  resolveIdentityFieldsSchema,
} from '../../../utils/identityFieldsSchema';

const SETTINGS_KEY = 'alumni_profile_settings';

const DEFAULT_PROFILE_SETTINGS: AlumniProfileSettingsConfig = {
  allowAlumniProfileCompletion: true,
  noticeText: 'تکمیل و ویرایش اطلاعات هویتی و سوابق علمی در این بخش با تایید مدیریت مرکز فعال است. چهار فیلد هویتی پایه (نام، کد ملی، شماره تماس و کد مرکز) همواره فقط خواندنی هستند.',
  fieldsSchema: DEFAULT_IDENTITY_FIELDS_SCHEMA,
  kpiCards: DEFAULT_ALUMNI_KPI_CARDS,
  version: 1,
};

const SELF_SERVICE_IDENTITY_FIELDS = new Set([
  'siteTitle',
  'profilePictureUrl',
  'email',
  'birthDate',
  'fatherName',
  'idNumber',
  'maritalStatus',
  'childrenCount',
  'residentialAddress',
  'academicDegree',
  'thesisTitle',
  'supervisorProfessor',
  'seminaryLevel',
  'seminarySchool',
  'universityDegree',
  'universityName',
  'fieldOfStudy',
  'academicHonors',
  'associationMembershipDate',
  'associationResponsibility',
  'associationContributions',
  'personnelId',
  'judicialGrade',
  'courtBranch',
  'province',
  'employmentStatus',
  'currentJudicialPost',
  'serviceYears',
  'judicialSpecialty',
  'organization',
  'graduationYear',
]);

async function loadProfileSettings(): Promise<AlumniProfileSettingsConfig> {
  const record = await adminSettingsRepo.getRecord<AlumniProfileSettingsConfig>(SETTINGS_KEY);
  if (!record) {
    return { ...DEFAULT_PROFILE_SETTINGS };
  }
  const merged: AlumniProfileSettingsConfig = {
    ...DEFAULT_PROFILE_SETTINGS,
    ...(record.value || {}),
    fieldsSchema: resolveIdentityFieldsSchema(record.value),
    kpiCards:
      Array.isArray(record.value?.kpiCards) && record.value.kpiCards.length > 0
        ? record.value.kpiCards
        : DEFAULT_ALUMNI_KPI_CARDS,
    version: record.version || 1,
    updatedBy: record.lastModifiedBy || record.value?.updatedBy,
    updatedAt: record.updatedAt || record.value?.updatedAt,
  };
  return merged;
}

export function createUserRouter(): Router {
  const router = Router();

  // Global Toggle & Schema Read (All authenticated users)
  router.get('/alumni-profile-settings', async (req: Request, res: Response, next) => {
    try {
      getCurrentUser(req);
      const settings = await loadProfileSettings();
      res.json(settings);
    } catch (err) {
      next(err);
    }
  });

  // Global Toggle, Dynamic Fields Schema & KPI Cards Update (Admin / Alumni Manager Only, Strict OCC)
  router.put('/alumni-profile-settings', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      AuthorizationPolicy.requireRole(
        { userId: u.id, role: u.role, fullName: u.fullName },
        ['admin', 'super_admin', 'alumni_manager', 'supervisor']
      );

      const expectedVersion = extractExpectedVersion(req, false);
      const existingRecord = await adminSettingsRepo.getRecord<AlumniProfileSettingsConfig>(SETTINGS_KEY);

      if (existingRecord && expectedVersion !== undefined && Number(existingRecord.version) !== Number(expectedVersion)) {
        throw AppError.conflict(
          'تنظیمات تکمیل اطلاعات دانش‌آموختگان هم‌زمان توسط مدیر دیگری تغییر یافته است.',
          'CONCURRENT_MODIFICATION_CONFLICT'
        );
      }

      const prevValue = existingRecord?.value || DEFAULT_PROFILE_SETTINGS;

      let nextFieldsSchema: IdentityFieldConfig[] = resolveIdentityFieldsSchema(prevValue);
      if (Array.isArray(req.body?.fieldsSchema)) {
        nextFieldsSchema = resolveIdentityFieldsSchema(req.body.fieldsSchema);
      }

      let nextKpiCards: AlumniKpiMetricId[] = Array.isArray(prevValue.kpiCards) && prevValue.kpiCards.length > 0
        ? prevValue.kpiCards
        : DEFAULT_ALUMNI_KPI_CARDS;
      if (Array.isArray(req.body?.kpiCards)) {
        const cleaned = req.body.kpiCards.filter((k: any) => typeof k === 'string' && k.trim().length > 0);
        if (cleaned.length > 0) {
          nextKpiCards = cleaned.slice(0, 8);
        }
      }

      const nextValue: AlumniProfileSettingsConfig = {
        allowAlumniProfileCompletion:
          req.body?.allowAlumniProfileCompletion !== undefined
            ? Boolean(req.body.allowAlumniProfileCompletion)
            : Boolean(prevValue.allowAlumniProfileCompletion),
        noticeText:
          typeof req.body?.noticeText === 'string'
            ? req.body.noticeText.trim()
            : prevValue.noticeText || DEFAULT_PROFILE_SETTINGS.noticeText,
        fieldsSchema: nextFieldsSchema,
        kpiCards: nextKpiCards,
        updatedBy: u.fullName,
        updatedAt: new Date().toISOString(),
        version: existingRecord ? Number(existingRecord.version) + 1 : 1,
      };

      let finalVersion = 1;
      if (existingRecord) {
        const baseVer = expectedVersion !== undefined ? Number(expectedVersion) : Number(existingRecord.version);
        const upd = await adminSettingsRepo.updateOptimistic(SETTINGS_KEY, nextValue, baseVer, u.fullName);
        finalVersion = upd.newVersion;
      } else {
        await adminSettingsRepo.saveSetting(SETTINGS_KEY, nextValue, 'Alumni Identity Card Completion & Schema Config', u.fullName);
        finalVersion = 1;
      }

      const savedSettings: AlumniProfileSettingsConfig = {
        ...nextValue,
        version: finalVersion,
      };

      outbox.enqueue('user.alumni_profile_settings_updated', {
        resourceId: SETTINGS_KEY,
        version: finalVersion,
        updates: savedSettings,
        actorId: u.id,
        actorName: u.fullName,
      });

      auditChain.appendEntry({
        eventType: 'SYSTEM_CONFIG_UPDATED',
        actorId: u.id,
        actorName: u.fullName,
        actorRole: u.role,
        ip: req.ip || '127.0.0.1',
        details: `پیکربندی کارت اطلاعات هویتی، فیلدها و آمارهای بخش کاربران و دانش‌آموختگان به‌روزرسانی شد (نسخه ${finalVersion}).`,
        severity: 'warning',
      });

      res.json(savedSettings);
    } catch (err) {
      next(err);
    }
  });

  // Self-Service Identity Card Read
  router.get('/me/identity', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const [dbUser, settings] = await Promise.all([
        userRepository.findById(u.id),
        loadProfileSettings(),
      ]);

      if (!dbUser) {
        throw AppError.notFound('پروفایل کاربری');
      }

      res.json({
        user: sanitizeUserForApi(dbUser),
        settings,
      });
    } catch (err) {
      next(err);
    }
  });

  // Self-Service Identity Card Update (Strict 4-core-field lock + Dynamic Schema + Custom Fields + OCC)
  router.put('/me/identity', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const settings = await loadProfileSettings();
      const isOfficial = isOrganizationalUserRole(u.role);

      if (!isOfficial && !settings.allowAlumniProfileCompletion) {
        throw AppError.forbidden(
          'امکان تکمیل و ویرایش اطلاعات هویتی در حال حاضر توسط مدیریت مرکز غیرفعال شده است.',
          'ALUMNI_PROFILE_COMPLETION_DISABLED'
        );
      }

      const dbUser = await userRepository.findById(u.id);
      if (!dbUser) {
        throw AppError.notFound('کاربر');
      }

      const expectedVersion = extractExpectedVersion(req, true);
      const body = req.body || {};

      // Enforce immutable core identity fields for non-officials
      const forbiddenCoreFields = ['fullName', 'nationalId', 'phone', 'centerCode'];
      if (!isOfficial) {
        for (const f of forbiddenCoreFields) {
          if (body[f] !== undefined && String(body[f]).trim() !== String((dbUser as any)[f] || '').trim()) {
            throw AppError.forbidden(
              'چهار فیلد پایه هویتی (نام و نام خانوادگی، کد ملی، شماره تماس و کد مرکز) صرفاً توسط مدیر سامانه قابل تغییر است.',
              'CORE_IDENTITY_FIELD_LOCKED'
            );
          }
        }
      }

      const activeSchema = resolveIdentityFieldsSchema(settings);
      const schemaByKey = new Map(activeSchema.map(f => [f.key, f]));

      const filteredUpdates: Record<string, any> = {};
      for (const [key, val] of Object.entries(body)) {
        if (SELF_SERVICE_IDENTITY_FIELDS.has(key) && val !== undefined) {
          const def = schemaByKey.get(key);
          if (!isOfficial && def && (def.enabled === false || def.editableByAlumni === false)) {
            continue;
          }
          if (typeof val === 'string') {
            filteredUpdates[key] = key === 'graduationYear' ? normalizeDigits(val).trim() : val.trim();
          } else {
            filteredUpdates[key] = val;
          }
        }
      }

      // Handle dynamic customFields persistence into MySQL users.custom_fields JSON column
      if (body.customFields && typeof body.customFields === 'object' && !Array.isArray(body.customFields)) {
        const mergedCustomFields: Record<string, any> = { ...(dbUser.customFields || {}) };
        let hasCustomChanges = false;
        for (const [cKey, cVal] of Object.entries(body.customFields)) {
          const def = schemaByKey.get(cKey);
          if (!def || !def.isCustom || !def.enabled) continue;
          if (!isOfficial && def.editableByAlumni === false) continue;
          mergedCustomFields[cKey] = typeof cVal === 'string' ? cVal.trim() : cVal;
          hasCustomChanges = true;
        }
        if (hasCustomChanges) {
          filteredUpdates.customFields = mergedCustomFields;
        }
      }

      if (Object.keys(filteredUpdates).length === 0) {
        res.json({
          user: sanitizeUserForApi(dbUser),
          settings,
        });
        return;
      }

      const updatedUser = await userRepository.updateUserOptimistic(u.id, filteredUpdates, expectedVersion);
      const sanitized = sanitizeUserForApi(updatedUser);

      outbox.enqueue('user.updated', {
        userId: updatedUser.id,
        resourceId: updatedUser.id,
        version: updatedUser.version,
        updates: sanitized,
        actorId: u.id,
        actorName: u.fullName,
      });

      res.json({
        user: sanitized,
        settings,
      });
    } catch (err) {
      next(err);
    }
  });

  // User Theme 3 Palette Preference (Persisted in MySQL system_settings per userId, zero localStorage)
  router.get('/me/theme-preference', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const key = `user_theme_pref:${u.id}`;
      const record = await adminSettingsRepo.getRecord<{ theme3Palette?: string }>(key);
      const palette = record?.value?.theme3Palette === 'sapphire_pearl' ? 'sapphire_pearl' : 'emerald_gold';
      res.json({
        theme3Palette: palette,
        hasCustomSelection: Boolean(record?.value?.theme3Palette),
        version: record?.version || 1,
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/me/theme-preference', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const requested = req.body?.theme3Palette;
      if (requested !== 'emerald_gold' && requested !== 'sapphire_pearl') {
        throw AppError.badRequest('پالت رنگ انتخابی معتبر نیست.');
      }

      const expectedVersion = extractExpectedVersion(req, false);
      const key = `user_theme_pref:${u.id}`;
      const existing = await adminSettingsRepo.getRecord<{ theme3Palette?: string }>(key);
      const payload = { theme3Palette: requested, updatedAt: new Date().toISOString() };
      let nextVersion = 1;
      if (existing) {
        if (expectedVersion === undefined) {
          throw AppError.conflict(
            'نسخه فعلی تنظیمات تم شما هم‌زمان تغییر کرده یا نامعتبر است؛ لطفاً صفحه را بررسی کنید.',
            'CONCURRENT_MODIFICATION_CONFLICT'
          );
        }
        const upd = await adminSettingsRepo.updateOptimistic(key, payload, Number(expectedVersion), u.fullName);
        nextVersion = upd.newVersion;
      } else {
        await adminSettingsRepo.saveSetting(key, payload, 'Per-user Theme 3 palette preference', u.fullName);
      }

      res.json({
        theme3Palette: requested,
        hasCustomSelection: true,
        version: nextVersion,
      });
    } catch (err) {
      next(err);
    }
  });

  // Per-user persisted seen notification signatures (cross-session / cross-browser)
  router.get('/me/seen-notifications', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const key = `user_seen_notifications:${u.id}`;
      const record = await adminSettingsRepo.getRecord<{ signatures?: string[]; updatedAt?: string }>(key);
      const signatures = Array.isArray(record?.value?.signatures)
        ? record.value.signatures.map((s) => String(s)).filter(Boolean).slice(-500)
        : [];
      res.json({ signatures, updatedAt: record?.value?.updatedAt || null });
    } catch (err) {
      next(err);
    }
  });

  router.put('/me/seen-notifications', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const incomingRaw = Array.isArray(req.body?.signatures) ? req.body.signatures : [];
      const incoming = incomingRaw
        .map((s: unknown) => (typeof s === 'string' ? s.trim() : ''))
        .filter((s: string) => s.length > 0 && s.length <= 300)
        .slice(-200);

      const key = `user_seen_notifications:${u.id}`;
      const existing = await adminSettingsRepo.getRecord<{ signatures?: string[]; updatedAt?: string }>(key);
      const existingSigs = Array.isArray(existing?.value?.signatures)
        ? existing.value.signatures.map((s) => String(s)).filter(Boolean)
        : [];

      const merged = Array.from(new Set([...existingSigs, ...incoming])).slice(-500);
      const payload = { signatures: merged, updatedAt: new Date().toISOString() };

      await adminSettingsRepo.saveSetting(
        key,
        payload,
        'Per-user acknowledged notification signatures',
        u.fullName
      );

      res.json(payload);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
