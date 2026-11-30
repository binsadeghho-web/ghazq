import {
  CartableRequest,
  ConsumableOrder,
  CounselingRequest,
  CourseEnrollment,
  CourseInstallmentRecord,
  ProductOrder,
  PsychologicalTestAssignment,
  PsychologicalTestResult,
  ResearchMentorship,
  SynergyPost,
  User,
  WelfareFundMembership,
  WelfareFundPayment,
  WelfareInstallmentRequest,
  WelfareRecreationRegistration,
  WelfareRequest,
} from '../types';

export type NotifiableSectionId =
  | 'cartable'
  | 'counseling'
  | 'specialized_counseling'
  | 'courses'
  | 'synergy'
  | 'research'
  | 'products'
  | 'welfare';

export interface SectionNotificationItem {
  id: string;
  signature: string;
  sectionId: NotifiableSectionId;
  sectionTitle: string;
  title: string;
  message: string;
  timestamp: string;
  priority: 'high' | 'normal';
}

export interface ComputeNotificationsInput {
  currentUser: User | null;
  cartableRequests: CartableRequest[];
  counselingRequests: CounselingRequest[];
  testAssignments: PsychologicalTestAssignment[];
  testResults: PsychologicalTestResult[];
  courseEnrollments: CourseEnrollment[];
  dueNowInstallments: CourseInstallmentRecord[];
  mySynergyPosts: SynergyPost[];
  researchMentorships: ResearchMentorship[];
  productOrders: ProductOrder[];
  welfareRequests: WelfareRequest[];
  installmentRequests: WelfareInstallmentRequest[];
  recreationRegistrations: WelfareRecreationRegistration[];
  myFundMembership: WelfareFundMembership | null;
  myFundPayments: WelfareFundPayment[];
  consumableOrders?: ConsumableOrder[];
}

export const SECTION_LABELS: Record<NotifiableSectionId, string> = {
  cartable: 'کارتابل و پاسخگویی',
  counseling: 'مشاوره و خدمات روانشناسی',
  specialized_counseling: 'مشاوره تخصصی شغلی و علمی',
  courses: 'دوره‌های تخصصی و آموزشی',
  synergy: 'هم‌افزایی علمی و همدلی',
  research: 'راهبری پژوهش و مقاله',
  products: 'کتاب و محصولات چندرسانه‌ای',
  welfare: 'امور رفاهی و تعاون',
};

const COUNSELING_STATUS_FA: Record<string, string> = {
  pending: 'در انتظار بررسی',
  scheduled: 'نوبت‌دهی و تایید شده',
  attended: 'برگزار شده',
  completed: 'تکمیل شده',
  cancelled: 'لغو شده',
  absent: 'عدم حضور',
};

const CARTABLE_STATUS_FA: Record<string, string> = {
  pending: 'ثبت شده',
  in_progress: 'در دست بررسی',
  need_info: 'نیازمند تکمیل اطلاعات',
  rejected: 'رد شده',
  completed: 'پاسخ داده شده و مختومه',
  archived: 'بایگانی شده',
};

const RESEARCH_STATUS_FA: Record<string, string> = {
  pending: 'در انتظار بررسی',
  in_review: 'در حال بررسی',
  under_review: 'در حال بررسی',
  approved: 'تایید شده',
  active: 'فعال',
  completed: 'تکمیل شده',
  rejected: 'رد شده',
  suspended: 'متوقف شده',
};

function safeTrim(val?: string | null): string {
  return typeof val === 'string' ? val.trim() : '';
}

