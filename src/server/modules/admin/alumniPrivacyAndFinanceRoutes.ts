import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { getPool, selectWithTimeout, ensureDatabaseConnection } from '../../platform/mysqlDatabase';
import { ensureDomainTablesAndIndexes } from '../../platform/domainTablesSetup';
import { AppError } from '../../platform/errors';
import { AuthorizationPolicy } from '../../platform/authorization';
import { getCurrentUser } from '../../platform/sessionAuth';
import { generateUUIDv7, toIdBuffer, fromIdBuffer } from '../../platform/uuidv7';
import { extractExpectedVersion } from '../../platform/httpUtils';
import { normalizeDigits } from '../../platform/persianNormalizer';
import { outbox } from '../../platform/outbox';
import { userRepository } from '../user/userRepository';

export function registerAlumniPrivacyAndFinanceRoutes(router: Router): void {
  // 1. Get Alumni Privacy Settings per Software Section (Accessible to all authenticated users)
  router.get('/privacy-settings', async (_req: Request, res: Response, next) => {
    try {
      ensureDatabaseConnection();
      await ensureDomainTablesAndIndexes();
      const rows = await selectWithTimeout<any>(`SELECT * FROM alumni_privacy_settings ORDER BY section_id ASC`, [], 3000);
      res.json((rows || []).map((r: any) => ({
        sectionId: r.section_id,
        sectionTitle: r.section_title,
        revealNameOnly: Boolean(r.reveal_name_only),
        version: Number(r.version || 1),
        updatedBy: r.updated_by || undefined,
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
      })));
    } catch (err) {
      next(err);
    }
  });

  // 2. Update Privacy Policy for a Section (Admin Only, Strict OCC)
  router.put('/privacy-settings/:sectionId', async (req: Request, res: Response, next) => {
    try {
      ensureDatabaseConnection();
      await ensureDomainTablesAndIndexes();
      const user = getCurrentUser(req);
      AuthorizationPolicy.requireRole({ userId: user.id, role: user.role, fullName: user.fullName }, ['admin']);

      const expVer = extractExpectedVersion(req, true);
      const sectionId = req.params.sectionId;
      const revealNameOnly = Boolean(req.body.revealNameOnly);
      const p = getPool();

      const [upd]: any = await p.query(
        `UPDATE alumni_privacy_settings
         SET reveal_name_only = ?, updated_by = ?, version = version + 1
         WHERE section_id = ? AND version = ?`,
        [revealNameOnly ? 1 : 0, user.fullName, sectionId, expVer]
      );

      if (upd && upd.affectedRows === 0) {
        throw AppError.conflict('تنظیمات حریم خصوصی این بخش توسط مدیر دیگری تغییر یافته است.', 'CONCURRENT_MODIFICATION_CONFLICT');
      }

      const rows = await selectWithTimeout<any>(`SELECT * FROM alumni_privacy_settings WHERE section_id = ? LIMIT 1`, [sectionId], 3000);
      const updated = rows[0] ? {
        sectionId: rows[0].section_id,
        sectionTitle: rows[0].section_title,
        revealNameOnly: Boolean(rows[0].reveal_name_only),
        version: Number(rows[0].version || 1),
        updatedBy: rows[0].updated_by || undefined,
      } : { sectionId, revealNameOnly, version: expVer + 1 };

      outbox.enqueue('privacy.updated', {
        sectionId,
        privacySetting: updated,
        version: updated.version,
      });

      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // 3. Smart Excel / Bulk User Import into MySQL `users` table (Admin Only, Strict Phone + NationalID uniqueness)
  router.post('/users/bulk-import', async (req: Request, res: Response, next) => {
    try {
      ensureDatabaseConnection();
      const user = getCurrentUser(req);
      AuthorizationPolicy.requireRole({ userId: user.id, role: user.role, fullName: user.fullName }, ['admin', 'super_admin', 'alumni_manager', 'supervisor']);

      const { rows } = req.body;
      if (!Array.isArray(rows) || rows.length === 0) {
        throw AppError.badRequest('فهرست کاربران ورودی برای ثبت دسته‌ای خالی است.');
      }

      const createdUsers: any[] = [];
      const skipped: Array<{ rowIndex: number; fullName: string; nationalId: string; phone: string; reason: string }> = [];
      const seenBatchNationalIds = new Set<string>();
      const seenBatchPhones = new Set<string>();

      const validRoles = new Set([
        'alumni',
        'customer',
        'supervisor',
        'alumni_manager',
        'admin_finance_officer',
        'education_deputy',
        'cultural_educational_officer',
        'research_deputy',
        'psychologist_counselor',
        'general_observer',
        'admin',
      ]);

      for (let i = 0; i < Math.min(rows.length, 1000); i++) {
        const item = rows[i] || {};
        const nationalId = normalizeDigits(String(item.nationalId || '')).replace(/\s+/g, '').trim();
        const fullName = String(item.fullName || '').trim();
        const phone = normalizeDigits(String(item.phone || '')).replace(/\s+/g, '').trim();

        if (!fullName || fullName.length < 2) {
          skipped.push({ rowIndex: i + 1, fullName: fullName || 'نامشخص', nationalId, phone, reason: 'نام و نام خانوادگی نامعتبر است' });
          continue;
        }
        if (!nationalId || nationalId.length < 3) {
          skipped.push({ rowIndex: i + 1, fullName, nationalId: nationalId || 'نامشخص', phone, reason: 'کد ملی نامعتبر یا خالی است' });
          continue;
        }
        if (!phone || phone.length < 8) {
          skipped.push({ rowIndex: i + 1, fullName, nationalId, phone: phone || 'نامشخص', reason: 'شماره موبایل معتبر وارد نشده است' });
          continue;
        }

        if (seenBatchNationalIds.has(nationalId)) {
          skipped.push({ rowIndex: i + 1, fullName, nationalId, phone, reason: 'کد ملی تکراری در فایل اکسل' });
          continue;
        }
        if (seenBatchPhones.has(phone)) {
          skipped.push({ rowIndex: i + 1, fullName, nationalId, phone, reason: 'شماره موبایل تکراری در فایل اکسل' });
          continue;
        }

        const existingNid = await userRepository.findByNationalIdOrUsername(nationalId);
        if (existingNid) {
          skipped.push({ rowIndex: i + 1, fullName, nationalId, phone, reason: 'کد ملی از قبل در پایگاه داده ثبت شده است' });
          continue;
        }

        const existingPhone = await userRepository.findByPhone(phone);
        if (existingPhone) {
          skipped.push({ rowIndex: i + 1, fullName, nationalId, phone, reason: 'شماره موبایل از قبل متعلق به کاربر دیگری است' });
          continue;
        }

        const requestedRole = String(item.role || 'alumni').trim();
        const resolvedRole = validRoles.has(requestedRole) ? requestedRole : 'alumni';
        if (resolvedRole === 'super_admin' || (resolvedRole === 'admin' && user.role !== 'super_admin' && user.role !== 'admin')) {
          skipped.push({ rowIndex: i + 1, fullName, nationalId, phone, reason: 'عدم مجوز ثبت کاربر با نقش مدیریتی عالی' });
          continue;
        }

        seenBatchNationalIds.add(nationalId);
        seenBatchPhones.add(phone);

        const id = generateUUIDv7();
        const passwordHash = bcrypt.hashSync(phone, 8);
        const centerCode = item.centerCode ? normalizeDigits(String(item.centerCode)).trim() : undefined;

        try {
          const created = await userRepository.createUser({
            id,
            nationalId,
            centerCode,
            username: nationalId,
            passwordHash,
            fullName,
            phone,
            role: resolvedRole as any,
            roleTitle: String(item.roleTitle || (resolvedRole === 'customer' ? 'کاربر آزاد' : 'دانش‌آموخته نخبه')).trim(),
            siteTitle: item.siteTitle ? String(item.siteTitle).trim() : undefined,
            organization: String(item.organization || 'مرکز فقه و حقوق اسلامی').trim(),
            graduationYear: normalizeDigits(String(item.graduationYear || '۱۴۰۲')).trim(),
            province: item.province ? String(item.province).trim() : undefined,
            courtBranch: item.courtBranch ? String(item.courtBranch).trim() : undefined,
            personnelId: item.personnelId ? normalizeDigits(String(item.personnelId)).trim() : undefined,
            judicialGrade: item.judicialGrade !== undefined ? Number(normalizeDigits(String(item.judicialGrade))) || 0 : 0,
            email: item.email ? String(item.email).trim() : undefined,
            fatherName: item.fatherName ? String(item.fatherName).trim() : undefined,
            idNumber: item.idNumber ? normalizeDigits(String(item.idNumber)).trim() : undefined,
            birthDate: item.birthDate ? String(item.birthDate).trim() : undefined,
            maritalStatus: item.maritalStatus ? String(item.maritalStatus).trim() : undefined,
            childrenCount: item.childrenCount !== undefined ? Number(normalizeDigits(String(item.childrenCount))) || 0 : undefined,
            residentialAddress: item.residentialAddress ? String(item.residentialAddress).trim() : undefined,
            academicDegree: item.academicDegree ? String(item.academicDegree).trim() : undefined,
            seminaryLevel: item.seminaryLevel ? String(item.seminaryLevel).trim() : undefined,
            seminarySchool: item.seminarySchool ? String(item.seminarySchool).trim() : undefined,
            universityDegree: item.universityDegree ? String(item.universityDegree).trim() : undefined,
            universityName: item.universityName ? String(item.universityName).trim() : undefined,
            fieldOfStudy: item.fieldOfStudy ? String(item.fieldOfStudy).trim() : undefined,
            supervisorProfessor: item.supervisorProfessor ? String(item.supervisorProfessor).trim() : undefined,
            thesisTitle: item.thesisTitle ? String(item.thesisTitle).trim() : undefined,
            academicHonors: item.academicHonors ? String(item.academicHonors).trim() : undefined,
            associationMembershipDate: item.associationMembershipDate ? String(item.associationMembershipDate).trim() : undefined,
            associationResponsibility: item.associationResponsibility ? String(item.associationResponsibility).trim() : undefined,
            employmentStatus: item.employmentStatus ? String(item.employmentStatus).trim() : undefined,
            currentJudicialPost: item.currentJudicialPost ? String(item.currentJudicialPost).trim() : undefined,
            serviceYears: item.serviceYears !== undefined ? Number(normalizeDigits(String(item.serviceYears))) || 0 : undefined,
            judicialSpecialty: item.judicialSpecialty ? String(item.judicialSpecialty).trim() : undefined,
            customFields:
              item.customFields && typeof item.customFields === 'object' && !Array.isArray(item.customFields)
                ? item.customFields
                : undefined,
            mustChangePassword: true,
          });

          const { password_hash: _ph, ...safeUser } = created as any;
          createdUsers.push(safeUser);
        } catch (insertErr: any) {
          skipped.push({
            rowIndex: i + 1,
            fullName,
            nationalId,
            phone,
            reason: insertErr?.message || 'خطا در ثبت رکورد',
          });
        }
      }

      if (createdUsers.length > 0) {
        outbox.enqueue('user.bulk_imported', {
          importedCount: createdUsers.length,
          actorName: user.fullName,
        });
      }

      res.status(201).json({
        success: true,
        importedCount: createdUsers.length,
        skippedCount: skipped.length,
        skipped,
        createdUsers,
      });
    } catch (err) {
      next(err);
    }
  });

  // 3.1. Scan Active Users for Duplicate National IDs or Mobile Numbers
  router.get('/users/duplicates', async (req: Request, res: Response, next) => {
    try {
      ensureDatabaseConnection();
      const user = getCurrentUser(req);
      AuthorizationPolicy.requireRole(
        { userId: user.id, role: user.role, fullName: user.fullName },
        ['admin', 'super_admin', 'alumni_manager', 'supervisor']
      );

      const groups = await userRepository.findDuplicateGroups();
      const sanitizeList = (list: any[]) =>
        list.map(({ password_hash: _ph, passwordHash: _ph2, password: _p, ...rest }) => rest);

      const duplicateNationalIds = groups.duplicateNationalIds.map(g => ({
        key: g.key,
        users: sanitizeList(g.users),
      }));
      const duplicatePhones = groups.duplicatePhones.map(g => ({
        key: g.key,
        users: sanitizeList(g.users),
      }));

      res.json({
        duplicateNationalIds,
        duplicatePhones,
        totalGroups: duplicateNationalIds.length + duplicatePhones.length,
      });
    } catch (err) {
      next(err);
    }
  });

  // 3.2. Soft-Delete Selected Duplicate Users (Transactional + Session Revocation + OCC)
  router.post('/users/deduplicate', async (req: Request, res: Response, next) => {
    try {
      ensureDatabaseConnection();
      const user = getCurrentUser(req);
      AuthorizationPolicy.requireRole(
        { userId: user.id, role: user.role, fullName: user.fullName },
        ['admin', 'super_admin', 'alumni_manager']
      );

      const removals = Array.isArray(req.body?.removals) ? req.body.removals : [];
      if (removals.length === 0) {
        throw AppError.badRequest('هیچ کاربری برای حذف تکراری‌ها انتخاب نشده است.');
      }

      const deletedIds = await userRepository.softDeleteDuplicates(removals, user.id);

      for (const deletedId of deletedIds) {
        outbox.enqueue('user.deleted', {
          resourceId: deletedId,
          actorId: user.id,
          actorName: user.fullName,
        });
      }

      res.json({
        success: true,
        deletedCount: deletedIds.length,
        deletedIds,
      });
    } catch (err) {
      next(err);
    }
  });

  // 4. Comprehensive Financial Balance & Ledger Report across Domain Tables (Admin Only)
  router.get('/financial-balance', async (req: Request, res: Response, next) => {
    try {
      ensureDatabaseConnection();
      const user = getCurrentUser(req);
      AuthorizationPolicy.requireRole({ userId: user.id, role: user.role, fullName: user.fullName }, ['admin', 'supervisor']);

      const [enrollRows, productOrderRows, consumableOrderRows, welfareLoanRows] = await Promise.all([
        selectWithTimeout<any>(`SELECT id, course_title, user_name, amount_paid, payment_status, tracking_code, enrolled_at FROM course_enrollments ORDER BY enrolled_at DESC LIMIT 300`, [], 4000),
        selectWithTimeout<any>(`SELECT id, product_title, user_name, amount_paid, payment_status, tracking_code, ordered_at FROM product_orders ORDER BY ordered_at DESC LIMIT 300`, [], 4000),
        selectWithTimeout<any>(`SELECT id, user_name, total_price, status, payment_status, tracking_code, created_at FROM consumable_orders ORDER BY created_at DESC LIMIT 300`, [], 4000),
        selectWithTimeout<any>(`SELECT id, applicant_name, title, requested_value, status, created_at FROM welfare_requests WHERE type = 'loan' ORDER BY created_at DESC LIMIT 300`, [], 4000),
      ]);

      const coursesConfirmedIncome = (enrollRows || [])
        .filter((r: any) => r.payment_status === 'confirmed')
        .reduce((sum: number, r: any) => sum + Number(r.amount_paid || 0), 0);

      const coursesPendingIncome = (enrollRows || [])
        .filter((r: any) => r.payment_status === 'pending_review')
        .reduce((sum: number, r: any) => sum + Number(r.amount_paid || 0), 0);

      const productsConfirmedIncome = (productOrderRows || [])
        .filter((r: any) => r.payment_status === 'confirmed')
        .reduce((sum: number, r: any) => sum + Number(r.amount_paid || 0), 0);

      const cooperativeTotal = (consumableOrderRows || [])
        .filter((r: any) => r.status !== 'cancelled' && r.status !== 'لغو شده')
        .reduce((sum: number, r: any) => sum + Number(r.total_price || 0), 0);

      const ledgerEntries = [
        ...(enrollRows || []).map((r: any) => ({
          id: fromIdBuffer(r.id),
          domain: 'دوره‌های آموزشی',
          title: r.course_title,
          partyName: r.user_name,
          amount: Number(r.amount_paid || 0),
          type: 'credit' as const,
          status: r.payment_status === 'confirmed' ? 'تایید نهایی' : r.payment_status === 'rejected' ? 'رد شده' : 'در انتظار بررسی',
          trackingCode: r.tracking_code,
          date: r.enrolled_at ? new Date(r.enrolled_at).toISOString() : new Date().toISOString(),
        })),
        ...(productOrderRows || []).map((r: any) => ({
          id: fromIdBuffer(r.id),
          domain: 'انتشارات و کتب',
          title: r.product_title,
          partyName: r.user_name,
          amount: Number(r.amount_paid || 0),
          type: 'credit' as const,
          status: r.payment_status === 'confirmed' ? 'تایید نهایی' : r.payment_status === 'rejected' ? 'رد شده' : 'در انتظار بررسی',
          trackingCode: r.tracking_code,
          date: r.ordered_at ? new Date(r.ordered_at).toISOString() : new Date().toISOString(),
        })),
        ...(consumableOrderRows || []).map((r: any) => ({
          id: fromIdBuffer(r.id),
          domain: 'تعاونی مصرف اعضا',
          title: 'سفارش سبد کالای تعاونی',
          partyName: r.user_name,
          amount: Number(r.total_price || 0),
          type: 'credit' as const,
          status: r.status || 'ثبت شده',
          trackingCode: r.tracking_code,
          date: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        })),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      const netTreasuryInflow = coursesConfirmedIncome + productsConfirmedIncome + cooperativeTotal;

      res.json({
        summary: {
          coursesConfirmedIncome,
          coursesPendingIncome,
          productsConfirmedIncome,
          cooperativeTotal,
          totalConfirmedRevenue: netTreasuryInflow,
          activeLoanRequestsCount: (welfareLoanRows || []).filter((w: any) => w.status === 'approved' || w.status === 'disbursed').length,
        },
        courses: {
          confirmedEnrollmentsCount: (enrollRows || []).filter((r: any) => r.payment_status === 'confirmed').length,
          totalRevenue: coursesConfirmedIncome,
        },
        publications: {
          ordersCount: (productOrderRows || []).filter((r: any) => r.payment_status === 'confirmed').length,
          totalSales: productsConfirmedIncome,
        },
        cooperative: {
          ordersCount: (consumableOrderRows || []).filter((r: any) => r.status !== 'cancelled' && r.status !== 'لغو شده').length,
          totalSales: cooperativeTotal,
        },
        welfareLoans: {
          approvedCount: (welfareLoanRows || []).filter((w: any) => w.status === 'approved' || w.status === 'disbursed').length,
          pendingCount: (welfareLoanRows || []).filter((w: any) => w.status === 'pending').length,
        },
        netTreasuryInflow,
        ledgerEntries: ledgerEntries.slice(0, 150),
      });
    } catch (err) {
      next(err);
    }
  });
}
