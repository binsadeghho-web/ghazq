import fs from 'fs';
import path from 'path';
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { generateUUIDv7 } from '../../platform/uuidv7';
import { AppError } from '../../platform/errors';
import { outbox } from '../../platform/outbox';
import { auditChain } from '../../platform/auditChain';
import { AuthorizationPolicy, AuthContext, isSuperAdminRole } from '../../platform/authorization';
import { getCurrentUser } from '../../platform/sessionAuth';
import { User, UserRole, SystemSecurityConfig } from '../../../types';
import { adminSettingsRepo } from './adminSettingsRepository';
import { userRepository } from '../user/userRepository';
import { getPool, isDatabaseConnected, ensureDatabaseConnection } from '../../platform/mysqlDatabase';
import { DEFAULT_CREXTIO_CONFIG, DEFAULT_MIZAN_CONFIG, INITIAL_SECURITY_CONFIG } from '../../../data/mockData';
import { normalizeDigits } from '../../platform/persianNormalizer';
import { setCachedRateLimitMaxAttempts } from '../../platform/rateLimiter';
import { extractExpectedVersion } from '../../platform/httpUtils';
import {
  loadAndEnsureSiteActiveSections,
  updateSiteActiveSectionsStrict,
} from './siteActiveSectionsService';

function assertCanManageTargetUser(
  actor: AuthContext,
  targetRole?: UserRole | string | null,
  requestedNewRole?: UserRole | string | null,
  options?: { isChangingPermissions?: boolean; isSelf?: boolean }
): void {
  if (isSuperAdminRole(actor.role)) {
    return;
  }
  if (targetRole && isSuperAdminRole(targetRole)) {
    throw AppError.forbidden(
      'تنها ادمین اصلی (سوپر ادمین) مجاز به حذف، مسدودسازی یا تغییر مشخصات و سطح دسترسی ادمین اصلی است.'
    );
  }
  if (requestedNewRole && isSuperAdminRole(requestedNewRole)) {
    throw AppError.forbidden(
      'مدیر دانش‌آموختگان و سایر نقش‌ها مجاز به ایجاد یا ارتقای حساب کاربری به نقش ادمین اصلی (سوپر ادمین) نیستند.'
    );
  }
  // Only Super Admin can appoint an Alumni Manager or change an Alumni Manager's role / access permissions
  if (requestedNewRole === 'alumni_manager' && targetRole !== 'alumni_manager') {
    throw AppError.forbidden(
      'تعیین و انتصاب «مدیر دانش‌آموختگان» منحصراً در اختیار ادمین اصلی (سوپر ادمین) است.'
    );
  }
  if (targetRole === 'alumni_manager') {
    if (requestedNewRole && requestedNewRole !== 'alumni_manager') {
      throw AppError.forbidden(
        'تغییر نقش «مدیر دانش‌آموختگان» منحصراً در اختیار ادمین اصلی (سوپر ادمین) است.'
      );
    }
    if (options?.isChangingPermissions) {
      throw AppError.forbidden(
        'تغییر میزان دسترسی «مدیر دانش‌آموختگان» منحصراً در اختیار ادمین اصلی (سوپر ادمین) است.'
      );
    }
    if (!options?.isSelf) {
      throw AppError.forbidden(
        'مدیریت حساب سایر مدیران دانش‌آموختگان منحصراً در اختیار ادمین اصلی (سوپر ادمین) است.'
      );
    }
  }
}

export function sanitizeUserForApi<T extends Record<string, any>>(user: T): T {
  if (!user) return user;
  const copy = { ...user };
  delete copy.password;
  delete copy.passwordRaw;
  delete copy.password_hash;
  delete copy.passwordHash;
  return copy;
}

export class AdminService {
  async getUsers(authCtx: AuthContext, search?: string, roleFilter?: string): Promise<User[]> {
    AuthorizationPolicy.requireRole(authCtx, ['admin', 'supervisor']);
    const users = await userRepository.listUsers(search, roleFilter);
    return users.map(sanitizeUserForApi);
  }

