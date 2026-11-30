import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getPool, isDatabaseConnected } from './mysqlDatabase';
import { generateUUIDv7, toIdBuffer } from './uuidv7';
import { logger } from './logger';
import { storageConfig } from './storage';

let richSeedExecuted = false;

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export async function ensureRichComprehensiveTestContent(): Promise<void> {
  if (richSeedExecuted || !isDatabaseConnected()) return;
  const p = getPool();

  try {
    // 0. Lookup key user binary IDs (SADEGH admin, 1313, 1111, 1234567890)
    const [userRows]: any = await p.query(
      `SELECT id, national_id, full_name FROM users WHERE deleted_at IS NULL`
    );
    const findUser = (nid: string) =>
      (userRows || []).find((u: any) => String(u.national_id).toUpperCase() === nid.toUpperCase());

    const adminUser = findUser('SADEGH') || userRows?.[0];
    const user1313 = findUser('1313') || adminUser;
    const user1111 = findUser('1111') || adminUser;
    const userHosseini = findUser('1234567890') || user1111;

    const adminIdBuf = adminUser ? toIdBuffer(adminUser.id) : toIdBuffer(generateUUIDv7());
    const user1313Buf = user1313 ? toIdBuffer(user1313.id) : adminIdBuf;
    const user1111Buf = user1111 ? toIdBuffer(user1111.id) : adminIdBuf;
    const userHosseiniBuf = userHosseini ? toIdBuffer(userHosseini.id) : adminIdBuf;

    // Clean any stale showcaseImages overrides in system_settings that point to legacy female images
    try {
      const [cfgRows]: any = await p.query(
        `SELECT setting_value FROM system_settings WHERE setting_key = 'crextio_dashboard_config' LIMIT 1`
      );
      if (cfgRows && cfgRows.length > 0 && cfgRows[0].setting_value) {
        const cfg =
          typeof cfgRows[0].setting_value === 'string'
            ? JSON.parse(cfgRows[0].setting_value)
            : cfgRows[0].setting_value;
        if (cfg && cfg.showcaseImages) {
          let dirty = false;
          for (const [k, v] of Object.entries(cfg.showcaseImages)) {
            const valStr = String(v || '');
            if (
              valStr.includes('consultant_portrait_female') ||
              valStr.includes('showcase_counseling_dialogue') ||
              valStr.includes('showcase_courses_lecture') ||
              valStr.includes('honors_judicial_appointment') ||
              valStr.includes('research_mentorship_hall')
            ) {
              delete cfg.showcaseImages[k];
              dirty = true;
            }
          }
          if (dirty) {
            await p.query(
              `UPDATE system_settings SET setting_value = ?, version = version + 1 WHERE setting_key = 'crextio_dashboard_config'`,
              [JSON.stringify(cfg)]
            );
          }
        }
      }
    } catch {}

    // =========================================================================
    // 1. COURSES (6 diverse courses with all payment methods & scopes)
    // =========================================================================
    const [courseCntRows]: any = await p.query(
      `SELECT COUNT(*) AS cnt FROM courses WHERE is_deleted = 0 AND deleted_at IS NULL`
    );
    if (Number(courseCntRows?.[0]?.cnt || 0) < 5) {
      const seedCourses = [
        {
          title: 'دوره جامع فقه القضاء، اصول استنباط قضایی و آیین دادرسی پیشرفته',
          instructor: 'آیت‌الله دکتر سیدمحمدحسین طباطبایی',
          instructorTitle: 'استاد خارج فقه و مستشار عالی دیوان عالی کشور',
          category: 'فقه القضاء',
          level: 'سطح عالی و تخصصی قضات',
          hours: 48,
          sessionsCount: 16,
          capacity: 60,
          enrolledCount: 42,
          schedule: 'شنبه‌ها و دوشنبه‌ها ساعت ۱۶:۰۰ الی ۱۹:۰۰',
          startDate: '۱۴۰۵/۰۲/۱۵',
          endDate: '۱۴۰۵/۰۴/۳۰',
          holdingTime: '۱۶:۰۰ الی ۱۹:۰۰',
          holdingFormat: 'hybrid',
          venueAddress: 'قم، بلوار امین، تالار عالی جلسات مجتمع فقه و حقوق + پخش زنده',
          meetingLink: 'https://meet.judiciary-academic.ir/fiqh-al-qaza',
          price: 4800000,
          allowedPaymentMethod: 'both',
          hasInstallments: 1,
          installmentDetails: 'پرداخت در ۴ قسط مساوی ماهانه ۱,۲۰۰,۰۰۰ تومان بدون کارمزد',
          installmentPlan: JSON.stringify({
            installmentsCount: 4,
            downPaymentPercent: 25,
            intervalDays: 30,
            note: 'قسط اول هنگام ثبت‌نام و ۳ قسط بعدی به صورت ماهانه',
          }),
          hasCertificate: 1,
          certificateDetails: 'گواهینامه رسمی و معتبر قابل ارائه جهت امتیاز علمی ترفیع پایه قضایی',
          description:
            'بررسی تطبیقی مبانی فقهی قضاوت، حجیت ادله نوین، تعارض ادله در دعاوی حقوقی و کیفری و کاربست قواعد فقهیه در انشای آراء مستدل دادگاه‌های عمومی و تجدیدنظر.',
          topics: JSON.stringify([
            'مبانی فقهی علم قاضی و حدود اعتبار قرائن دیجیتال',
            'قاعده درء و شبهات موضوعیه و حکمیه در پرونده‌های کیفری',
            'تعارض بیّنه و امارات قضایی در دعاوی اموال غیرمنقول',
            'کارگاه عملی انشای رأی مستند به منابع فقه امامیه و مواد قانونی',
          ]),
          courseScope: 'specialized',
          status: 'enrolling',
        },
        {
          title: 'کارگاه تخصصی داوری تجاری، قراردادهای نوین بانکی و رمزارزها',
          instructor: 'دکتر محمودرضا علوی‌نژاد',
          instructorTitle: 'قاضی عالی‌رتبه دادگاه‌های تجاری و عضو هیئت علمی',
          category: 'حقوق تجارت و قراردادها',
          level: 'تخصصی کاربردی',
          hours: 24,
          sessionsCount: 8,
          capacity: 50,
          enrolledCount: 38,
          schedule: 'چهارشنبه‌ها ساعت ۱۷:۰۰ الی ۲۰:۰۰',
          startDate: '۱۴۰۵/۰۲/۲۰',
          endDate: '۱۴۰۵/۰۴/۱۵',
          holdingTime: '۱۷:۰۰ الی ۲۰:۰۰',
          holdingFormat: 'online',
          venueAddress: 'برگزاری برخط در سامانه آموزش مجازی مجتمع',
          meetingLink: 'https://meet.judiciary-academic.ir/commercial-arbitration',
          price: 2400000,
          allowedPaymentMethod: 'online_gateway',
          hasInstallments: 0,
          installmentDetails: 'پرداخت نقدی آنلاین از طریق درگاه بانکی شاپرک',
          installmentPlan: JSON.stringify({ installmentsCount: 1, downPaymentPercent: 100 }),
          hasCertificate: 1,
          certificateDetails: 'گواهینامه تخصصی داوری تجاری با مهر برجسته دبیرخانه علمی',
          description:
            'کالبدشکافی دعاوی عقود بانکی، محاسبه خسارت تأخیر تأدیه، اعتبارسنجی قراردادهای هوشمند و نحوه رسیدگی به اختلافات ناشی از معاملات رمزارز و صرافی‌های دیجیتال.',
          topics: JSON.stringify([
            'شرط داوری در قراردادهای بانکی و تجاری و موارد ابطال رأی داور',
            'ماهیت فقهی و حقوقی رمزارزها و توکن‌های مالی در رویه قضایی',
            'محاسبه خسارت تأخیر تأدیه و ربوی نبودن جرائم بانکی بر اساس آراء وحدت رویه',
          ]),
          courseScope: 'specialized',
          status: 'enrolling',
        },
        {
          title: 'مدرسه فصلی ادله اثبات دعوا در جرائم اقتصادی، مالیاتی و سایبری',
          instructor: 'استاد دکتر جواد کاظمی‌پور',
          instructorTitle: 'سرپرست مجتمع قضایی جرائم اقتصادی و مدرس دانشگاه',
          category: 'حقوق کیفری و جرم‌شناسی',
          level: 'پیشرفته ویژه قضات تحقیق و دادرسان',
          hours: 36,
          sessionsCount: 12,
          capacity: 45,
          enrolledCount: 31,
          schedule: 'پنج‌شنبه‌ها ساعت ۰۹:۰۰ الی ۱۲:۰۰',
          startDate: '۱۴۰۵/۰۳/۰۱',
          endDate: '۱۴۰۵/۰۵/۲۰',
          holdingTime: '۰۹:۰۰ الی ۱۲:۰۰',
          holdingFormat: 'in_person',
          venueAddress: 'تهران، خیابان انقلاب، تالار اجتماعات مرکز آموزش قضات',
          meetingLink: '',
          price: 3600000,
          allowedPaymentMethod: 'bank_receipt',
          hasInstallments: 1,
          installmentDetails: 'پرداخت با بارگذاری فیش بانکی (امکان تقسیط در ۳ قسط ۱,۲۰۰,۰۰۰ تومانی)',
          installmentPlan: JSON.stringify({
            installmentsCount: 3,
            downPaymentPercent: 34,
            intervalDays: 30,
            note: 'ثبت فیش واریزی هر قسط در پنل کاربری و تایید واحد مالی',
          }),
          hasCertificate: 1,
          certificateDetails: 'گواهینامه پایان دوره ۳۶ ساعته ادله الکترونیک و جرائم اقتصادی',
          description:
            'آموزش گام‌به‌گام ردیابی تراکنش‌های پولشویی، زنجیره حفاظت از ادله دیجیتال (Chain of Custody)، استعلامات مالیاتی و تحلیل گزارش‌های کارشناسی رسمی حسابرسی.',
          topics: JSON.stringify([
            'ارزیابی گزارش‌های کارشناسی مالی و حسابرسی در پرونده‌های کلان',
            'اصول استناد به ادله الکترونیک و لاگ‌های سرور طبق قانون جرائم رایانه‌ای',
            'مصادیق اخلال در نظام اقتصادی و تحصیل مال از طریق نامشروع',
          ]),
          courseScope: 'specialized',
          status: 'enrolling',
        },
        {
          title: 'نشست تخصصی آسیب‌شناسی رویه قضایی در دعاوی اموال غیرمنقول و ثبتی',
          instructor: 'استاد حاج شیخ مرتضی انصاری‌فر',
          instructorTitle: 'رئیس شعبه دیوان عالی کشور و مؤلف کتب حقوق ثبت',
          category: 'حقوق ثبت و املاک',
          level: 'عمومی ویژه کلیه دانش‌آموختگان',
          hours: 12,
          sessionsCount: 4,
          capacity: 150,
          enrolledCount: 118,
          schedule: 'سه‌شنبه‌ها ساعت ۱۸:۰۰ الی ۲۱:۰۰',
          startDate: '۱۴۰۵/۰۲/۱۸',
          endDate: '۱۴۰۵/۰۳/۱۵',
          holdingTime: '۱۸:۰۰ الی ۲۱:۰۰',
          holdingFormat: 'online',
          venueAddress: 'تالار مجازی همایش‌های علمی مجتمع',
          meetingLink: 'https://meet.judiciary-academic.ir/real-estate-law',
          price: 0,
          allowedPaymentMethod: 'both',
          hasInstallments: 0,
          installmentDetails: 'رایگان ویژه اعضای رسمی و دانش‌آموختگان مرکز',
          installmentPlan: JSON.stringify({ installmentsCount: 1, downPaymentPercent: 100 }),
          hasCertificate: 1,
          certificateDetails: 'گواهی شرکت در نشست تخصصی حقوق ثبت و قانون الزام به ثبت رسمی',
          description:
            'تحلیل جامع قانون الزام به ثبت رسمی معاملات اموال غیرمنقول، تعارض اسناد عادی و رسمی، دعاوی ابطال سند، خلع ید و تصرف عدوانی در پرتو آراء اخیر دیوان عالی کشور.',
          topics: JSON.stringify([
            'آثار اجرایی قانون جدید الزام به ثبت رسمی معاملات اموال غیرمنقول',
            'مرز تفکیک دعاوی الزام به تنظیم سند رسمی، اثبات مالکیت و تحویل مبیع',
            'نقد آراء وحدت رویه مرتبط با معاملات معارض و پیش‌فروش آپارتمان',
          ]),
          courseScope: 'specialized',
          status: 'ongoing',
        },
        {
          title: 'کارگاه مدیریت استرس قضایی، تاب‌آوری شغلی و تعادل کار و خانواده',
          instructor: 'دکتر سیداحمد علوی',
          instructorTitle: 'متخصص روانشناسی بالینی و مشاور ارشد قضات',
          category: 'روانشناسی و سلامت شغلی',
          level: 'ویژه قضات و خانواده محترم',
          hours: 16,
          sessionsCount: 8,
          capacity: 40,
          enrolledCount: 27,
          schedule: 'پنج‌شنبه‌ها ساعت ۱۶:۰۰ الی ۱۸:۰۰',
          startDate: '۱۴۰۵/۰۲/۲۵',
          endDate: '۱۴۰۵/۰۴/۲۰',
          holdingTime: '۱۶:۰۰ الی ۱۸:۰۰',
          holdingFormat: 'hybrid',
          venueAddress: 'مرکز مشاوره و سلامت روان مجتمع + ارتباط برخط',
          meetingLink: 'https://meet.judiciary-academic.ir/resilience-workshop',
          price: 850000,
          allowedPaymentMethod: 'both',
          hasInstallments: 1,
          installmentDetails: 'امکان پرداخت آنلاین یا فیش واریزی در ۲ قسط ۴۲۵,۰۰۰ تومانی',
          installmentPlan: JSON.stringify({ installmentsCount: 2, downPaymentPercent: 50, intervalDays: 30 }),
          hasCertificate: 1,
          certificateDetails: 'گواهی تکمیل کارگاه مهارت‌های تاب‌آوری و سلامت روان شغلی',
          description:
            'آموزش تکنیک‌های عملی پیشگیری از فرسودگی شغلی در محیط‌های پرتنش قضایی، مدیریت هیجان پس از رسیدگی به پرونده‌های سنگین و تقویت نشاط و آرامش در کانون خانواده.',
          topics: JSON.stringify([
            'شناخت نشانه‌های فرسودگی ثانویه در مشاغل قضایی و راهکارهای مهار آن',
            'مرزبندی روانی بین فضای دادگاه و محیط آرامش‌بخش خانواده',
            'تکنیک‌های تمرکز ذهن، تنظیم خواب و مدیریت خشم در جلسات دادرسی',
          ]),
          courseScope: 'counseling_workshop',
          status: 'enrolling',
        },
      ];

      for (const c of seedCourses) {
        await p.query(
          `INSERT INTO courses (
            id, title, instructor, instructor_title, category, level, hours, sessions_count,
            capacity, enrolled_count, schedule, start_date, end_date, holding_time,
            holding_format, venue_address, meeting_link, price, allowed_payment_method,
            has_installments, installment_details, installment_plan, has_certificate,
            certificate_details, description, topics, course_scope, status,
            visible_to_customer, waitlist_enabled, is_deleted, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            c.title,
            c.instructor,
            c.instructorTitle,
            c.category,
            c.level,
            c.hours,
            c.sessionsCount,
            c.capacity,
            c.enrolledCount,
            c.schedule,
            c.startDate,
            c.endDate,
            c.holdingTime,
            c.holdingFormat,
            c.venueAddress,
            c.meetingLink,
            c.price,
            c.allowedPaymentMethod,
            c.hasInstallments,
            c.installmentDetails,
            c.installmentPlan,
            c.hasCertificate,
            c.certificateDetails,
            c.description,
            c.topics,
            c.courseScope,
            c.status,
          ]
        );
      }
    }

    // Ensure Counseling Workshops pillar always has at least 3 diverse realistic workshops
    const [wsCntRows]: any = await p.query(
      `SELECT COUNT(*) AS cnt FROM courses WHERE course_scope = 'counseling_workshop' AND is_deleted = 0 AND deleted_at IS NULL`
    );
    if (Number(wsCntRows?.[0]?.cnt || 0) < 3) {
      const extraWorkshops = [
        {
          title: 'کارگاه مهارت‌های ارتباطی، تربیت فرزند و تحکیم بنیان خانواده طلاب و قضات',
          instructor: 'حجت‌الاسلام دکتر محمدصادق رضایی',
          instructorTitle: 'دکتری تخصصی مشاوره خانواده و مدرس مرکز',
          category: 'خانواده و مهارت‌های ارتباطی',
          level: 'عمومی و کاربردی (ویژه اعضا)',
          hours: 10,
          sessionsCount: 5,
          capacity: 35,
          enrolledCount: 19,
          schedule: 'سه‌شنبه‌ها ساعت ۱۷:۰۰ الی ۱۹:۰۰',
          startDate: '۱۴۰۵/۰۳/۰۸',
          endDate: '۱۴۰۵/۰۴/۰۶',
          holdingTime: '۱۷:۰۰ الی ۱۹:۰۰',
          holdingFormat: 'in_person',
          venueAddress: 'قم، بلوار امین، تالار اندیشه مرکز مشاوره و سلامت خانواده، طبقه دوم',
          meetingLink: '',
          meetingAccessGuide: 'حضور ۱۵ دقیقه پیش از شروع کارگاه به همراه کارت عضویت مجمع الزامی است.',
          price: 0,
          allowedPaymentMethod: 'both',
          hasInstallments: 0,
          installmentDetails: '',
          installmentPlan: null,
          hasCertificate: 1,
          certificateDetails: 'گواهینامه حضور در کارگاه مهارت‌های تحکیم خانواده',
          postEnrollmentMessage: 'ثبت‌نام شما در کارگاه حضوری تحکیم بنیان خانواده تایید شد. نشانی محل برگزاری و برنامه جلسات در همین پنجره قابل مشاهده است.',
          offlineDownloadGuide: 'فایل خلاصه جلسات و کاربرگ‌های تمرین خانگی پس از پایان هر جلسه در این بخش بارگذاری می‌شود.',
          description:
            'آموزش الگوهای گفت‌وگوی سازنده زوجین، مدیریت تعارضات روزمره ناشی از مشغله‌های سنگین قضایی و علمی، و اصول تربیت عاطفی فرزندان در فضای معنوی و آرام.',
          topics: JSON.stringify([
            'مهارت گوش‌دادن فعال و بازسازی همدلی در کانون خانواده',
            'مدیریت زمان و حضور کیفی والدین با مشاغل پرمشغله',
            'سبک‌های فرزندپروری مقتدرانه و مهربانانه در دوره نوجوانی',
          ]),
          sessions: JSON.stringify([
            { id: 'ws_s1', sessionNumber: 1, title: 'مبانی همدلی و ارتباط مؤثر زوجین', presenterMode: 'course_instructor', sessionDate: '۱۴۰۵/۰۳/۰۸', startTime: '۱۷:۰۰', durationMinutes: 120, holdingType: 'in_person' },
            { id: 'ws_s2', sessionNumber: 2, title: 'تنظیم هیجان و مهارت حل تعارض بدون تنش', presenterMode: 'course_instructor', sessionDate: '۱۴۰۵/۰۳/۱۵', startTime: '۱۷:۰۰', durationMinutes: 120, holdingType: 'in_person' },
            { id: 'ws_s3', sessionNumber: 3, title: 'اصول تربیت فرزند و تقویت اعتمادبه‌نفس', presenterMode: 'course_instructor', sessionDate: '۱۴۰۵/۰۳/۲۲', startTime: '۱۷:۰۰', durationMinutes: 120, holdingType: 'in_person' },
          ]),
          courseScope: 'counseling_workshop',
          status: 'enrolling',
        },
        {
          title: 'کارگاه تخصصی تکنیک‌های تنظیم تمرکز، بهداشت خواب و پیشگیری از فرسودگی ذهنی',
          instructor: 'دکتر محسن شریعتی‌پناه',
          instructorTitle: 'روان‌پزشک و پژوهشگر سلامت روان شغلی',
          category: 'بهداشت روان و تمرکز',
          level: 'تخصصی و عملی',
          hours: 8,
          sessionsCount: 4,
          capacity: 50,
          enrolledCount: 22,
          schedule: 'چهارشنبه‌ها ساعت ۱۹:۰۰ الی ۲۱:۰۰',
          startDate: '۱۴۰۵/۰۳/۱۲',
          endDate: '۱۴۰۵/۰۴/۰۲',
          holdingTime: '۱۹:۰۰ الی ۲۱:۰۰',
          holdingFormat: 'online',
          venueAddress: 'برگزاری تماماً برخط در سامانه نشست امن مرکز',
          meetingLink: 'https://meet.judiciary-academic.ir/focus-sleep-workshop',
          meetingAccessGuide: '۱۰ دقیقه قبل از شروع نشست برخط، روی دکمه ورود به جلسه کلیک کرده و نام خود را به فارسی وارد نمایید.',
          price: 490000,
          allowedPaymentMethod: 'both',
          hasInstallments: 0,
          installmentDetails: '',
          installmentPlan: null,
          hasCertificate: 1,
          certificateDetails: 'گواهینامه معتبر کارگاه بهداشت شناختی و پیشگیری از فرسودگی',
          postEnrollmentMessage: 'عضویت شما تایید گردید. لینک اتاق مجازی کارگاه و فایل‌های تمرینی در دسترس شماست.',
          offlineDownloadGuide: 'جزوات تمرینی و فایل راهنمای کارگاه پس از هر جلسه در بخش فایل‌های کارگاه منتشر می‌شود.',
          description:
            'کارگاه عملی ویژه قضات، پژوهشگران و اساتید برای بازیابی توان تمرکز عمیق در مطالعه پرونده‌های حجیم، اصلاح چرخه خواب و رهایی از خستگی مزمن ذهنی.',
          topics: JSON.stringify([
            'چرخه عصبی خستگی تصمیم‌گیری و روش‌های بازیابی انرژی ذهنی',
            'تنظیم الگوی خواب عمیق برای مشاغل فکری و شب‌خوانی‌های قضایی',
            'تمرین‌های کوتاه تنفس آگاهانه و بازیابی تمرکز بین جلسات',
          ]),
          sessions: JSON.stringify([
            { id: 'ws2_s1', sessionNumber: 1, title: 'شناخت فرسودگی تصمیم‌گیری و علائم هشدار', presenterMode: 'course_instructor', sessionDate: '۱۴۰۵/۰۳/۱۲', startTime: '۱۹:۰۰', durationMinutes: 120, holdingType: 'online', meetingLink: 'https://meet.judiciary-academic.ir/focus-sleep-workshop' },
            { id: 'ws2_s2', sessionNumber: 2, title: 'بهداشت خواب علمی و تغذیه عصبی', presenterMode: 'course_instructor', sessionDate: '۱۴۰۵/۰۳/۱۹', startTime: '۱۹:۰۰', durationMinutes: 120, holdingType: 'online', meetingLink: 'https://meet.judiciary-academic.ir/focus-sleep-workshop' },
          ]),
          courseScope: 'counseling_workshop',
          status: 'enrolling',
        },
      ];

      for (const w of extraWorkshops) {
        const [dup]: any = await p.query(
          `SELECT id FROM courses WHERE title = ? AND is_deleted = 0 LIMIT 1`,
          [w.title]
        );
        if (dup && dup.length > 0) continue;

        await p.query(
          `INSERT INTO courses (
            id, title, instructor, instructor_title, category, level, hours, sessions_count,
            capacity, enrolled_count, schedule, start_date, end_date, holding_time,
            holding_format, venue_address, meeting_link, meeting_access_guide, price,
            allowed_payment_method, has_installments, installment_details, installment_plan,
            has_certificate, certificate_details, post_enrollment_message, offline_download_guide,
            description, topics, sessions, course_scope, status,
            visible_to_customer, waitlist_enabled, is_deleted, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            w.title,
            w.instructor,
            w.instructorTitle,
            w.category,
            w.level,
            w.hours,
            w.sessionsCount,
            w.capacity,
            w.enrolledCount,
            w.schedule,
            w.startDate,
            w.endDate,
            w.holdingTime,
            w.holdingFormat,
            w.venueAddress,
            w.meetingLink,
            w.meetingAccessGuide,
            w.price,
            w.allowedPaymentMethod,
            w.hasInstallments,
            w.installmentDetails,
            w.installmentPlan,
            w.hasCertificate,
            w.certificateDetails,
            w.postEnrollmentMessage,
            w.offlineDownloadGuide,
            w.description,
            w.topics,
            w.sessions,
            w.courseScope,
            w.status,
          ]
        );
      }
    }

    // =========================================================================
    // 2. PRODUCTS (Books, Multimedia Software, Audio Lecture Series)
    // =========================================================================
    const [prodCntRows]: any = await p.query(
      `SELECT COUNT(*) AS cnt FROM products WHERE is_deleted = 0 AND deleted_at IS NULL`
    );
    if (Number(prodCntRows?.[0]?.cnt || 0) < 5) {
      const seedProducts = [
        {
          title: 'موسوعه جامع فقه القضاء و آرای مستند فقهی (دوره ۵ جلدی طلاکوب)',
          subtitle: 'دائرةالمعارف استدلالی قواعد قضا، شهادت، قسامه و علم قاضی در فقه امامیه',
          authorOrPresenter: 'گروه فقه و حقوق مجتمع عالی под اشراف آیت‌الله طباطبایی',
          format: 'book',
          formatTitle: 'کتاب چاپی گالینگور + نسخه دیجیتال PDF',
          price: 1850000,
          digitalPrice: 950000,
          physicalPrice: 1850000,
          supportsDigital: 1,
          supportsPhysical: 1,
          pagesOrDuration: '۲,۴۵۰ صفحه (۵ جلد وزیری)',
          publishedYear: '۱۴۰۴',
          publisher: 'انتشارات رسمی مجمع دانش‌آموختگان فقه و حقوق',
          badgeText: 'چاپ سوم · اثر برگزیده',
          stock: 85,
          allowedPaymentMethod: 'both',
          description:
            'این مجموعه ۵ جلدی حاصل ۸ سال پژوهش گروهی اساتید سطوح عالی حوزه و قضات دیوان عالی کشور است که تمامی ابواب قضا و شهادات را با رویکرد نیازهای روز محاکم بررسی کرده است.',
          displayOrder: 1,
        },
        {
          title: 'شرح تحلیلی قانون مدنی و مسئولیت مدنی در پرتو آراء وحدت رویه دیوان عالی',
          subtitle: 'نقد و بررسی ماده به ماده عقود، تعهدات، ضمان قهری و غصب با رویکرد قضایی',
          authorOrPresenter: 'دکتر محمودرضا علوی‌نژاد و دکتر سیدمهدی حسینی',
          format: 'book',
          formatTitle: 'کتاب چاپی دو جلدی',
          price: 980000,
          digitalPrice: 520000,
          physicalPrice: 980000,
          supportsDigital: 1,
          supportsPhysical: 1,
          pagesOrDuration: '۱,۱۲۰ صفحه (۲ جلد)',
          publishedYear: '۱۴۰۴',
          publisher: 'انتشارات میزان عدالت',
          badgeText: 'پرفروش‌ترین منبع اختبار',
          stock: 120,
          allowedPaymentMethod: 'both',
          description:
            'مرجع کاربردی قضات محاکم حقوقی و داوطلبان ترفیع پایه شامل تحلیل بیش از ۴۵۰ رأی اصراری و وحدت رویه دیوان عالی کشور در ذیل مواد قانون مدنی و قانون مسئولیت مدنی.',
          displayOrder: 2,
        },
        {
          title: 'تک‌نگاری فقهی-حقوقی قراردادهای هوشمند، رمزارزها و دارایی‌های دیجیتال',
          subtitle: 'بررسی ماهیت فقهی مالیت توکن‌ها، بلاک‌چین و نحوه توقیف و اجرای حکم',
          authorOrPresenter: 'دکتر جواد کاظمی‌پور',
          format: 'book',
          formatTitle: 'کتاب چاپی و الکترونیکی',
          price: 540000,
          digitalPrice: 310000,
          physicalPrice: 540000,
          supportsDigital: 1,
          supportsPhysical: 1,
          pagesOrDuration: '۴۸۰ صفحه',
          publishedYear: '۱۴۰۵',
          publisher: 'انتشارات پژوهشکده فقه و حقوق',
          badgeText: 'تازه نشر ۱۴۰۵',
          stock: 65,
          allowedPaymentMethod: 'online_gateway',
          description:
            'نخستین اثر جامع فقهی و قضایی در خصوص دعاوی رمزارزها، کلاهبرداری‌های رایانه‌ای در صرافی‌های غیرمتمرکز و چالش‌های اجرای احکام مدنی در توقیف کیف‌پول‌های دیجیتال.',
          displayOrder: 3,
        },
        {
          title: 'نرم‌افزار جامع بانک آراء وحدت رویه، نظریات مشورتی و محشی قوانین (نسخه حرفه‌ای)',
          subtitle: 'موتور جستجوی هوشمند فقهی و حقوقی با قابلیت حاشیه‌نویسی و استخراج پیش‌نویس رأی',
          authorOrPresenter: 'مرکز فناوری اطلاعات و پژوهش‌های قضایی مجتمع',
          format: 'multimedia',
          formatTitle: 'نرم‌افزار چندرسانه‌ای (فلش‌مموری ۶۴ گیگابایت + لایسنس دانلودی)',
          price: 1450000,
          digitalPrice: 1100000,
          physicalPrice: 1450000,
          supportsDigital: 1,
          supportsPhysical: 1,
          pagesOrDuration: 'بیش از ۱۲۰,۰۰۰ سند، رأی و نظریه مشورتی',
          publishedYear: '۱۴۰۵',
          publisher: 'واحد تولیدات چندرسانه‌ای مجتمع',
          badgeText: 'نسخه طلایی ۱۴۰۵',
          stock: 200,
          allowedPaymentMethod: 'both',
          description:
            'شامل متن کامل قوانین، آراء وحدت رویه از سال ۱۳۲۸ تا کنون، نظریات مشورتی اداره کل حقوقی قوه قضائیه و کتب مرجع فقهی با قابلیت جستجوی ترکیبی و درج مستقیم در پیش‌نویس دادنامه.',
          displayOrder: 4,
        },
        {
          title: 'بسته ویدئویی کارگاه‌های فن دادرسی، صورت‌جلسه‌نویسی و تکنیک‌های انشای رأی',
          subtitle: '۴۰ ساعت فیلم آموزشی باکیفیت Full HD از جلسات عملی بررسی پرونده‌های واقعی',
          authorOrPresenter: 'جمعیت اساتید و قضات پیشکسوت دیوان عالی کشور',
          format: 'multimedia',
          formatTitle: 'بسته چندرسانه‌ای تصویری (دانلود مستقیم + پک فلش)',
          price: 1280000,
          digitalPrice: 990000,
          physicalPrice: 1280000,
          supportsDigital: 1,
          supportsPhysical: 1,
          pagesOrDuration: '۴۰ ساعت ویدئو در ۲۰ فصل موضوعی',
          publishedYear: '۱۴۰۴',
          publisher: 'واحد تولیدات چندرسانه‌ای مجتمع',
          badgeText: 'کارگاه عملی تصویری',
          stock: 90,
          allowedPaymentMethod: 'both',
          description:
            'آموزش تصویری نحوه اداره جلسه دادرسی، مدیریت اصحاب دعوا و وکلا، نگارش قرارهای اعدادی و کارشناسی، و ساختار استاندارد انشای رأی بدون نقص شکلی و ماهوی.',
          displayOrder: 5,
        },
        {
          title: 'سلسله درس‌گفتارهای صوتی خارج فقه القضاء و قواعد فقهیه کاربردی (۱۲۰ جلسه)',
          subtitle: 'آرشیو صوتی پالایش‌شده به همراه جزوه تایپ‌شده و نمودارهای درختی هر قاعده',
          authorOrPresenter: 'آیت‌الله دکتر سیدمحمدحسین طباطبایی و استاد انصاری‌فر',
          format: 'audio_series',
          formatTitle: 'سلسله درس‌گفتار صوتی (MP3 کیفیت استودیویی + PDF متون)',
          price: 790000,
          digitalPrice: 650000,
          physicalPrice: 790000,
          supportsDigital: 1,
          supportsPhysical: 1,
          pagesOrDuration: '۹۵ ساعت فایل صوتی تفکیک‌شده (۱۲۰ جلسه)',
          publishedYear: '۱۴۰۴',
          publisher: 'مرکز نشر آثار علمی مجتمع',
          badgeText: 'آرشیو کامل صوتی',
          stock: 150,
          allowedPaymentMethod: 'both',
          description:
            'مجموعه کامل درس‌گفتارهای قواعد فقه قضایی (قاعده لاضرر، غرور، اتلاف، تسبیب، ید، صحت، اقرار و بیّنه) با تطبیق بر پرونده‌های مبتلابه محاکم امروز.',
          displayOrder: 6,
        },
      ];

      for (const pr of seedProducts) {
        await p.query(
          `INSERT INTO products (
            id, title, subtitle, author_or_presenter, format, format_title, price,
            digital_price, physical_price, supports_digital, supports_physical,
            pages_or_duration, published_year, publisher, badge_text, stock,
            allowed_payment_method, description, short_description, delivery_options,
            is_available, visible_to_customer, show_in_showcase, display_order, is_deleted, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 1, ?, 0, 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            pr.title,
            pr.subtitle,
            pr.authorOrPresenter,
            pr.format,
            pr.formatTitle,
            pr.price,
            pr.digitalPrice,
            pr.physicalPrice,
            pr.supportsDigital,
            pr.supportsPhysical,
            pr.pagesOrDuration,
            pr.publishedYear,
            pr.publisher,
            pr.badgeText,
            pr.stock,
            pr.allowedPaymentMethod,
            pr.description,
            pr.subtitle,
            JSON.stringify(['digital_download', 'postal_delivery', 'in_person_pickup']),
            pr.displayOrder,
          ]
        );
      }
    }

    // 2.B Ensure every active product has a real downloadable PDF / primary media file & sample product orders exist
    try {
      const productMediaDir = storageConfig.categories.product_media.path;
      const productReceiptDir = storageConfig.categories.product_receipt.path;
      if (!fs.existsSync(productMediaDir)) fs.mkdirSync(productMediaDir, { recursive: true });
      if (!fs.existsSync(productReceiptDir)) fs.mkdirSync(productReceiptDir, { recursive: true });

      const buildMinimalPdfBuffer = (docTitleAscii: string, docSubtitleAscii: string): Buffer => {
        const cleanTitle = docTitleAscii.replace(/[()\\]/g, ' ');
        const cleanSub = docSubtitleAscii.replace(/[()\\]/g, ' ');
        const contentStream = `BT\n/F1 18 Tf\n56 760 Td\n(${cleanTitle}) Tj\n0 -28 Td\n/F1 12 Tf\n(${cleanSub}) Tj\n0 -24 Td\n(Islamic Jurisprudence & Law Research Complex - Digital Edition) Tj\n0 -22 Td\n(Official Verified PDF Release - Licensed for Registered Member) Tj\nET\n`;
        const objs = [
          '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
          '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
          '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
          `4 0 obj\n<< /Length ${Buffer.byteLength(contentStream, 'utf8')} >>\nstream\n${contentStream}endstream\nendobj\n`,
          '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
        ];
        let pdf = '%PDF-1.4\n';
        const offsets: number[] = [0];
        for (const obj of objs) {
          offsets.push(Buffer.byteLength(pdf, 'utf8'));
          pdf += obj;
        }
        const xrefStart = Buffer.byteLength(pdf, 'utf8');
        pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
        for (let i = 1; i < offsets.length; i++) {
          pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
        }
        pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
        return Buffer.from(pdf, 'utf8');
      };

      const [activeProdRows]: any = await p.query(
        `SELECT id, title, format, digital_price, physical_price, price, download_link, media_sessions
         FROM products WHERE (is_deleted = 0 OR is_deleted IS NULL) AND deleted_at IS NULL
         ORDER BY display_order ASC`
      );

      for (let i = 0; i < (activeProdRows || []).length; i++) {
        const pr = activeProdRows[i];
        const hasMainLink = Boolean(pr.download_link && String(pr.download_link).trim().length > 0);
        if (!hasMainLink) {
          const pdfFileName = `seed-product-doc-${i + 1}.pdf`;
          const pdfDiskPath = path.join(productMediaDir, pdfFileName);
          if (!fs.existsSync(pdfDiskPath)) {
            fs.writeFileSync(
              pdfDiskPath,
              buildMinimalPdfBuffer(
                `Publication Release #${i + 1}`,
                `Format: ${String(pr.format || 'book').toUpperCase()} - Full Electronic Text & Handout`
              )
            );
          }
          const pdfUrl = `/api/storage/private/product_media/${pdfFileName}`;
          let sessionsArr: any[] = [];
          try {
            sessionsArr =
              typeof pr.media_sessions === 'string'
                ? JSON.parse(pr.media_sessions || '[]')
                : Array.isArray(pr.media_sessions)
                ? pr.media_sessions
                : [];
          } catch {
            sessionsArr = [];
          }
          if (sessionsArr.length === 0) {
            sessionsArr = [
              {
                id: `seed_doc_${i + 1}`,
                title: 'نسخه کامل الکترونیک و جزوه تایپ‌شده (PDF)',
                mediaType: 'document',
                downloadUrl: pdfUrl,
                durationOrSize: '۲.۴ مگابایت',
              },
            ];
          }
          await p.query(
            `UPDATE products SET download_link = ?, media_sessions = ?, version = version + 1 WHERE id = ?`,
            [pdfUrl, JSON.stringify(sessionsArr), pr.id]
          );
        }
      }

      const [bankOrderCntRows]: any = await p.query(
        `SELECT COUNT(*) AS cnt FROM product_orders WHERE payment_method = 'bank_receipt' AND deleted_at IS NULL`
      );
      if (Number(bankOrderCntRows?.[0]?.cnt || 0) === 0 && activeProdRows && activeProdRows.length > 0) {
        const makeReceiptSvg = (trxCode: string, buyerName: string, amountTomans: number, bankName: string) =>
          `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
  <rect width="600" height="360" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" rx="16"/>
  <rect width="600" height="62" fill="#0f172a" rx="16"/>
  <text x="560" y="38" font-family="Tahoma, sans-serif" font-size="16" font-weight="bold" fill="#f59e0b" text-anchor="end">رسید رسمی تراکنش بانکی — بخش انتشارات</text>
  <text x="560" y="108" font-family="Tahoma, sans-serif" font-size="14" fill="#334155" text-anchor="end">واریزکننده: ${buyerName}</text>
  <text x="560" y="144" font-family="Tahoma, sans-serif" font-size="14" fill="#334155" text-anchor="end">بانک مبدأ: ${bankName}</text>
  <text x="560" y="180" font-family="Tahoma, sans-serif" font-size="15" font-weight="bold" fill="#059669" text-anchor="end">مبلغ واریزی: ${amountTomans.toLocaleString('fa-IR')} تومان</text>
  <text x="560" y="216" font-family="Tahoma, sans-serif" font-size="13" fill="#475569" text-anchor="end">شماره پیگیری: ${trxCode}</text>
  <rect x="40" y="255" width="520" height="68" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="1"/>
  <text x="530" y="295" font-family="Tahoma, sans-serif" font-size="13" fill="#065f46" text-anchor="end">مقصد: حساب رسمی مرکز فقه و حقوق اسلامی (۶۰۳۷-۹۹۷۵-۹۵۰۰-۱۴۰۳)</text>
</svg>`;

        const prod1 = activeProdRows[0];
        const prod2 = activeProdRows[1] || prod1;
        const prod3 = activeProdRows[2] || prod1;

        const rFileConfirmed = 'seed-product-receipt-confirmed.svg';
        const rFilePending = 'seed-product-receipt-pending.svg';
        fs.writeFileSync(
          path.join(productReceiptDir, rFileConfirmed),
          makeReceiptSvg(
            'PRD-8841201',
            user1111?.full_name || 'کاربر ۱۱۱۱',
            Number(prod2.physical_price || prod2.price || 580000) + 65000,
            'بانک ملت (کارت‌به‌کارت)'
          ),
          'utf8'
        );
        fs.writeFileSync(
          path.join(productReceiptDir, rFilePending),
          makeReceiptSvg(
            'PRD-8841905',
            user1313?.full_name || 'کاربر ۱۳۱۳',
            Number(prod3.physical_price || prod3.price || 420000) + 65000,
            'بانک ملی ایران (پایا)'
          ),
          'utf8'
        );

        // Order A: Confirmed digital PDF book via Online Gateway for user 1313
        const ord1Amt = Number(prod1.digital_price || prod1.price || 290000);
        await p.query(
          `INSERT INTO product_orders (
            id, product_id, product_title, product_format, purchase_format, delivery_method,
            user_id, user_name, user_phone, user_national_id, user_role_title,
            base_amount, shipping_fee, amount_paid, payment_method, gateway_id, gateway_name,
            payment_status, tracking_code, receipt_bank_name, shipping_status, version
          ) VALUES (?, ?, ?, ?, 'digital', 'digital_instant', ?, ?, ?, ?, 'دانش‌آموخته پژوهشگر', ?, 0, ?, 'online_gateway', 'gw_zarinpal', 'درگاه امن زرین‌پال (شتاب)', 'confirmed', 'PRD-8840103', 'درگاه امن زرین‌پال (شتاب)', 'تحویل دیجیتال فعال (دانلود آنی PDF)', 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            prod1.id,
            prod1.title,
            prod1.format || 'book',
            user1313Buf,
            user1313?.full_name || 'کاربر ۱۳۱۳',
            '09121313130',
            user1313?.national_id || '1313',
            ord1Amt,
            ord1Amt,
          ]
        );

        // Order B: Confirmed physical book via Bank Receipt for user 1111
        const ord2Base = Number(prod2.physical_price || prod2.price || 580000);
        await p.query(
          `INSERT INTO product_orders (
            id, product_id, product_title, product_format, purchase_format, delivery_method,
            user_id, user_name, user_phone, user_national_id, user_role_title,
            base_amount, shipping_fee, amount_paid, payment_method,
            payment_status, tracking_code, receipt_file_url, receipt_bank_name,
            shipping_address, shipping_notice, shipping_status, postal_tracking_code,
            admin_note, reviewed_by, reviewed_at, version
          ) VALUES (?, ?, ?, ?, 'physical', 'postal', ?, ?, ?, ?, 'دانش‌آموخته قضایی', ?, 65000, ?, 'bank_receipt', 'confirmed', 'PRD-8841201', ?, 'بانک ملت (کارت‌به‌کارت)', 'تهران، خیابان انقلاب، پلاک ۲۴، واحد ۳', 'ارسال با پست پیشتاز', 'تحویل داده شده به پست پیشتاز', '۱۸۵۲۰۰۹۴۱۲۰۰۴۸۱۲۰۱', 'فیش بانکی تایید و مرسوله ارسال شد.', 'مدیریت سامانه', CURRENT_TIMESTAMP(3), 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            prod2.id,
            prod2.title,
            prod2.format || 'book',
            user1111Buf,
            user1111?.full_name || 'کاربر ۱۱۱۱',
            '09121111110',
            user1111?.national_id || '1111',
            ord2Base,
            ord2Base + 65000,
            `/api/storage/private/product_receipts/${rFileConfirmed}`,
          ]
        );

        // Order C: Pending review physical book via Bank Receipt for user 1313
        const ord3Base = Number(prod3.physical_price || prod3.price || 420000);
        await p.query(
          `INSERT INTO product_orders (
            id, product_id, product_title, product_format, purchase_format, delivery_method,
            user_id, user_name, user_phone, user_national_id, user_role_title,
            base_amount, shipping_fee, amount_paid, payment_method,
            payment_status, tracking_code, receipt_file_url, receipt_bank_name,
            shipping_address, shipping_notice, shipping_status, version
          ) VALUES (?, ?, ?, ?, 'physical', 'postal', ?, ?, ?, ?, 'دانش‌آموخته پژوهشگر', ?, 65000, ?, 'bank_receipt', 'pending_review', 'PRD-8841905', ?, 'بانک ملی ایران (پایا)', 'قم، بلوار امین، کوچه ۱۲، پلاک ۱۸', 'ارسال با پست پیشتاز', 'در انتظار بررسی فیش بانکی', 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            prod3.id,
            prod3.title,
            prod3.format || 'book',
            user1313Buf,
            user1313?.full_name || 'کاربر ۱۳۱۳',
            '09121313130',
            user1313?.national_id || '1313',
            ord3Base,
            ord3Base + 65000,
            `/api/storage/private/product_receipts/${rFilePending}`,
          ]
        );
      }
    } catch (prodExtrasErr: any) {
      logger.warn(`Sample product PDFs/orders seeding warning: ${prodExtrasErr?.message || prodExtrasErr}`);
    }

    // =========================================================================
    // 3. CONSUMABLES (8 cooperative items for purchase)
    // =========================================================================
    const [consCntRows]: any = await p.query(`SELECT COUNT(*) AS cnt FROM consumables`);
    if (Number(consCntRows?.[0]?.cnt || 0) < 6) {
      const seedConsumables = [
        {
          title: 'برنج طارم هاشمی درجه یک فریدونکنار (کشت اول)',
          category: 'اقلام اساسی و غلات',
          cooperativePrice: 1180000,
          marketPrice: 1480000,
          unit: 'کیسه ۱۰ کیلوگرمی',
          stock: 140,
          description:
            'برنج ۱۰۰٪ خالص و یکدست طارم هاشمی سورتینگ‌شده مستقیماً از شالیزارهای فریدونکنار با پخت عالی و عطر طبیعی، تامین‌شده توسط تعاونی مصرف مجتمع.',
          deliveryMethods: ['in_person', 'post', 'courier'],
        },
        {
          title: 'زعفران سرگل ممتاز قائنات (بسته‌بندی ویژه خاتم)',
          category: 'خشکبار و ادویه ممتاز',
          cooperativePrice: 465000,
          marketPrice: 590000,
          unit: 'بسته ۱ مثقالی (۴.۶ گرم)',
          stock: 95,
          description:
            'زعفران سرگل خالص و اعلای قائنات با قدرت رنگ‌دهی و عطر استاندارد آزمایشگاهی، مناسب مصرف خانوادگی و هدیه.',
          deliveryMethods: ['in_person', 'post', 'courier'],
        },
        {
          title: 'عسل طبیعی گون و آویشن کوهستان سبلان (با برگه آزمایش ساکارز زیر ۲٪)',
          category: 'لبنیات و عسل طبیعی',
          cooperativePrice: 580000,
          marketPrice: 760000,
          unit: 'ظرف شیشه‌ای ۱ کیلوگرمی',
          stock: 80,
          description:
            'عسل صددرصد طبیعی و خام مراتع کوهستانی سبلان، برداشت پاییزه همراه با گواهی آزمایشگاه مرجع مواد غذایی.',
          deliveryMethods: ['in_person', 'post', 'courier'],
        },
        {
          title: 'روغن زیتون فرابکر پرس سرد باغ‌های طارم زنجان',
          category: 'اقلام اساسی و غلات',
          cooperativePrice: 490000,
          marketPrice: 640000,
          unit: 'بطری تیره ۱ لیتری',
          stock: 110,
          description:
            'روغن زیتون فرابکر (Extra Virgin) استخراج‌شده به روش پرس سرد بدون تصفیه شیمیایی، سرشار از آنتی‌اکسیدان.',
          deliveryMethods: ['in_person', 'post', 'courier'],
        },
        {
          title: 'پسته اکبری دست‌چین و خندان درجه یک رفسنجان',
          category: 'خشکبار و ادویه ممتاز',
          cooperativePrice: 920000,
          marketPrice: 1180000,
          unit: 'بسته وکیوم ۱ کیلوگرمی',
          stock: 75,
          description:
            'پسته اکبری درشت دست‌چین رفسنجان، برشته‌شده با زعفران طبیعی و نمک دریایی در بسته‌بندی بهداشتی تعاونی.',
          deliveryMethods: ['in_person', 'post', 'courier'],
        },
        {
          title: 'چای سیاه بهاره سرگل لاهیجان (بدون اسانس و رنگ مصنوعی)',
          category: 'نوشیدنی و دمنوش',
          cooperativePrice: 310000,
          marketPrice: 420000,
          unit: 'بسته ۵۰۰ گرمی',
          stock: 160,
          description:
            'چای شکسته ممتاز چین اول بهاره باغات لاهیجان، کاملاً طبیعی و خوش‌عطر با دم‌دهی اصیل ایرانی.',
          deliveryMethods: ['in_person', 'post', 'courier'],
        },
        {
          title: 'مغز گردوی سفید کاغذی درجه یک تویسرکان',
          category: 'خشکبار و ادویه ممتاز',
          cooperativePrice: 690000,
          marketPrice: 890000,
          unit: 'بسته ۱ کیلوگرمی',
          stock: 60,
          description:
            'مغز گردوی دوپر سفید و تازه امسالی باغات تویسرکان همدان، بسیار چرب و تضمین‌شده بدون طعم تلخی.',
          deliveryMethods: ['in_person', 'post', 'courier'],
        },
        {
          title: 'سبد کامل پروتئینی و معیشتی خانوار ویژه اعضای مجتمع',
          category: 'بسته‌های معیشتی و پروتئینی',
          cooperativePrice: 2450000,
          marketPrice: 3150000,
          unit: 'پک کامل ۸ قلمی',
          stock: 50,
          description:
            'شامل ۳ کیلوگرم گوشت گوسفندی و گوساله تازه، ۲ قطعه مرغ کامل، حبوبات پاک‌شده ۴ بسته، روغن مایع و رب گوجه‌فرنگی با یارانه تعاونی.',
          deliveryMethods: ['in_person', 'courier'],
        },
      ];

      for (const item of seedConsumables) {
        await p.query(
          `INSERT INTO consumables (
            id, title, category, cooperative_price, market_price, unit, stock,
            low_stock_threshold, description, visible_to_customer, is_active,
            show_as_sold_out_in_showcase, allowed_delivery_methods, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 10, ?, 1, 1, 0, ?, 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            item.title,
            item.category,
            item.cooperativePrice,
            item.marketPrice,
            item.unit,
            item.stock,
            item.description,
            JSON.stringify(item.deliveryMethods),
          ]
        );
      }
    }

    // =========================================================================
    // 4. JUDICIAL RULINGS & DISCUSSIONS (6 rulings + scholarly debates)
    // =========================================================================
    const [rulingCntRows]: any = await p.query(`SELECT COUNT(*) AS cnt FROM judicial_rulings`);
    if (Number(rulingCntRows?.[0]?.cnt || 0) < 5) {
      const seedRulings = [
        {
          title: 'بطلان معامله صوری به قصد فرار از دین و حدود اعتبار سند رسمی انتقال ملک',
          courtBranch: 'شعبه ۱۲ دادگاه تجدیدنظر استان تهران',
          judgeName: 'مستشار سیدجلال‌الدین موسوی و قاضی علیرضا حسینی',
          rulingDate: '۱۴۰۴/۱۱/۱۸',
          caseType: 'civil',
          caseTypeTitle: 'حقوقی و املاک',
          summary:
            'انتقال شتاب‌زده تمامی اموال غیرمنقول مدیون به اقربای درجه یک بلافاصله پس از صدور اجرائیه مهریه یا محکومیت مالی، بدون اثبات گردش مالی واقعی ثمن، اماره قضایی بر صوری بودن معامله و فقدان قصد انشاء است.',
          legalPrinciples: [
            'ماده ۲۱۸ قانون مدنی در خصوص معامله به قصد فرار از دین و صوری بودن عقد',
            'ماده ۲۱ قانون نحوه اجرای محکومیت‌های مالی و تمایز جنبه کیفری و حقوقی',
            'قاعده فقهی «لاضرر و لاضرار فی الاسلام» و «العقود تابعه للقصود»',
          ],
          fullRulingText:
            'رأی دادگاه: در خصوص تجدیدنظرخواهی خواهان نسبت به دادنامه بدوی مبنی بر رد دعوای ابطال مبایعه‌نامه و سند رسمی انتقال شش‌دانگ آپارتمان؛ نظر به اینکه اولاً تاریخ تنظیم سند انتقال دقیقاً چهار روز پس از ابلاغ اجرائیه محکومیت قطعی مالی خوانده ردیف اول بوده است؛ ثانیاً خوانده ردیف دوم (منتقل‌الیه) فرزند نوزده‌ساله خوانده ردیف اول بوده و هیچ‌گونه مستند بانکی دال بر پرداخت ثمن معامله به مبلغ چهارده میلیارد تومان ارائه نگردیده است؛ ثالثاً بر اساس قاعده فقهی «العقود تابعه للقصود» و ماده ۲۱۸ قانون مدنی، معامله صوری به جهت فقدان قصد جدی انشاء باطل و بلااثر است. علی‌هذا دادگاه تجدیدنظرخواهی را وارد تشخیص داده و ضمن نقض رأی بدوی، حکم بر اعلام بطلان معامله صوری و ابطال سند رسمی انتقالی جهت استیفای محکوم‌به از محل مال مذکور صادر و اعلام می‌نماید.',
          keywords: ['فرار از دین', 'معامله صوری', 'ماده ۲۱۸ قانون مدنی', 'ابطال سند رسمی', 'العقود تابعه للقصود'],
          publicLabels: ['رأی برگزیده ماه', 'مستند به قواعد فقهی'],
          likesCount: 38,
          displayOrder: 1,
          discussions: [
            {
              authorName: 'قاضی پژوهنده (۱۳۱۳)',
              authorRoleTitle: 'دادرس شعبه حقوقی · دانش‌آموخته مرکز',
              comment:
                'استدلال شعبه محترم تجدیدنظر در تفکیک بین «عدم نفوذ معامله واقعی به قصد فرار از دین» و «بطلان معامله صوری به لحاظ فقدان قصد انشاء» بسیار دقیق و راهگشاست.',
              isFeatured: 1,
            },
            {
              authorName: 'استاد محقق (۱۱۱۱)',
              authorRoleTitle: 'مستشار دادگاه تجدیدنظر · عضو هیئت علمی',
              comment:
                'کاملاً موافقم؛ مطالبه گردش حساب بانکی ثمن معامله به عنوان قرینه مثبته صوری بودن عقد، رویه بسیار متقنی است که مانع تضییع حقوق محکوم‌له می‌شود.',
              isFeatured: 1,
            },
          ],
        },
        {
          title: 'مسئولیت تضامنی ظهرنویسان سفته الکترونیکی و مبدأ محاسبه خسارت تأخیر تأدیه',
          courtBranch: 'شعبه ۴ دادگاه تخصصی تجاری تهران',
          judgeName: 'دکتر محمودرضا علوی‌نژاد',
          rulingDate: '۱۴۰۴/۱۲/۰۵',
          caseType: 'commercial',
          caseTypeTitle: 'تجاری و اسناد تجارتی',
          summary:
            'در سفته‌های الکترونیکی صادرشده در سامانه‌های بانکی مجاز، ثبت واخواست الکترونیکی در سررسید به منزله واخواست رسمی موضوع ماده ۲۸۰ قانون تجارت بوده و مسئولیت تضامنی ظهرنویسان را محقق می‌سازد.',
          legalPrinciples: [
            'مواد ۲۴۹، ۲۸۰ و ۳۰۹ قانون تجارت در باب مسئولیت تضامنی ظهرنویسان',
            'رأی وحدت رویه شماره ۸۱۲ هیئت عمومی دیوان عالی کشور در خصوص مبدأ خسارت تأخیر تأدیه',
            'قانون تجارت الکترونیکی و اعتبار اسناد تجاری دادهه‌ای',
          ],
          fullRulingText:
            'رأی دادگاه: در خصوص دعوای خواهان به طرفیت صادرکننده و ظهرنویس سفته الکترونیکی به خواسته مطالبه وجه سفته و خسارت تأخیر تأدیه؛ با عنایت به استعلام برخط از سامانه خزانه‌داری کل و بانک عامل، اصالت صدور و ظهرنویسی الکترونیکی با امضای دیجیتال معتبر محرز است. دفاع خوانده ردیف دوم (ظهرنویس) مبنی بر عدم ابلاغ کاغذی واخواست‌نامه غیرموجه است، زیرا مطابق مقررات اسناد تجاری الکترونیکی، ثبت گواهی عدم پرداخت در سامانه سمات و ارسال پیامک رسمی ابلاغ، قائم‌مقام واخواست سنتی است. لذا مستنداً به مواد ۲۴۹ و ۳۰۹ قانون تجارت و ماده ۵۲۲ قانون آیین دادرسی مدنی، حکم بر محکومیت تضامنی خواندگان به پرداخت اصل خواسته و خسارت تأخیر تأدیه از تاریخ واخواست تا یوم‌الوصول صادر می‌گردد.',
          keywords: ['سفته الکترونیکی', 'مسئولیت تضامنی', 'واخواست الکترونیکی', 'خسارت تأخیر تأدیه'],
          publicLabels: ['رویه نوین تجاری', 'اسناد الکترونیک'],
          likesCount: 44,
          displayOrder: 2,
          discussions: [
            {
              authorName: 'استاد محقق (۱۱۱۱)',
              authorRoleTitle: 'مستشار دادگاه تجدیدنظر',
              comment:
                'این دادنامه یکی از بهترین نمونه‌های تطبیق مقررات سنتی قانون تجارت ۱۳۱۱ با زیرساخت جدید سفته و برات الکترونیکی است.',
              isFeatured: 1,
            },
          ],
        },
        {
          title: 'تحصیل مال از طریق نامشروع در بستر صرافی‌های رمزارز و مسدودسازی کیف‌پول واسط',
          courtBranch: 'شعبه ۱۰۸ دادگاه کیفری دو ویژه جرائم رایانه‌ای',
          judgeName: 'دکتر جواد کاظمی‌پور',
          rulingDate: '۱۴۰۵/۰۱/۲۲',
          caseType: 'criminal',
          caseTypeTitle: 'کیفری و جرائم اقتصادی',
          summary:
            'ایجاد توکن جعلی بدون پشتوانه و ترغیب عموم به خرید آن از طریق مانورهای متقلبانه تبلیغاتی در شبکه‌های اجتماعی، مصداق بارز کلاهبرداری رایانه‌ای موضوع ماده ۱۳ قانون جرائم رایانه‌ای است.',
          legalPrinciples: [
            'ماده ۱۳ قانون جرائم رایانه‌ای (کلاهبرداری مرتبط با رایانه)',
            'ماده ۱ و ۲ قانون تشدید مجازات مرتکبین ارتشاء، اختلاس و کلاهبرداری',
            'قاعده فقهی «حرمت اکل مال به باطل» و «ضمان ید متقلب»',
          ],
          fullRulingText:
            'رأی دادگاه: در خصوص اتهام متهم دایر بر کلاهبرداری رایانه‌ای از طریق عرضه توکن مجعول و تحصیل مال نامشروع به ارزش معادل ریالی بیست و هشت میلیارد تومان؛ با توجه به گزارش فنی پلیس فتا در خصوص تحلیل قرارداد هوشمند (Smart Contract) که نشان می‌دهد متهم قابلیت فروش توسط خریداران (Honeypot) را در کدهای قرارداد مسدود نموده و بلافاصله نقدینگی استخر را به کیف‌پول شخصی منتقل و از طریق صرافی‌های داخلی به ریال تبدیل کرده است، ارکان متشکله بزه کلاهبرداری رایانه‌ای محرز بوده و مستنداً به ماده ۱۳ قانون جرائم رایانه‌ای، متهم علاوه بر رد اصل مال به شکات، به تحمل حبس و جزای نقدی معادل مال مأخوذه محکوم می‌گردد.',
          keywords: ['رمزارز', 'کلاهبرداری رایانه‌ای', 'قرارداد هوشمند', 'رد مال', 'ماده ۱۳ قانون جرائم رایانه‌ای'],
          publicLabels: ['جرائم سایبری و رمزارز', 'رأی منتخب کیفری'],
          likesCount: 52,
          displayOrder: 3,
          discussions: [
            {
              authorName: 'قاضی پژوهنده (۱۳۱۳)',
              authorRoleTitle: 'دادرس قضایی',
              comment:
                'نکته بسیار مهم در این رأی، نحوه تعیین «رد اصل مال» (برگرداندن معادل تتر/رمزارز یا معادل ریالی زمان تحصیل) است که در بخش اجرایی بسیار چالش‌برانگیز است.',
              isFeatured: 1,
            },
          ],
        },
        {
          title: 'فسخ قرارداد پیش‌فروش ساختمان به جهت تدلیس در متراژ مشاعات و خیار تخلف از شرط صفت',
          courtBranch: 'شعبه ۲۸ دیوان عالی کشور',
          judgeName: 'استاد حاج شیخ مرتضی انصاری‌فر',
          rulingDate: '۱۴۰۵/۰۱/۳۰',
          caseType: 'civil',
          caseTypeTitle: 'حقوقی و قراردادها',
          summary:
            'کتمان کسری پارکینگ اختصاصی و تغییر کاربری فضای مشاعی برخلاف نقشه مصوب پیوست قرارداد پیش‌فروش، حق فسخ به استناد خیار تدلیس و خیار تخلف از شرط وصف را برای پیش‌خریدار ایجاد می‌کند.',
          legalPrinciples: [
            'مواد ۴۱۰، ۴۳۸ و ۴۳۹ قانون مدنی در باب خیار تخلف از وصف و خیار تدلیس',
            'قانون پیش‌فروش ساختمان مصوب ۱۳۸۹ و الزامات درج مشخصات فنی',
            'قاعده فقهی «المؤمنون عند شروطهم» و «نفی غرر»',
          ],
          fullRulingText:
            'دادنامه دیوان عالی کشور: فرجام‌خواهی پیش‌خریدار نسبت به دادنامه تجدیدنظر مبنی بر بطلان دعوای تایید فسخ قرارداد پیش‌فروش وارد و موجه است؛ زیرا به موجب بند ۴ قرارداد، وجود یک باب پارکینگ مسقف اختصاصی بدون مزاحم و انباری ۱۲ متری جزء اوصاف جوهری و مقوم قصد خریدار بوده است، حال آنکه طبق نظریه هیئت سه‌نفره کارشناسان رسمی، سازنده با احداث واحد تجاری اضافی، امکان تامین پارکینگ اختصاصی برای واحد فرجام‌خواه را منتفی ساخته است. این اقدام مصداق تخلف از وصف جوهری و تدلیس در معامله بوده و اعمال خیار فسخ توسط خریدار منطبق با موازین فقهی و مواد ۴۱۰ و ۴۳۸ قانون مدنی بوده است.',
          keywords: ['پیش‌فروش ساختمان', 'خیار تدلیس', 'تخلف از شرط صفت', 'دیوان عالی کشور'],
          publicLabels: ['دادنامه دیوان عالی کشور', 'حقوق قراردادها'],
          likesCount: 33,
          displayOrder: 4,
          discussions: [],
        },
        {
          title: 'شروط ضمن عقد نکاح، تحقق وکالت بلاعزل زوجه در طلاق به جهت ترک انفاق و تعدیل مهریه',
          courtBranch: 'شعبه ۶ دادگاه تجدیدنظر خانواده استان قم',
          judgeName: 'مستشار سیدمحمدحسین طباطبایی',
          rulingDate: '۱۴۰۵/۰۲/۰۴',
          caseType: 'family',
          caseTypeTitle: 'خانواده و احوال شخصیه',
          summary:
            'صدور حکم قطعی محکومیت زوج به پرداخت نفقه معوقه و عقیم ماندن اجرائیه به مدت بیش از شش ماه، شرط مندرج در بند ۱ شروط دوازده‌گانه عقدنامه را محقق ساخته و وکالت زوجه در طلاق نافذ است.',
          legalPrinciples: [
            'مواد ۱۱۱۹، ۱۱۲۹ و ۱۱۳۰ قانون مدنی در خصوص شروط ضمن عقد و عسر و حرج',
            'بند ۱ شروط ضمن عقد مندرج در قباله‌های رسمی ازدواج',
            'قاعده فقهی «لاضرر» و «وفای به شرط سائغ شرعی»',
          ],
          fullRulingText:
            'رأی دادگاه: در خصوص تجدیدنظرخواهی زوج نسبت به گواهی عدم امکان سازش صادره به استناد تحقق شرط وکالت در طلاق؛ نظر به اینکه زوج در ضمن عقد نکاح رسمی به زوجه وکالت بلاعزل با حق توکیل به غیر داده است که در صورت استنکاف از پرداخت نفقه به مدت شش ماه و عدم امکان الزام وی، زوجه بتواند پس از اثبات در محکمه خود را مطلقه سازد؛ و با توجه به اینکه پرونده اجرایی شعبه چهارم خانواده حکایت از عدم پرداخت نفقه به مدت یازده ماه و عدم دسترسی به اموال زوج دارد، تحقق شرط محرز بوده و دادنامه بدوی منطبق با موازین شرعی و قانونی تایید و استوار می‌گردد.',
          keywords: ['شروط ضمن عقد', 'وکالت در طلاق', 'ترک انفاق', 'عسر و حرج', 'دادگاه خانواده'],
          publicLabels: ['رویه محاکم خانواده', 'فقه خانواده'],
          likesCount: 29,
          displayOrder: 5,
          discussions: [],
        },
      ];

      for (const r of seedRulings) {
        const rulingIdStr = generateUUIDv7();
        const rulingIdBuf = toIdBuffer(rulingIdStr);
        await p.query(
          `INSERT INTO judicial_rulings (
            id, title, court_branch, judge_name, ruling_date, case_type, case_type_title,
            summary, legal_principles, full_ruling_text, status, submitted_by_id,
            submitted_by_name, likes_count, keywords, public_labels, admin_tags,
            is_system_pick, is_visible_to_alumni, comments_enabled, display_order, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'selected', ?, 'صادق (مدیر ارشد سامانه)', ?, ?, ?, ?, 1, 1, 1, ?, 1)`,
          [
            rulingIdBuf,
            r.title,
            r.courtBranch,
            r.judgeName,
            r.rulingDate,
            r.caseType,
            r.caseTypeTitle,
            r.summary,
            JSON.stringify(r.legalPrinciples),
            r.fullRulingText,
            adminIdBuf,
            r.likesCount,
            JSON.stringify(r.keywords),
            JSON.stringify(r.publicLabels),
            JSON.stringify(['منتخب دبیرخانه علمی', 'تاییدشده توسط ادمین']),
            r.displayOrder,
          ]
        );

        for (const d of r.discussions) {
          await p.query(
            `INSERT INTO ruling_discussions (
              id, ruling_id, author_id, author_name, author_role_title, comment, is_featured
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              toIdBuffer(generateUUIDv7()),
              rulingIdBuf,
              d.authorName.includes('۱۳۱۳') ? user1313Buf : user1111Buf,
              d.authorName,
              d.authorRoleTitle,
              d.comment,
              d.isFeatured,
            ]
          );
        }
      }
    }

    // =========================================================================
    // 5. SYNERGY WALL (Rich threads between User 1313 and User 1111 + others)
    // =========================================================================
    const [synCntRows]: any = await p.query(`SELECT COUNT(*) AS cnt FROM synergy_posts`);
    if (Number(synCntRows?.[0]?.cnt || 0) < 6) {
      const seedSynergyThreads = [
        {
          ownerBuf: user1313Buf,
          authorPseudonym: 'قاضی پژوهنده (کاربری ۱۳۱۳)',
          isAnonymous: 0,
          title: 'استعلام رویه شعب تجدیدنظر در خصوص توقیف رمزارز در اجرای احکام مدنی',
          content:
            'سلام و عرض ادب خدمت همکاران گرامی. در پرونده‌ای محکوم‌له تقاضای توقیف موجودی تتر و بیت‌کوین محکوم‌علیه در یکی از صرافی‌های داخلی را نموده است. آیا همکاران محترم تجربه عملی در نحوه مکاتبه با پلیس فتا یا بانک مرکزی جهت مسدودسازی آنی و تبدیل به ریال در مرحله اجرای حکم دارند؟ ممنون می‌شوم راهنمایی بفرمایید.',
          provinceOrCity: 'تهران',
          category: 'administrative_help',
          categoryTitle: 'همکاری و استعلام اداری-قضایی',
          isEmpathy: 0,
          urgency: 'فوری',
          status: 'open',
          responses: [
            {
              responderPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
              message:
                'علیکم السلام همکار ارجمند (جناب ۱۳۱۳). بله، ما ماه گذشته دقیقاً مشابه همین پرونده را در اجرای احکام داشتیم. بهترین و سریع‌ترین مسیر، صدور دستور قضایی مستقیم خطاب به شرکت ثبت‌شده صاحب امتیاز صرافی داخلی (با قید کد ملی محکوم‌علیه) جهت مسدودسازی کیف‌پول ریالی و رمزارزی و انتقال معادل ریالی به حساب سپرده دادگستری است.',
              isPrivate: 0,
              contactShared: 'داخلی شعبه ۴۰۲ · ۰۹۱۲۱۱۱۴۴۵۵',
            },
            {
              responderPseudonym: 'قاضی پژوهنده (کاربری ۱۳۱۳)',
              message:
                'بسیار سپاسگزارم استاد ۱۱۱۱ بزرگوار از راهنمایی دقیق شما. اگر نمونه متن دستور قضایی ابلاغ‌شده به صرافی را داشته باشید که در پیام خصوصی یا کارتابل ارسال بفرمایید بی‌نهایت ممنون می‌شوم.',
              isPrivate: 0,
              contactShared: 'کاربری ۱۳۱۳ · شعبه حقوقی',
            },
            {
              responderPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
              message:
                'خواهش می‌کنم، تصویر نمونه نامه اجرای احکام و فهرست شناسه ملی صرافی‌های مجاز را برایتان آماده کردم؛ هر زمان تماس بگیرید در خدمتم.',
              isPrivate: 1,
              contactShared: 'شماره مستقیم تلگرام/ایتا: ۰۹۱۲۱۱۱۴۴۵۵',
            },
          ],
        },
        {
          ownerBuf: user1313Buf,
          authorPseudonym: 'همکار قضایی (کاربری ۱۳۱۳)',
          isAnonymous: 0,
          title: 'معرفی کارشناس رسمی خبره در زمینه اصالت‌سنجی خط، امضا و قدمت جوهر',
          content:
            'با سلام؛ در یک پرونده سنگین ابطال مبایعه‌نامه عادی با ادعای سفیدامضا بودن و تقدم تاریخ تحریر متن بر امضا، هیئت سه‌نفره نظریه مبهمی داده‌اند و نیاز به ارجاع به هیئت پنج‌نفره با حضور کارشناسان طراز اول تشخیص اصالت خط و قدمت‌سنجی شیمیایی جوهر در تهران یا قم داریم. لطفاً اساتید مجرب این حوزه را معرفی فرمایید.',
          provinceOrCity: 'قم',
          category: 'expert_referral',
          categoryTitle: 'معرفی کارشناس و مشاور تخصصی',
          isEmpathy: 0,
          urgency: 'فوری',
          status: 'open',
          responses: [
            {
              responderPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
              message:
                'سلام بر همکار گرامی (۱۳۱۳). در کانون کارشناسان رسمی استان تهران، جناب مهندس بهرامی‌نسب و سرهنگ بازنشسته رضایی در آزمایشگاه تشخیص اصالت اسناد، تجهیزات طیف‌سنجی قدمت جوهر دارند و نظریاتشان بسیار مستدل و علمی است.',
              isPrivate: 0,
              contactShared: 'تلفن هماهنگی کانون: ۰۲۱۸۸۷۷۶۶۵۵',
            },
            {
              responderPseudonym: 'قاضی علیرضا حسینی',
              message:
                'علاوه بر فرمایش جناب ۱۱۱۱، در قرار کارشناسی حتماً قید بفرمایید که آزمایش کروماتوگرافی جوهر با اخذ رضایت کتبی ارائه کننده سند انجام شود تا بعداً ایراد تخریب سند مطرح نگردد.',
              isPrivate: 0,
              contactShared: 'شعبه ۱۲ تجدیدنظر',
            },
          ],
        },
        {
          ownerBuf: user1111Buf,
          authorPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
          isAnonymous: 0,
          title: 'فراخوان تشکیل حلقه علمی نقد آراء وحدت رویه دیوان عالی کشور (ویژه نیم‌سال بهار)',
          content:
            'با احترام خدمت فضلا و قضات دانش‌آموخته؛ قصد داریم جلسات دوهفته‌یک‌بار نقد و بررسی فقهی آراء وحدت رویه سال ۱۴۰۴ را به صورت ترکیبی (حضوری در قم و آنلاین برای همکاران شهرستان) برگزار کنیم. دوستانی که تمایل به ارائه پرونده‌های چالشی شعب خود دارند اعلام آمادگی فرمایند.',
          provinceOrCity: 'سراسری',
          category: 'scholarly_circle',
          categoryTitle: 'هم‌اندیشی علمی و پژوهشی',
          isEmpathy: 0,
          urgency: 'عادی',
          status: 'open',
          responses: [
            {
              responderPseudonym: 'قاضی پژوهنده (کاربری ۱۳۱۳)',
              message:
                'سلام و خداقوت خدمت جناب ۱۱۱۱ عزیز. ابتکار فوق‌العاده‌ای است! بنده با کمال میل در جلسات شرکت می‌کنم و دو پرونده چالشی در موضوع «قانون الزام به ثبت رسمی معاملات اموال غیرمنقول» جهت طرح در جلسه اول آماده دارم.',
              isPrivate: 0,
              contactShared: 'کاربری ۱۳۱۳ · ۰۹۱۲۳۳۳۱۳۱۳',
            },
            {
              responderPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
              message:
                'بسیار عالی جناب ۱۳۱۳ گرامی؛ نام شما را به عنوان ارائه‌دهنده نشست افتتاحیه ثبت کردم. زمان‌بندی دقیق در تقویم داشبورد درج خواهد شد.',
              isPrivate: 0,
            },
          ],
        },
        {
          ownerBuf: user1313Buf,
          authorPseudonym: 'دانش‌آموخته نخبه (کاربری ۱۳۱۳)',
          isAnonymous: 0,
          title: 'درخواست منابع تکمیلی و نمونه سوالات مصاحبه علمی ترفیع پایه و تغییر سمت قضایی',
          content:
            'دوستان و اساتید بزرگوار سلام؛ ماه آینده نوبت ارزیابی و مصاحبه علمی جهت ارتقای سمت به مستشاری دادگاه تجدیدنظر دارم. اگر جزوات جمع‌بندی‌شده از آراء اصراری اخیر یا نکات کلیدی کمیسیون نقل و انتقالات و ترفیعات را در اختیار دارید لطفاً به اشتراک بگذارید.',
          provinceOrCity: 'تهران',
          category: 'career_guidance',
          categoryTitle: 'تجارب شغلی و مسیر قضایی',
          isEmpathy: 0,
          urgency: 'عادی',
          status: 'resolved',
          responses: [
            {
              responderPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
              message:
                'جناب ۱۳۱۳ عزیز، تبریک پیشاپیش بابت ترفیع پایه. بنده جزوه چکیده ۱۲۰ رأی وحدت رویه پرکاربرد به انضمام نکات آیین دادرسی مدنی و کیفری که در مصاحبه مستشاری پرسیده می‌شود را به صورت فایل PDF آماده دارم. همچنین پیشنهاد می‌کنم یک نوبت در بخش «مشاوره تخصصی شغلی» با استاد طباطبایی رزرو بفرمایید.',
              isPrivate: 0,
              contactShared: 'ارسال فایل از طریق کارتابل: کاربر ۱۱۱۱',
            },
            {
              responderPseudonym: 'دانش‌آموخته نخبه (کاربری ۱۳۱۳)',
              message:
                'بی‌نهایت ممنونم جناب ۱۱۱۱، فایل‌ها به دستم رسید و نوبت مشاوره تخصصی را هم رزرو کردم. خیر دنیا و آخرت نصیبتان باد.',
              isPrivate: 0,
            },
          ],
        },
        {
          ownerBuf: user1111Buf,
          authorPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
          isAnonymous: 0,
          title: 'همفکری فقهی درباره شرط «سقوط کافه خیارات حتی خیار غبن افحش» در قراردادهای چاپی',
          content:
            'در بسیاری از مبایعه‌نامه‌های پیش‌فرض بنگاه‌های معاملاتی، عبارت «اسقاط کافه خیارات ولو خیار غبن فاحش و افحش» به صورت چاپی درج می‌شود بدون اینکه طرفین توجه تفصیلی به مرتبه افحش داشته باشند. نظر فقهی و رویه قضایی شعب شما در پذیرش یا عدم پذیرش دعوای فسخ به استناد غبن افحش چیست؟',
          provinceOrCity: 'اصفهان',
          category: 'jurisprudence_debate',
          categoryTitle: 'مباحثه فقهی و رویه قضایی',
          isEmpathy: 0,
          urgency: 'عادی',
          status: 'open',
          responses: [
            {
              responderPseudonym: 'قاضی پژوهنده (کاربری ۱۳۱۳)',
              message:
                'سلام جناب ۱۱۱۱. در شعبه ما با استناد به نظریه مشهور فقهای معاصر (از جمله حضرت امام و آیت‌الله بهجت) که شرط سقوط خیار غبن را منصرف از مراتب غیرمتعارف و افحش (مثلاً اختلاف قیمت بیش از ۵۰ درصد) می‌دانند و بر مبنای شرط بنایی تعادل عوضین، در صورتی که شرط چاپی بوده و تصریح عددی نشده باشد، حق فسخ را می‌پذیریم.',
              isPrivate: 0,
            },
            {
              responderPseudonym: 'قاضی علیرضا حسینی',
              message:
                'استدلال همکار محترم ۱۳۱۳ کاملاً منطبق با روح عدالت معاوضی است؛ رأی وحدت رویه اخیر هم در موارد تدلیس و غبن خارج از متعارف همین مسیر را تقویت کرده است.',
              isPrivate: 0,
            },
          ],
        },
        {
          ownerBuf: user1313Buf,
          authorPseudonym: 'قاضی پژوهنده (کاربری ۱۳۱۳)',
          isAnonymous: 0,
          title: 'همیاری جهت اسکان کوتاه‌مدت پژوهشی در مشهد مقدس برای دسترسی به کتابخانه آستان قدس',
          content:
            'سلام خدمت همکاران عزیز؛ هفته اول خردادماه جهت مقابله نسخ خطی رساله فقه القضاء به مدت ۴ روز عازم مشهد مقدس هستم. آیا از ظرفیت زائرسرای مجتمع در خیابان شیرازی یا اقامتگاه‌های طرف قرارداد بخش رفاهیات در این تاریخ امکان استفاده فوری وجود دارد؟',
          provinceOrCity: 'مشهد',
          category: 'welfare_assistance',
          categoryTitle: 'همیاری رفاهی و اسکان',
          isEmpathy: 1,
          urgency: 'عادی',
          status: 'open',
          responses: [
            {
              responderPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
              message:
                'سلام جناب ۱۳۱۳ عزیز؛ بله! اگر از طریق بخش «راهبری پژوهش» درخواست اسکان علمی ثبت بفرمایید یا در بخش «رفاهیات -> اقامتگاه و زائرسرا» رزرو مشهد را انتخاب کنید، سهمیه ویژه پژوهشگران خارج از نوبت قرعه‌کشی تایید می‌شود.',
              isPrivate: 0,
              contactShared: 'داخلی واحد رفاه و پژوهش: ۱۱۸',
            },
          ],
        },
        {
          ownerBuf: userHosseiniBuf,
          authorPseudonym: 'قاضی دادگاه عمومی (تهران)',
          isAnonymous: 1,
          title: 'تبادل تجربه در مدیریت حجم بالای پرونده‌های ارجاعی و حفظ آرامش خانواده',
          content:
            'همکاران گرامی، با افزایش ورودی پرونده‌های شعب حقوقی و ساعت کاری طولانی تا عصر، گاهی خستگی ذهنی به فضای منزل منتقل می‌شود. شما چه برنامه‌ای برای تفکیک ذهن از پرونده‌ها پس از خروج از مجتمع قضایی دارید؟',
          provinceOrCity: 'تهران',
          category: 'empathy_support',
          categoryTitle: 'همدلی و تجربیات زیسته قضایی',
          isEmpathy: 1,
          urgency: 'عادی',
          status: 'open',
          responses: [
            {
              responderPseudonym: 'استاد محقق (کاربری ۱۱۱۱)',
              message:
                'همکار گرامی، پیاده‌روی ۲۰ دقیقه‌ای بعد از خروج از دادگستری، عدم مطالعه لوایح در منزل و شرکت در کارگاه‌های تاب‌آوری شغلی مرکز مشاوره مجتمع به بنده بسیار کمک کرده است.',
              isPrivate: 0,
            },
            {
              responderPseudonym: 'قاضی پژوهنده (کاربری ۱۳۱۳)',
              message:
                'کاملاً درک می‌کنم؛ پیشنهاد می‌کنم حتماً از برنامه «اردوی فرهنگی و سیاحتی خانواده» که در بخش تفریحی و گردشگری رفاهیات فعال شده هم برای آخر هفته استفاده بفرمایید، فضای بسیار بانشاطی برای خانواده‌هاست.',
              isPrivate: 0,
            },
          ],
        },
      ];

      for (const th of seedSynergyThreads) {
        const postIdStr = generateUUIDv7();
        const postIdBuf = toIdBuffer(postIdStr);
        const postToken = sha256Hex(`synergy_post_${postIdStr}`);

        await p.query(
          `INSERT INTO synergy_posts (
            id, post_token, author_pseudonym, is_anonymous, title, content,
            province_or_city, category, category_title, is_empathy, urgency, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            postIdBuf,
            postToken,
            th.authorPseudonym,
            th.isAnonymous,
            th.title,
            th.content,
            th.provinceOrCity,
            th.category,
            th.categoryTitle,
            th.isEmpathy,
            th.urgency,
            th.status,
          ]
        );

        try {
          await p.query(
            `INSERT IGNORE INTO wall_ownership (post_id, user_id) VALUES (?, ?)`,
            [postIdBuf, th.ownerBuf]
          );
        } catch {}

        for (const resp of th.responses) {
          const respIdStr = generateUUIDv7();
          const respIdBuf = toIdBuffer(respIdStr);
          const respToken = sha256Hex(`synergy_resp_${respIdStr}`);
          await p.query(
            `INSERT INTO synergy_responses (
              id, post_id, response_token, responder_pseudonym, message, is_private, contact_shared
            ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              respIdBuf,
              postIdBuf,
              respToken,
              resp.responderPseudonym,
              resp.message,
              resp.isPrivate,
              resp.contactShared || null,
            ]
          );
        }
      }
    }

    // =========================================================================
    // 6. RESEARCH MENTORSHIPS, CONSULTANTS & RECREATION PROGRAMS
    // =========================================================================
    const [resCntRows]: any = await p.query(
      `SELECT COUNT(*) AS cnt FROM research_mentorships WHERE deleted_at IS NULL`
    );
    if (Number(resCntRows?.[0]?.cnt || 0) < 4) {
      const seedResearch = [
        {
          applicantBuf: user1313Buf,
          applicantName: 'قاضی پژوهنده (کاربر ۱۳۱۳)',
          thesisTitle: 'مبانی فقهی و حقوقی اعتبارسنجی ادله دیجیتال و قراردادهای هوشمند در دادرسی اسلامی',
          field: 'فقه القضاء و حقوق خصوصی',
          supervisorProfessor: 'آیت‌الله دکتر سیدمحمدحسین طباطبایی',
          advisorProfessor: 'دکتر محمودرضا علوی‌نژاد',
          grantAmount: 45000000,
          status: 'در حال تدوین و راهنمایی',
          researchCategory: 'thesis',
          serviceScope: 'full_mentorship',
          deliveryMode: 'hybrid',
          accommodationRequested: 1,
          accommodationCity: 'قم',
          briefSummary:
            'تبیین ضوابط فقهی حجیت امضاهای رمزنگاری‌شده، اسناد بلاک‌چینی و نحوه استناد قاضی به گزارش‌های فنی دیجیتال در پرتو علم قاضی و امارات قضایی.',
          targetInstitution: 'پژوهشگاه قوه قضائیه و حوزه علمیه قم',
          adminNote: 'پروپوزال در شورای علمی تصویب و قسط اول گرنت پژوهشی تخصیص یافت.',
        },
        {
          applicantBuf: user1111Buf,
          applicantName: 'استاد محقق (کاربر ۱۱۱۱)',
          thesisTitle: 'آسیب‌شناسی فقهی و قضایی دعاوی ورشکستگی به تقصیر و تقلب در شرکت‌های تجاری',
          field: 'حقوق تجارت و فقه معاملات',
          supervisorProfessor: 'استاد حاج شیخ مرتضی انصاری‌فر',
          advisorProfessor: 'دکتر جواد کاظمی‌پور',
          grantAmount: 50000000,
          status: 'آماده دفاع نهایی',
          researchCategory: 'book',
          serviceScope: 'full_mentorship',
          deliveryMode: 'in_person',
          accommodationRequested: 1,
          accommodationCity: 'مشهد',
          briefSummary:
            'بررسی تطبیقی احکام مفلس و حجر در فقه امامیه با مقررات تصفیه امور ورشکستگی و ابطال معاملات دوران توقف تاجر.',
          targetInstitution: 'مرکز تحقیقات فقهی قوه قضائیه',
          adminNote: 'اثر جهت چاپ در سلسله انتشارات رسمی مجمع تایید گردید.',
        },
        {
          applicantBuf: userHosseiniBuf,
          applicantName: 'قاضی علیرضا حسینی',
          thesisTitle: 'مسئولیت مدنی ناشی از خطای سامانه های هوش مصنوعی در تشخیص پزشکی و خودروهای خودران',
          field: 'مسئولیت مدنی و فقه فناوری',
          supervisorProfessor: 'دکتر سیدمحمدحسین طباطبایی',
          advisorProfessor: 'دکتر محمودرضا علوی‌نژاد',
          grantAmount: 35000000,
          status: 'تایید پروپوزال و تعیین استاد راهنما',
          researchCategory: 'article',
          serviceScope: 'partial_mentorship',
          deliveryMode: 'online',
          accommodationRequested: 0,
          accommodationCity: '',
          briefSummary:
            'تحلیل قواعد اتلاف و تسبیب در فرضی که تصمیم автоном الگوریتم هوش مصنوعی منجر به ایراد خسارت بدنی یا مالی گردد.',
          targetInstitution: 'فصلنامه علمی-پژوهشی فقه و حقوق',
          adminNote: 'استاد راهنما تعیین و جلسات مشاوره برخط هماهنگ شد.',
        },
      ];

      for (const rm of seedResearch) {
        await p.query(
          `INSERT INTO research_mentorships (
            id, applicant_id, applicant_name, thesis_title, field, supervisor_professor,
            advisor_professor, grant_amount, status, research_category, service_scope,
            delivery_mode, accommodation_requested, accommodation_city, brief_summary,
            target_institution, description, admin_note, reviewed_by, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'صادق (مدیر ارشد سامانه)', 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            rm.applicantBuf,
            rm.applicantName,
            rm.thesisTitle,
            rm.field,
            rm.supervisorProfessor,
            rm.advisorProfessor,
            rm.grantAmount,
            rm.status,
            rm.researchCategory,
            rm.serviceScope,
            rm.deliveryMode,
            rm.accommodationRequested,
            rm.accommodationCity,
            rm.briefSummary,
            rm.targetInstitution,
            rm.briefSummary,
            rm.adminNote,
          ]
        );
      }
    }

    // Consultants: Ensure at least 4 male professors across specialized_career & general
    const [consultantsCntRows]: any = await p.query(
      `SELECT COUNT(*) AS cnt FROM consultants WHERE deleted_at IS NULL`
    );
    if (Number(consultantsCntRows?.[0]?.cnt || 0) < 4) {
      const extraConsultants = [
        {
          name: 'استاد حاج شیخ مرتضی انصاری‌فر',
          title: 'رئیس شعبه دیوان عالی کشور و مشاور عالی مسیر قضایی',
          specialty: 'مشاوره ترفیع پایه، کمیسیون نقل و انتقالات و نگارش آراء قضایی',
          bio: 'دارای ۳۰ سال سابقه قضاوت در محاکم تجدیدنظر و دیوان عالی کشور، ممتحن کمیسیون اختبار و مشاور تخصصی هدایت شغلی قضات.',
          experienceYears: 30,
          availability: 'یکشنبه‌ها و سه‌شنبه‌ها ساعت ۱۵ الی ۱۹',
          counselingType: 'specialized_career',
          academicRank: 'استاد تمام سطح عالی حوزه و قاضی دیوان عالی',
          fee: 0,
          subsidyNotice: 'رایگان با یارانه ۱۰۰٪ ویژه دانش‌آموختگان و قضات عضو',
        },
        {
          name: 'دکتر سیداحمد علوی',
          title: 'متخصص روانشناسی بالینی، مشاور خانواده و مدیریت استرس شغلی',
          specialty: 'تحکیم خانواده، زوج‌درمانی، تاب‌آوری شغلی و پیشگیری از فرسودگی قضایی',
          bio: 'دکتری تخصصی روانشناسی بالینی با ۱۸ سال تجربه مشاوره تخصصی ویژه قضات، اساتید و خانواده‌های محترم با تضمین محرمانگی کامل.',
          experienceYears: 18,
          availability: 'شنبه‌ها، دوشنبه‌ها و چهارشنبه‌ها ساعت ۱۴ الی ۲۰',
          counselingType: 'general',
          academicRank: 'دانشیار گروه روانشناسی بالینی',
          fee: 350000,
          subsidyNotice: '۷۰٪ یارانه مرکز اعمال شده است',
        },
      ];

      for (const c of extraConsultants) {
        await p.query(
          `INSERT INTO consultants (
            id, name, title, specialty, bio, experience_years, availability,
            counseling_type, is_active, academic_rank, fee, subsidy_notice,
            schedule_slots, specialties, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            c.name,
            c.title,
            c.specialty,
            c.bio,
            c.experienceYears,
            c.availability,
            c.counselingType,
            c.academicRank,
            c.fee,
            c.subsidyNotice,
            JSON.stringify(['۱۵:۰۰ - ۱۶:۰۰', '۱۶:۱۵ - ۱۷:۱۵', '۱۷:۳۰ - ۱۸:۳۰']),
            JSON.stringify([c.specialty]),
          ]
        );
      }
    }

    // Recreation Programs: Ensure at least 3 diverse programs
    const [recCntRows]: any = await p.query(
      `SELECT COUNT(*) AS cnt FROM welfare_recreation_programs WHERE deleted_at IS NULL`
    );
    if (Number(recCntRows?.[0]?.cnt || 0) < 3) {
      const extraPrograms = [
        {
          title: 'کاروان زیارتی و علمی مشهد مقدس (اقامت در مهمانسرای ویژه مجتمع)',
          programType: 'تور زیارتی و علمی',
          destination: 'مشهد مقدس · جوار حرم مطهر رضوی',
          summary: '۴ روز و ۳ شب اقامت فول‌برد به همراه نشست علمی در کتابخانه مرکزی آستان قدس رضوی',
          description:
            'برنامه زیارتی-علمی ویژه دانش‌آموختگان و خانواده محترم شامل بلیت قطار ۵ ستاره فدک، اسکان در سوئیت‌های مجهز مهمانسرای مجتمع در فاصله ۵ دقیقه‌ای حرم مطهر و بازدید اختصاصی از گنجینه نسخ خطی فقهی.',
          scheduleText: 'حرکت چهارشنبه شب · بازگشت یکشنبه صبح',
          startDate: '۱۴۰۵/۰۳/۱۲',
          endDate: '۱۴۰۵/۰۳/۱۵',
          registrationDeadline: '۱۴۰۵/۰۳/۰۵',
          capacity: 60,
          registeredCount: 34,
          isFree: 0,
          feeAmount: 1950000,
          registrationMethod: 'both',
          displayOrder: 2,
        },
        {
          title: 'سهمیه استخر، مجموعه ورزشی و تندرستی ویژه اعضای مجتمع (نیم‌سال بهار)',
          programType: 'ورزشی و تندرستی',
          destination: 'مجموعه فرهنگی ورزشی الغدیر (قم و تهران)',
          summary: '۲۰ جلسه استفاده رایگان از استخر، سونا، سالن بدنسازی و تنیس روی میز ویژه اعضا',
          description:
            'در راستای حفظ سلامت جسمی و رفع خستگی ناشی از فعالیت‌های قضایی و پژوهشی، کارت اشتراک ۲۰ جلسه‌ای مجموعه‌های ورزشی طرف قرارداد به صورت رایگان به اعضای رسمی اختصاص می‌یابد.',
          scheduleText: 'سانس‌های اختصاصی پنج‌شنبه و جمعه و عصر روزهای زوج',
          startDate: '۱۴۰۵/۰۲/۰۱',
          endDate: '۱۴۰۵/۰۶/۳۱',
          registrationDeadline: '۱۴۰۵/۰۴/۳۱',
          capacity: 200,
          registeredCount: 112,
          isFree: 1,
          feeAmount: 0,
          registrationMethod: 'direct_free',
          displayOrder: 3,
        },
      ];

      for (const prog of extraPrograms) {
        await p.query(
          `INSERT INTO welfare_recreation_programs (
            id, title, program_type, destination, summary, description, schedule_text,
            start_date, end_date, registration_deadline, capacity, registered_count,
            is_free, fee_amount, registration_method, payment_instructions,
            is_active, display_order, version
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'پس از ثبت‌نام، معرفی‌نامه و کد رهگیری در پنل صادر می‌شود.', 1, ?, 1)`,
          [
            toIdBuffer(generateUUIDv7()),
            prog.title,
            prog.programType,
            prog.destination,
            prog.summary,
            prog.description,
            prog.scheduleText,
            prog.startDate,
            prog.endDate,
            prog.registrationDeadline,
            prog.capacity,
            prog.registeredCount,
            prog.isFree,
            prog.feeAmount,
            prog.registrationMethod,
            prog.displayOrder,
          ]
        );
      }
    }

    // =========================================================================
    // 8. SAMPLE COURSE DISCOUNTS, ENROLLMENTS, INSTALLMENTS & RECEIPT FILES
    // =========================================================================
    try {
      const [mainCourses]: any = await p.query(
        `SELECT id, title, price FROM courses WHERE is_deleted = 0 AND deleted_at IS NULL AND course_scope = 'specialized' AND price > 1000000 ORDER BY price DESC LIMIT 1`
      );
      if (mainCourses && mainCourses.length > 0) {
        const targetCourse = mainCourses[0];
        const targetCourseBuf = toIdBuffer(targetCourse.id);
        const [existingEnrCnt]: any = await p.query(
          `SELECT COUNT(*) AS cnt FROM course_enrollments WHERE course_id = ?`,
          [targetCourseBuf]
        );
        if (Number(existingEnrCnt?.[0]?.cnt || 0) === 0) {
          // Ensure sample receipt files exist on disk in private course_receipts folder
          const receiptsDir = storageConfig.categories.course_receipt.path;
          fs.mkdirSync(receiptsDir, { recursive: true });

          const createSampleReceiptSvg = (bank: string, tracking: string, amountStr: string, payer: string, dateStr: string) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420" direction="rtl">
  <rect width="640" height="420" rx="18" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
  <rect x="24" y="24" width="592" height="64" rx="12" fill="#065f46"/>
  <text x="590" y="64" font-family="Tahoma, sans-serif" font-size="20" font-weight="bold" fill="#ffffff" text-anchor="end">رسید رسمی انتقال وجه پایا / کارت‌به‌کارت — ${bank}</text>
  <text x="580" y="130" font-family="Tahoma, sans-serif" font-size="16" fill="#334155" text-anchor="end">پرداخت‌کننده: ${payer}</text>
  <text x="580" y="168" font-family="Tahoma, sans-serif" font-size="16" fill="#334155" text-anchor="end">ذی‌نفع: مرکز آموزش و پژوهش دانش‌آموختگان فقه و قضا</text>
  <text x="580" y="206" font-family="Tahoma, sans-serif" font-size="18" font-weight="bold" fill="#047857" text-anchor="end">مبلغ واریزی: ${amountStr} تومان</text>
  <text x="580" y="244" font-family="Tahoma, sans-serif" font-size="15" fill="#475569" text-anchor="end">شماره پیگیری / ارجاع: ${tracking}</text>
  <text x="580" y="280" font-family="Tahoma, sans-serif" font-size="15" fill="#475569" text-anchor="end">تاریخ تراکنش: ${dateStr}</text>
  <rect x="44" y="314" width="552" height="72" rx="10" fill="#ecfdf5" stroke="#a7f3d0"/>
  <text x="320" y="356" font-family="Tahoma, sans-serif" font-size="15" font-weight="bold" fill="#065f46" text-anchor="middle">تراکنش با موفقیت در شبکه شتاب / پایا ثبت گردید</text>
</svg>`;

          const receipt1Name = 'sample_receipt_melli_1405.svg';
          const receipt2Name = 'sample_receipt_mellat_pending.svg';
          const receipt3Name = 'sample_receipt_saderat_inst2.svg';
          fs.writeFileSync(
            path.join(receiptsDir, receipt1Name),
            createSampleReceiptSvg('بانک ملی ایران', 'TRX-9482103', '۳,۶۰۰,۰۰۰', 'تست 2 کاربر', '۱۴۰۵/۰۲/۱۰'),
            'utf8'
          );
          fs.writeFileSync(
            path.join(receiptsDir, receipt2Name),
            createSampleReceiptSvg('بانک ملت (کارت‌به‌کارت)', 'TRX-9510442', '۴,۸۰۰,۰۰۰', 'علی (دانش‌آموخته نخبه)', '۱۴۰۵/۰۲/۱۲'),
            'utf8'
          );
          fs.writeFileSync(
            path.join(receiptsDir, receipt3Name),
            createSampleReceiptSvg('بانک صادرات ایران', 'TRX-INST-7721', '۱,۲۰۰,۰۰۰', 'قاضی علیرضا حسینی', '۱۴۰۵/۰۲/۲۸'),
            'utf8'
          );

          // Ensure FEQH25 discount code exists
          let discountIdBuf: Buffer | null = null;
          const [discRows]: any = await p.query(
            `SELECT id FROM course_discount_codes WHERE code = 'FEQH25' AND deleted_at IS NULL LIMIT 1`
          );
          if (discRows && discRows.length > 0) {
            discountIdBuf = toIdBuffer(discRows[0].id);
          } else {
            discountIdBuf = toIdBuffer(generateUUIDv7());
            await p.query(
              `INSERT INTO course_discount_codes (
                id, code, title, description, discount_category, value_type, discount_value,
                course_id, max_uses, per_user_limit, used_count, is_active, created_by_name, scope, version
              ) VALUES (?, 'FEQH25', 'تخفیف ۲۵ درصدی ویژه دانش‌آموختگان', 'اعمال ۲۵ درصد تخفیف شهریه دوره‌های تخصصی', 'percentage', 'percent', 25, NULL, 100, 1, 2, 1, 'صادق (مدیر ارشد سامانه)', 'specialized', 1)`,
              [discountIdBuf]
            );
          }

          const coursePrice = Math.max(0, Number(targetCourse.price || 4800000));
          const discount25 = Math.round(coursePrice * 0.25);
          const discountedPrice = Math.max(0, coursePrice - discount25);
          const instAmount = Math.round(discountedPrice / 3);

          const userAli = findUser('ALI') || userHosseini;
          const userAliBuf = userAli ? toIdBuffer(userAli.id) : userHosseiniBuf;

          // Enrollment 1: Installment + Discount Code FEQH25 + Mixed Payments (Online Inst1 Paid, Receipt Inst2 Awaiting, Inst3 Pending)
          const enr1Id = toIdBuffer(generateUUIDv7());
          await p.query(
            `INSERT INTO course_enrollments (
              id, course_id, course_title, user_id, user_name, user_national_id, user_phone, user_role_title,
              payment_method, payment_status, payment_plan_type, discount_code, discount_amount,
              original_amount, final_total_amount, amount_paid, tracking_code, receipt_bank_name,
              receipt_date, receipt_file_url, admin_note, reviewed_by, reviewed_at, class_status, version
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'قاضی عضو و دانش‌آموخته', 'online_gateway', 'confirmed', 'installment', 'FEQH25', ?, ?, ?, ?, 'SHP-8841205', 'درگاه پرداخت شاپرک', '۱۴۰۵/۰۲/۰۸', NULL, 'پیش‌پرداخت قسط اول از درگاه آنلاین تسویه شد', 'سیستم شاپرک', CURRENT_TIMESTAMP(3), 'active', 1)`,
            [
              enr1Id,
              targetCourseBuf,
              targetCourse.title,
              userHosseiniBuf,
              userHosseini?.full_name || 'قاضی علیرضا حسینی',
              '1234567890',
              '09121234567',
              discount25,
              coursePrice,
              discountedPrice,
              instAmount,
            ]
          );

          await p.query(
            `INSERT INTO course_installments (
              id, enrollment_id, course_id, course_title, user_id, user_name, user_phone, user_national_id,
              installment_number, title, amount, due_date_iso, due_date_jalali, status,
              payment_method, tracking_code, receipt_file_url, receipt_bank_name, receipt_date, paid_at, reviewed_by, reviewed_at, version
            ) VALUES
            (?, ?, ?, ?, ?, ?, '09121234567', '1234567890', 1, 'قسط اول (پیش‌پرداخت)', ?, '2026-04-28', '۱۴۰۵/۰۲/۰۸', 'paid', 'online_gateway', 'SHP-8841205', NULL, 'درگاه پرداخت شاپرک', '۱۴۰۵/۰۲/۰۸', CURRENT_TIMESTAMP(3), 'سیستم شاپرک', CURRENT_TIMESTAMP(3), 1),
            (?, ?, ?, ?, ?, ?, '09121234567', '1234567890', 2, 'قسط دوم', ?, '2026-05-18', '۱۴۰۵/۰۲/۲۸', 'awaiting_verification', 'bank_receipt', 'TRX-INST-7721', ?, 'بانک صادرات ایران', '۱۴۰۵/۰۲/۲۸', CURRENT_TIMESTAMP(3), NULL, NULL, 1),
            (?, ?, ?, ?, ?, ?, '09121234567', '1234567890', 3, 'قسط سوم (تسویه نهایی)', ?, '2026-06-18', '۱۴۰۵/۰۳/۲۸', 'pending', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1)`,
            [
              toIdBuffer(generateUUIDv7()), enr1Id, targetCourseBuf, targetCourse.title, userHosseiniBuf, userHosseini?.full_name || 'قاضی علیرضا حسینی', instAmount,
              toIdBuffer(generateUUIDv7()), enr1Id, targetCourseBuf, targetCourse.title, userHosseiniBuf, userHosseini?.full_name || 'قاضی علیرضا حسینی', instAmount, `/api/storage/private/course_receipts/${receipt3Name}`,
              toIdBuffer(generateUUIDv7()), enr1Id, targetCourseBuf, targetCourse.title, userHosseiniBuf, userHosseini?.full_name || 'قاضی علیرضا حسینی', Math.max(0, discountedPrice - instAmount * 2),
            ]
          );

          // Enrollment 2: Bank Receipt + Discount Code FEQH25 + Confirmed with Receipt File
          const enr2Id = toIdBuffer(generateUUIDv7());
          await p.query(
            `INSERT INTO course_enrollments (
              id, course_id, course_title, user_id, user_name, user_national_id, user_phone, user_role_title,
              payment_method, payment_status, payment_plan_type, discount_code, discount_amount,
              original_amount, final_total_amount, amount_paid, tracking_code, receipt_bank_name,
              receipt_date, receipt_file_url, admin_note, reviewed_by, reviewed_at, class_status, version
            ) VALUES (?, ?, ?, ?, ?, '1313', '09121313131', 'دانش‌آموخته پژوهشگر', 'bank_receipt', 'confirmed', 'full', 'FEQH25', ?, ?, ?, ?, 'TRX-9482103', 'بانک ملی ایران (پایا)', '۱۴۰۵/۰۲/۱۰', ?, 'فیش واریزی استعلام و تایید گردید.', 'صادق (مدیر ارشد سامانه)', CURRENT_TIMESTAMP(3), 'active', 1)`,
            [
              enr2Id,
              targetCourseBuf,
              targetCourse.title,
              user1313Buf,
              user1313?.full_name || 'تست 2 کاربر',
              discount25,
              coursePrice,
              discountedPrice,
              discountedPrice,
              `/api/storage/private/course_receipts/${receipt1Name}`,
            ]
          );

          // Record discount usages
          await p.query(
            `INSERT INTO course_discount_usages (
              id, discount_id, code, course_id, course_title, enrollment_id,
              user_id, user_name, user_national_id, user_phone,
              original_amount, discount_amount, final_amount
            ) VALUES
            (?, ?, 'FEQH25', ?, ?, ?, ?, ?, '1234567890', '09121234567', ?, ?, ?),
            (?, ?, 'FEQH25', ?, ?, ?, ?, ?, '1313', '09121313131', ?, ?, ?)`,
            [
              toIdBuffer(generateUUIDv7()), discountIdBuf, targetCourseBuf, targetCourse.title, enr1Id, userHosseiniBuf, userHosseini?.full_name || 'قاضی علیرضا حسینی', coursePrice, discount25, discountedPrice,
              toIdBuffer(generateUUIDv7()), discountIdBuf, targetCourseBuf, targetCourse.title, enr2Id, user1313Buf, user1313?.full_name || 'تست 2 کاربر', coursePrice, discount25, discountedPrice,
            ]
          );

          // Enrollment 3: Full Online Gateway + No Discount + Confirmed
          await p.query(
            `INSERT INTO course_enrollments (
              id, course_id, course_title, user_id, user_name, user_national_id, user_phone, user_role_title,
              payment_method, payment_status, payment_plan_type, discount_code, discount_amount,
              original_amount, final_total_amount, amount_paid, tracking_code, receipt_bank_name,
              receipt_date, receipt_file_url, admin_note, reviewed_by, reviewed_at, class_status, version
            ) VALUES (?, ?, ?, ?, ?, '1111', '09121111112', 'عضو هیئت علمی', 'online_gateway', 'confirmed', 'full', NULL, 0, ?, ?, ?, 'SHP-7731904', 'درگاه پرداخت شاپرک (بانک ملت)', '۱۴۰۵/۰۲/۱۱', NULL, 'تراکنش آنلاین تاییدشده', 'سیستم شاپرک', CURRENT_TIMESTAMP(3), 'active', 1)`,
            [
              toIdBuffer(generateUUIDv7()),
              targetCourseBuf,
              targetCourse.title,
              user1111Buf,
              user1111?.full_name || 'استاد محقق تست کاربر',
              coursePrice,
              coursePrice,
              coursePrice,
            ]
          );

          // Enrollment 4: Full Bank Receipt + No Discount + Pending Review (with Receipt File)
          await p.query(
            `INSERT INTO course_enrollments (
              id, course_id, course_title, user_id, user_name, user_national_id, user_phone, user_role_title,
              payment_method, payment_status, payment_plan_type, discount_code, discount_amount,
              original_amount, final_total_amount, amount_paid, tracking_code, receipt_bank_name,
              receipt_date, receipt_file_url, admin_note, reviewed_by, reviewed_at, class_status, version
            ) VALUES (?, ?, ?, ?, ?, 'ALI', '09122222222', 'دانش‌آموخته نخبه', 'bank_receipt', 'pending_review', 'full', NULL, 0, ?, ?, ?, 'TRX-9510442', 'بانک ملت (کارت‌به‌کارت)', '۱۴۰۵/۰۲/۱۲', ?, NULL, NULL, NULL, 'active', 1)`,
            [
              toIdBuffer(generateUUIDv7()),
              targetCourseBuf,
              targetCourse.title,
              userAliBuf,
              userAli?.full_name || 'علی (دانش‌آموخته نخبه)',
              coursePrice,
              coursePrice,
              coursePrice,
              `/api/storage/private/course_receipts/${receipt2Name}`,
            ]
          );
        }
      }
    } catch (seedEnrErr: any) {
      logger.warn(`Sample course enrollments seeding skipped/warning: ${seedEnrErr?.message || seedEnrErr}`);
    }

    richSeedExecuted = true;
    logger.info('Rich comprehensive test content verified and seeded in MySQL.');
  } catch (err: any) {
    logger.warn(`Rich content seeder warning: ${err?.message || err}`);
  }
}
