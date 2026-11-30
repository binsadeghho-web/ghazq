import { Router, Request, Response } from 'express';
import { getPool, selectWithTimeout, withTx, ensureDatabaseConnection } from '../../platform/mysqlDatabase';
import { ensureDomainTablesAndIndexes } from '../../platform/domainTablesSetup';
import { AppError } from '../../platform/errors';
import { idempotencyMiddleware } from '../../platform/idempotency';
import { WelfareRequest, ConsumableOrder, MemberProductProposal, ConsumableItem } from '../../../types';
import { getCurrentUser } from '../../platform/sessionAuth';
import { generateUUIDv7, toIdBuffer, fromIdBuffer } from '../../platform/uuidv7';
import { adminSettingsRepo } from '../admin/adminSettingsRepository';
import { auditChain } from '../../platform/auditChain';
import { outbox } from '../../platform/outbox';
import { extractExpectedVersion } from '../../platform/httpUtils';
import { isOrganizationalUserRole } from '../../platform/authorization';
import { DEFAULT_WELFARE_PORTAL_CONFIG } from '../../../data/welfareData';
import { registerWelfareExtendedRoutes } from './welfareExtendedRoutes';

export const welfareRouter = Router();
export function createWelfareRouter(): Router {
  return welfareRouter;
}