  async createUser(authCtx: AuthContext, data: {
    nationalId: string;
    centerCode?: string;
    username?: string;
    password?: string;
    fullName: string;
    phone: string;
    role: UserRole;
    roleTitle: string;
    organization: string;
    graduationYear: string;
    mustChangePassword?: boolean;
    hasAccount?: boolean;
    siteTitle?: string;
    profilePictureUrl?: string;
    judicialGrade?: number;
    courtBranch?: string;
    province?: string;
    customFields?: Record<string, any>;
    [key: string]: any;
  }): Promise<User> {
    AuthorizationPolicy.requireRole(authCtx, ['admin', 'supervisor']);
    assertCanManageTargetUser(authCtx, undefined, data.role || 'alumni');

    const nationalId = (data.nationalId ? normalizeDigits(data.nationalId) : '').trim();
    const centerCode = data.centerCode ? normalizeDigits(data.centerCode).trim() : undefined;
    const phone = (data.phone ? normalizeDigits(data.phone) : '').trim();
    const username = data.username ? normalizeDigits(data.username).trim() : nationalId;
    const rawPassword = data.password ? normalizeDigits(data.password).trim() : (phone || nationalId);

    if (!nationalId || nationalId.length < 3) {
      throw AppError.badRequest('کد ملی یا شناسه کاربری باید حداقل ۳ کاراکتر باشد.');
    }
    if (!phone || phone.length < 8) {
      throw AppError.badRequest('شماره تلفن همراه معتبر و یکتا الزامی است.');
    }
    if (!data.fullName || data.fullName.trim().length < 2) {
      throw AppError.badRequest('نام و نام خانوادگی باید حداقل ۲ کاراکتر باشد.');
    }

    // Check duplicate nationalId, username, OR phone
    const existing = await userRepository.findByNationalIdOrUsername(nationalId);
    if (existing) {
      throw AppError.conflict('کاربری با این کد ملی یا نام کاربری از قبل در سامانه ثبت شده است.');
    }
    const existingPhone = await userRepository.findByPhone(phone);
    if (existingPhone) {
      throw AppError.conflict('کاربری با این شماره تلفن همراه از قبل در سامانه ثبت شده است.');
    }

    const passwordHash = await bcrypt.hash(rawPassword, 8);
    const id = generateUUIDv7();

    const createdUser = await userRepository.createUser({
      id,
      nationalId,
      centerCode,
      username,
      passwordHash,
      fullName: data.fullName.trim(),
      phone,
      role: data.role || 'alumni',
      roleTitle: data.roleTitle || (data.role === 'customer' ? 'کاربر آزاد' : 'دانش‌آموخته نخبه'),
      siteTitle: data.siteTitle,
      profilePictureUrl: data.profilePictureUrl,
      personnelId: data.personnelId,
      judicialGrade: data.judicialGrade,
      courtBranch: data.courtBranch,
      province: data.province,
      email: data.email,
      academicDegree: data.academicDegree,
      thesisTitle: data.thesisTitle,
      supervisorProfessor: data.supervisorProfessor,
      birthDate: data.birthDate,
      fatherName: data.fatherName,
      idNumber: data.idNumber,
      maritalStatus: data.maritalStatus,
      childrenCount: data.childrenCount,
      residentialAddress: data.residentialAddress,
      seminaryLevel: data.seminaryLevel,
      seminarySchool: data.seminarySchool,
      universityDegree: data.universityDegree,
      universityName: data.universityName,
      fieldOfStudy: data.fieldOfStudy,
      academicHonors: data.academicHonors,
      associationMembershipDate: data.associationMembershipDate,
      associationResponsibility: data.associationResponsibility,
      associationContributions: data.associationContributions,
      membershipStatus: data.membershipStatus,
      internalNotes: data.internalNotes,
      employmentStatus: data.employmentStatus,
      currentJudicialPost: data.currentJudicialPost,
      serviceYears: data.serviceYears,
      judicialSpecialty: data.judicialSpecialty,
      sectionPermissions: data.sectionPermissions,
      customFields: data.customFields,
      hasAccount: data.hasAccount,
      organization: data.organization || 'مرکز فقه و حقوق اسلامی',
      graduationYear: data.graduationYear ? normalizeDigits(data.graduationYear).trim() : '۱۴۰۲',
      mustChangePassword: data.mustChangePassword !== undefined ? data.mustChangePassword : false,
    });

    outbox.enqueue('user.created', {
      userId: createdUser.id,
      nationalId: createdUser.nationalId,
      role: createdUser.role,
    });

    auditChain.appendEntry({
      eventType: 'USER_CREATED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `حساب کاربری جدید برای ${createdUser.fullName} (${createdUser.nationalId}) با نقش ${createdUser.role} ایجاد شد.`,
      severity: 'info',
    });

    return sanitizeUserForApi(createdUser);
  }

