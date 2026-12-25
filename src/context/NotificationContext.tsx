"use client";

import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  getNotificationSnapshot,
  markAsRead,
  markAsUnread,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
} from "@/actions/notification";
import { useFcm } from "@/hooks/useFcm";
import { useVisiblePolling } from "@/hooks/useVisiblePolling";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  content: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string | Date;
}

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markUnread: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  deleteNotif: (id: string) => Promise<void>;
  clearAllNotifs: () => Promise<void>;
  loading: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  return <NotificationProviderState key={authLoading ? "loading" : user?.uid ?? "anonymous"}>{children}</NotificationProviderState>;
}

function NotificationProviderState({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid;
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  useFcm();

  const loadNotifications = useCallback(async (isCurrent: () => boolean) => {
    // Wait until AuthProvider has established the server session.
    if (authLoading) return;

    if (!uid) {
      if (!isCurrent()) return;
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    try {
      const snapshot = await getNotificationSnapshot(uid);

      // An empty database means no notifications, not a reason to show
      // fabricated sample messages in a real student's account.
      if (!isCurrent()) return;
      const next = snapshot.notifications;
      setNotifications(current => JSON.stringify(current) === JSON.stringify(next) ? current : next);
      setUnreadCount(snapshot.unreadCount);
    } catch (error) {
      console.error("[NotificationContext] Failed to refresh notifications:", error);
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, [uid, authLoading]);
  const refreshNotifications = useVisiblePolling(loadNotifications, 60000, !authLoading);

  // The server snapshot, rather than arithmetic on the latest 50 records,
  // remains authoritative after mutations (including overlapping polls).
  const markRead = useCallback(async (id: string) => {
    if (uid && (await markAsRead(id)).success) await refreshNotifications();
  }, [uid, refreshNotifications]);

  const markUnread = useCallback(async (id: string) => {
    if (uid && (await markAsUnread(id)).success) await refreshNotifications();
  }, [uid, refreshNotifications]);

  const markAllRead = useCallback(async () => {
    if (uid && (await markAllAsRead(uid)).success) await refreshNotifications();
  }, [uid, refreshNotifications]);

  const deleteNotif = useCallback(async (id: string) => {
    if (uid && (await deleteNotification(id)).success) await refreshNotifications();
  }, [uid, refreshNotifications]);

  const clearAllNotifs = useCallback(async () => {
    if (uid && (await clearAllNotifications(uid)).success) await refreshNotifications();
  }, [uid, refreshNotifications]);

  const value = useMemo(() => ({
    notifications, unreadCount, refreshNotifications, markRead, markUnread,
    markAllRead, deleteNotif, clearAllNotifs, loading,
  }), [notifications, unreadCount, refreshNotifications, markRead, markUnread, markAllRead, deleteNotif, clearAllNotifs, loading]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error("useNotifications must be used within NotificationProvider");
  return context;
};