function safeParseJson<T>(raw: any, fallback: T): T {
  if (raw === undefined || raw === null) return fallback;
  if (typeof raw === 'object') return raw as T;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function mapWelfareRequestRow(row: any): WelfareRequest & { version: number; updatedAt?: string } {
  const metadata = safeParseJson<Record<string, any> | undefined>(row.metadata, undefined);
  return {
    id: fromIdBuffer(row.id),
    type: row.type || 'loan',
    typeTitle: row.type_title || row.typeTitle || 'تسهیلات',
    applicantId: fromIdBuffer(row.applicant_id || row.applicantId),
    applicantName: row.applicant_name || row.applicantName || '',
    title: row.title || '',
    requestedValue: row.requested_value || row.requestedValue || '',
    description: row.description || '',
    rulesAcknowledged: row.rules_acknowledged !== undefined ? Boolean(row.rules_acknowledged) : true,
    status: row.status || 'pending',
    adminNote: row.admin_note || row.adminNote || undefined,
    metadata,
    version: Number(row.version || 1),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function mapConsumableRow(row: any): ConsumableItem & { version: number; lowStockThreshold?: number } {
  const price = Number(row.price ?? row.cooperative_price ?? row.cooperativePrice ?? 0);
  const parsedDelivery = safeParseJson<Array<'in_person' | 'post' | 'courier'>>(
    row.allowed_delivery_methods,
    ['in_person', 'post', 'courier']
  );
  return {
    id: fromIdBuffer(row.id),
    title: row.title || '',
    name: row.title || '',
    category: row.category || 'عمومی',
    cooperativePrice: price,
    memberPrice: price,
    marketPrice: Number(row.market_price ?? row.marketPrice ?? Math.round(price * 1.2)),
    unit: row.unit || 'عدد',
    stock: Number(row.stock || 0),
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    imageUrl: row.image_url || row.imageUrl || undefined,
    description: row.description || '',
    visibleToCustomer: row.visible_to_customer !== undefined ? Boolean(row.visible_to_customer) : true,
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : true,
    showAsSoldOutInShowcase: row.show_as_sold_out_in_showcase !== undefined ? Boolean(row.show_as_sold_out_in_showcase) : false,
    allowedDeliveryMethods: Array.isArray(parsedDelivery) && parsedDelivery.length > 0 ? parsedDelivery : ['in_person', 'post', 'courier'],
    version: Number(row.version || 1),
  };
}

function mapConsumableOrderRow(row: any): ConsumableOrder & { version: number; trackingCode?: string; postalTrackingCode?: string; shippingStatus?: string; paymentStatus?: string } {
  const items = safeParseJson<any[]>(row.items, []);
  let mappedStatus: ConsumableOrder['status'] = 'prepared';
  if (row.status === 'ثبت شده' || row.status === 'registered') mappedStatus = 'registered';
  else if (row.status === 'تحویل داده شد' || row.status === 'delivered') mappedStatus = 'delivered';
  else if (row.status === 'ارسال شده' || row.status === 'dispatched') mappedStatus = 'dispatched';
  else if (row.status === 'لغو شده' || row.status === 'cancelled') mappedStatus = 'cancelled';

  const paymentMethod = (row.payment_method === 'receipt' || row.payment_method === 'none' || row.payment_method === 'gateway'
    ? row.payment_method
    : 'gateway') as ConsumableOrder['paymentMethod'];

  const approvalStatus = (row.approval_status === 'pending_admin_approval' ||
    row.approval_status === 'approved' ||
    row.approval_status === 'rejected' ||
    row.approval_status === 'not_required'
    ? row.approval_status
    : 'not_required') as ConsumableOrder['approvalStatus'];

  return {
    id: fromIdBuffer(row.id),
    applicantId: fromIdBuffer(row.user_id || row.applicant_id || row.applicantId),
    applicantName: row.user_name || row.applicant_name || row.applicantName || '',
    items,
    totalAmount: Math.round(Number(row.total_price ?? row.totalAmount ?? 0)),
    deliveryAddress: row.delivery_address || row.deliveryAddress || '',
    deliveryMethod: (row.delivery_method || 'post') as any,
    status: mappedStatus,
    notes: row.payment_status || row.notes || undefined,
    paymentStatus: row.payment_status || 'در انتظار پرداخت',
    paymentMethod,
    approvalStatus,
    requiresAdminApproval: Boolean(row.requires_admin_approval),
    receiptUrl: row.receipt_url || undefined,
    gatewayRef: row.gateway_ref || undefined,
    adminReviewNote: row.admin_review_note || undefined,
    reviewedBy: row.reviewed_by || undefined,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : undefined,
    trackingCode: row.tracking_code || row.trackingCode || undefined,
    postalTrackingCode: row.postal_tracking_code || undefined,
    shippingStatus: row.shipping_status || 'در حال آماده‌سازی',
    version: Number(row.version || 1),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function mapProductProposalRow(row: any): MemberProductProposal & { version: number } {
  return {
    id: fromIdBuffer(row.id),
    proposerId: fromIdBuffer(row.applicant_id || row.proposer_id || row.proposerId),
    proposerName: row.applicant_name || row.proposer_name || row.proposerName || '',
    productName: row.title || row.product_name || row.productName || '',
    offeredPrice: Number(row.offered_price ?? row.offeredPrice ?? 0),
    marketPrice: Number(row.market_price ?? row.marketPrice ?? 0),
    supplierDetails: row.author_or_translator || row.supplier_details || row.supplierDetails || '',
    description: row.description || '',
    status: row.status === 'در حال بررسی' || row.status === 'under_evaluation' ? 'under_evaluation' : row.status === 'تایید شده' || row.status === 'approved_for_procurement' ? 'approved_for_procurement' : 'rejected',
    version: Number(row.version || 1),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

welfareRouter.get('/requests', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    let sql = `SELECT * FROM welfare_requests WHERE 1=1`;
    const params: any[] = [];

    if (currentUser.role === 'alumni' || currentUser.role === 'customer') {
      sql += ` AND (applicant_id = ? OR applicant_id = ?)`;
      params.push(toIdBuffer(currentUser.id), currentUser.id);
    }
    sql += ` ORDER BY created_at DESC`;

    const rows = await selectWithTimeout<any>(sql, params, 4000);
    res.json((rows || []).map(mapWelfareRequestRow));
  } catch (err) {
    next(err);
  }
});

welfareRouter.get('/requests/:id', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const idBuf = toIdBuffer(req.params.id);
    const rows = await selectWithTimeout<any>(
      `SELECT * FROM welfare_requests WHERE id = ? OR id = ? LIMIT 1`,
      [idBuf, req.params.id],
      3000
    );
    if (!rows || rows.length === 0) throw AppError.notFound('درخواست تسهیلات');
    res.json(mapWelfareRequestRow(rows[0]));
  } catch (err) {
    next(err);
  }
});

welfareRouter.put('/requests/:id', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    const { title, requestedValue, description, typeTitle, status, adminNote } = req.body || {};
    const idBuf = toIdBuffer(req.params.id);
    const p = getPool();

    const existingRows = await selectWithTimeout<any>(
      `SELECT * FROM welfare_requests WHERE id = ? OR id = ? LIMIT 1`,
      [idBuf, req.params.id],
      3000
    );
    if (!existingRows || existingRows.length === 0) throw AppError.notFound('درخواست تسهیلات');
    const existing = mapWelfareRequestRow(existingRows[0]);

    const isAdmin = isOrganizationalUserRole(currentUser.role);
    if ((status !== undefined || adminNote !== undefined) && !isAdmin) {
      throw AppError.forbidden('فقط مدیر سامانه مجاز به تغییر وضعیت یا ثبت نظر کارشناسی است.');
    }
    if (!isAdmin && existing.applicantId !== currentUser.id) {
      throw AppError.forbidden('فقط مالک درخواست مجاز به ویرایش درخواست خود است.');
    }

    const newTitle = title !== undefined ? String(title).trim() : existing.title;
    const newReqVal = requestedValue !== undefined ? String(requestedValue).trim() : existing.requestedValue;
    const newDesc = description !== undefined ? String(description).trim() : existing.description;
    const newTypeTitle = typeTitle !== undefined ? String(typeTitle).trim() : existing.typeTitle;
    const newStatus = status !== undefined ? status : existing.status;
    const newAdminNote = adminNote !== undefined ? (adminNote ? String(adminNote).trim() : null) : (existing.adminNote || null);

    const hasExplicitVersion =
      req.body?.expectedVersion !== undefined ||
      req.body?.version !== undefined ||
      Boolean(req.headers['if-match']);
    const expVer = hasExplicitVersion ? extractExpectedVersion(req, true) : existing.version;

    const [result]: any = await p.query(
      `UPDATE welfare_requests
       SET title = ?, requested_value = ?, description = ?, type_title = ?, status = ?, admin_note = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP(3)
       WHERE (id = ? OR id = ?) AND version = ?`,
      [newTitle, newReqVal, newDesc, newTypeTitle, newStatus, newAdminNote, idBuf, req.params.id, expVer]
    );

    if (result && result.affectedRows === 0) {
      throw AppError.conflict('اطلاعات این بخش توسط مدیر یا کاربر دیگری تغییر یافته است. لطفاً صفحه را بازخوانی کرده و مجدداً تلاش نمایید.', 'CONCURRENT_MODIFICATION_CONFLICT');
    }

    const updatedRows = await selectWithTimeout<any>(`SELECT * FROM welfare_requests WHERE id = ? OR id = ? LIMIT 1`, [idBuf, req.params.id]);
    const finalReq = mapWelfareRequestRow(updatedRows[0]);

    outbox.enqueue('welfare.updated', {
      id: finalReq.id,
      resourceId: finalReq.id,
      requestId: finalReq.id,
      version: finalReq.version,
      updates: finalReq,
      actorId: currentUser.id,
      actorName: currentUser.fullName,
    });

    res.json(finalReq);
  } catch (err) {
    next(err);
  }
});

welfareRouter.get('/consumables', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    const isAdmin = isOrganizationalUserRole(currentUser.role);
    let sql = `SELECT * FROM consumables WHERE 1=1`;
    if (!isAdmin) {
      sql += ` AND (is_active = 1 OR is_active IS NULL)`;
    }
    if (currentUser.role === 'customer') {
      sql += ` AND (visible_to_customer = 1 OR visible_to_customer IS NULL)`;
    }
    sql += ` ORDER BY created_at DESC`;
    const rows = await selectWithTimeout<any>(sql, [], 3000);
    res.json((rows || []).map(mapConsumableRow));
  } catch (err) {
    next(err);
  }
});