  async updateUser(
    authCtx: AuthContext,
    targetUserId: string,
    updates: {
      fullName?: string;
      phone?: string;
      role?: UserRole;
      roleTitle?: string;
      organization?: string;
      graduationYear?: string;
      isActive?: boolean;
      password?: string;
      mustChangePassword?: boolean;
      sectionPermissions?: any;
      customFields?: Record<string, any>;
      [key: string]: any;
    },
    baseVersion?: number
  ): Promise<User> {
    AuthorizationPolicy.requireRole(authCtx, ['admin']);

    const targetUser = await userRepository.findById(targetUserId);
    if (!targetUser) {
      throw AppError.notFound('کاربر');
    }
    assertCanManageTargetUser(authCtx, targetUser.role, updates.role, {
      isChangingPermissions: updates.sectionPermissions !== undefined || updates.permissions !== undefined,
      isSelf: authCtx.userId === targetUser.id,
    });

    const resolvedVersion = (baseVersion !== undefined && baseVersion !== null && !isNaN(Number(baseVersion)))
      ? Number(baseVersion)
      : (targetUser.version || 1);

    const updateFields: any = {};
    const allowedKeys = [
      'fullName', 'phone', 'nationalId', 'centerCode', 'username', 'role', 'roleTitle', 'siteTitle',
      'profilePictureUrl', 'organization', 'graduationYear', 'judicialGrade', 'courtBranch',
      'province', 'email', 'academicDegree', 'thesisTitle', 'supervisorProfessor', 'birthDate',
      'fatherName', 'idNumber', 'maritalStatus', 'childrenCount', 'residentialAddress',
      'seminaryLevel', 'seminarySchool', 'universityDegree', 'universityName', 'fieldOfStudy',
      'academicHonors', 'associationMembershipDate', 'associationResponsibility',
      'associationContributions', 'membershipStatus', 'internalNotes', 'employmentStatus',
      'currentJudicialPost', 'serviceYears', 'judicialSpecialty', 'permissions', 'sectionPermissions',
      'isActive', 'mustChangePassword', 'personnelId', 'hasAccount'
    ];

    for (const key of allowedKeys) {
      if ((updates as any)[key] !== undefined) {
        const val = (updates as any)[key];
        if (typeof val === 'string') {
          updateFields[key] = (key === 'phone' || key === 'nationalId' || key === 'centerCode' || key === 'username' || key === 'graduationYear')
            ? normalizeDigits(val).trim()
            : val.trim();
        } else {
          updateFields[key] = val;
        }
      }
    }

    if (updates.customFields && typeof updates.customFields === 'object' && !Array.isArray(updates.customFields)) {
      updateFields.customFields = {
        ...(targetUser.customFields || {}),
        ...updates.customFields,
      };
    }

    if (updates.password && updates.password.trim()) {
      updateFields.passwordHash = bcrypt.hashSync(normalizeDigits(updates.password).trim(), 10);
      updateFields.tokenVersionIncrement = true;
      updateFields.mustChangePassword = false;
    }

    if (updates.sectionPermissions !== undefined || updates.role !== undefined) {
      updateFields.tokenVersionIncrement = true;
    }

    const updatedUser = await userRepository.updateUserOptimistic(
      targetUserId,
      updateFields,
      resolvedVersion
    );

    outbox.enqueue('user.updated', {
      userId: updatedUser.id,
      version: updatedUser.version,
    });

    if (updates.sectionPermissions !== undefined || updates.role !== undefined) {
      outbox.enqueue('rbac.permissions_updated', {
        targetType: 'user',
        userId: updatedUser.id,
        role: updatedUser.role,
        sectionPermissions: updatedUser.sectionPermissions,
      });
    }

    auditChain.appendEntry({
      eventType: 'USER_UPDATED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `حساب کاربری ${updatedUser.fullName} به‌روزرسانی شد (نسخه جدید: ${updatedUser.version}).`,
      severity: 'warning',
    });

    return sanitizeUserForApi(updatedUser);
  }

