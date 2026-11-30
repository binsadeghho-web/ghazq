import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export interface PWADeviceInfo {
  isIOS: boolean;
  isAndroid: boolean;
  isMobile: boolean;
  isDesktop: boolean;
  isSafari: boolean;
  isEdge: boolean;
  isChrome: boolean;
  isFirefox: boolean;
  isInIframe: boolean;
}

interface PWAContextValue {
  canNativePrompt: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  deviceInfo: PWADeviceInfo;
  isGuideOpen: boolean;
  isInstalling: boolean;
  justInstalled: boolean;
  openGuide: () => void;
  closeGuide: () => void;
  triggerInstall: () => Promise<'accepted' | 'dismissed' | 'guide'>;
}

const PWAContext = createContext<PWAContextValue | null>(null);

function detectDeviceInfo(): PWADeviceInfo {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return {
      isIOS: false,
      isAndroid: false,
      isMobile: false,
      isDesktop: true,
      isSafari: false,
      isEdge: false,
      isChrome: true,
      isFirefox: false,
      isInIframe: false,
    };
  }

  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || /Mobi|Android/i.test(ua);
  const isEdge = /Edg|EdgA|EdgiOS/i.test(ua);
  const isFirefox = /Firefox|FxiOS/i.test(ua);
  const isChrome = (/Chrome|CriOS/i.test(ua) && !isEdge) || false;
  const isSafari = /Safari/i.test(ua) && !isChrome && !isEdge && !isFirefox;

  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }

  return {
    isIOS,
    isAndroid,
    isMobile,
    isDesktop: !isMobile,
    isSafari,
    isEdge,
    isChrome,
    isFirefox,
    isInIframe,
  };
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    nav.standalone === true
  );
}

export const PWAProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);

  const deviceInfo = useMemo(() => detectDeviceInfo(), []);

  useEffect(() => {
    const syncInstalled = () => {
      setIsInstalled(checkIsStandalone());
    };
    syncInstalled();

    const mql = window.matchMedia('(display-mode: standalone)');
    const onMqlChange = () => syncInstalled();
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onMqlChange);
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
      setJustInstalled(true);
      setIsInstalling(false);
    };

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      if (typeof mql.removeEventListener === 'function') {
        mql.removeEventListener('change', onMqlChange);
      }
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const openGuide = useCallback(() => setIsGuideOpen(true), []);
  const closeGuide = useCallback(() => setIsGuideOpen(false), []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'guide'> => {
    if (deferredPrompt) {
      try {
        setIsInstalling(true);
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        setIsInstalling(false);
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
          setJustInstalled(true);
          setIsGuideOpen(false);
          return 'accepted';
        }
        return 'dismissed';
      } catch {
        setDeferredPrompt(null);
        setIsInstalling(false);
        setIsGuideOpen(true);
        return 'guide';
      }
    }
    setIsGuideOpen(true);
    return 'guide';
  }, [deferredPrompt]);

  const value = useMemo<PWAContextValue>(
    () => ({
      canNativePrompt: Boolean(deferredPrompt),
      isInstalled,
      isOnline,
      deviceInfo,
      isGuideOpen,
      isInstalling,
      justInstalled,
      openGuide,
      closeGuide,
      triggerInstall,
    }),
    [
      deferredPrompt,
      isInstalled,
      isOnline,
      deviceInfo,
      isGuideOpen,
      isInstalling,
      justInstalled,
      openGuide,
      closeGuide,
      triggerInstall,
    ]
  );

  return <PWAContext.Provider value={value}>{children}</PWAContext.Provider>;
};

export function usePWA(): PWAContextValue {
  const ctx = useContext(PWAContext);
  if (!ctx) {
    throw new Error('usePWA must be used inside PWAProvider');
  }
  return ctx;
}
