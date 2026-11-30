import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { SynergyPost } from '../../types';
import { ModernMetricCard } from '../common/ModernMetricCard';
import {
  Users2,
  Shield,
  MessageCircle,
  Plus,
  MapPin,
  Search,
  CheckCircle2,
  Send,
  Sparkles,
  BookOpen,
  ThumbsUp,
  X,
  ShieldCheck,
  Lock as LockIcon,
  Check,
  Clock,
} from 'lucide-react';
import { toPersianNumbers } from '../../utils/persianNumbers';

interface ExperienceItem {
  id: string;
  authorId: string;
  authorTitle: string;
  category: 'رویه قضایی' | 'چالش‌های شعبه' | 'پژوهش فقهی' | 'تعاملات اداری';
  title: string;
  summary: string;
  lessonsLearned: string[];
  likesCount: number;
  likedBy: string[];
  createdAt: string;
}

interface ChatMessage {
  id: string;
  senderId: string;
  senderTitle: string;
  text: string;
  timestamp: string;
  isMine: boolean;
}

export const SynergyWallSection: React.FC = () => {
  const {
    currentUser,
    isAlumniPreview,
    synergyPosts,
    createSynergyPost,
    respondToSynergyPost,
    resolveSynergyPost,
  } = useApp();

  const isOfficial =
    !isAlumniPreview &&
    ['admin', 'super_admin', 'alumni_manager', 'supervisor'].includes(currentUser?.role || '');

  // Main Section Tab: 'synergy' vs 'experiences'
  const [mainTab, setMainTab] = useState<'synergy' | 'experiences'>('synergy');

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvince, setSelectedProvince] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [experienceCategory, setExperienceCategory] = useState<string>('all');

  // Modals & Expanded Replies
  const [newSynergyModalOpen, setNewSynergyModalOpen] = useState(false);
  const [newExperienceModalOpen, setNewExperienceModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<SynergyPost | null>(null);
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  // Private Chat Drawer State
  const [privateChatOpen, setPrivateChatOpen] = useState(false);
  const [chatPartnerTitle, setChatPartnerTitle] = useState('');
  const [chatTopic, setChatTopic] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newChatMessage, setNewChatMessage] = useState('');

  // Experiences Library
  const [experiences, setExperiences] = useState<ExperienceItem[]>([
    {
      id: 'exp-1',
      authorId: 'usr-101',
      authorTitle: 'مستشار دادگاه تجدیدنظر · کد عضویتی ۱۰۴',
      category: 'رویه قضایی',
      title: 'رویه قضایی در نحوه استماع گواهی شهود در دعاوی ملکی پیچیده',
      summary:
        'در رسیدگی به پرونده‌های تصرف عدوانی و خلع ید با شهادت شهود، عدم تطبیق دقیق زمان تصرف با مفاد استشهادیه موجب صدور آرای متعارض می‌شد. با استعلام دقیق زمان تصرف و ثبت تعارضات در صورتجلسه، نرخ تجدیدنظرخواهی مجدد تا ۴۰٪ کاهش یافت.',
      lessonsLearned: [
        'تفکیک منشأ تصرف از زمانی که شهود ثبات گواهی می‌دهند',
        'استفاده از معاینه محلی همزمان با استماع گواهی شهود',
        'تنظیم صورتجلسه تفکیکی برای هر شاهد',
      ],
      likesCount: 28,
      likedBy: [],
      createdAt: '۱۴۰۳/۰۸/۱۰',
    },
    {
      id: 'exp-2',
      authorId: 'usr-102',
      authorTitle: 'قاضی شعبه ۵ دادگاه کیفری · کد عضویتی ۲۱۸',
      category: 'چالش‌های شعبه',
      title: 'تجارب عملی در نوبت‌دهی الکترونیک و کاهش اطاله دادرسی در شعب شلوغ',
      summary:
        'با تفکیک ساعات حضور طرفین به بازه‌های ۱۵ دقیقه‌ای و ارسال پیامک یادآوری هوشمند، از تجمع متداعیین در راهروهای شعبه جلوگیری شد و میانگین زمان رسیدگی به هر پرونده از ۴۵ روز به ۲۲ روز تقلیل یافت.',
      lessonsLearned: [
        'زمان‌بندی دقیق پرونده‌های نیازمند کارشناسی از پرونده‌های اداری',
        'اطلاع‌رسانی پیامکی به وکلا جهت حضور رأس ساعت مشخص',
      ],
      likesCount: 42,
      likedBy: [],
      createdAt: '۱۴۰۳/۰۸/۰۵',
    },
    {
      id: 'exp-3',
      authorId: 'usr-103',
      authorTitle: 'پژوهشگر فقه اقتصادی · کد عضویتی ۳۰۵',
      category: 'پژوهش فقهی',
      title: 'تحلیل فقهی حقوقی شرط تنصیف و وجه‌التزام در عقود بانکی نوظهور',
      summary:
        'بررسی تطبیقی آراء دیوان عالی کشور و نظریات مشورتی اداره حقوقی نشان می‌دهد که تمایز میان جریمه تأخیر تأدیه و خسارت عدم انجام تعهد در قراردادهای تسهیلات، نیازمند معیار فقهی واحد در تشخیص قصد طرفین است.',
      lessonsLearned: [
        'احراز عدم صوری بودن قصد متعاقدین در عقود مرابحه',
        'تطبیق شرط وجه‌التزام با اصل عدم ضرر و لزوم وفاء به عهد',
      ],
      likesCount: 35,
      likedBy: [],
      createdAt: '۱۴۰۳/۰۷/۲۸',
    },
  ]);

  // Form States
  const [newSynergyTitle, setNewSynergyTitle] = useState('');
  const [newSynergyContent, setNewSynergyContent] = useState('');
  const [newSynergyCity, setNewSynergyCity] = useState('');
  const [urgency, setUrgency] = useState<'عادی' | 'فوری'>('عادی');

  const [newExpTitle, setNewExpTitle] = useState('');
  const [newExpCategory, setNewExpCategory] = useState<
    'رویه قضایی' | 'چالش‌های شعبه' | 'پژوهش فقهی' | 'تعاملات اداری'
  >('رویه قضایی');
  const [newExpSummary, setNewExpSummary] = useState('');
  const [newExpLessons, setNewExpLessons] = useState('');

  const [replyMessage, setReplyMessage] = useState('');

  // Derived Stats
  const totalRepliesCount = useMemo(
    () => synergyPosts.reduce((acc, p) => acc + (p.responses?.length || 0), 0),
    [synergyPosts]
  );
  const openCount = useMemo(
    () => synergyPosts.filter(p => p.status !== 'resolved').length,
    [synergyPosts]
  );

  // Filtering Synergy Posts
  const filteredSynergyPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return synergyPosts.filter(p => {
      if (selectedProvince !== 'all' && p.provinceOrCity !== selectedProvince) return false;
      if (statusFilter === 'open' && p.status === 'resolved') return false;
      if (statusFilter === 'resolved' && p.status !== 'resolved') return false;
      if (q) {
        const matchTitle = (p.title || '').toLowerCase().includes(q);
        const matchContent = (p.content || '').toLowerCase().includes(q);
        const matchCity = (p.provinceOrCity || '').toLowerCase().includes(q);
        const matchPseudo = (p.authorPseudonym || '').toLowerCase().includes(q);
        if (!matchTitle && !matchContent && !matchCity && !matchPseudo) return false;
      }
      return true;
    });
  }, [synergyPosts, selectedProvince, statusFilter, searchQuery]);

  // Filtering Experiences
  const filteredExperiences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return experiences.filter(e => {
      if (experienceCategory !== 'all' && e.category !== experienceCategory) return false;
      if (q) {
        const matchTitle = e.title.toLowerCase().includes(q);
        const matchSummary = e.summary.toLowerCase().includes(q);
        if (!matchTitle && !matchSummary) return false;
      }
      return true;
    });
  }, [experiences, experienceCategory, searchQuery]);

  const provinces = useMemo(
    () => ['all', ...Array.from(new Set(synergyPosts.map(p => p.provinceOrCity).filter(Boolean)))],
    [synergyPosts]
  );

  // Actions
  const handleCreateSynergy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newSynergyTitle.trim() || !newSynergyContent.trim()) return;

    const randCode = Math.floor(100 + Math.random() * 899);
    const pseudonym = `${currentUser.roleTitle || 'عضو نخبه'} · کد عضویتی ${toPersianNumbers(randCode)}`;

    createSynergyPost({
      authorId: currentUser.id,
      authorPseudonym: pseudonym,
      isAnonymous: true,
      title: newSynergyTitle.trim(),
      content: newSynergyContent.trim(),
      provinceOrCity: newSynergyCity.trim() || 'سراسری',
      category: 'administrative_help',
      categoryTitle: 'هم‌افزایی اداری و استعلام شغلی',
      isEmpathy: false,
      urgency,
      status: 'open',
    });

    setNewSynergyTitle('');
    setNewSynergyContent('');
    setNewSynergyCity('');
    setUrgency('عادی');
    setNewSynergyModalOpen(false);
  };

  const handleCreateExperience = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !newExpTitle.trim() || !newExpSummary.trim()) return;

    const randCode = Math.floor(100 + Math.random() * 899);
    const pseudonym = `${currentUser.roleTitle || 'پژوهشگر مرکز فقه و حقوق اسلامی'} · کد عضویتی ${toPersianNumbers(randCode)}`;

    const lessonsList = newExpLessons
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const newExp: ExperienceItem = {
      id: `exp-${Date.now()}`,
      authorId: currentUser.id,
      authorTitle: pseudonym,
      category: newExpCategory,
      title: newExpTitle.trim(),
      summary: newExpSummary.trim(),
      lessonsLearned:
        lessonsList.length > 0
          ? lessonsList
          : ['تطبیق رویه با موازین قانونی و صیانت از حقوق متداعیین'],
      likesCount: 1,
      likedBy: [currentUser.id],
      createdAt: 'امروز',
    };

    setExperiences(prev => [newExp, ...prev]);
    setNewExpTitle('');
    setNewExpSummary('');
    setNewExpLessons('');
    setNewExperienceModalOpen(false);
  };

  const handlePublicReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost || !replyMessage.trim()) return;

    respondToSynergyPost(selectedPost.id, replyMessage.trim(), false);
    setReplyMessage('');
    setSelectedPost(null);
  };

  const handleResolvePost = async (postId: string) => {
    setResolvingId(postId);
    try {
      await resolveSynergyPost(postId);
    } finally {
      setResolvingId(null);
    }
  };

  const handleOpenPrivateChat = (partnerTitle: string, topic: string) => {
    setChatPartnerTitle(partnerTitle);
    setChatTopic(topic);
    setChatMessages([
      {
        id: 'msg-1',
        senderId: 'partner',
        senderTitle: partnerTitle,
        text: `سلام و احترام همکار گرامی. در خصوص درخواست «${topic}» آماده همکاری و تبادل تجارب هستم.`,
        timestamp: '۱۰:۱۵',
        isMine: false,
      },
    ]);
    setPrivateChatOpen(true);
    setSelectedPost(null);
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatMessage.trim()) return;

    const myMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: currentUser?.id || 'me',
      senderTitle: currentUser?.roleTitle || 'عضو سامانه',
      text: newChatMessage.trim(),
      timestamp: 'هم‌اکنون',
      isMine: true,
    };

    setChatMessages(prev => [...prev, myMsg]);
    setNewChatMessage('');

    setTimeout(() => {
      const autoReply: ChatMessage = {
        id: `msg-reply-${Date.now()}`,
        senderId: 'partner',
        senderTitle: chatPartnerTitle,
        text: 'پیام شما دریافت شد. جزئیات استعلام اداری/قضایی را بررسی و نتیجه را ارسال می‌کنم.',
        timestamp: 'هم‌اکنون',
        isMine: false,
      };
      setChatMessages(prev => [...prev, autoReply]);
    }, 1000);
  };

  const handleLikeExperience = (id: string) => {
    setExperiences(prev =>
      prev.map(item => {
        if (item.id === id) {
          const isLiked = item.likedBy.includes(currentUser?.id || 'me');
          return {
            ...item,
            likesCount: isLiked ? item.likesCount - 1 : item.likesCount + 1,
            likedBy: isLiked
              ? item.likedBy.filter(uId => uId !== (currentUser?.id || 'me'))
              : [...item.likedBy, currentUser?.id || 'me'],
          };
        }
        return item;
      })
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6 text-stone-900 dark:text-slate-100 font-sans" dir="rtl">
      {/* MOBILE OBSIDIAN-EMERALD HEADER (< sm) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="sm:hidden relative rounded-[26px] overflow-hidden bg-gradient-to-br from-[#071E17] via-[#0B2A20] to-[#113D30] text-white p-4 shadow-xl border border-[#F3D078]/25"
      >
        <div className="absolute inset-0 luxury-lattice-bg opacity-45 pointer-events-none" />
        <div className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#F3D078]/75 to-transparent pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-black text-[#F3D078]">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>شبکه هم‌افزایی امن و محرمانه</span>
              </div>
              <h1 className="text-base font-black text-white mt-0.5 tracking-tight">
                درگاه تجارب علمی و هم‌افزایی
              </h1>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-[#F3D078]/30 text-[#F3D078] text-[10px] font-black shrink-0 tabular-nums">
              محرمانگی ۱۰۰٪
            </span>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setNewExperienceModalOpen(true)}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F3D078]" />
              <span>ثبت تجربه</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setNewSynergyModalOpen(true)}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F3D078] text-[#071E17] text-[11px] font-black flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>درخواست هم‌افزایی</span>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* MOBILE COMPACT METRICS STRIP (< sm) */}
      <div className="sm:hidden grid grid-cols-3 gap-2 text-center">
        <div className="bg-[#FCFCF9] dark:bg-slate-900 rounded-2xl border border-[#E2DAC3] dark:border-slate-800 p-2.5">
          <p className="text-sm font-black text-[#071E17] dark:text-[#F3D078] tabular-nums">
            {toPersianNumbers(synergyPosts.length)}
          </p>
          <p className="text-[10px] font-bold text-stone-500 mt-0.5 truncate">استعلام‌ها</p>
        </div>
        <div className="bg-[#FCFCF9] dark:bg-slate-900 rounded-2xl border border-[#E2DAC3] dark:border-slate-800 p-2.5">
          <p className="text-sm font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
            {toPersianNumbers(totalRepliesCount)}
          </p>
          <p className="text-[10px] font-bold text-stone-500 mt-0.5 truncate">پاسخ‌های همکاران</p>
        </div>
        <div className="bg-[#FCFCF9] dark:bg-slate-900 rounded-2xl border border-[#E2DAC3] dark:border-slate-800 p-2.5">
          <p className="text-sm font-black text-[#8E651C] dark:text-amber-300 tabular-nums">
            {toPersianNumbers(experiences.length)}
          </p>
          <p className="text-[10px] font-bold text-stone-500 mt-0.5 truncate">تجارب علمی</p>
        </div>
      </div>

      {/* DESKTOP OBSIDIAN-EMERALD HEADER (>= sm) */}
      <div className="hidden sm:flex relative rounded-[28px] overflow-hidden bg-gradient-to-br from-[#071E17] via-[#0B2A20] to-[#113D30] text-white p-6 sm:p-7 border border-[#F3D078]/25 shadow-xl flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 luxury-lattice-bg opacity-40" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#F3D078]/80 to-transparent"
        />

        <div className="relative z-10 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-black text-[#F3D078]">
            <Users2 className="w-4 h-4 shrink-0" />
            <span>شبکه امن تبادل دانش و هم‌افزایی قضایی</span>
            <span className="text-emerald-400/50" aria-hidden="true">·</span>
            <span className="text-emerald-100/90 font-bold">هویت مستعار و محفوظ</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            درگاه تخصصی تجارب علمی و شبکه هم‌افزایی اعضا
          </h1>
          <p className="text-xs sm:text-sm text-emerald-50/85 max-w-2xl leading-relaxed">
            محیطی امن و محرمانه جهت اشتراک‌گذاری رویه‌ها و تجربیات قضایی-اداری و طرح استعلام‌های هم‌افزایی با حفظ کامل حریم خصوصی.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 flex-wrap shrink-0">
          <button
            type="button"
            onClick={() => setNewExperienceModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#F3D078]" />
            <span>ثبت تجربه جدید</span>
          </button>

          <button
            type="button"
            onClick={() => setNewSynergyModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 min-h-[42px] bg-gradient-to-l from-[#D4AF37] to-[#F3D078] hover:brightness-105 text-[#071E17] rounded-xl text-xs font-black transition-all shadow-md active:scale-95 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت درخواست هم‌افزایی</span>
          </button>
        </div>
      </div>

      {/* DESKTOP Metrics Row */}
      <div className="hidden sm:grid grid-cols-2 md:grid-cols-4 gap-4">
        <ModernMetricCard
          title="درخواست‌های هم‌افزایی"
          value={synergyPosts.length}
          unit="استعلام"
          periodLabel={`${toPersianNumbers(openCount)} پرونده باز`}
          icon={<Users2 className="w-4 h-4 text-[#A87923]" />}
          onClick={() => setMainTab('synergy')}
        />
        <ModernMetricCard
          title="مشارکت‌ها و پاسخ‌ها"
          value={totalRepliesCount}
          unit="پاسخ"
          periodLabel="همکاری فعال همکاران"
          icon={<MessageCircle className="w-4 h-4 text-emerald-700" />}
        />
        <ModernMetricCard
          title="تجارب ثبت‌شده"
          value={experiences.length}
          unit="مورد"
          periodLabel="بانک دانش قضایی"
          icon={<BookOpen className="w-4 h-4 text-teal-700" />}
          onClick={() => setMainTab('experiences')}
        />
        <ModernMetricCard
          title="سطح محرمانگی هویت"
          value="۱۰۰٪"
          unit="امن"
          periodLabel="شناسه مستعار رمزشده"
          icon={<ShieldCheck className="w-4 h-4 text-[#071E17] dark:text-[#F3D078]" />}
        />
      </div>

      {/* Main Split Navigation Tabs */}
      <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 bg-[#FCFCF9] dark:bg-slate-900 rounded-2xl border border-[#E2DAC3] dark:border-slate-800 shadow-2xs">
        <button
          type="button"
          onClick={() => setMainTab('synergy')}
          className={`flex-1 min-h-[44px] py-2.5 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            mainTab === 'synergy'
              ? 'bg-[#071E17] text-[#F3D078] shadow-sm'
              : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white hover:bg-[#FAF8F2] dark:hover:bg-slate-800'
          }`}
        >
          <Users2 className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">هم‌افزایی ({toPersianNumbers(synergyPosts.length)})</span>
          <span className="hidden sm:inline">
            شبکه هم‌افزایی و استعلام‌های تخصصی ({toPersianNumbers(synergyPosts.length)})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('experiences')}
          className={`flex-1 min-h-[44px] py-2.5 px-3 sm:px-4 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            mainTab === 'experiences'
              ? 'bg-[#071E17] text-[#F3D078] shadow-sm'
              : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white hover:bg-[#FAF8F2] dark:hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4 shrink-0" />
          <span className="sm:hidden">تجارب علمی ({toPersianNumbers(experiences.length)})</span>
          <span className="hidden sm:inline">
            بانک تجارب علمی، قضایی و اداری ({toPersianNumbers(experiences.length)})
          </span>
        </button>
      </div>

      {/* SECTION CONTENT 1: SYNERGY BOARD */}
      {mainTab === 'synergy' && (
        <div className="space-y-5">
          {/* Search, Status & Location Filter Bar */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-[#FCFCF9] dark:bg-slate-900 p-3.5 rounded-2xl border border-[#E2DAC3] dark:border-slate-800 shadow-2xs">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="جستجو در عنوان درخواست، شرح استعلام، استان یا شناسه..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2.5 text-xs rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#A87923] font-medium"
              />
              <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF8F2] dark:bg-slate-800 border border-[#E2DAC3]/80 dark:border-slate-700 text-xs">
                {[
                  { id: 'all' as const, label: 'همه' },
                  { id: 'open' as const, label: 'در جریان' },
                  { id: 'resolved' as const, label: 'حل‌شده' },
                ].map(st => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                      statusFilter === st.id
                        ? 'bg-[#071E17] text-[#F3D078]'
                        : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <select
                value={selectedProvince}
                onChange={e => setSelectedProvince(e.target.value)}
                className="text-xs px-3 py-2.5 rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-800 dark:text-slate-200 font-bold focus:outline-none focus:ring-1 focus:ring-[#A87923] shrink-0"
              >
                <option value="all">همه استان‌ها و حوزه‌ها</option>
                {provinces
                  .filter(p => p !== 'all')
                  .map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          {/* Synergy Posts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredSynergyPosts.length === 0 ? (
              <div className="col-span-full p-14 text-center bg-[#FCFCF9] dark:bg-slate-900 rounded-3xl border border-[#E2DAC3] dark:border-slate-800 space-y-2">
                <Users2 className="w-8 h-8 text-[#A87923]/60 mx-auto" />
                <p className="text-sm font-black text-[#071E17] dark:text-white">
                  درخواستی با این مشخصات یافت نشد.
                </p>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  فیلترها را تغییر دهید یا از دکمه «ثبت درخواست هم‌افزایی» استعلام جدیدی ایجاد کنید.
                </p>
              </div>
            ) : (
              filteredSynergyPosts.map(post => {
                const isResolved = post.status === 'resolved';
                const isUrgent = post.urgency === 'فوری';
                const responses = post.responses || [];
                const canResolve =
                  !isResolved &&
                  (isOfficial || (currentUser?.id && post.authorId === currentUser.id));
                const isExpanded = Boolean(expandedPostIds[post.id]);
                const visibleResponses = isExpanded ? responses : responses.slice(0, 2);

                return (
                  <article
                    key={post.id}
                    className="bg-[#FCFCF9] dark:bg-slate-900 rounded-3xl border border-[#E2DAC3] dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3.5">
                      {/* Header Metadata Line */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-2 text-stone-600 dark:text-slate-400">
                          <span className="font-black text-[#8E651C] dark:text-[#F3D078]">
                            {post.categoryTitle || 'هم‌افزایی اداری-شغلی'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium">
                            <MapPin className="w-3 h-3 text-stone-400" />
                            <span>{post.provinceOrCity || 'سراسری'}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{post.createdAt}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {isUrgent && !isResolved && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-black text-rose-700 dark:text-rose-400">
                              <span className="w-2 h-2 rounded-full bg-rose-600 animate-pulse" />
                              <span>فوری</span>
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-black border ${
                              isResolved
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                                : 'bg-[#FAF8F2] dark:bg-slate-800 text-[#071E17] dark:text-[#F3D078] border-[#E2DAC3] dark:border-slate-700'
                            }`}
                          >
                            {isResolved ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>جمع‌بندی‌شده</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3 text-[#A87923]" />
                                <span>باز برای راهنمایی</span>
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-black text-sm sm:text-base text-[#071E17] dark:text-white leading-snug">
                        {post.title}
                      </h3>

                      <div className="text-xs sm:text-[13px] text-stone-800 dark:text-slate-200 leading-[1.85] bg-white dark:bg-slate-800/50 p-4 rounded-2xl border border-[#E2DAC3]/80 dark:border-slate-800 whitespace-pre-wrap">
                        {post.content}
                      </div>

                      {/* Anonymity Footer Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-slate-400 pt-1">
                        <div className="flex items-center gap-1.5 font-bold text-[#8E651C] dark:text-amber-300">
                          <Shield className="w-3.5 h-3.5 text-[#A87923]" />
                          <span>{post.authorPseudonym}</span>
                        </div>
                        <span className="text-stone-400 font-medium">
                          اطلاعات تماس واقعی محفوظ است
                        </span>
                      </div>
                    </div>

                    {/* Public Responses & Actions */}
                    <div className="pt-3.5 border-t border-[#E2DAC3]/70 dark:border-slate-800 space-y-3">
                      {responses.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-black text-[#071E17] dark:text-slate-200">
                              راهکارها و پاسخ‌های همکاران ({toPersianNumbers(responses.length)})
                            </span>
                            {responses.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedPostIds(prev => ({ ...prev, [post.id]: !isExpanded }))
                                }
                                className="font-bold text-[#8E651C] dark:text-[#F3D078] hover:underline cursor-pointer"
                              >
                                {isExpanded
                                  ? 'بستن فهرست کامل'
                                  : `مشاهده همه (${toPersianNumbers(responses.length)})`}
                              </button>
                            )}
                          </div>

                          <div className="space-y-2 max-h-56 overflow-y-auto pl-0.5">
                            {visibleResponses.map(resp => (
                              <div
                                key={resp.id}
                                className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-[#E2DAC3]/80 dark:border-slate-700 text-xs space-y-1"
                              >
                                <div className="flex items-center justify-between gap-2 font-black text-[#071E17] dark:text-[#F3D078] text-[11px]">
                                  <span>{resp.responderPseudonym}</span>
                                  <span className="text-[10px] text-stone-400 font-mono tabular-nums font-normal">
                                    {resp.timestamp}
                                  </span>
                                </div>
                                <p className="text-stone-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                                  {resp.message}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPost(post)}
                          className="flex-1 min-w-[140px] py-2.5 px-3 bg-[#FAF8F2] dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-[#071E17] dark:text-slate-200 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border border-[#E2DAC3] dark:border-slate-700"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#A87923]" />
                          <span>ارسال پاسخ عمومی</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenPrivateChat(post.authorPseudonym, post.title)}
                          className="flex-1 min-w-[155px] py-2.5 px-3 bg-[#071E17] hover:bg-[#0D3529] text-[#F3D078] rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <LockIcon className="w-3.5 h-3.5 text-[#F3D078]" />
                          <span>مکالمه محرمانه یک‌به‌یک</span>
                        </button>

                        {canResolve && (
                          <button
                            type="button"
                            disabled={resolvingId === post.id}
                            onClick={() => handleResolvePost(post.id)}
                            className="py-2.5 px-3 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="تغییر وضعیت به حل‌شده"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{resolvingId === post.id ? '...' : 'حل شد'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SECTION CONTENT 2: EXPERIENCES FEED */}
      {mainTab === 'experiences' && (
        <div className="space-y-5">
          {/* Experience Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#FCFCF9] dark:bg-slate-900 p-3.5 rounded-2xl border border-[#E2DAC3] dark:border-slate-800 shadow-2xs">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="جستجو در تجارب قضایی، رویه‌ها و راهکارها..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2.5 text-xs rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#A87923] font-medium"
              />
              <Search className="w-4 h-4 text-stone-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <select
              value={experienceCategory}
              onChange={e => setExperienceCategory(e.target.value)}
              className="text-xs px-3 py-2.5 rounded-xl border border-[#E2DAC3] dark:border-slate-700 bg-white dark:bg-slate-800 text-stone-800 dark:text-slate-200 font-bold focus:outline-none focus:ring-1 focus:ring-[#A87923] shrink-0"
            >
              <option value="all">همه دسته‌بندی تجارب</option>
              <option value="رویه قضایی">رویه قضایی</option>
              <option value="چالش‌های شعبه">چالش‌های شعبه</option>
              <option value="پژوهش فقهی">پژوهش فقهی</option>
              <option value="تعاملات اداری">تعاملات اداری</option>
            </select>
          </div>

          {/* Experience Feed Cards */}
          <div className="space-y-4">
            {filteredExperiences.length === 0 ? (
              <div className="p-14 text-center bg-[#FCFCF9] dark:bg-slate-900 rounded-3xl border border-[#E2DAC3] dark:border-slate-800 text-stone-500 text-xs">
                تجربه‌ای در این دسته‌بندی یافت نشد.
              </div>
            ) : (
              filteredExperiences.map(exp => {
                const isLiked = exp.likedBy.includes(currentUser?.id || 'me');
                return (
                  <article
                    key={exp.id}
                    className="bg-[#FCFCF9] dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-[#E2DAC3] dark:border-slate-800 shadow-2xs space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-[#071E17] text-[#F3D078] text-[11px] font-black">
                          {exp.category}
                        </span>
                        <span className="font-black text-[#8E651C] dark:text-amber-300">
                          {exp.authorTitle}
                        </span>
                      </div>

                      <span className="text-xs text-stone-400 font-mono tabular-nums">
                        {exp.createdAt}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="text-base sm:text-lg font-black text-[#071E17] dark:text-white leading-snug">
                        {exp.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-stone-800 dark:text-slate-200 leading-[1.9] bg-white dark:bg-slate-800/50 p-4 rounded-2xl border border-[#E2DAC3]/80 dark:border-slate-800">
                        {exp.summary}
                      </p>
                    </div>

                    {exp.lessonsLearned && exp.lessonsLearned.length > 0 && (
                      <div className="p-4 rounded-2xl bg-[#FAF8F2] dark:bg-amber-950/20 border border-[#E2DAC3] dark:border-amber-800/50 space-y-2">
                        <span className="text-xs font-black text-[#8E651C] dark:text-amber-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#A87923]" />
                          <span>جمع‌بندی و آموزه‌های کلیدی این تجربه</span>
                        </span>
                        <ul className="space-y-1.5 pr-1">
                          {exp.lessonsLearned.map((lesson, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-stone-800 dark:text-slate-200 flex items-start gap-2"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{lesson}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="pt-3 border-t border-[#E2DAC3]/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleLikeExperience(exp.id)}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          isLiked
                            ? 'bg-[#071E17] text-[#F3D078] border-[#071E17]'
                            : 'bg-white dark:bg-slate-800 hover:bg-[#FAF8F2] dark:hover:bg-slate-700 text-stone-700 dark:text-slate-200 border-[#E2DAC3] dark:border-slate-700'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span className="tabular-nums">
                          تأیید و سودمند ({toPersianNumbers(exp.likesCount)})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenPrivateChat(exp.authorTitle, exp.title)}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F2] dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 text-[#071E17] dark:text-slate-200 text-xs font-bold transition-all cursor-pointer border border-[#E2DAC3] dark:border-slate-700"
                      >
                        <LockIcon className="w-3.5 h-3.5 text-[#A87923]" />
                        <span>گفتگوی محرمانه</span>
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PRIVATE 1-ON-1 DIRECT CHAT DRAWER */}
      {privateChatOpen && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-1 sm:p-5 overflow-hidden"
          onClick={() => setPrivateChatOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="bg-[#FCFCF9] dark:bg-slate-900 rounded-t-[26px] sm:rounded-3xl w-full max-w-xl border border-[#E2DAC3] dark:border-slate-800 shadow-2xl flex flex-col h-[88dvh] sm:h-[600px] max-h-[92dvh] overflow-hidden"
          >
            {/* Chat Drawer Header */}
            <div className="p-4 bg-[#071E17] text-white flex items-center justify-between shrink-0 border-b border-[#F3D078]/25">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <LockIcon className="w-4 h-4 text-[#F3D078] shrink-0" />
                  <h4 className="font-extrabold text-sm text-white truncate">{chatPartnerTitle}</h4>
                </div>
                <p className="text-[11px] text-emerald-100/85 mt-0.5 truncate max-w-sm">
                  موضوع گفتگو: {chatTopic}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPrivateChatOpen(false)}
                aria-label="بستن"
                className="w-10 h-10 rounded-xl hover:bg-white/15 flex items-center justify-center text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Privacy Confidentiality Banner */}
            <div className="p-2.5 bg-[#FAF8F2] dark:bg-slate-950 border-b border-[#E2DAC3] dark:border-slate-800 text-[#8E651C] dark:text-[#F3D078] text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#A87923] shrink-0" />
              <span>فضای گفتگو کاملاً اختصاصی است · نام واقعی و تلفن طرفین محفوظ می‌ماند</span>
            </div>

            {/* Chat Messages Feed */}
            <div className="p-4 overflow-y-auto overscroll-y-contain flex-1 min-h-0 space-y-3 bg-[#FCFCF9] dark:bg-slate-900">
              {chatMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[82%] ${
                    msg.isMine ? 'mr-auto items-end' : 'ml-auto items-start'
                  }`}
                >
                  <span className="text-[10px] text-stone-400 font-bold mb-1 px-1">
                    {msg.senderTitle} · {msg.timestamp}
                  </span>
                  <div
                    className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                      msg.isMine
                        ? 'bg-[#071E17] text-white rounded-tl-none shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 rounded-tr-none border border-[#E2DAC3] dark:border-slate-700 shadow-2xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Chat Input Bar */}
            <form
              onSubmit={handleSendChatMessage}
              className="p-3 bg-white dark:bg-slate-950 border-t border-[#E2DAC3] dark:border-slate-800 flex items-center gap-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <input
                type="text"
                placeholder="پیام خود را بنویسید..."
                value={newChatMessage}
                onChange={e => setNewChatMessage(e.target.value)}
                className="flex-1 px-4 py-2.5 text-xs rounded-2xl bg-[#FAF8F2] dark:bg-slate-900 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#A87923] font-medium"
              />
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[42px] bg-[#071E17] hover:bg-[#0D3529] text-[#F3D078] rounded-2xl text-xs font-black shadow-md transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <span>ارسال</span>
                <Send className="w-3.5 h-3.5 rotate-180" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PUBLIC REPLY MODAL */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-1 sm:p-4 bg-stone-950/65 backdrop-blur-sm overflow-hidden"
          onClick={() => setSelectedPost(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FCFCF9] dark:bg-slate-900 rounded-t-[26px] sm:rounded-3xl border border-[#E2DAC3] dark:border-slate-800 shadow-2xl text-stone-900 dark:text-white max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[#F3D078]/20 bg-[#071E17] text-white px-4 py-3.5 sm:px-6 sm:py-4">
              <h4 className="font-black text-sm text-[#F3D078] truncate">
                ارسال پاسخ و راهکار به درخواست هم‌افزایی
              </h4>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="بستن"
                className="shrink-0 min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              id="synergy-public-reply-form"
              onSubmit={handlePublicReply}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-4 sm:p-6 space-y-4 text-xs"
            >
              <div className="p-3.5 bg-[#FAF8F2] dark:bg-slate-800 rounded-2xl text-xs space-y-1 border border-[#E2DAC3] dark:border-slate-700">
                <span className="font-bold text-stone-500 dark:text-slate-400 block">
                  عنوان درخواست:
                </span>
                <p className="font-black text-[#071E17] dark:text-[#F3D078]">{selectedPost.title}</p>
                <p className="text-stone-600 dark:text-slate-300 mt-1 line-clamp-3">
                  {selectedPost.content}
                </p>
              </div>

              <div>
                <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                  متن راهکار یا پاسخ شما:
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="راهکار، سوابق یا اعلام آمادگی همکاری خود را بنویسید..."
                  value={replyMessage}
                  onChange={e => setReplyMessage(e.target.value)}
                  className="w-full p-3 rounded-2xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-medium focus:outline-none focus:ring-1 focus:ring-[#A87923]"
                />
              </div>
            </form>

            <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-3 sm:px-6 sm:py-4 border-t border-[#E2DAC3] dark:border-slate-800 bg-white dark:bg-slate-950 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F2] dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                form="synergy-public-reply-form"
                className="flex-1 sm:flex-none px-5 py-2.5 min-h-[44px] rounded-xl bg-[#071E17] hover:bg-[#0D3529] text-[#F3D078] text-xs font-black shadow-md cursor-pointer"
              >
                ثبت پاسخ عمومی
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW SYNERGY REQUEST MODAL */}
      {newSynergyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-1 sm:p-4 bg-stone-950/65 backdrop-blur-sm overflow-hidden"
          onClick={() => setNewSynergyModalOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FCFCF9] dark:bg-slate-900 rounded-t-[26px] sm:rounded-3xl border border-[#E2DAC3] dark:border-slate-800 shadow-2xl text-stone-900 dark:text-white max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[#F3D078]/20 bg-[#071E17] text-white px-4 py-3.5 sm:px-6 sm:py-4">
              <h4 className="font-black text-sm text-[#F3D078] truncate">
                ثبت درخواست جدید در شبکه هم‌افزایی
              </h4>
              <button
                type="button"
                onClick={() => setNewSynergyModalOpen(false)}
                aria-label="بستن"
                className="shrink-0 min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              id="synergy-new-request-form"
              onSubmit={handleCreateSynergy}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-4 sm:p-6 space-y-3.5 text-xs"
            >
              <div>
                <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                  عنوان درخواست یا سوال:
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: استعلام از همکاران شاغل در آموزش و پرورش جهت حل چالش پرونده معلمین"
                  value={newSynergyTitle}
                  onChange={e => setNewSynergyTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-bold focus:outline-none focus:ring-1 focus:ring-[#A87923]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                    شهر / استان:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: اصفهان، تهران، مشهد"
                    value={newSynergyCity}
                    onChange={e => setNewSynergyCity(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-medium"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                    درجه فوریت:
                  </label>
                  <select
                    value={urgency}
                    onChange={e => setUrgency(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-bold"
                  >
                    <option value="عادی">عادی</option>
                    <option value="فوری">فوری (پاسخ ظرف ۲۴ ساعت)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                  شرح مشروح مسئله یا درخواست استعلام:
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="جزئیات مسئله، سازمان مربوطه و نوع همکاری مورد نیاز را بنویسید..."
                  value={newSynergyContent}
                  onChange={e => setNewSynergyContent(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-medium leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#A87923]"
                />
              </div>

              <div className="p-3 bg-[#FAF8F2] dark:bg-amber-950/30 rounded-2xl border border-[#E2DAC3] dark:border-amber-800 text-[#8E651C] dark:text-amber-300 font-bold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#A87923] shrink-0" />
                <span>هویت و مشخصات شما در سیستم با شناسه مستعار امن ثبت می‌گردد.</span>
              </div>
            </form>

            <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-3 sm:px-6 sm:py-4 border-t border-[#E2DAC3] dark:border-slate-800 bg-white dark:bg-slate-950 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setNewSynergyModalOpen(false)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F2] dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                form="synergy-new-request-form"
                className="flex-1 sm:flex-none px-5 py-2.5 min-h-[44px] rounded-xl bg-[#071E17] hover:bg-[#0D3529] text-[#F3D078] text-xs font-black shadow-md cursor-pointer"
              >
                انتشار درخواست
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW EXPERIENCE MODAL */}
      {newExperienceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-1 sm:p-4 bg-stone-950/65 backdrop-blur-sm overflow-hidden"
          onClick={() => setNewExperienceModalOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FCFCF9] dark:bg-slate-900 rounded-t-[26px] sm:rounded-3xl border border-[#E2DAC3] dark:border-slate-800 shadow-2xl text-stone-900 dark:text-white max-h-[92dvh] sm:max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-[#F3D078]/20 bg-[#071E17] text-white px-4 py-3.5 sm:px-6 sm:py-4">
              <h4 className="font-black text-sm text-[#F3D078] truncate">
                ثبت تجربه علمی، قضایی یا اداری جدید
              </h4>
              <button
                type="button"
                onClick={() => setNewExperienceModalOpen(false)}
                aria-label="بستن"
                className="shrink-0 min-w-[40px] min-h-[40px] w-10 h-10 rounded-xl hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              id="synergy-new-experience-form"
              onSubmit={handleCreateExperience}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain p-4 sm:p-6 space-y-3.5 text-xs"
            >
              <div>
                <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                  عنوان تجربه:
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: راهکارهای تسریع در رسیدگی به پرونده‌های دعاوی ملکی"
                  value={newExpTitle}
                  onChange={e => setNewExpTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-bold focus:outline-none focus:ring-1 focus:ring-[#A87923]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                  دسته‌بندی تجربه:
                </label>
                <select
                  value={newExpCategory}
                  onChange={e => setNewExpCategory(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-bold"
                >
                  <option value="رویه قضایی">رویه قضایی</option>
                  <option value="چالش‌های شعبه">چالش‌های شعبه</option>
                  <option value="پژوهش فقهی">پژوهش فقهی</option>
                  <option value="تعاملات اداری">تعاملات اداری</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                  شرح تجربه و مسئله بررسی شده:
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="شرح تجربه، چالش و اقدام انجام‌شده را ثبت نمایید..."
                  value={newExpSummary}
                  onChange={e => setNewExpSummary(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-medium leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#A87923]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700 dark:text-slate-300 block mb-1.5">
                  آموزه‌های کلیدی و جمع‌بندی (هر خط یک مورد):
                </label>
                <textarea
                  rows={2}
                  placeholder="آموزش ۱&#10;آموزش ۲"
                  value={newExpLessons}
                  onChange={e => setNewExpLessons(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-900 dark:text-white font-medium leading-relaxed"
                />
              </div>
            </form>

            <div className="shrink-0 flex items-center justify-end gap-2 px-4 py-3 sm:px-6 sm:py-4 border-t border-[#E2DAC3] dark:border-slate-800 bg-white dark:bg-slate-950 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => setNewExperienceModalOpen(false)}
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F2] dark:bg-slate-800 border border-[#E2DAC3] dark:border-slate-700 text-stone-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                form="synergy-new-experience-form"
                className="flex-1 sm:flex-none px-5 py-2.5 min-h-[44px] rounded-xl bg-[#071E17] hover:bg-[#0D3529] text-[#F3D078] text-xs font-black shadow-md cursor-pointer"
              >
                ثبت تجربه
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