  async unlockUser(authCtx: AuthContext, targetUserId: string): Promise<User> {
    AuthorizationPolicy.requireRole(authCtx, ['admin']);

    const target = await userRepository.findById(targetUserId);
    if (!target) throw AppError.notFound('کاربر');
    assertCanManageTargetUser(authCtx, target.role);

    const updatedUser = await userRepository.updateUserOptimistic(targetUserId, {
      isLocked: false,
    }, target.version);

    auditChain.appendEntry({
      eventType: 'ACCOUNT_UNLOCKED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `حساب کاربری ${updatedUser.fullName} (${updatedUser.nationalId}) توسط مدیر ارشد از حالت مسدود خارج گردید.`,
      severity: 'warning',
    });

    return sanitizeUserForApi(updatedUser);
  }

  async toggleUserActive(authCtx: AuthContext, targetUserId: string, baseVersion?: number): Promise<User> {
    AuthorizationPolicy.requireRole(authCtx, ['admin']);

    const target = await userRepository.findById(targetUserId);
    if (!target) throw AppError.notFound('کاربر');
    assertCanManageTargetUser(authCtx, target.role);

    const curVersion = baseVersion !== undefined ? Number(baseVersion) : target.version;

    const updatedUser = await userRepository.updateUserOptimistic(targetUserId, {
      isActive: !target.isActive,
    }, curVersion);

    auditChain.appendEntry({
      eventType: 'SYSTEM_CONFIG_UPDATED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `وضعیت فعالیت حساب کاربری ${updatedUser.fullName} به ${updatedUser.isActive ? 'فعال' : 'غیرفعال'} تغییر یافت.`,
      severity: 'warning',
    });

    return sanitizeUserForApi(updatedUser);
  }

  async deleteUser(authCtx: AuthContext, targetUserId: string): Promise<{ success: boolean; message: string }> {
    AuthorizationPolicy.requireRole(authCtx, ['admin']);
    if (authCtx.userId === targetUserId) {
      throw AppError.badRequest('نمی‌توانید حساب کاربری فعال خود را حذف نمایید.');
    }
    const target = await userRepository.findById(targetUserId);
    if (!target) {
      throw AppError.notFound('کاربر');
    }
    assertCanManageTargetUser(authCtx, target.role);

    await userRepository.deleteUser(targetUserId);
    auditChain.appendEntry({
      eventType: 'USER_DELETED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `حساب کاربری [${targetUserId}] توسط ${authCtx.fullName} حذف نرم گردید.`,
      severity: 'critical',
    });
    return { success: true, message: 'کاربر با موفقیت حذف شد.' };
  }

  async updateUserCredentials(authCtx: AuthContext, targetUserId: string, username?: string, passwordRaw?: string): Promise<User> {
    AuthorizationPolicy.requireRole(authCtx, ['admin', 'supervisor']);
    const target = await userRepository.findById(targetUserId);
    if (!target) throw AppError.notFound('کاربر');
    assertCanManageTargetUser(authCtx, target.role);

    const updateFields: any = {
      tokenVersionIncrement: true,
      mustChangePassword: false,
    };

    if (username && username.trim()) {
      updateFields.username = normalizeDigits(username).trim();
    }
    if (passwordRaw && passwordRaw.trim()) {
      updateFields.passwordHash = bcrypt.hashSync(normalizeDigits(passwordRaw).trim(), 10);
    }

    const updatedUser = await userRepository.updateUserOptimistic(targetUserId, updateFields, target.version);

    outbox.enqueue('user.updated', {
      userId: updatedUser.id,
      version: updatedUser.version,
    });

    auditChain.appendEntry({
      eventType: 'ROLE_CHANGED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `ویرایش مستقیم نام کاربری و رمز عبور کاربر [${updatedUser.fullName}] توسط مدیر سیستم.`,
      severity: 'warning',
    });

    return sanitizeUserForApi(updatedUser);
  }