export function computeUserSectionNotifications(
  input: ComputeNotificationsInput
): SectionNotificationItem[] {
  const { currentUser } = input;
  if (!currentUser) return [];

  const items: SectionNotificationItem[] = [];
  const uid = currentUser.id;

  // 1. Cartable replies & status changes
  for (const req of input.cartableRequests || []) {
    if (req.applicantId !== uid) continue;
    const staffMessages = (req.messages || []).filter(
      (m) => m.senderId !== uid && m.senderRole !== currentUser.role
    );
    const hasStaffUpdate =
      Boolean(req.hasUnreadApplicant) ||
      staffMessages.length > 0 ||
      req.status === 'need_info' ||
      req.status === 'completed' ||
      req.status === 'rejected' ||
      req.status === 'in_progress';

    if (!hasStaffUpdate) continue;

    const latestStaffMsg = staffMessages[staffMessages.length - 1];
    const statusLabel = CARTABLE_STATUS_FA[req.status] || req.status;
    const message = latestStaffMsg?.text
      ? `پاسخ جدید برای «${req.title}»: ${latestStaffMsg.text.slice(0, 80)}${latestStaffMsg.text.length > 80 ? '...' : ''}`
      : `وضعیت درخواست «${req.title}» به «${statusLabel}» تغییر یافت.`;

    items.push({
      id: `notif_cartable_${req.id}`,
      signature: `cartable:${req.id}:${req.status}:${req.messages?.length || 0}:${req.hasUnreadApplicant ? 1 : 0}:${req.updatedAt || ''}`,
      sectionId: 'cartable',
      sectionTitle: SECTION_LABELS.cartable,
      title: req.hasUnreadApplicant || staffMessages.length > 0 ? 'پاسخ جدید در کارتابل' : 'به‌روزرسانی وضعیت کارتابل',
      message,
      timestamp: latestStaffMsg?.timestamp || req.updatedAt || req.createdAt,
      priority: req.hasUnreadApplicant || req.status === 'need_info' ? 'high' : 'normal',
    });
  }

  // 2 & 3. General Psychological Counseling & Specialized Career Counseling
  for (const req of input.counselingRequests || []) {
    if (req.applicantId !== uid) continue;
    const isSpecialized = req.counselingType === 'specialized_career';
    const hasUpdate =
      req.status === 'scheduled' ||
      req.status === 'attended' ||
      req.status === 'completed' ||
      req.status === 'cancelled' ||
      Boolean(safeTrim(req.counselorNotes));

    if (!hasUpdate) continue;

    const statusFa = COUNSELING_STATUS_FA[req.status] || req.status;
    const sectionId: NotifiableSectionId = isSpecialized ? 'specialized_counseling' : 'counseling';
    const scheduleDetail =
      req.status === 'scheduled' && req.scheduledDate
        ? ` — زمان: ${req.scheduledDate}${req.scheduledTime ? ` ساعت ${req.scheduledTime}` : ''}`
        : '';
    const noteSnippet = safeTrim(req.counselorNotes)
      ? ` (${safeTrim(req.counselorNotes).slice(0, 65)}${safeTrim(req.counselorNotes).length > 65 ? '...' : ''})`
      : '';

    items.push({
      id: `notif_${sectionId}_${req.id}`,
      signature: `${sectionId}:${req.id}:${req.status}:${req.scheduledDate || ''}:${req.scheduledTime || ''}:${req.counselorNotes || ''}:${req.updatedAt || ''}`,
      sectionId,
      sectionTitle: SECTION_LABELS[sectionId],
      title:
        req.status === 'scheduled'
          ? isSpecialized
            ? 'نوبت مشاوره تخصصی شغلی تایید شد'
            : 'نوبت مشاوره روانشناسی تایید شد'
          : isSpecialized
          ? 'به‌روزرسانی پرونده مشاوره شغلی'
          : 'به‌روزرسانی پرونده مشاوره روانشناسی',
      message: `درخواست «${req.selectedFieldTitle || req.categoryTitle}» ${statusFa}${scheduleDetail}${noteSnippet}`,
      timestamp: req.reviewedAt || req.updatedAt || req.createdAt,
      priority: req.status === 'scheduled' ? 'high' : 'normal',
    });
  }

  // Assigned psychological tests & psychologist reviews
  for (const assign of input.testAssignments || []) {
    if (assign.userId !== uid || assign.isVisibleToUser === false) continue;
    if (assign.status !== 'unlocked' && assign.status !== 'reviewed') continue;

    items.push({
      id: `notif_test_assign_${assign.id}`,
      signature: `counseling_test_assign:${assign.id}:${assign.status}:${assign.adminNote || ''}`,
      sectionId: 'counseling',
      sectionTitle: SECTION_LABELS.counseling,
      title: assign.status === 'reviewed' ? 'نتیجه آزمون روانشناختی بررسی شد' : 'آزمون روانشناختی جدید فعال شد',
      message: `آزمون «${assign.testTitle || assign.externalTestTitle || 'روانشناختی'}» برای شما ${assign.status === 'reviewed' ? 'ارزیابی و ثبت' : 'فعال'} شده است.`,
      timestamp: assign.completedAt || assign.assignedAt,
      priority: 'high',
    });
  }

  for (const res of input.testResults || []) {
    if (res.userId !== uid) continue;
    if (!safeTrim(res.psychologistNotes) && !res.reviewedAt) continue;

    items.push({
      id: `notif_test_result_${res.id}`,
      signature: `counseling_test_result:${res.id}:${res.reviewedAt || ''}:${res.psychologistNotes || ''}`,
      sectionId: 'counseling',
      sectionTitle: SECTION_LABELS.counseling,
      title: 'تحلیل مشاور برای آزمون شما ثبت شد',
      message: `توضیحات تخصصی برای آزمون «${res.testTitle || 'روانشناختی'}» درج گردید.`,
      timestamp: res.reviewedAt || res.submittedAt,
      priority: 'normal',
    });
  }

  // 4. Courses: enrollment payment review, class attendance/status, and due installments
  for (const enr of input.courseEnrollments || []) {
    if (enr.userId !== uid) continue;
    const receiptReviewed = enr.paymentMethod === 'bank_receipt' && enr.paymentStatus !== 'pending_review';
    const paymentExplicitlyReviewed = Boolean(enr.reviewedAt) || Boolean(safeTrim(enr.adminNote));
    const classRemoved = enr.classStatus === 'removed';
    const paymentRejected = enr.paymentStatus === 'rejected';

    if (!receiptReviewed && !paymentExplicitlyReviewed && !classRemoved && !paymentRejected) continue;

    let title = 'به‌روزرسانی وضعیت دوره آموزشی';
    let message = `وضعیت ثبت‌نام شما در دوره «${enr.courseTitle}» به‌روزرسانی شد.`;
    if (classRemoved) {
      title = 'تغییر وضعیت حضور در کلاس دوره';
      message = `وضعیت حضور شما در دوره «${enr.courseTitle}» تغییر کرده است${enr.removalReason ? `: ${enr.removalReason}` : '.'}`;
    } else if (enr.paymentStatus === 'confirmed') {
      title = 'تایید ثبت‌نام و فیش دوره تخصصی';
      message = `پرداخت و حضور شما در دوره «${enr.courseTitle}» توسط مدیریت تایید شد.`;
    } else if (enr.paymentStatus === 'rejected') {
      title = 'نیاز به بررسی مجدد فیش دوره';
      message = `فیش واریزی دوره «${enr.courseTitle}» تایید نشد${enr.adminNote ? `: ${enr.adminNote}` : '.'}`;
    }

    items.push({
      id: `notif_course_${enr.id}`,
      signature: `courses:${enr.id}:${enr.paymentStatus}:${enr.classStatus || 'active'}:${enr.reviewedAt || ''}:${enr.adminNote || ''}`,
      sectionId: 'courses',
      sectionTitle: SECTION_LABELS.courses,
      title,
      message,
      timestamp: enr.reviewedAt || enr.removedAt || enr.enrolledAt,
      priority: 'high',
    });
  }

  for (const inst of input.dueNowInstallments || []) {
    if (inst.userId !== uid) continue;
    if (inst.status === 'paid' || inst.status === 'awaiting_verification') continue;
    items.push({
      id: `notif_course_inst_${inst.id}`,
      signature: `courses_inst:${inst.id}:${inst.status}:${inst.isDueNow ? 1 : 0}`,
      sectionId: 'courses',
      sectionTitle: SECTION_LABELS.courses,
      title: 'سررسید قسط دوره آموزشی',
      message: `قسط «${inst.title}» دوره «${inst.courseTitle || 'تخصصی'}» سررسید شده است (${inst.dueDateJalali}).`,
      timestamp: inst.dueDateIso || new Date().toISOString(),
      priority: 'high',
    });
  }

  // 5. Synergy replies from other members on user's posts
  for (const post of input.mySynergyPosts || []) {
    const othersReplies = (post.responses || []).filter(
      (r) => r.responderId !== uid && r.responderPseudonym !== post.authorPseudonym
    );
    if (othersReplies.length === 0) continue;
    const latest = othersReplies[othersReplies.length - 1];
    items.push({
      id: `notif_synergy_${post.id}`,
      signature: `synergy:${post.id}:${othersReplies.length}:${latest.id || latest.timestamp}`,
      sectionId: 'synergy',
      sectionTitle: SECTION_LABELS.synergy,
      title: 'پاسخ جدید در تالار هم‌افزایی',
      message: `«${latest.responderPseudonym}» برای درخواست «${post.title}» پیام ارسال کرد: ${latest.message.slice(0, 75)}${latest.message.length > 75 ? '...' : ''}`,
      timestamp: latest.timestamp || post.createdAt,
      priority: 'high',
    });
  }

  // 6. Research mentorship updates & official messages
  for (const r of input.researchMentorships || []) {
    if (r.applicantId !== uid) continue;
    const staffMsgs = (r.messages || []).filter((m) => m.senderId !== uid);
    const hasUpdate =
      r.status !== 'pending' ||
      Boolean(safeTrim(r.assignedSupervisor)) ||
      Boolean(safeTrim(r.adminNote)) ||
      staffMsgs.length > 0;
    if (!hasUpdate) continue;

    const latestMsg = staffMsgs[staffMsgs.length - 1];
    const statusFa = RESEARCH_STATUS_FA[r.status] || r.status;
    items.push({
      id: `notif_research_${r.id}`,
      signature: `research:${r.id}:${r.status}:${r.assignedSupervisor || ''}:${r.adminNote || ''}:${staffMsgs.length}:${r.updatedAt || ''}`,
      sectionId: 'research',
      sectionTitle: SECTION_LABELS.research,
      title: staffMsgs.length > 0 ? 'پیام جدید معاونت پژوهش' : 'به‌روزرسانی پرونده پژوهش',
      message: latestMsg?.message
        ? `پژوهش «${r.thesisTitle}»: ${latestMsg.message.slice(0, 75)}${latestMsg.message.length > 75 ? '...' : ''}`
        : `پرونده «${r.thesisTitle}» در وضعیت «${statusFa}» قرار گرفت${r.assignedSupervisor ? ` (استاد راهنما: ${r.assignedSupervisor})` : ''}.`,
      timestamp: latestMsg?.createdAt || r.reviewedAt || r.updatedAt || r.createdAt,
      priority: r.status === 'approved' || staffMsgs.length > 0 ? 'high' : 'normal',
    });
  }

  // 7. Products store orders (bank receipt reviews & postal tracking)
  for (const order of input.productOrders || []) {
    if (order.userId !== uid) continue;
    const receiptReviewed = order.paymentMethod === 'bank_receipt' && order.paymentStatus !== 'pending_review';
    const hasTracking = Boolean(safeTrim(order.postalTrackingCode));
    const hasAdminNote = Boolean(safeTrim(order.adminNote));
    if (!receiptReviewed && !hasTracking && !hasAdminNote) continue;

    let title = 'به‌روزرسانی سفارش محصول';
    let message = `سفارش «${order.productTitle}» به‌روزرسانی شد.`;
    if (order.paymentStatus === 'confirmed' && order.purchaseFormat === 'digital') {
      title = 'تایید سفارش و فعال‌سازی لینک دانلود';
      message = `فایل دانلودی «${order.productTitle}» برای شما فعال شد.`;
    } else if (hasTracking) {
      title = 'کد رهگیری مرسوله پستی ثبت شد';
      message = `مرسوله «${order.productTitle}» ارسال شد (کد رهگیری: ${order.postalTrackingCode}).`;
    } else if (order.paymentStatus === 'confirmed') {
      title = 'تایید فیش واریزی سفارش';
      message = `پرداخت سفارش «${order.productTitle}» تایید گردید.`;
    } else if (order.paymentStatus === 'rejected') {
      title = 'عدم تایید فیش سفارش';
      message = `فیش سفارش «${order.productTitle}» تایید نشد${order.adminNote ? `: ${order.adminNote}` : '.'}`;
    }

    items.push({
      id: `notif_product_${order.id}`,
      signature: `products:${order.id}:${order.paymentStatus}:${order.postalTrackingCode || ''}:${order.adminNote || ''}:${order.reviewedAt || ''}`,
      sectionId: 'products',
      sectionTitle: SECTION_LABELS.products,
      title,
      message,
      timestamp: order.reviewedAt || order.orderedAt,
      priority: 'high',
    });
  }

  // 8. Welfare updates
  for (const wr of input.welfareRequests || []) {
    if (wr.applicantId !== uid) continue;
    if (wr.status === 'pending' && !safeTrim(wr.adminNote)) continue;
    items.push({
      id: `notif_welfare_req_${wr.id}`,
      signature: `welfare_req:${wr.id}:${wr.status}:${wr.adminNote || ''}:${wr.updatedAt || ''}`,
      sectionId: 'welfare',
      sectionTitle: SECTION_LABELS.welfare,
      title: 'به‌روزرسانی درخواست رفاهی',
      message: `درخواست «${wr.title}» به وضعیت «${wr.status === 'approved' ? 'تایید شده' : wr.status === 'disbursed' ? 'پرداخت شده' : wr.status === 'rejected' ? 'رد شده' : wr.status}» درآمد.`,
      timestamp: wr.updatedAt || wr.createdAt,
      priority: 'normal',
    });
  }

  for (const ir of input.installmentRequests || []) {
    if (ir.applicantId !== uid) continue;
    if (ir.status === 'pending' && !safeTrim(ir.adminNote)) continue;
    items.push({
      id: `notif_welfare_inst_${ir.id}`,
      signature: `welfare_inst:${ir.id}:${ir.status}:${ir.adminNote || ''}`,
      sectionId: 'welfare',
      sectionTitle: SECTION_LABELS.welfare,
      title: 'بررسی درخواست خرید اقساطی',
      message: `درخواست خرید اقساطی از «${ir.partnerName}» ${ir.status === 'approved' ? 'تایید' : ir.status === 'completed' ? 'تکمیل' : 'رد'} شد.`,
      timestamp: ir.reviewedAt || ir.createdAt,
      priority: 'normal',
    });
  }

  for (const rr of input.recreationRegistrations || []) {
    if (rr.userId !== uid) continue;
    const receiptReviewed = rr.paymentMethod === 'bank_receipt' && rr.status !== 'pending_review';
    if (!receiptReviewed && rr.status !== 'rejected' && !safeTrim(rr.adminNote)) continue;
    items.push({
      id: `notif_welfare_rec_${rr.id}`,
      signature: `welfare_rec:${rr.id}:${rr.status}:${rr.adminNote || ''}`,
      sectionId: 'welfare',
      sectionTitle: SECTION_LABELS.welfare,
      title: 'وضعیت ثبت‌نام برنامه تفریحی',
      message: `ثبت‌نام «${rr.programTitle}» ${rr.status === 'confirmed' ? 'تایید' : rr.status === 'rejected' ? 'رد' : 'به‌روزرسانی'} شد.`,
      timestamp: rr.reviewedAt || rr.updatedAt || rr.createdAt,
      priority: 'normal',
    });
  }

  if (
    input.myFundMembership &&
    (input.myFundMembership.status !== 'pending' || Boolean(safeTrim(input.myFundMembership.adminNote)))
  ) {
    const m = input.myFundMembership;
    items.push({
      id: `notif_welfare_fund_m_${m.id}`,
      signature: `welfare_fund_m:${m.id}:${m.status}:${m.adminNote || ''}`,
      sectionId: 'welfare',
      sectionTitle: SECTION_LABELS.welfare,
      title: 'عضویت صندوق قرض‌الحسنه',
      message: `درخواست عضویت شما در صندوق قرض‌الحسنه ${m.status === 'approved' ? 'تایید' : 'رد'} شد.`,
      timestamp: m.reviewedAt || m.updatedAt || m.createdAt,
      priority: 'normal',
    });
  }

  for (const fp of input.myFundPayments || []) {
    if (fp.status === 'pending' && !safeTrim(fp.adminNote)) continue;
    items.push({
      id: `notif_welfare_fund_p_${fp.id}`,
      signature: `welfare_fund_p:${fp.id}:${fp.status}:${fp.adminNote || ''}`,
      sectionId: 'welfare',
      sectionTitle: SECTION_LABELS.welfare,
      title: 'وضعیت فیش صندوق قرض‌الحسنه',
      message: `فیش واریزی دوره «${fp.periodLabel}» ${fp.status === 'verified' ? 'تایید' : 'رد'} شد.`,
      timestamp: fp.reviewedAt || fp.createdAt,
      priority: 'normal',
    });
  }

  for (const ord of input.consumableOrders || []) {
    if (ord.applicantId !== uid) continue;
    const isApproved = ord.approvalStatus === 'approved';
    const isRejected = ord.approvalStatus === 'rejected';
    const hasTracking = Boolean(safeTrim(ord.postalTrackingCode));
    const isShippedOrDelivered = ord.status === 'dispatched' || ord.status === 'delivered';
    if (!isApproved && !isRejected && !hasTracking && !isShippedOrDelivered) continue;

    let title = 'به‌روزرسانی وضعیت سفارش اقلام مصرفی';
    let message = `سفارش «${ord.trackingCode || ord.id.slice(0, 8)}» به‌روزرسانی شد.`;
    if (isRejected) {
      title = 'سفارش اقلام مصرفی تایید نشد';
      message = `سفارش «${ord.trackingCode || ord.id.slice(0, 8)}» رد شد${ord.adminReviewNote ? `: ${ord.adminReviewNote}` : '.'}`;
    } else if (hasTracking) {
      title = 'مرسوله اقلام مصرفی ارسال شد';
      message = `سفارش «${ord.trackingCode || ord.id.slice(0, 8)}» به پست تحویل شد (کد رهگیری: ${ord.postalTrackingCode}).`;
    } else if (ord.status === 'delivered') {
      title = 'سفارش اقلام مصرفی تحویل داده شد';
      message = `سفارش «${ord.trackingCode || ord.id.slice(0, 8)}» با موفقیت تحویل گردید.`;
    } else if (ord.status === 'dispatched') {
      title = 'سفارش اقلام مصرفی در حال ارسال است';
      message = `سفارش «${ord.trackingCode || ord.id.slice(0, 8)}» ارسال گردید.`;
    } else if (isApproved) {
      title = 'سفارش اقلام مصرفی تایید و قطعی شد';
      message = `سفارش «${ord.trackingCode || ord.id.slice(0, 8)}» پس از بررسی توسط مدیر تایید قطعی شد و در صف آماده‌سازی قرار گرفت.`;
    }

    items.push({
      id: `notif_welfare_order_${ord.id}`,
      signature: `welfare_order:${ord.id}:${ord.approvalStatus || 'not_required'}:${ord.status}:${ord.postalTrackingCode || ''}:${ord.adminReviewNote || ''}:${ord.reviewedAt || ''}`,
      sectionId: 'welfare',
      sectionTitle: SECTION_LABELS.welfare,
      title,
      message,
      timestamp: ord.reviewedAt || ord.createdAt,
      priority: isApproved || isRejected || hasTracking ? 'high' : 'normal',
    });
  }

  // Sort most recent / high-priority first
  return items.sort((a, b) => {
    const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeB !== timeA) {
      return timeB - timeA;
    }
    if (a.priority !== b.priority) return a.priority === 'high' ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
}

export function mapThemeNavIdToNotifiableSections(navId: string): NotifiableSectionId[] {
  const normalized = navId.trim();
  switch (normalized) {
    case 'cartable':
    case 'Cartable':
    case 'People':
      return ['cartable'];
    case 'counseling':
    case 'CounselingGeneral':
      return ['counseling'];
    case 'specialized_counseling':
    case 'SpecializedCounseling':
      return ['specialized_counseling'];
    case 'Counseling':
      return ['counseling', 'specialized_counseling'];
    case 'courses':
    case 'Courses':
      return ['courses'];
    case 'synergy':
    case 'Synergy':
      return ['synergy'];
    case 'research':
    case 'Research':
      return ['research'];
    case 'products':
    case 'Products':
      return ['products'];
    case 'welfare':
    case 'Welfare':
      return ['welfare'];
    default:
      return [];
  }
}
