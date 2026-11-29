import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { RequestStatus } from '../../types';
import { toPersianNumbers } from '../../utils/persianNumbers';
import { formatJalaliDateTime } from '../../utils/jalaliDate';
import { api } from '../../services/apiClient';
import { CartableEnhancedTools } from './CartableEnhancedTools';
import { CartableRequestsDrawer } from './CartableRequestsDrawer';
import { CartableApplicantInfoPanel } from './CartableApplicantInfoPanel';
import { CartableAttachmentList } from './CartableAttachmentList';
import { CartableFollowableTopicsModal } from './CartableFollowableTopicsModal';
import { CartableNewRequestModal } from './CartableNewRequestModal';
import { CartableCategoriesModal } from './CartableCategoriesModal';
import { CartableGuideModal } from './CartableGuideModal';
import {
  CARTABLE_FILE_ACCEPT,
  CartableCategoryItem,
  CartableFollowableTopic,
  CartableFollowableTopicsConfig,
  CartableGuide,
  DEFAULT_CATEGORIES,
  DEFAULT_FOLLOWABLE_TOPICS,
  DEFAULT_GUIDE,
  OFFICIAL_ROLES_LIST,
  isStaffRole,
  validateCartableClientFile,
} from './cartableTypes';
import {
  Inbox,
  Plus,
  Send,
  User,
  Shield,
  FolderKanban,
  HelpCircle,
  BookOpen,
  Sliders,
  Lock,
  Check,
  Paperclip,
  Loader2,
  ClipboardList,
  Trash2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

export const CartableSection: React.FC = () => {
  const {
    currentUser,
    users,
    cartableRequests,
    createCartableRequest,
    replyCartableRequest,
    updateCartableStatus,
    markCartableAsRead,
  } = useApp();

  const isOfficial = isStaffRole(currentUser?.role);
  const isAdminOrAlumniManager =
    currentUser?.role === 'admin' ||
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'alumni_manager';

  // Server-backed Cartable Config State
  const [categories, setCategories] = useState<CartableCategoryItem[]>(DEFAULT_CATEGORIES);
  const [categoriesDisabled, setCategoriesDisabled] = useState<boolean>(false);
  const [guide, setGuide] = useState<CartableGuide>(DEFAULT_GUIDE);
  const [followableTopics, setFollowableTopics] = useState<CartableFollowableTopicsConfig>(
    DEFAULT_FOLLOWABLE_TOPICS
  );
  const [officials, setOfficials] = useState(OFFICIAL_ROLES_LIST);

  // Modals State
  const [guideHovered, setGuideHovered] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [followableModalOpen, setFollowableModalOpen] = useState(false);
  const [newRequestModalOpen, setNewRequestModalOpen] = useState(false);
  const [prefillTopic, setPrefillTopic] = useState<{ title?: string; categoryKey?: string }>({});

  const fetchCartableConfig = async () => {
    try {
      const cfg = await api.getCartableConfig();
      if (!cfg) return;
      if (Array.isArray(cfg.categories) && cfg.categories.length > 0) {
        setCategories(cfg.categories);
      }
      if (typeof cfg.categoriesDisabled === 'boolean') {
        setCategoriesDisabled(cfg.categoriesDisabled);
      }
      if (cfg.guide) {
        setGuide(cfg.guide);
      }
      if (cfg.followableTopics) {
        setFollowableTopics(cfg.followableTopics);
      }
      if (Array.isArray(cfg.officials) && cfg.officials.length > 0) {
        setOfficials(cfg.officials);
      }
    } catch {}
  };

  useEffect(() => {
    fetchCartableConfig();
    const handleConfigUpdate = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const data = detail?.data || detail;
      if (data?.categories) setCategories(data.categories);
      if (typeof data?.categoriesDisabled === 'boolean') {
        setCategoriesDisabled(data.categoriesDisabled);
      }
      if (data?.guide) setGuide(data.guide);
      if (data?.followableTopics) setFollowableTopics(data.followableTopics);
      if (!data?.categories && !data?.guide && !data?.followableTopics) {
        fetchCartableConfig();
      }
    };
    window.addEventListener('app:cartable_config_updated', handleConfigUpdate);
    return () => {
      window.removeEventListener('app:cartable_config_updated', handleConfigUpdate);
    };
  }, []);

  // Selection & Navigation State
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);
  const [selectedApplicantId, setSelectedApplicantId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'list' | 'detail'>('list');
  const [viewMode, setViewMode] = useState<'applicants' | 'all_requests'>(
    isOfficial ? 'applicants' : 'all_requests'
  );

  useEffect(() => {
    setViewMode(isOfficial ? 'applicants' : 'all_requests');
    setSelectedApplicantId(null);
  }, [isOfficial]);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Chat Reply & Reply Attachment State
  const replyFileInputRef = useRef<HTMLInputElement>(null);
  const [replyText, setReplyText] = useState('');
  const [replyAttachments, setReplyAttachments] = useState<Array<{ url: string; name: string }>>([]);
  const [uploadingReplyFile, setUploadingReplyFile] = useState(false);
  const [replyFileError, setReplyFileError] = useState<string | null>(null);
  const [sendingReply, setSendingReply] = useState(false);

  // BOLA & Role-based Visibility Filter
  const myRequests = cartableRequests.filter(req => {
    if (!isOfficial && req.applicantId !== currentUser?.id) {
      return false;
    }
    return true;
  });

  useEffect(() => {
    if (!selectedReqId && myRequests.length > 0) {
      setSelectedReqId(myRequests[0].id);
    }
  }, [myRequests, selectedReqId]);

  const selectedRequest = cartableRequests.find(r => r.id === selectedReqId);

  useEffect(() => {
    setReplyAttachments([]);
    setReplyFileError(null);
  }, [selectedReqId]);

  useEffect(() => {
    if (selectedReqId && selectedRequest) {
      const needsRead = isOfficial
        ? selectedRequest.hasUnreadSupervisor
        : selectedRequest.hasUnreadApplicant;
      if (needsRead) {
        markCartableAsRead(selectedReqId);
      }
    }
  }, [selectedReqId, selectedRequest, isOfficial, markCartableAsRead]);

  // Attach file directly inside chat reply (saved into separate folder: cartable_officials vs cartable_alumni)
  const handleSelectReplyFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setReplyFileError(null);
    setUploadingReplyFile(true);
    try {
      const targetCategory = isOfficial ? 'cartable_officials' : 'cartable_alumni';
      for (const file of files) {
        const validation = validateCartableClientFile(file);
        if (!validation.ok) {
          setReplyFileError(validation.error || 'فرمت فایل مجاز نیست.');
          continue;
        }
        const uploaded = await api.uploadFile(file, targetCategory);
        if (uploaded?.url) {
          setReplyAttachments(prev => [
            ...prev,
            { url: uploaded.url, name: uploaded.originalName || file.name },
          ]);
        }
      }
    } catch (err: any) {
      setReplyFileError(err?.message || 'خطا در بارگذاری فایل پیوست.');
    } finally {
      setUploadingReplyFile(false);
      if (replyFileInputRef.current) replyFileInputRef.current.value = '';
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || selectedRequest.status === 'archived' || sendingReply) return;
    if (!replyText.trim() && replyAttachments.length === 0) return;

    setSendingReply(true);
    try {
      const finalText =
        replyText.trim() ||
        (isOfficial ? 'ارسال فایل / گواهی رسمی از سوی مسئول' : 'ارسال مدرک پیوست توسط متقاضی');
      const urls = replyAttachments.map(a => a.url);
      await replyCartableRequest(
        selectedRequest.id,
        finalText,
        urls.length > 0 ? urls : undefined
      );
      setReplyText('');
      setReplyAttachments([]);
      setReplyFileError(null);
    } finally {
      setSendingReply(false);
    }
  };

  // Config Saves
  const handleSaveGuide = async (updatedGuide: CartableGuide) => {
    const res = await api.updateCartableGuide(updatedGuide);
    setGuide(res?.guide || updatedGuide);
  };

  const handleSaveCategories = async (
    nextList: CartableCategoryItem[],
    nextDisabled: boolean
  ) => {
    const res = await api.updateCartableCategories(nextList, nextDisabled);
    setCategories(res?.categories || nextList);
    setCategoriesDisabled(
      typeof res?.categoriesDisabled === 'boolean' ? res.categoriesDisabled : nextDisabled
    );
  };

  const handleSaveFollowableTopics = async (nextConfig: CartableFollowableTopicsConfig) => {
    const res = await api.updateCartableFollowableTopics(nextConfig);
    setFollowableTopics(res?.followableTopics || nextConfig);
  };

  const handleSelectTopicForNewRequest = (topic: CartableFollowableTopic) => {
    setFollowableModalOpen(false);
    setPrefillTopic({
      title: topic.title,
      categoryKey: topic.categoryKey,
    });
    setNewRequestModalOpen(true);
  };

  const getStatusText = (status: RequestStatus) => {
    switch (status) {
      case 'pending':
        return {
          label: 'در انتظار پاسخ',
          color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30',
        };
      case 'in_progress':
        return {
          label: 'در حال جریان',
          color: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/30',
        };
      case 'need_info':
        return {
          label: 'نیازمند تکمیل مدارک',
          color:
            'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/40 font-black',
        };
      case 'rejected':
        return {
          label: 'رد درخواست',
          color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/30',
        };
      case 'completed':
        return {
          label: 'انجام شد',
          color:
            'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
        };
      case 'archived':
        return {
          label: 'مختومه‌شده',
          color: 'text-slate-500 dark:text-stone-400 bg-stone-500/10 border-stone-500/30',
        };
    }
  };

  // Metrics Counter for unread badge inside collapsible drawer
  const unreadCount = myRequests.filter(r =>
    isOfficial ? r.hasUnreadSupervisor : r.hasUnreadApplicant
  ).length;

  // Group requests by applicant for Supervisor People-First View
  const applicantGroups = Array.from(new Set(myRequests.map(r => r.applicantId))).map(appId => {
    const appReqs = myRequests.filter(r => r.applicantId === appId);
    const applicantObj = users.find(u => u.id === appId) || {
      fullName: appReqs[0]?.applicantName || 'متقاضی محترم',
      roleTitle: appReqs[0]?.applicantRoleTitle || 'دانش‌آموخته',
    };
    const activeReqs = appReqs.filter(
      r => r.status !== 'archived' && r.status !== 'completed'
    );
    const closedReqs = appReqs.filter(
      r => r.status === 'archived' || r.status === 'completed'
    );
    const hasUnread = appReqs.some(r =>
      isOfficial ? r.hasUnreadSupervisor : r.hasUnreadApplicant
    );

    return {
      applicantId: appId,
      fullName: applicantObj.fullName,
      roleTitle: applicantObj.roleTitle,
      totalCount: appReqs.length,
      activeRequests: activeReqs,
      closedRequests: closedReqs,
      hasUnread,
    };
  });

  const filteredRequestsList = myRequests.filter(req => {
    if (selectedApplicantId && req.applicantId !== selectedApplicantId) return false;
    if (categoryFilter !== 'all' && req.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && req.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        req.title.toLowerCase().includes(q) ||
        req.trackingNumber.toLowerCase().includes(q) ||
        req.applicantName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeCategories = categories.filter(c => c.isActive !== false);

  return (
    <div className="space-y-3" dir="rtl">
      {/* Luxury Mobile Hero Header (< sm) */}
      <div className="sm:hidden relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#071E17] via-[#0E3226] to-[#08221A] text-white p-3.5 border border-amber-400/20 shadow-[0_12px_28px_-14px_rgba(7,30,23,0.65)] space-y-2.5">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 luxury-lattice-bg opacity-65" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-l from-transparent via-amber-300/60 to-transparent" />
        <div className="relative z-10 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-300/35 text-amber-300 flex items-center justify-center shrink-0">
              <Inbox className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[13px] font-black text-white truncate">
                کارتابل خدمات اداری و آموزشی
              </h1>
              <p className="text-[10px] text-emerald-100/80 truncate mt-0.5">
                ثبت درخواست رسمی و پیگیری مستقیم
              </p>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={() => {
              setPrefillTopic({});
              setNewRequestModalOpen(true);
            }}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-l from-amber-400 via-amber-300 to-emerald-300 text-stone-950 text-[13px] font-black flex items-center gap-1.5 shrink-0 shadow-[0_8px_20px_-6px_rgba(251,191,36,0.65)] ring-1 ring-white/40 cursor-pointer"
          >
            <span className="w-5 h-5 rounded-lg bg-stone-950/15 flex items-center justify-center">
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
            <span>ثبت درخواست جدید</span>
          </motion.button>
        </div>

        <div className="relative z-10 flex items-center gap-2 overflow-x-auto scrollbar-none pt-1">
          {isOfficial && (
            <button
              type="button"
              onClick={() => {
                setViewMode(viewMode === 'applicants' ? 'all_requests' : 'applicants');
                setSelectedApplicantId(null);
              }}
              className="px-3 py-1.5 min-h-[34px] rounded-xl bg-white/12 border border-white/15 text-[11px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              {viewMode === 'applicants' ? 'نمایش کل پرونده‌ها' : 'نمایش بر اساس متقاضی'}
            </button>
          )}
          {(followableTopics.enabled !== false || isAdminOrAlumniManager) && (
            <button
              type="button"
              onClick={() => setFollowableModalOpen(true)}
              className="px-3 py-1.5 min-h-[34px] rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold text-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              موارد قابل پیگیری
            </button>
          )}
          <button
            type="button"
            onClick={() => setGuideModalOpen(true)}
            className="px-3 py-1.5 min-h-[34px] rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold text-amber-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            راهنمای ثبت
          </button>
          {isAdminOrAlumniManager && (
            <button
              type="button"
              onClick={() => setCategoriesModalOpen(true)}
              className="px-3 py-1.5 min-h-[34px] rounded-xl bg-white/10 border border-white/15 text-[11px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              تنظیمات ارجاع
            </button>
          )}
        </div>
      </div>

      {/* Compact Main Header Bar (Tablet & Desktop >= sm) */}
      <div className="hidden sm:flex bg-white dark:bg-slate-900 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-800 flex-col xl:flex-row items-start xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
              کارتابل خدمات اداری و آموزشی
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              درگاه ثبت درخواست‌های رسمی و گفت‌وگوی مستقیم با مسئولین مرکز
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 w-full xl:w-auto justify-start xl:justify-end">
          {/* Switch View Mode for Officials */}
          {isOfficial && (
            <div className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-800/80 rounded-2xl text-xs font-bold border border-slate-300/60 dark:border-slate-700/60">
              <button
                type="button"
                onClick={() => {
                  setViewMode('applicants');
                  setSelectedApplicantId(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all cursor-pointer ${
                  viewMode === 'applicants'
                    ? 'bg-emerald-500 text-stone-950 shadow-md font-black'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <User className="w-4 h-4" />
                <span>به تفکیک متقاضیان</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('all_requests');
                  setSelectedApplicantId(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all cursor-pointer ${
                  viewMode === 'all_requests'
                    ? 'bg-emerald-500 text-stone-950 shadow-md font-black'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FolderKanban className="w-4 h-4" />
                <span>کل درخواست‌ها</span>
              </button>
            </div>
          )}

          {/* Admin & Alumni Manager: Categories & Routing Matrix */}
          {isAdminOrAlumniManager && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setCategoriesModalOpen(true)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border text-xs font-black transition-all cursor-pointer shadow-sm ${
                categoriesDisabled
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-200'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-300/70 dark:border-slate-700/70'
              }`}
              title="مدیریت دسته‌بندی‌ها و ارجاع خودکار"
            >
              <Sliders className="w-4 h-4 text-emerald-500" />
              <span>{categoriesDisabled ? 'دسته‌بندی‌ها (خاموش)' : 'دسته‌بندی‌ها و ارجاع'}</span>
            </motion.button>
          )}

          {/* Followable Topics Button (اصلاحیه ۴: موارد قابل پیگیری از مرکز فقه و حقوق اسلامی) */}
          {(followableTopics.enabled !== false || isAdminOrAlumniManager) && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setFollowableModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-sky-500/12 hover:bg-sky-500/22 text-sky-700 dark:text-sky-300 border border-sky-500/30 rounded-2xl text-xs font-black shadow-sm transition-all cursor-pointer"
            >
              <ClipboardList className="w-4 h-4 text-sky-500 shrink-0" />
              <span>{followableTopics.buttonLabel || 'موارد قابل پیگیری از مرکز فقه و حقوق اسلامی'}</span>
            </motion.button>
          )}

          {/* Guide Button with Hover Preview */}
          <div
            className="relative"
            onMouseEnter={() => setGuideHovered(true)}
            onMouseLeave={() => setGuideHovered(false)}
          >
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setGuideModalOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-gradient-to-r from-amber-500/15 to-amber-500/25 hover:from-amber-500/25 hover:to-amber-500/35 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-2xl text-xs font-black shadow-sm transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-amber-500 shrink-0" />
              <span>راهنمای ثبت درخواست</span>
            </motion.button>

            <AnimatePresence>
              {guideHovered && !guideModalOpen && guide.enabled !== false && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  className="hidden sm:block absolute left-0 top-full mt-2 w-80 p-4 bg-slate-950/95 text-white backdrop-blur-xl border border-amber-500/40 rounded-2xl shadow-2xl z-50 text-right pointer-events-none"
                >
                  <div className="flex items-center gap-2 mb-2 pb-2 border-b border-white/10">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-black text-amber-400">{guide.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed mb-3 line-clamp-3">
                    {guide.content}
                  </p>
                  <div className="space-y-1.5 text-[10px] text-slate-400">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                      <Check className="w-3 h-3" />
                      <span>ارجاع هوشمند بر اساس دسته‌بندی موضوعی</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                      <Check className="w-3 h-3" />
                      <span>پیگیری بلادرنگ و گفت‌وگوی دوطرفه</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Prominent Primary CTA: New Request Button (~10% larger & visually distinct) */}
          <motion.button
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => {
              setPrefillTopic({});
              setNewRequestModalOpen(true);
            }}
            className="flex items-center gap-2.5 px-5 py-3 bg-gradient-to-l from-[#07261C] via-emerald-700 to-emerald-600 hover:from-[#0A3426] hover:to-emerald-500 text-white border border-amber-300/60 rounded-2xl text-[13px] font-black shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] ring-2 ring-amber-400/25 transition-all shrink-0 cursor-pointer"
          >
            <span className="w-6 h-6 rounded-xl bg-amber-300 text-stone-950 flex items-center justify-center shadow-xs">
              <Plus className="w-4 h-4 stroke-[2.75]" />
            </span>
            <span>ثبت درخواست جدید</span>
          </motion.button>
        </div>
      </div>

      {/* Main Workspace: Collapsible Hover Right Rail + Spacious Conversation Canvas */}
      <div className="relative flex flex-col lg:flex-row gap-3 items-stretch">
        <CartableRequestsDrawer
          isOfficial={isOfficial}
          mobilePane={mobilePane}
          viewMode={viewMode}
          selectedReqId={selectedReqId}
          selectedApplicantId={selectedApplicantId}
          searchQuery={searchQuery}
          categoryFilter={categoryFilter}
          statusFilter={statusFilter}
          categoriesDisabled={categoriesDisabled}
          activeCategories={activeCategories}
          applicantGroups={applicantGroups}
          filteredRequestsList={filteredRequestsList}
          totalRequestsCount={myRequests.length}
          unreadCount={unreadCount}
          getStatusText={getStatusText}
          onSelectApplicant={setSelectedApplicantId}
          onSelectRequest={(reqId) => {
            setSelectedReqId(reqId);
            setMobilePane('detail');
          }}
          onSearchChange={setSearchQuery}
          onCategoryFilterChange={setCategoryFilter}
          onStatusFilterChange={setStatusFilter}
        />

        {/* MAIN COLUMN: Case Inspector & Spacious Interactive Chat Canvas */}
        <div
          className={`${
            mobilePane === 'detail' ? 'flex' : 'hidden lg:flex'
          } flex-1 min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex-col transition-colors min-h-[580px] lg:min-h-[660px]`}
        >
          {/* Sticky Mobile Master-Detail Back Header (< lg) */}
          <div className="lg:hidden sticky top-0 z-20 px-3.5 py-2 bg-gradient-to-l from-[#071E17] to-emerald-800 text-white flex items-center justify-between gap-2 border-b border-amber-400/25">
            <button
              type="button"
              onClick={() => setMobilePane('list')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-xl bg-white/12 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 text-amber-300" />
              <span>بازگشت به فهرست پرونده‌ها</span>
            </button>
            {selectedRequest && (
              <span className="text-[11px] font-mono tabular-nums text-amber-200 truncate">
                #{toPersianNumbers(selectedRequest.trackingNumber.replace('TRK-1403-', '').replace('TRK-', ''))}
              </span>
            )}
          </div>
          {selectedRequest ? (
            <>
              <div className="p-3 sm:px-4 sm:py-3 border-b border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50/70 dark:bg-slate-900/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                        {selectedRequest.categoryTitle}
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        کد پیگیری: {toPersianNumbers(selectedRequest.trackingNumber)}
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {formatJalaliDateTime(selectedRequest.createdAt, { showTime: true })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 className="text-[15px] font-black text-slate-900 dark:text-white leading-snug">
                        {selectedRequest.title}
                      </h2>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                        <span>
                          متقاضی:{' '}
                          <strong className="text-slate-900 dark:text-white font-bold">
                            {selectedRequest.applicantName}
                          </strong>
                        </span>
                        {isOfficial && selectedRequest.applicantRoleTitle && (
                          <>
                            <span className="text-slate-400">·</span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {selectedRequest.applicantRoleTitle}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-black px-2.5 py-1 rounded-lg border shrink-0 ${
                      getStatusText(selectedRequest.status).color
                    }`}
                  >
                    {getStatusText(selectedRequest.status).label}
                  </span>
                </div>

                {/* Applicant Details Inspector (اصلاح ۲: ویژه مسئول پاسخ‌دهنده) */}
                {isOfficial && (
                  <CartableApplicantInfoPanel request={selectedRequest} users={users} />
                )}

                {/* Compact Inline Status Switcher for Officials */}
                {isOfficial && (
                  <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      وضعیت پرونده:
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { key: 'in_progress' as RequestStatus, label: 'در حال جریان', activeClass: 'bg-sky-500 text-stone-950 border-sky-500 font-black' },
                        { key: 'need_info' as RequestStatus, label: 'نیازمند مدارک', activeClass: 'bg-amber-500 text-stone-950 border-amber-500 font-black' },
                        { key: 'completed' as RequestStatus, label: 'انجام شد', activeClass: 'bg-emerald-500 text-stone-950 border-emerald-500 font-black' },
                        { key: 'rejected' as RequestStatus, label: 'رد درخواست', activeClass: 'bg-rose-500 text-white border-rose-500 font-black' },
                        { key: 'archived' as RequestStatus, label: 'مختومه', activeClass: 'bg-stone-700 text-white border-stone-700 font-black' },
                      ].map(st => {
                        const isActive = selectedRequest.status === st.key;
                        return (
                          <button
                            key={st.key}
                            type="button"
                            onClick={() => updateCartableStatus(selectedRequest.id, st.key)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              isActive
                                ? st.activeClass
                                : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {st.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <CartableEnhancedTools
                  request={selectedRequest}
                  isOfficial={isOfficial}
                  onRequestUpdated={() => {}}
                />
              </div>

              {/* Chat Message Timeline (Spacious & Clear Two-Way Discussion) */}
              <div
                className="p-4 sm:p-5 flex-1 overflow-y-auto space-y-4 bg-slate-50/60 dark:bg-slate-950/60 min-h-[400px] lg:min-h-[460px] max-h-[600px]"
              >
                {selectedRequest.messages.map(msg => {
                  const isFromMe = msg.senderId === currentUser?.id;
                  const isStaff = isStaffRole(msg.senderRole);

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isFromMe ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-center gap-2 mb-1 px-1 text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                        <div className="flex items-center gap-1.5">
                          {isStaff ? (
                            <Shield className="w-3.5 h-3.5 text-amber-500" />
                          ) : (
                            <User className="w-3.5 h-3.5 text-sky-500" />
                          )}
                          <span className="text-slate-800 dark:text-slate-200 font-extrabold">
                            {msg.senderName}
                          </span>
                        </div>
                        {isStaff && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 font-extrabold text-[10px]">
                            پاسخ مسئول بخش
                          </span>
                        )}
                        <span>·</span>
                        <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {formatJalaliDateTime(msg.timestamp, { showTime: true, numeric: true })}
                        </span>
                      </div>

                      <div
                        className={`max-w-[88%] lg:max-w-[82%] px-4 py-3 rounded-2xl text-xs sm:text-[13px] leading-relaxed shadow-sm transition-all space-y-2 ${
                          isStaff
                            ? 'bg-amber-500/10 dark:bg-amber-950/25 text-slate-900 dark:text-amber-100 border border-amber-500/30 rounded-tl-none shadow-amber-500/5'
                            : isFromMe
                            ? 'bg-slate-900 dark:bg-slate-800 text-white border border-slate-700/80 rounded-tr-none shadow-md'
                            : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-tl-none shadow-sm'
                        }`}
                      >
                        <div className="whitespace-pre-wrap">{msg.text}</div>
                        {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                          <div className="pt-2 border-t border-black/10 dark:border-white/10">
                            <CartableAttachmentList attachments={msg.attachments} compact />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {selectedRequest.status === 'archived' && (
                  <div className="p-3.5 rounded-2xl bg-stone-500/15 border border-stone-500/30 text-slate-700 dark:text-stone-300 text-xs text-center flex items-center justify-center gap-2 font-bold my-3 shadow-xs">
                    <Lock className="w-4 h-4 text-stone-500 shrink-0" />
                    <span>
                      این درخواست توسط مسئول مربوطه به طور کامل مختومه و بایگانی شده است. امکان ارسال پیام جدید وجود ندارد.
                    </span>
                  </div>
                )}
              </div>

              {/* Compact Reply Box with Secure Attachment Uploader */}
              {selectedRequest.status !== 'archived' ? (
                <form
                  onSubmit={handleSendReply}
                  className="p-3 sm:px-4 sm:py-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
                >
                  <input
                    ref={replyFileInputRef}
                    type="file"
                    multiple
                    accept={CARTABLE_FILE_ACCEPT}
                    onChange={handleSelectReplyFiles}
                    className="hidden"
                  />

                  {replyFileError && (
                    <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>{replyFileError}</span>
                    </div>
                  )}

                  {replyAttachments.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {replyAttachments.map((att, idx) => (
                        <div
                          key={`${att.url}-${idx}`}
                          className="flex items-center gap-2 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                        >
                          <span className="truncate max-w-[160px]" dir="ltr">
                            {att.name}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyAttachments(prev => prev.filter((_, i) => i !== idx))
                            }
                            className="text-rose-500 hover:text-rose-600 cursor-pointer"
                            title="حذف پیوست"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 items-end">
                    <button
                      type="button"
                      disabled={uploadingReplyFile}
                      onClick={() => replyFileInputRef.current?.click()}
                      className="p-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      title={
                        isOfficial
                          ? 'پیوست گواهی یا نامه رسمی (تصویر، PDF، Word)'
                          : 'پیوست مدرک (تصویر، PDF، Word)'
                      }
                    >
                      {uploadingReplyFile ? (
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-500" />
                      ) : (
                        <Paperclip className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </button>

                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      placeholder={
                        isOfficial
                          ? 'متن پاسخ مسئول را بنویسید یا فایل گواهی/نامه را پیوست کنید...'
                          : 'متن پاسخ یا توضیحات جدید خود را بنویسید...'
                      }
                      className="flex-1 p-3 text-xs sm:text-sm rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none transition-all"
                    />

                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={
                        sendingReply ||
                        uploadingReplyFile ||
                        (!replyText.trim() && replyAttachments.length === 0)
                      }
                      className="px-4 sm:px-5 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40 shrink-0 cursor-pointer shadow-md shadow-emerald-500/20"
                    >
                      <span>{sendingReply ? 'ارسال...' : 'ثبت پاسخ'}</span>
                      <Send className="w-4 h-4 rotate-180" />
                    </motion.button>
                  </div>
                </form>
              ) : (
                <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/40 text-center text-xs text-slate-500 dark:text-slate-400 font-bold">
                  ارسال پیام برای این پرونده به دلیل مختومه بودن غیرفعال است.
                </div>
              )}
            </>
          ) : (
            <div className="p-20 text-center text-xs text-slate-400 space-y-3">
              <Inbox className="w-12 h-12 text-slate-400 mx-auto" />
              <p className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                هیچ درخواستی انتخاب نشده است.
              </p>
              <p>لطفاً یک درخواست را از لیست سمت راست انتخاب نمایید.</p>
            </div>
          )}
        </div>
      </div>

      {/* Modular Modals */}
      <AnimatePresence>
        {newRequestModalOpen && (
          <CartableNewRequestModal
            isOpen={newRequestModalOpen}
            currentUser={currentUser}
            categories={categories}
            categoriesDisabled={categoriesDisabled}
            followableButtonLabel={
              followableTopics.buttonLabel || 'موارد قابل پیگیری از مرکز فقه و حقوق اسلامی'
            }
            followableEnabled={followableTopics.enabled !== false}
            initialCategoryKey={prefillTopic.categoryKey}
            initialTitle={prefillTopic.title}
            onClose={() => setNewRequestModalOpen(false)}
            onOpenFollowableTopics={() => {
              setNewRequestModalOpen(false);
              setFollowableModalOpen(true);
            }}
            onSubmitRequest={createCartableRequest}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {followableModalOpen && (
          <CartableFollowableTopicsModal
            isOpen={followableModalOpen}
            config={followableTopics}
            categories={categories}
            canEdit={isAdminOrAlumniManager}
            onClose={() => setFollowableModalOpen(false)}
            onSaveConfig={handleSaveFollowableTopics}
            onSelectTopicForNewRequest={handleSelectTopicForNewRequest}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {guideModalOpen && (
          <CartableGuideModal
            isOpen={guideModalOpen}
            guide={guide}
            canEdit={isAdminOrAlumniManager}
            onClose={() => setGuideModalOpen(false)}
            onSaveGuide={handleSaveGuide}
            onStartNewRequest={() => {
              setGuideModalOpen(false);
              setNewRequestModalOpen(true);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {categoriesModalOpen && (
          <CartableCategoriesModal
            isOpen={categoriesModalOpen}
            categories={categories}
            categoriesDisabled={categoriesDisabled}
            officials={officials}
            onClose={() => setCategoriesModalOpen(false)}
            onSave={handleSaveCategories}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