  async getAuditLogs(authCtx: AuthContext) {
    AuthorizationPolicy.requireRole(authCtx, ['admin']);
    return auditChain.getEntriesAsync();
  }

  async verifyAuditChain(authCtx: AuthContext) {
    AuthorizationPolicy.requireRole(authCtx, ['admin']);
    return auditChain.verifyIntegrityAsync();
  }

  async getSecurityConfig(): Promise<SystemSecurityConfig> {
    ensureDatabaseConnection();
    const record = await adminSettingsRepo.getRecord<SystemSecurityConfig>('security_config');
    if (record?.value) {
      const merged: SystemSecurityConfig = {
        ...INITIAL_SECURITY_CONFIG,
        ...record.value,
        version: record.version || 1,
      };
      setCachedRateLimitMaxAttempts(merged.rateLimitMaxAttempts);
      return merged;
    }
    const seeded: SystemSecurityConfig = { ...INITIAL_SECURITY_CONFIG, version: 1 };
    await adminSettingsRepo.saveSetting('security_config', seeded, 'System Security & Rate Limit Config', 'System');
    setCachedRateLimitMaxAttempts(seeded.rateLimitMaxAttempts);
    return seeded;
  }

  async updateSecurityConfig(authCtx: AuthContext, updates: Partial<SystemSecurityConfig>): Promise<SystemSecurityConfig> {
    AuthorizationPolicy.requireRole(authCtx, ['admin']);
    ensureDatabaseConnection();

    const current = await this.getSecurityConfig();
    const baseVersion = updates.version !== undefined && !isNaN(Number(updates.version))
      ? Number(updates.version)
      : Number(current.version || 1);

    const nextConfig: SystemSecurityConfig = {
      ...current,
      ...updates,
      version: baseVersion + 1,
    };

    const res = await adminSettingsRepo.updateOptimistic(
      'security_config',
      nextConfig,
      baseVersion,
      authCtx.fullName
    );
    nextConfig.version = res.newVersion;
    setCachedRateLimitMaxAttempts(nextConfig.rateLimitMaxAttempts);

    outbox.enqueue('admin.security_config_updated', {
      version: nextConfig.version,
      actorId: authCtx.userId,
    });

    auditChain.appendEntry({
      eventType: 'SYSTEM_CONFIG_UPDATED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `تنظیمات امنیتی و نرخ درخواست‌ها در پایگاه داده به‌روزرسانی شد. نسخه جدید: ${nextConfig.version}`,
      severity: 'critical',
    });

    return nextConfig;
  }

  async getSecurityPinStatus(authCtx: AuthContext): Promise<{ isCustomPinSet: boolean; isPinRequired: boolean }> {
    AuthorizationPolicy.requireRole(authCtx, ['admin', 'supervisor', 'super_admin']);
    ensureDatabaseConnection();
    const rec = await adminSettingsRepo.getRecord<{ pinHash?: string; isPinRequired?: boolean }>('admin_security_pin');
    return {
      isCustomPinSet: Boolean(rec?.value?.pinHash),
      isPinRequired: rec?.value?.isPinRequired !== false,
    };
  }

  async verifySecurityPin(authCtx: AuthContext, pin: string): Promise<{ success: boolean; message: string }> {
    AuthorizationPolicy.requireRole(authCtx, ['admin', 'supervisor', 'super_admin']);
    ensureDatabaseConnection();
    const cleanPin = normalizeDigits(String(pin || '')).trim();
    if (!cleanPin) {
      return { success: false, message: 'پین کد امنیتی وارد نشده است.' };
    }
    const rec = await adminSettingsRepo.getRecord<{ pinHash?: string }>('admin_security_pin');
    if (rec?.value?.pinHash) {
      const matched = await bcrypt.compare(cleanPin, rec.value.pinHash);
      if (matched) {
        return { success: true, message: 'احراز هویت پین با موفقیت تایید شد.' };
      }
      return { success: false, message: 'پین کد امنیتی وارد شده نادرست است.' };
    }
    if (cleanPin === '123456') {
      return { success: true, message: 'احراز هویت پین با موفقیت تایید شد.' };
    }
    return { success: false, message: 'پین کد امنیتی وارد شده نادرست است.' };
  }

