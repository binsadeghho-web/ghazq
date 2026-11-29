import { AppError } from '../../platform/errors';
import { outbox } from '../../platform/outbox';
import { auditChain } from '../../platform/auditChain';
import { logger } from '../../platform/logger';
import { getPool, ensureDatabaseConnection, isDatabaseConnected } from '../../platform/mysqlDatabase';
import { AuthContext } from '../../platform/authorization';
import { AppSectionId, SiteActiveSectionEntry, SiteActiveSectionsConfig } from '../../../types';
import {
  CONTROLLABLE_SECTION_ID_SET,
  CONTROLLABLE_SITE_SECTIONS,
  CORE_PROTECTED_SECTION_IDS,
  createDefaultSiteActiveSectionsConfig,
  normalizeSiteActiveSectionsConfig,
} from '../../../utils/siteActiveSections';

const SITE_ACTIVE_SECTIONS_KEY = 'site_active_sections_config';

let serverSiteActiveSectionsCache: SiteActiveSectionsConfig = createDefaultSiteActiveSectionsConfig();
let siteActiveSectionsLoadedFromDb = false;

export function getCachedSiteActiveSections(): SiteActiveSectionsConfig {
  return serverSiteActiveSectionsCache;
}

export function getFrozenSectionEntry(
  sectionId: AppSectionId | null | undefined
): { sectionId: AppSectionId; title: string; reason: string } | null {
  if (!sectionId || CORE_PROTECTED_SECTION_IDS.includes(sectionId)) {
    return null;
  }
  const entry = serverSiteActiveSectionsCache.sections?.[sectionId];
  if (entry && entry.enabled === false) {
    const meta = CONTROLLABLE_SITE_SECTIONS.find(s => s.id === sectionId);
    return {
      sectionId,
      title: meta?.title || sectionId,
      reason: entry.reason || meta?.defaultNote || 'این بخش موقتاً توسط مدیریت سامانه غیرفعال و فریز شده است.',
    };
  }
  return null;
}

export function isServerSectionFrozen(sectionId: AppSectionId | null | undefined): boolean {
  return getFrozenSectionEntry(sectionId) !== null;
}

/**
 * Loads `site_active_sections_config` strictly from MySQL `system_settings`.
 * Fail-Fast 503 if DB is unavailable. Seeds default active state (version 1) if missing.
 */
export async function loadAndEnsureSiteActiveSections(forceRefresh = false): Promise<SiteActiveSectionsConfig> {
  ensureDatabaseConnection();
  if (siteActiveSectionsLoadedFromDb && !forceRefresh) {
    return serverSiteActiveSectionsCache;
  }

  try {
    const p = getPool();
    const [rows]: any = await p.query(
      `SELECT setting_value, version, last_modified_by, updated_at
       FROM system_settings
       WHERE setting_key = ?
       LIMIT 1`,
      [SITE_ACTIVE_SECTIONS_KEY]
    );

    if (rows && rows.length > 0) {
      const row = rows[0];
      const parsed = typeof row.setting_value === 'string' ? JSON.parse(row.setting_value) : row.setting_value;
      const normalized = normalizeSiteActiveSectionsConfig({
        ...(parsed || {}),
        version: Number(row.version || 1),
        lastModifiedBy: row.last_modified_by || parsed?.lastModifiedBy || 'مدیر سامانه',
        lastModifiedAt: row.updated_at ? new Date(row.updated_at).toISOString() : parsed?.lastModifiedAt,
      });
      serverSiteActiveSectionsCache = normalized;
      siteActiveSectionsLoadedFromDb = true;
      return normalized;
    }

    const seeded = createDefaultSiteActiveSectionsConfig();
    seeded.lastModifiedAt = new Date().toISOString();
    await p.query(
      `INSERT IGNORE INTO system_settings (setting_key, setting_value, description, version, last_modified_by)
       VALUES (?, ?, ?, 1, ?)`,
      [
        SITE_ACTIVE_SECTIONS_KEY,
        JSON.stringify({ sections: seeded.sections }),
        'Site-wide controllable active/frozen section toggles (zero data deletion)',
        'System',
      ]
    );

    // Re-read authoritative seeded row in case concurrent worker seeded first
    const [recheckRows]: any = await p.query(
      `SELECT setting_value, version, last_modified_by, updated_at
       FROM system_settings
       WHERE setting_key = ?
       LIMIT 1`,
      [SITE_ACTIVE_SECTIONS_KEY]
    );
    if (recheckRows && recheckRows.length > 0) {
      const row = recheckRows[0];
      const parsed = typeof row.setting_value === 'string' ? JSON.parse(row.setting_value) : row.setting_value;
      serverSiteActiveSectionsCache = normalizeSiteActiveSectionsConfig({
        ...(parsed || {}),
        version: Number(row.version || 1),
        lastModifiedBy: row.last_modified_by || 'System',
        lastModifiedAt: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
      });
    } else {
      serverSiteActiveSectionsCache = seeded;
    }
    siteActiveSectionsLoadedFromDb = true;
    return serverSiteActiveSectionsCache;
  } catch (err: any) {
    if (err instanceof AppError) throw err;
    logger.error(`Failed to load site_active_sections_config from MySQL: ${err.message}`);
    throw AppError.serviceUnavailable('امکان بارگذاری تنظیمات بخش‌های فعال سایت از پایگاه داده وجود ندارد.');
  }
}