welfareRouter.get('/orders', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    let sql = `SELECT * FROM consumable_orders WHERE 1=1`;
    const params: any[] = [];

    if (currentUser.role === 'alumni' || currentUser.role === 'customer') {
      sql += ` AND (user_id = ? OR user_id = ?)`;
      params.push(toIdBuffer(currentUser.id), currentUser.id);
    }
    sql += ` ORDER BY created_at DESC`;

    const rows = await selectWithTimeout<any>(sql, params, 4000);
    res.json((rows || []).map(mapConsumableOrderRow));
  } catch (err) {
    next(err);
  }
});

welfareRouter.get('/proposals', async (_req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    const rows = await selectWithTimeout<any>(`SELECT * FROM product_proposals ORDER BY created_at DESC`, [], 3000);
    res.json((rows || []).map(mapProductProposalRow));
  } catch (err) {
    next(err);
  }
});

welfareRouter.post('/requests', idempotencyMiddleware, async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    const { type, typeTitle, title, requestedValue, description, metadata } = req.body;

    if (!title || !requestedValue) {
      throw AppError.badRequest('عنوان تسهیلات و مقدار درخواستی الزامی است.');
    }

    const id = generateUUIDv7();
    const idBuf = toIdBuffer(id);
    const uBuf = toIdBuffer(currentUser.id);
    const p = getPool();
    const now = new Date().toISOString();

    await p.query(
      `INSERT INTO welfare_requests (
        id, type, type_title, applicant_id, applicant_name, title, requested_value, description, metadata, rules_acknowledged, status, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'pending', 1)`,
      [
        idBuf,
        type || 'emergency_loan',
        typeTitle || 'تسهیلات اضطراری',
        uBuf,
        currentUser.fullName,
        String(title).trim(),
        String(requestedValue).trim(),
        description ? String(description).trim() : '',
        metadata ? JSON.stringify(metadata) : null,
      ]
    );

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `ثبت تقاضای تسهیلات رفاهی: ${title} (${requestedValue})`,
      severity: 'info',
    });

    outbox.enqueue('welfare.requested', {
      requestId: id,
      applicantId: currentUser.id,
      type: type || 'emergency_loan',
    });

    const newRequest: WelfareRequest & { version: number } = {
      id,
      type: type || 'emergency_loan',
      typeTitle: typeTitle || 'تسهیلات اضطراری',
      applicantId: currentUser.id,
      applicantName: currentUser.fullName,
      title: String(title).trim(),
      requestedValue: String(requestedValue).trim(),
      description: description ? String(description).trim() : '',
      metadata: metadata || undefined,
      rulesAcknowledged: true,
      status: 'pending',
      version: 1,
      createdAt: now,
    };

    res.status(201).json(newRequest);
  } catch (err) {
    next(err);
  }
});