  async updateSecurityPin(
    authCtx: AuthContext,
    newPin?: string,
    isPinRequired?: boolean
  ): Promise<{ success: boolean; isCustomPinSet: boolean; isPinRequired: boolean; message: string }> {
    AuthorizationPolicy.requireRole(authCtx, ['admin', 'super_admin']);
    ensureDatabaseConnection();
    const rec = await adminSettingsRepo.getRecord<{ pinHash?: string; isPinRequired?: boolean }>('admin_security_pin');
    let pinHash = rec?.value?.pinHash;

    if (newPin !== undefined) {
      const cleanPin = normalizeDigits(String(newPin || '')).trim();
      if (cleanPin.length < 4) {
        throw AppError.badRequest('پین کد امنیتی باید حداقل ۴ رقم باشد.');
      }
      pinHash = await bcrypt.hash(cleanPin, 10);
    }

    const nextPayload = {
      pinHash,
      isPinRequired: isPinRequired !== undefined ? Boolean(isPinRequired) : (rec?.value?.isPinRequired !== false),
    };

    await adminSettingsRepo.saveSetting(
      'admin_security_pin',
      nextPayload,
      'Hashed Admin Security PIN & Requirement Toggle',
      authCtx.fullName
    );

    auditChain.appendEntry({
      eventType: 'SYSTEM_CONFIG_UPDATED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: newPin
        ? 'پین کد امنیتی پنل مدیریت به‌روزرسانی و با رمزنگاری یک‌طرفه در پایگاه داده ذخیره شد.'
        : `الزام پین کد امنیتی پنل مدیریت ${nextPayload.isPinRequired ? 'فعال' : 'غیرفعال'} شد.`,
      severity: 'warning',
    });

    return {
      success: true,
      isCustomPinSet: Boolean(pinHash),
      isPinRequired: nextPayload.isPinRequired,
      message: 'تنظیمات پین امنیتی در پایگاه داده ذخیره گردید.',
    };
  }

  async getDashboardConfig(): Promise<{
    crextio: any;
    mizan: any;
    source: 'mysql' | 'default';
    isConnectedToMysql: boolean;
    version: number;
    mizanVersion: number;
    lastModifiedBy: string;
    lastModifiedAt: string;
  }> {
    const record = await adminSettingsRepo.getRecord<any>('crextio_dashboard_config');
    const mizanRecord = await adminSettingsRepo.getRecord<any>('mizan_dashboard_config');
    const rawCrextio = record?.value ? { ...record.value } : { ...DEFAULT_CREXTIO_CONFIG };
    if (typeof rawCrextio.heroTitle === 'string' && rawCrextio.heroTitle.includes('میرزایی')) {
      rawCrextio.heroTitle = 'خوش آمدید، {name}';
    }
    if (
      typeof rawCrextio.heroSubtitle === 'string' &&
      (rawCrextio.heroSubtitle.includes('مستشار دادگاه تجدیدنظر') ||
        rawCrextio.heroSubtitle.includes('میرزایی'))
    ) {
      rawCrextio.heroSubtitle =
        '{organization} · دسترسی سریع به کارتابل اداری، دوره‌های آموزشی، پژوهش و تالار آراء';
    }
    return {
      crextio: rawCrextio,
      mizan: mizanRecord?.value || DEFAULT_MIZAN_CONFIG,
      source: record || mizanRecord ? 'mysql' : 'default',
      isConnectedToMysql: isDatabaseConnected(),
      version: record?.version || 1,
      mizanVersion: mizanRecord?.version || 1,
      lastModifiedBy: record?.lastModifiedBy || mizanRecord?.lastModifiedBy || 'مدیر سیستم',
      lastModifiedAt: record?.updatedAt || mizanRecord?.updatedAt || new Date().toISOString(),
    };
  }

