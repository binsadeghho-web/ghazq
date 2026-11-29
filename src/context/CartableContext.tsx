import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { CartableRequest } from '../types';
import { INITIAL_CARTABLE_REQUESTS } from '../data/mockData';
import { api, ApiError } from '../services/apiClient';

export interface CartableContextType {
  cartableRequests: CartableRequest[];
  createCartableRequest: (
    data: Omit<CartableRequest, 'id' | 'trackingNumber' | 'createdAt' | 'updatedAt' | 'messages'>,
    initialMessageText: string
  ) => Promise<void>;
  replyCartableRequest: (requestId: string, text: string, attachments?: string[]) => Promise<void>;
  updateCartableStatus: (requestId: string, status: CartableRequest['status']) => Promise<void>;
  markCartableAsRead: (requestId: string) => Promise<void>;
  refreshCartable: () => Promise<void>;
}

const CartableContext = createContext<CartableContextType | undefined>(undefined);

export const CartableProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartableRequests, setCartableRequests] = useState<CartableRequest[]>(INITIAL_CARTABLE_REQUESTS);

  const refreshCartable = useCallback(async () => {
    try {
      const res = await api.getCartableRequests();
      if (Array.isArray(res)) {
        setCartableRequests(res);
      }
    } catch {}
  }, []);

  useEffect(() => {
    refreshCartable();
    const handleSync = () => refreshCartable();
    const handleUnfrozen = (e: Event) => {
      const ids: string[] = (e as CustomEvent)?.detail?.sectionIds || [];
      if (ids.includes('cartable')) refreshCartable();
    };
    window.addEventListener('app:auth_changed', handleSync);
    window.addEventListener('app:role_switched', handleSync);
    window.addEventListener('app:sections_unfrozen', handleUnfrozen);

    const unsubscribe = api.subscribeToEvents(event => {
      if (
        event.type === 'cartable.config_updated' ||
        event.type === 'cartable.guide_updated' ||
        event.type === 'cartable.categories_updated' ||
        event.type === 'cartable.followable_topics_updated'
      ) {
        window.dispatchEvent(new CustomEvent('app:cartable_config_updated', { detail: event.data }));
        return;
      }

      if (event.type.startsWith('cartable.')) {
        const payload = event.data ?? (event as any).payload;
        const delta = payload?.data ?? payload;
        const resourceId = delta?.resourceId;
        const updates = delta?.updates;
        const version = delta?.version;

        if (resourceId && updates && typeof updates === 'object') {
          setCartableRequests(prev => {
            const exists = prev.some(r => r.id === resourceId);
            if (exists) {
              return prev.map(r => r.id === resourceId ? { ...r, ...updates, version: version || ((r as any).version || 1) + 1 } : r);
            }
            if (updates.title) {
              return [updates as CartableRequest, ...prev];
            }
            return prev;
          });
        } else {
          refreshCartable();
        }
      }
    });
    return () => {
      window.removeEventListener('app:auth_changed', handleSync);
      window.removeEventListener('app:role_switched', handleSync);
      window.removeEventListener('app:sections_unfrozen', handleUnfrozen);
      unsubscribe();
    };
  }, [refreshCartable]);

  const createCartableRequest = useCallback(async (
    data: Omit<CartableRequest, 'id' | 'trackingNumber' | 'createdAt' | 'updatedAt' | 'messages'>,
    initialMessageText: string
  ) => {
    const prev = [...cartableRequests];
    try {
      const created = await api.createCartableRequest({
        ...data,
        initialMessageText,
      });
      setCartableRequests(current => [created, ...current]);
    } catch (err: any) {
      setCartableRequests(prev);
      console.error(`خطا در ثبت درخواست کارتابل: ${err.message}`);
      throw err;
    }
  }, [cartableRequests]);

  const replyCartableRequest = useCallback(async (requestId: string, text: string, attachments?: string[]) => {
    try {
      const updated = await api.replyCartableRequest(requestId, text, attachments);
      setCartableRequests(prev => prev.map(r => (r.id === requestId ? updated : r)));
    } catch (err: any) {
      console.error(`خطا در ارسال پاسخ: ${err.message}`);
      throw err;
    }
  }, []);

  const updateCartableStatus = useCallback(async (requestId: string, status: CartableRequest['status']) => {
    const current = cartableRequests.find(r => r.id === requestId);
    const expectedVersion = (current as any)?.version || 1;
    try {
      const updated = await api.updateCartableStatus(requestId, status, expectedVersion);
      setCartableRequests(prev => prev.map(r => (r.id === requestId ? updated : r)));
    } catch (err: any) {
      if (err instanceof ApiError && err.problem.status === 409) {
        refreshCartable();
      } else {
        console.error(`خطا: ${err.message}`);
      }
    }
  }, [cartableRequests, refreshCartable]);

  const markCartableAsRead = useCallback(async (requestId: string) => {
    try {
      const updated = await api.markCartableAsRead(requestId);
      setCartableRequests(prev => prev.map(r => (r.id === requestId ? updated : r)));
    } catch {
      // Optimistic local clearing
      setCartableRequests(prev => prev.map(r => {
        if (r.id !== requestId) return r;
        return {
          ...r,
          hasUnreadSupervisor: false,
          hasUnreadApplicant: false,
        };
      }));
    }
  }, []);

  const value = useMemo<CartableContextType>(() => ({
    cartableRequests,
    createCartableRequest,
    replyCartableRequest,
    updateCartableStatus,
    markCartableAsRead,
    refreshCartable,
  }), [
    cartableRequests,
    createCartableRequest,
    replyCartableRequest,
    updateCartableStatus,
    markCartableAsRead,
    refreshCartable,
  ]);

  return (
    <CartableContext.Provider value={value}>
      {children}
    </CartableContext.Provider>
  );
};

export const useCartable = (): CartableContextType => {
  const context = useContext(CartableContext);
  if (!context) {
    throw new Error('useCartable must be used within a CartableProvider');
  }
  return context;
};