welfareRouter.post('/orders', idempotencyMiddleware, async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    const { items, deliveryAddress, deliveryMethod, paymentMethod: rawPaymentMethod, receiptUrl: rawReceiptUrl } = req.body || {};

    const cleanDeliveryMethod =
      deliveryMethod === 'in_person' || deliveryMethod === 'courier' || deliveryMethod === 'post'
        ? deliveryMethod
        : 'post';
    const resolvedAddress =
      String(deliveryAddress || '').trim() ||
      (cleanDeliveryMethod === 'in_person' ? 'تحویل حضوری در دفتر امور رفاهی مجتمع' : '');

    if (!Array.isArray(items) || items.length === 0 || !resolvedAddress) {
      throw AppError.badRequest('سبد اقلام و نشانی تحویل الزامی است.');
    }

    // Load portal checkout configuration
    const portalRec = await adminSettingsRepo.getRecord<any>('welfare_portal_config');
    const defaultCheckout = DEFAULT_WELFARE_PORTAL_CONFIG.consumablesCheckoutConfig!;
    const rawCheckout = portalRec?.value?.consumablesCheckoutConfig || {};
    const checkoutCfg = {
      ...defaultCheckout,
      ...rawCheckout,
      paymentEnabled:
        typeof rawCheckout.paymentEnabled === 'boolean' ? rawCheckout.paymentEnabled : defaultCheckout.paymentEnabled,
      allowGateway:
        typeof rawCheckout.allowGateway === 'boolean' ? rawCheckout.allowGateway : defaultCheckout.allowGateway,
      allowReceiptUpload:
        typeof rawCheckout.allowReceiptUpload === 'boolean' ? rawCheckout.allowReceiptUpload : defaultCheckout.allowReceiptUpload,
    };

    let resolvedPaymentMethod: 'gateway' | 'receipt' | 'none';
    let approvalStatus: 'not_required' | 'pending_admin_approval';
    let requiresAdminApproval: boolean;
    let paymentStatusLabel: string;
    let cleanReceiptUrl: string | undefined;
    let cleanGatewayRef: string | undefined;

    if (!checkoutCfg.paymentEnabled) {
      // Payment step disabled by admin: order registers as pending admin confirmation
      resolvedPaymentMethod = 'none';
      approvalStatus = 'pending_admin_approval';
      requiresAdminApproval = true;
      paymentStatusLabel = 'بدون پرداخت · در حال بررسی و تایید مدیر';
    } else {
      const reqMethod = rawPaymentMethod === 'receipt' || rawPaymentMethod === 'gateway' ? rawPaymentMethod : null;
      if (!reqMethod) {
        throw AppError.badRequest('انتخاب روش پرداخت (درگاه آنلاین یا کارت به کارت و ارسال فیش) الزامی است.');
      }
      if (reqMethod === 'gateway' && !checkoutCfg.allowGateway) {
        throw AppError.badRequest('درگاه پرداخت آنلاین در حال حاضر توسط مدیریت غیرفعال است.');
      }
      if (reqMethod === 'receipt' && !checkoutCfg.allowReceiptUpload) {
        throw AppError.badRequest('روش کارت به کارت و ارسال فیش در حال حاضر توسط مدیریت غیرفعال است.');
      }
      resolvedPaymentMethod = reqMethod;

      if (reqMethod === 'gateway') {
        approvalStatus = 'not_required';
        requiresAdminApproval = false;
        cleanGatewayRef = `GWC-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
        paymentStatusLabel = 'پرداخت‌شده (درگاه آنلاین)';
      } else {
        const trimmedReceipt = typeof rawReceiptUrl === 'string' ? rawReceiptUrl.trim() : '';
        if (
          !trimmedReceipt.startsWith('/api/storage/private/welfare_receipts/') &&
          !trimmedReceipt.startsWith('/api/storage/private/welfare_receipt/')
        ) {
          throw AppError.badRequest('برای پرداخت کارت به کارت، بارگذاری تصویر یا فایل فیش واریزی معتبر الزامی است.');
        }
        cleanReceiptUrl = trimmedReceipt;
        approvalStatus = 'pending_admin_approval';
        requiresAdminApproval = true;
        paymentStatusLabel = 'در حال بررسی فیش و تایید مدیر';
      }
    }

    const id = generateUUIDv7();
    const idBuf = toIdBuffer(id);
    const uBuf = toIdBuffer(currentUser.id);
    const trackingCode = `ORD-${Date.now().toString().slice(-7)}`;
    const now = new Date().toISOString();

    let authoritativeItems: { itemId: string; title: string; quantity: number; unitPrice: number }[] = [];
    let authoritativeTotal = 0;

    await withTx(async (conn) => {
      for (const orderItem of items) {
        const itemId = String(orderItem.itemId || orderItem.id || '').trim();
        const qty = Math.floor(Number(orderItem.quantity || 1));
        if (!itemId || !Number.isFinite(qty) || qty < 1) {
          throw AppError.badRequest('شناسه کالا یا تعداد درخواستی نامعتبر است.');
        }

        const itemBuf = toIdBuffer(itemId);
        const [itemRows]: any = await conn.query(
          `SELECT * FROM consumables WHERE (id = ? OR id = ?) LIMIT 1 FOR UPDATE`,
          [itemBuf, itemId]
        );
        if (!itemRows || itemRows.length === 0) {
          throw AppError.notFound('کالای تعاونی انتخاب‌شده');
        }
        const itemRow = itemRows[0];

        if (itemRow.is_active !== undefined && itemRow.is_active !== null && !Boolean(itemRow.is_active)) {
          throw AppError.conflict(`کالای «${itemRow.title}» در حال حاضر غیرفعال است.`, 'CONSUMABLE_INACTIVE');
        }
        if (currentUser.role === 'customer' && itemRow.visible_to_customer !== undefined && itemRow.visible_to_customer !== null && !Boolean(itemRow.visible_to_customer)) {
          throw AppError.forbidden(`کالای «${itemRow.title}» برای نقش کاربری شما قابل سفارش نیست.`);
        }
        if (Boolean(itemRow.show_as_sold_out_in_showcase)) {
          throw AppError.conflict(`کالای «${itemRow.title}» در ویترین ناموجود شده است.`, 'CONSUMABLE_OUT_OF_STOCK');
        }

        const allowedMethods = safeParseJson<string[]>(itemRow.allowed_delivery_methods, ['in_person', 'post', 'courier']);
        if (Array.isArray(allowedMethods) && allowedMethods.length > 0 && !allowedMethods.includes(cleanDeliveryMethod)) {
          throw AppError.badRequest(`نحوه تحویل انتخاب‌شده برای کالای «${itemRow.title}» مجاز نیست.`);
        }

        const currentStock = Number(itemRow.stock || 0);
        if (currentStock < qty) {
          throw AppError.conflict(
            `موجودی کالا به پایان رسیده یا کافی نیست (کالای «${itemRow.title}»).`,
            'CONSUMABLE_OUT_OF_STOCK'
          );
        }

        await conn.query(
          `UPDATE consumables SET stock = stock - ?, version = version + 1 WHERE (id = ? OR id = ?) AND stock >= ?`,
          [qty, itemBuf, itemId, qty]
        );

        const unitPrice = Math.round(Number(itemRow.price ?? itemRow.cooperative_price ?? 0));
        authoritativeItems.push({
          itemId: fromIdBuffer(itemRow.id),
          title: itemRow.title,
          quantity: qty,
          unitPrice,
        });
        authoritativeTotal += unitPrice * qty;
      }

      const dbShippingStatus = requiresAdminApproval
        ? 'در انتظار تایید سفارش توسط مدیر'
        : 'در حال آماده‌سازی';

      await conn.query(
        `INSERT INTO consumable_orders (
          id, user_id, user_name, user_phone, items, total_price, delivery_address, delivery_method,
          status, payment_status, shipping_status, tracking_code,
          payment_method, approval_status, requires_admin_approval, receipt_url, gateway_ref, version
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ثبت شده', ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          idBuf,
          uBuf,
          currentUser.fullName,
          (currentUser as any).phone || '09120000000',
          JSON.stringify(authoritativeItems),
          authoritativeTotal,
          resolvedAddress,
          cleanDeliveryMethod,
          paymentStatusLabel,
          dbShippingStatus,
          trackingCode,
          resolvedPaymentMethod,
          approvalStatus,
          requiresAdminApproval ? 1 : 0,
          cleanReceiptUrl || null,
          cleanGatewayRef || null,
        ]
      );
    });

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `ثبت سفارش اقلام مصرفی به مبلغ ${authoritativeTotal} تومان (روش پرداخت: ${resolvedPaymentMethod} · تحویل: ${cleanDeliveryMethod})`,
      severity: 'info',
    });

    outbox.enqueue('welfare.order_placed', {
      orderId: id,
      userId: currentUser.id,
      totalAmount: authoritativeTotal,
      paymentMethod: resolvedPaymentMethod,
      approvalStatus,
    });

    const newOrder: ConsumableOrder & { version: number } = {
      id,
      applicantId: currentUser.id,
      applicantName: currentUser.fullName,
      items: authoritativeItems,
      totalAmount: authoritativeTotal,
      deliveryAddress: resolvedAddress,
      deliveryMethod: cleanDeliveryMethod,
      trackingCode,
      shippingStatus: requiresAdminApproval ? 'در انتظار تایید سفارش توسط مدیر' : 'در حال آماده‌سازی',
      paymentStatus: paymentStatusLabel,
      paymentMethod: resolvedPaymentMethod,
      approvalStatus,
      requiresAdminApproval,
      receiptUrl: cleanReceiptUrl,
      gatewayRef: cleanGatewayRef,
      status: 'registered',
      version: 1,
      createdAt: now,
    };

    res.status(201).json(newOrder);
  } catch (err) {
    next(err);
  }
});