  async saveDashboardConfig(
    authCtx: AuthContext,
    payload: any,
    baseVersion?: number
  ): Promise<{
    success: boolean;
    persistedToMysql: boolean;
    target: 'crextio' | 'mizan';
    version: number;
    lastModifiedBy: string;
    lastModifiedAt: string;
  }> {
    if (authCtx.role === 'general_observer') {
      throw AppError.forbidden('نقش ناظر کل مجاز به تغییر چیدمان و ناوبری سامانه نیست.');
    }
    AuthorizationPolicy.requireRole(authCtx, ['admin', 'super_admin', 'alumni_manager', 'supervisor']);

    const isMizanTarget =
      payload?._target === 'mizan' ||
      (payload && typeof payload === 'object' && !payload.welcomeBannerTitle && (payload.quickLinks || payload.announcementBarText) && !payload.config);
    const target: 'crextio' | 'mizan' = isMizanTarget ? 'mizan' : 'crextio';
    const settingKey = target === 'mizan' ? 'mizan_dashboard_config' : 'crextio_dashboard_config';
    const description = target === 'mizan' ? 'Mizan Minimal Dashboard Config' : 'Crextio Dashboard Layout Config';

    const rawConfig = payload && typeof payload === 'object' && payload.config ? payload.config : payload;
    const cleanConfig = rawConfig && typeof rawConfig === 'object' ? { ...rawConfig } : rawConfig;
    if (cleanConfig && typeof cleanConfig === 'object') {
      delete cleanConfig._baseVersion;
      delete cleanConfig._target;
    }

    const existingRecord = await adminSettingsRepo.getRecord<any>(settingKey);
    const currentVer = existingRecord?.version || 1;
    const numericBaseVersion =
      baseVersion !== undefined && baseVersion !== null && !isNaN(Number(baseVersion))
        ? Number(baseVersion)
        : currentVer;

    let newVersion = numericBaseVersion + 1;
    let persistedToMysql = false;

    if (existingRecord) {
      const updateResult = await adminSettingsRepo.updateOptimistic(
        settingKey,
        cleanConfig,
        numericBaseVersion,
        authCtx.fullName
      );
      persistedToMysql = updateResult.success;
      newVersion = updateResult.newVersion;
    } else {
      persistedToMysql = await adminSettingsRepo.saveSetting(
        settingKey,
        cleanConfig,
        description,
        authCtx.fullName
      );
      newVersion = 1;
    }

    const eventPayload = {
      target,
      version: newVersion,
      lastModifiedBy: authCtx.fullName,
      config: target === 'mizan' ? { mizan: cleanConfig } : { crextio: cleanConfig },
      ...(target === 'mizan' ? { mizan: cleanConfig } : { crextio: cleanConfig }),
    };

    outbox.enqueue('admin.dashboard_config_updated', eventPayload);
    outbox.enqueue('admin.theme_updated', eventPayload);

    auditChain.appendEntry({
      eventType: 'SYSTEM_CONFIG_UPDATED',
      actorId: authCtx.userId,
      actorName: authCtx.fullName,
      actorRole: authCtx.role,
      ip: '127.0.0.1',
      details: `چیدمان و متون ویترین‌های داشبورد (${target === 'mizan' ? 'تم مینیمال' : 'تم جامع'}) ذخیره شد (نسخه جدید: ${newVersion}).`,
      severity: 'info',
    });

    return {
      success: true,
      persistedToMysql,
      target,
      version: newVersion,
      lastModifiedBy: authCtx.fullName,
      lastModifiedAt: new Date().toISOString(),
    };
  }
}