export async function hydrateSiteActiveSectionsIfConnected(): Promise<void> {
  if (!isDatabaseConnected()) return;
  try {
    await loadAndEnsureSiteActiveSections(true);
  } catch {
    // Non-fatal during startup before pool finishes handshake; routes will enforce Fail-Fast
  }
}

export function assertCanManageActiveSections(actor: { role: string }): void {
  const allowed = actor.role === 'admin' || actor.role === 'super_admin' || actor.role === 'alumni_manager';
  if (!allowed) {
    throw AppError.forbidden(
      'فقط ادمین اصلی (سوپر ادمین) و مدیر دانش‌آموختگان مجاز به فعال یا غیرفعال‌سازی بخش‌های سایت هستند.'
    );
  }
}

export interface UpdateSiteActiveSectionsInput {
  sections: Partial<Record<string, { enabled: boolean; reason?: string }>>;
  expectedVersion: number;
}

/**
 * Strictly updates `site_active_sections_config` using Optimistic Concurrency Control (`WHERE version = ?`).
 * Throws 409 CONCURRENT_MODIFICATION_CONFLICT if version mismatches.
 * NEVER deletes or mutates any records in domain tables — strictly freezes/unfreezes visibility & routes.
 */
export async function updateSiteActiveSectionsStrict(
  actor: AuthContext,
  input: UpdateSiteActiveSectionsInput
): Promise<{ config: SiteActiveSectionsConfig; changedSections: Array<{ id: AppSectionId; enabled: boolean }> }> {
  assertCanManageActiveSections(actor);
  ensureDatabaseConnection();

  if (
    input.expectedVersion === undefined ||
    input.expectedVersion === null ||
    isNaN(Number(input.expectedVersion)) ||
    Number(input.expectedVersion) < 1
  ) {
    throw AppError.badRequest('شماره نسخه معتبر (expectedVersion / If-Match) برای کنترل همزمانی الزامی است.');
  }

  const expectedVersion = Number(input.expectedVersion);

  if (!input.sections || typeof input.sections !== 'object' || Array.isArray(input.sections)) {
    throw AppError.badRequest('ساختار بخش‌های ارسالی نامعتبر است.');
  }

  // Ensure row exists in DB first
  const current = await loadAndEnsureSiteActiveSections(true);

  const nowIso = new Date().toISOString();
  const nextSections: Partial<Record<AppSectionId, SiteActiveSectionEntry>> = {
    ...current.sections,
  };
  const changedSections: Array<{ id: AppSectionId; enabled: boolean }> = [];

  for (const [rawKey, rawVal] of Object.entries(input.sections)) {
    const key = rawKey as AppSectionId;
    if (CORE_PROTECTED_SECTION_IDS.includes(key)) {
      if (rawVal && rawVal.enabled === false) {
        throw AppError.badRequest(`بخش هسته‌ای «${key}» برای پایداری و مدیریت سامانه قابل غیرفعال‌سازی نیست.`);
      }
      continue;
    }
    if (!CONTROLLABLE_SECTION_ID_SET.has(key)) {
      throw AppError.badRequest(`شناسه بخش «${rawKey}» در فهرست بخش‌های قابل کنترل سایت تعریف نشده است.`);
    }
    if (!rawVal || typeof rawVal !== 'object' || typeof rawVal.enabled !== 'boolean') {
      throw AppError.badRequest(`وضعیت فعال/غیرفعال بودن بخش «${rawKey}» نامعتبر است.`);
    }

    const prevEntry = current.sections[key];
    const prevEnabled = prevEntry ? prevEntry.enabled !== false : true;
    const nextEnabled = rawVal.enabled;
    const cleanReason =
      typeof rawVal.reason === 'string' && rawVal.reason.trim()
        ? rawVal.reason.trim().slice(0, 400)
        : prevEntry?.reason;

    if (prevEnabled !== nextEnabled || (cleanReason !== prevEntry?.reason && !nextEnabled)) {
      changedSections.push({ id: key, enabled: nextEnabled });
    }

    nextSections[key] = {
      enabled: nextEnabled,
      reason: nextEnabled ? undefined : cleanReason,
      updatedAt: prevEnabled !== nextEnabled ? nowIso : (prevEntry?.updatedAt || nowIso),
      updatedBy: prevEnabled !== nextEnabled ? actor.fullName : (prevEntry?.updatedBy || actor.fullName),
    };
  }

  const storedJson = JSON.stringify({ sections: nextSections });
  const p = getPool();

  const [updateResult]: any = await p.query(
    `UPDATE system_settings
     SET setting_value = ?, version = version + 1, last_modified_by = ?, updated_at = CURRENT_TIMESTAMP(3)
     WHERE setting_key = ? AND version = ?`,
    [storedJson, actor.fullName, SITE_ACTIVE_SECTIONS_KEY, expectedVersion]
  );

  if (!updateResult || updateResult.affectedRows === 0) {
    throw AppError.conflict(
      'تنظیمات بخش‌های فعال سایت همزمان توسط مدیر دیگری ویرایش شده است. لطفاً وضعیت جدید را دریافت و مجدداً ثبت نمایید.',
      'CONCURRENT_MODIFICATION_CONFLICT'
    );
  }

  const newVersion = expectedVersion + 1;
  const nextDto = normalizeSiteActiveSectionsConfig({
    sections: nextSections,
    version: newVersion,
    lastModifiedBy: actor.fullName,
    lastModifiedAt: nowIso,
  });

  serverSiteActiveSectionsCache = nextDto;
  siteActiveSectionsLoadedFromDb = true;

  // Broadcast Zero-F5 Delta-Payload over SSE
  outbox.enqueue('admin.active_sections_updated', {
    resourceId: SITE_ACTIVE_SECTIONS_KEY,
    version: newVersion,
    updates: nextDto,
    actorId: actor.userId,
    actorName: actor.fullName,
  });

  const summaryDetails =
    changedSections.length > 0
      ? changedSections
          .map(ch => {
            const meta = CONTROLLABLE_SITE_SECTIONS.find(s => s.id === ch.id);
            return `${meta?.title || ch.id}: ${ch.enabled ? 'فعال شد' : 'فریز/غیرفعال شد (بدون حذف داده)'}`;
          })
          .join(' | ')
      : 'به‌روزرسانی توضیحات یا پیکربندی بخش‌های فعال سایت (بدون حذف داده)';

  auditChain.appendEntry({
    eventType: 'SYSTEM_CONFIG_UPDATED',
    actorId: actor.userId,
    actorName: actor.fullName,
    actorRole: actor.role,
    ip: '127.0.0.1',
    details: `تغییر وضعیت بخش‌های فعال سایت: ${summaryDetails} (نسخه ${newVersion})`,
    severity: 'warning',
  });

  return { config: nextDto, changedSections };
}