welfareRouter.post('/proposals', idempotencyMiddleware, async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    const currentUser = getCurrentUser(req);
    const { productName, offeredPrice, marketPrice, supplierDetails, description } = req.body;

    if (!productName) {
      throw AppError.badRequest('نام محصول الزامی است.');
    }

    const id = generateUUIDv7();
    const idBuf = toIdBuffer(id);
    const uBuf = toIdBuffer(currentUser.id);
    const p = getPool();
    const now = new Date().toISOString();

    await p.query(
      `INSERT INTO product_proposals (
        id, applicant_id, applicant_name, title, author_or_translator, description, status, version
      ) VALUES (?, ?, ?, ?, ?, ?, 'در حال بررسی', 1)`,
      [
        idBuf,
        uBuf,
        currentUser.fullName,
        productName,
        supplierDetails || 'پیشنهاد اعضا',
        description || '',
      ]
    );

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `پیشنهاد عرضه محصول در تعاونی دانش‌آموختگان: ${productName}`,
      severity: 'info',
    });

    outbox.enqueue('welfare.proposal_submitted', {
      proposalId: id,
      proposerId: currentUser.id,
    });

    const newProposal: MemberProductProposal & { version: number } = {
      id,
      proposerId: currentUser.id,
      proposerName: currentUser.fullName,
      productName,
      offeredPrice: Math.round(Number(offeredPrice) || 0),
      marketPrice: Math.round(Number(marketPrice) || 0),
      supplierDetails: supplierDetails || '',
      description: description || '',
      status: 'under_evaluation',
      version: 1,
      createdAt: now,
    };

    res.status(201).json(newProposal);
  } catch (err) {
    next(err);
  }
});