export function createAdminRouter(): Router {
  const router = Router();
  const service = new AdminService();

  router.get('/users', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const search = req.query.search as string | undefined;
      const roleFilter = req.query.role as string | undefined;
      const users = await service.getUsers(authCtx, search, roleFilter);
      res.json(users);
    } catch (err) {
      next(err);
    }
  });

  router.post('/users', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const created = await service.createUser(authCtx, req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.put('/users/:id', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const baseVersion = req.body?._baseVersion !== undefined ? Number(req.body._baseVersion) : req.body?.version !== undefined ? Number(req.body.version) : undefined;
      const updated = await service.updateUser(authCtx, req.params.id, req.body, baseVersion);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.post('/users/:id/unlock', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const user = await service.unlockUser(authCtx, req.params.id);
      res.json(user);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/users/:id', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const result = await service.deleteUser(authCtx, req.params.id);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.put('/users/:id/credentials', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const { username, password } = req.body || {};
      const updated = await service.updateUserCredentials(authCtx, req.params.id, username, password);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.post('/users/:id/toggle-active', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const baseVersion = req.body?._baseVersion !== undefined ? Number(req.body._baseVersion) : undefined;
      const user = await service.toggleUserActive(authCtx, req.params.id, baseVersion);
      res.json(user);
    } catch (err) {
      next(err);
    }
  });

  router.get('/security-config', async (_req, res, next) => {
    try {
      const cfg = await service.getSecurityConfig();
      res.json(cfg);
    } catch (err) {
      next(err);
    }
  });

  router.patch('/security-config', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const updated = await service.updateSecurityConfig(authCtx, req.body);
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.get('/security-pin', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const status = await service.getSecurityPinStatus(authCtx);
      res.json(status);
    } catch (err) {
      next(err);
    }
  });

  router.post('/security-pin/verify', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const result = await service.verifySecurityPin(authCtx, req.body?.pin);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/security-pin/update', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const result = await service.updateSecurityPin(authCtx, req.body?.newPin, req.body?.isPinRequired);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/audit-logs', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const logs = await service.getAuditLogs(authCtx);
      res.json(logs);
    } catch (err) {
      next(err);
    }
  });

  router.post('/audit-logs/verify', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const result = await service.verifyAuditChain(authCtx);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/dashboard-config', async (_req: Request, res: Response, next) => {
    try {
      const config = await service.getDashboardConfig();
      res.json(config);
    } catch (err) {
      next(err);
    }
  });

  router.put('/dashboard-config', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const baseVersion = req.body?._baseVersion !== undefined ? Number(req.body._baseVersion) : undefined;
      const result = await service.saveDashboardConfig(authCtx, req.body, baseVersion);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/theme-config', async (_req: Request, res: Response, next) => {
    try {
      const config = await service.getDashboardConfig();
      res.json(config);
    } catch (err) {
      next(err);
    }
  });

  router.put('/theme-config', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const baseVersion = req.body?._baseVersion !== undefined ? Number(req.body._baseVersion) : undefined;
      const result = await service.saveDashboardConfig(authCtx, req.body, baseVersion);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get('/active-sections', async (_req: Request, res: Response, next) => {
    try {
      const config = await loadAndEnsureSiteActiveSections(true);
      res.json(config);
    } catch (err) {
      next(err);
    }
  });

  router.put('/active-sections', async (req: Request, res: Response, next) => {
    try {
      const u = getCurrentUser(req);
      const authCtx: AuthContext = { userId: u.id, role: u.role, fullName: u.fullName };
      const expectedVersion = extractExpectedVersion(req, true);
      const result = await updateSiteActiveSectionsStrict(authCtx, {
        sections: req.body?.sections,
        expectedVersion,
      });
      res.json({
        success: true,
        config: result.config,
        changedSections: result.changedSections,
        message: 'وضعیت بخش‌های فعال سایت در پایگاه داده ذخیره و در سراسر سامانه اعمال شد (تمامی سوابق بدون حذف محفوظ هستند).',
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/run-migration', async (req: Request, res: Response, next) => {
    try {
      const key = (req.headers['x-migration-key'] as string) || (req.body?.migrationSecretKey as string);
      const expectedSecret = process.env.MIGRATION_SECRET_KEY || process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || 'runflare_migration_secret_2026';

      if (!key || key !== expectedSecret) {
        throw AppError.forbidden('کلید رمز عبور اجرای مایگریشن معتبر نیست (x-migration-key).');
      }

      const sqlPath = path.resolve(process.cwd(), 'database/schema.sql');
      if (!fs.existsSync(sqlPath)) {
        throw AppError.notFound('فایل اسکیمای schema.sql');
      }

      const sqlContent = fs.readFileSync(sqlPath, 'utf-8');
      const pool = getPool();
      await pool.query(sqlContent);

      res.json({
        success: true,
        message: 'اسکیمای کامل DDL با موفقیت روی پایگاه داده رانفلر اعمال گردید.',
        timestamp: new Date().toISOString()
      });
    } catch (err) {
      next(err);
    }
  });

  registerAlumniPrivacyAndFinanceRoutes(router);

  return router;
}
import { registerAlumniPrivacyAndFinanceRoutes } from './alumniPrivacyAndFinanceRoutes';