welfareRouter.post('/consumables', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role)) {
      throw AppError.forbidden('فقط ادمین می‌تواند کالای جدید تعریف کند.');
    }

    const id = generateUUIDv7();
    const idBuf = toIdBuffer(id);
    const p = getPool();
    const priceVal = Number(req.body.cooperativePrice ?? req.body.price ?? 0);
    const marketVal = Number(req.body.marketPrice ?? Math.round(priceVal * 1.25));
    const allowedMethods = Array.isArray(req.body.allowedDeliveryMethods) && req.body.allowedDeliveryMethods.length > 0
      ? req.body.allowedDeliveryMethods
      : ['in_person', 'post', 'courier'];

    await p.query(
      `INSERT INTO consumables (
        id, title, price, market_price, unit, stock, low_stock_threshold, category, image_url, description,
        visible_to_customer, is_active, show_as_sold_out_in_showcase, allowed_delivery_methods, version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        idBuf,
        String(req.body.title || '').trim(),
        priceVal,
        marketVal,
        req.body.unit || 'عدد',
        Math.max(0, Number(req.body.stock || 0)),
        Math.max(1, Number(req.body.lowStockThreshold || 5)),
        req.body.category || 'عمومی',
        req.body.imageUrl || null,
        req.body.description || null,
        req.body.visibleToCustomer !== false ? 1 : 0,
        req.body.isActive !== false ? 1 : 0,
        req.body.showAsSoldOutInShowcase ? 1 : 0,
        JSON.stringify(allowedMethods),
      ]
    );

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `افزودن کالای مصرفی: ${req.body.title}`,
      severity: 'info',
    });

    const rows = await selectWithTimeout<any>(`SELECT * FROM consumables WHERE id = ? LIMIT 1`, [idBuf], 3000);
    const createdItem = mapConsumableRow(rows[0]);
    outbox.enqueue('welfare.consumable_updated', { id: createdItem.id, updates: createdItem });
    res.status(201).json(createdItem);
  } catch (err) {
    next(err);
  }
});

welfareRouter.put('/consumables/:id', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role)) {
      throw AppError.forbidden('فقط ادمین می‌تواند کالای تعاونی را ویرایش کند.');
    }

    const idBuf = toIdBuffer(req.params.id);
    const p = getPool();
    const existingRows = await selectWithTimeout<any>(
      `SELECT * FROM consumables WHERE id = ? OR id = ? LIMIT 1`,
      [idBuf, req.params.id],
      3000
    );
    if (!existingRows || existingRows.length === 0) throw AppError.notFound('کالای مصرفی');
    const prev = mapConsumableRow(existingRows[0]);

    const hasExplicitVersion =
      req.body?.expectedVersion !== undefined ||
      req.body?.version !== undefined ||
      Boolean(req.headers['if-match']);
    const expVer = hasExplicitVersion ? extractExpectedVersion(req, true) : prev.version;

    const priceVal =
      req.body.cooperativePrice !== undefined || req.body.price !== undefined
        ? Number(req.body.cooperativePrice ?? req.body.price ?? 0)
        : prev.cooperativePrice;
    const marketVal = req.body.marketPrice !== undefined ? Number(req.body.marketPrice) : prev.marketPrice;
    const allowedMethods =
      Array.isArray(req.body.allowedDeliveryMethods) && req.body.allowedDeliveryMethods.length > 0
        ? req.body.allowedDeliveryMethods
        : prev.allowedDeliveryMethods || ['in_person', 'post', 'courier'];

    const [updateRes]: any = await p.query(
      `UPDATE consumables
       SET title = ?, price = ?, market_price = ?, unit = ?, stock = ?, low_stock_threshold = ?,
           category = ?, image_url = ?, description = ?, visible_to_customer = ?,
           is_active = ?, show_as_sold_out_in_showcase = ?, allowed_delivery_methods = ?, version = version + 1
       WHERE (id = ? OR id = ?) AND version = ?`,
      [
        req.body.title !== undefined ? String(req.body.title).trim() : prev.title,
        priceVal,
        marketVal,
        req.body.unit !== undefined ? req.body.unit : prev.unit,
        req.body.stock !== undefined ? Math.max(0, Number(req.body.stock)) : prev.stock,
        req.body.lowStockThreshold !== undefined ? Math.max(1, Number(req.body.lowStockThreshold)) : (prev.lowStockThreshold || 5),
        req.body.category !== undefined ? req.body.category : prev.category,
        req.body.imageUrl !== undefined ? (req.body.imageUrl || null) : (prev.imageUrl || null),
        req.body.description !== undefined ? (req.body.description || null) : (prev.description || null),
        req.body.visibleToCustomer !== undefined ? (req.body.visibleToCustomer ? 1 : 0) : (prev.visibleToCustomer !== false ? 1 : 0),
        req.body.isActive !== undefined ? (req.body.isActive ? 1 : 0) : (prev.isActive !== false ? 1 : 0),
        req.body.showAsSoldOutInShowcase !== undefined ? (req.body.showAsSoldOutInShowcase ? 1 : 0) : (prev.showAsSoldOutInShowcase ? 1 : 0),
        JSON.stringify(allowedMethods),
        idBuf,
        req.params.id,
        expVer,
      ]
    );

    if (updateRes && updateRes.affectedRows === 0) {
      throw AppError.conflict('اطلاعات این بخش توسط مدیر یا کاربر دیگری تغییر یافته است. لطفاً صفحه را بازخوانی کرده و مجدداً تلاش نمایید.', 'CONCURRENT_MODIFICATION_CONFLICT');
    }

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `ویرایش کالای مصرفی: ${req.body.title || prev.title}`,
      severity: 'info',
    });

    const rows = await selectWithTimeout<any>(`SELECT * FROM consumables WHERE id = ? OR id = ? LIMIT 1`, [idBuf, req.params.id]);
    const finalItem = mapConsumableRow(rows[0]);

    outbox.enqueue('welfare.consumable_updated', {
      id: finalItem.id,
      resourceId: finalItem.id,
      version: finalItem.version,
      updates: finalItem,
    });

    res.json(finalItem);
  } catch (err) {
    next(err);
  }
});

welfareRouter.delete('/consumables/:id', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role)) {
      throw AppError.forbidden('فقط ادمین می‌تواند کالای تعاونی را حذف کند.');
    }

    const idBuf = toIdBuffer(req.params.id);
    const p = getPool();

    await p.query(`DELETE FROM consumables WHERE id = ? OR id = ?`, [idBuf, req.params.id]);

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `حذف کالای تعاونی: ${req.params.id}`,
      severity: 'info',
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

welfareRouter.post('/orders/:id/review', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role) || currentUser.role === 'general_observer') {
      throw AppError.forbidden('فقط مدیران مجاز به بررسی و تایید قطعی سفارش‌ها هستند.');
    }

    const { decision, note } = req.body || {};
    if (decision !== 'approve' && decision !== 'reject') {
      throw AppError.badRequest('تصمیم بررسی باید approve یا reject باشد.');
    }

    const idBuf = toIdBuffer(req.params.id);
    const cleanNote = typeof note === 'string' && note.trim() ? note.trim().slice(0, 600) : null;

    let finalOrder: ConsumableOrder | null = null;

    await withTx(async (conn) => {
      const [rows]: any = await conn.query(
        `SELECT * FROM consumable_orders WHERE id = ? OR id = ? LIMIT 1 FOR UPDATE`,
        [idBuf, req.params.id]
      );
      if (!rows || rows.length === 0) throw AppError.notFound('سفارش کالا');
      const existing = rows[0];

      if (!Boolean(existing.requires_admin_approval) || existing.approval_status !== 'pending_admin_approval') {
        throw AppError.badRequest('این سفارش در وضعیت نیازمند بررسی و تایید مدیر نیست.');
      }

      const expVer = Number(req.body?.expectedVersion ?? existing.version ?? 1);
      if (Number(existing.version || 1) !== expVer) {
        throw AppError.conflict('این سفارش هم‌زمان توسط مدیر دیگری بررسی شده است.', 'CONCURRENT_MODIFICATION_CONFLICT');
      }

      if (decision === 'approve') {
        const paymentStatusLabel =
          existing.payment_method === 'receipt'
            ? 'فیش تایید و سفارش قطعی شد'
            : 'تایید و قطعی شد توسط مدیر';

        await conn.query(
          `UPDATE consumable_orders
           SET approval_status = 'approved',
               payment_status = ?,
               shipping_status = 'در حال آماده‌سازی',
               admin_review_note = ?,
               reviewed_by = ?,
               reviewed_at = CURRENT_TIMESTAMP(3),
               version = version + 1
           WHERE (id = ? OR id = ?) AND version = ?`,
          [paymentStatusLabel, cleanNote, currentUser.fullName, idBuf, req.params.id, expVer]
        );
      } else {
        await conn.query(
          `UPDATE consumable_orders
           SET approval_status = 'rejected',
               status = 'لغو شده',
               payment_status = 'رد شده توسط مدیر',
               shipping_status = 'لغو و رد شده',
               admin_review_note = ?,
               reviewed_by = ?,
               reviewed_at = CURRENT_TIMESTAMP(3),
               version = version + 1
           WHERE (id = ? OR id = ?) AND version = ?`,
          [cleanNote || 'سفارش تایید نشد', currentUser.fullName, idBuf, req.params.id, expVer]
        );

        // Restore stock for each item in rejected order
        const orderItems = safeParseJson<any[]>(existing.items, []);
        for (const it of orderItems) {
          const itemId = it?.itemId || it?.id;
          const qty = Math.max(1, Math.floor(Number(it?.quantity || 1)));
          if (itemId) {
            const itemBuf = toIdBuffer(String(itemId));
            await conn.query(
              `UPDATE consumables SET stock = stock + ?, version = version + 1 WHERE id = ? OR id = ?`,
              [qty, itemBuf, String(itemId)]
            );
          }
        }
      }

      const [updatedRows]: any = await conn.query(
        `SELECT * FROM consumable_orders WHERE id = ? OR id = ? LIMIT 1`,
        [idBuf, req.params.id]
      );
      finalOrder = mapConsumableOrderRow(updatedRows[0]);
    });

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `${decision === 'approve' ? 'تایید قطعی' : 'رد'} سفارش تعاونی ${req.params.id}`,
      severity: 'info',
    });

    if (finalOrder) {
      outbox.enqueue('welfare.order_updated', {
        id: (finalOrder as ConsumableOrder).id,
        resourceId: (finalOrder as ConsumableOrder).id,
        updates: finalOrder,
      });
    }

    res.json(finalOrder);
  } catch (err) {
    next(err);
  }
});

welfareRouter.patch('/orders/:id/status', async (req: Request, res: Response, next) => {
  try {
    ensureDatabaseConnection();
    await ensureDomainTablesAndIndexes();
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role) || currentUser.role === 'general_observer') {
      throw AppError.forbidden('فقط ادمین می‌تواند وضعیت سفارش را تغییر دهد.');
    }

    const idBuf = toIdBuffer(req.params.id);
    const { status, notes } = req.body;
    const p = getPool();

    const existingRows = await selectWithTimeout<any>(
      `SELECT * FROM consumable_orders WHERE id = ? OR id = ? LIMIT 1`,
      [idBuf, req.params.id],
      3000
    );
    if (!existingRows || existingRows.length === 0) throw AppError.notFound('سفارش کالا');
    const existingRow = existingRows[0];
    const existingVer = Number(existingRow.version || 1);

    const existingApproval = existingRow.approval_status || 'not_required';
    if (
      (existingApproval === 'pending_admin_approval' || existingApproval === 'rejected') &&
      (status === 'prepared' || status === 'dispatched' || status === 'delivered')
    ) {
      throw AppError.badRequest(
        'ابتدا باید تایید قطعی سفارش انجام شود؛ سفارش‌های در انتظار تایید یا رد شده قابل پردازش و ارسال نیستند.'
      );
    }

    const dbStatus =
      status === 'registered'
        ? 'ثبت شده'
        : status === 'delivered'
          ? 'تحویل داده شد'
          : status === 'dispatched'
            ? 'ارسال شده'
            : status === 'cancelled'
              ? 'لغو شده'
              : 'در حال پردازش';

    const shippingMap: Record<string, string> = {
      registered: 'در حال آماده‌سازی',
      prepared: 'در حال آماده‌سازی',
      dispatched: 'ارسال شده',
      delivered: 'تحویل داده شد',
      cancelled: 'لغو شده',
    };

    const hasExplicitVersion =
      req.body?.expectedVersion !== undefined ||
      req.body?.version !== undefined ||
      Boolean(req.headers['if-match']);
    const expVer = hasExplicitVersion ? extractExpectedVersion(req, true) : existingVer;

    const nextPaymentStatus = notes || existingRow.payment_status || 'به‌روزرسانی شده';
    const nextShippingStatus = shippingMap[status] || existingRow.shipping_status || 'در حال آماده‌سازی';

    const [updRes]: any = await p.query(
      `UPDATE consumable_orders
       SET status = ?, payment_status = ?, shipping_status = ?, version = version + 1
       WHERE (id = ? OR id = ?) AND version = ?`,
      [dbStatus, nextPaymentStatus, nextShippingStatus, idBuf, req.params.id, expVer]
    );

    if (updRes && updRes.affectedRows === 0) {
      throw AppError.conflict('اطلاعات این بخش توسط مدیر یا کاربر دیگری تغییر یافته است. لطفاً صفحه را بازخوانی کرده و مجدداً تلاش نمایید.', 'CONCURRENT_MODIFICATION_CONFLICT');
    }

    auditChain.appendEntry({
      eventType: 'CARTABLE_STATUS_CHANGE',
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      ip: req.ip || '127.0.0.1',
      details: `تغییر وضعیت سفارش تعاونی ${req.params.id} به ${status}`,
      severity: 'info',
    });

    const rows = await selectWithTimeout<any>(`SELECT * FROM consumable_orders WHERE id = ? OR id = ? LIMIT 1`, [idBuf, req.params.id]);
    const finalOrder = mapConsumableOrderRow(rows[0]);
    outbox.enqueue('welfare.order_updated', { id: finalOrder.id, resourceId: finalOrder.id, updates: finalOrder });
    res.json(finalOrder);
  } catch (err) {
    next(err);
  }
});

// GET & PUT welfare sections configuration
welfareRouter.get('/sections-config', async (_req: Request, res: Response, next) => {
  try {
    const rec = await adminSettingsRepo.getRecord<any>('welfare_sections_config');
    res.json(rec?.value || []);
  } catch (err) {
    next(err);
  }
});

welfareRouter.put('/sections-config', async (req: Request, res: Response, next) => {
  try {
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role)) {
      throw AppError.forbidden('تنها مدیر می‌تواند دسته‌بندی‌ها و بخش‌های رفاهیات را ویرایش کند.');
    }
    const configs = req.body;
    if (!Array.isArray(configs)) {
      throw AppError.badRequest('پیکربندی بخش‌ها باید به صورت آرایه باشد.');
    }
    await adminSettingsRepo.saveSetting('welfare_sections_config', configs, 'تنظیمات بخش‌های امور رفاهی');
    res.json({ success: true, data: configs });
  } catch (err) {
    next(err);
  }
});

// GET & PUT loan fund terms & rules
welfareRouter.get('/loan-rules', async (_req: Request, res: Response, next) => {
  try {
    const rec = await adminSettingsRepo.getRecord<any>('loan_terms_rules');
    res.json(rec?.value || {});
  } catch (err) {
    next(err);
  }
});

welfareRouter.put('/loan-rules', async (req: Request, res: Response, next) => {
  try {
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role)) {
      throw AppError.forbidden('تنها مدیر سامانه مجاز به ویرایش اساسنامه و شرایط تسهیلات است.');
    }
    const rules = req.body;
    if (!rules) {
      throw AppError.badRequest('اطلاعات ضوابط و اساسنامه نامعتبر است.');
    }
    await adminSettingsRepo.saveSetting('loan_terms_rules', rules, 'قوانین و شرایط وام');
    res.json({ success: true, data: rules });
  } catch (err) {
    next(err);
  }
});

// GET & PUT cooperative section info
welfareRouter.get('/cooperative-info', async (_req: Request, res: Response, next) => {
  try {
    const rec = await adminSettingsRepo.getRecord<any>('cooperative_info');
    res.json(rec?.value || {});
  } catch (err) {
    next(err);
  }
});

welfareRouter.put('/cooperative-info', async (req: Request, res: Response, next) => {
  try {
    const currentUser = getCurrentUser(req);
    if (!isOrganizationalUserRole(currentUser.role)) {
      throw AppError.forbidden('تنها مدیر سامانه مجاز به تغییر اطلاعات ویترین تعاونی است.');
    }
    const info = req.body;
    if (!info) {
      throw AppError.badRequest('اطلاعات تعاونی ناقص است.');
    }
    await adminSettingsRepo.saveSetting('cooperative_info', info, 'اطلاعات ویترین تعاونی');
    res.json({ success: true, data: info });
  } catch (err) {
    next(err);
  }
});

import { registerWelfareInventoryAndPostalRoutes } from './welfareInventoryAndPostalRoutes';
registerWelfareInventoryAndPostalRoutes(welfareRouter);
registerWelfareExtendedRoutes(welfareRouter);
