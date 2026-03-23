import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, MessageSquare, CheckCircle2, Info, Loader2, Bell } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, updateDoc } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: "order" | "info" | "success";
  read: boolean;
  createdAt: any;
}

const NotificationPanel: React.FC<{
  anchorRect: DOMRect | null;
  onClose: () => void;
  unreadCount: number;
  setUnreadCount: (n: number) => void;
}> = ({ anchorRect, onClose, unreadCount, setUnreadCount }) => {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchNotifications = async () => {
      try {
        const q = query(collection(db, "notifications"), where("userId", "==", user.uid));
        const snapshot = await getDocs(q);
        const notifs = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() } as Notification))
          .sort((a, b) => {
            const aTime = a.createdAt?.toDate?.() ? a.createdAt.toDate().getTime() : 0;
            const bTime = b.createdAt?.toDate?.() ? b.createdAt.toDate().getTime() : 0;
            return bTime - aTime;
          });

        setNotifications(notifs);
        setUnreadCount(notifs.filter((n) => !n.read).length);
      } catch (err) {
        console.error("Error fetching notifications:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, [user, setUnreadCount]);

  const handleSelect = async (id: string) => {
    setSelectedId(id);
    const notif = notifications.find((n) => n.id === id);

    if (notif && !notif.read) {
      try {
        await updateDoc(doc(db, "notifications", id), { read: true });
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
        setUnreadCount(Math.max(0, unreadCount - 1));
      } catch (err) {
        console.error("Error marking notification as read:", err);
      }
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp?.toDate) return "";
    const diff = Date.now() - timestamp.toDate().getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const selectedNotif = notifications.find((n) => n.id === selectedId);

  const panelStyle = useMemo(() => {
    const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1440;
    const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 900;
    const width = Math.min(viewportWidth - 16, viewportWidth < 768 ? 320 : 384);
    const top = anchorRect ? Math.min(anchorRect.bottom + 12, viewportHeight - 16) : 88;
    const left = anchorRect
      ? Math.min(Math.max(8, anchorRect.right - width), viewportWidth - width - 8)
      : viewportWidth - width - 16;

    return {
      top,
      left,
      width,
      maxHeight: `min(28rem, calc(100vh - ${top + 16}px))`,
    };
  }, [anchorRect]);

  return createPortal(
    <>
      <div className="fixed inset-0 z-50" onClick={onClose}>
        <motion.div
          initial={{ opacity: 0, y: 10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.95 }}
          className="fixed z-[51] overflow-hidden rounded-2xl border border-border bg-card shadow-xl"
          style={panelStyle}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-border bg-muted/30 p-4">
            <h3 className="font-serif font-semibold">Notifications</h3>
            <button onClick={onClose} className="rounded-md p-1 transition-colors hover:bg-muted">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-[400px] space-y-1 overflow-y-auto p-2">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <Bell className="mb-2 h-8 w-8 opacity-20" />
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <motion.button
                  key={notif.id}
                  type="button"
                  layoutId={`notif-${notif.id}`}
                  onClick={() => handleSelect(notif.id)}
                  className={`relative block w-full rounded-xl p-3 text-left transition-colors ${
                    notif.read ? "hover:bg-muted/50" : "bg-primary/5 hover:bg-primary/10"
                  }`}
                >
                  <div className="flex gap-3">
                    <div className={`mt-1 h-2 w-2 flex-shrink-0 rounded-full ${notif.read ? "bg-transparent" : "bg-primary"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-start justify-between">
                        <p className="truncate text-sm font-semibold">{notif.title}</p>
                        <span className="ml-2 whitespace-nowrap text-[10px] text-muted-foreground">{formatTime(notif.createdAt)}</span>
                      </div>
                      <p className="line-clamp-1 text-xs text-muted-foreground">{notif.message}</p>
                    </div>
                  </div>
                </motion.button>
              ))
            )}
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {selectedId && selectedNotif && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-background/60 backdrop-blur-sm"
              onClick={() => setSelectedId(null)}
            />
            <motion.div
              layoutId={`notif-${selectedId}`}
              className="relative z-[61] w-full max-w-md overflow-hidden rounded-3xl border border-border bg-card p-8 shadow-2xl"
              style={{ maxWidth: "min(28rem, calc(100vw - 2rem))" }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex flex-col items-center text-center">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                  {selectedNotif.type === "success" && <CheckCircle2 className="h-8 w-8 text-primary" />}
                  {selectedNotif.type === "info" && <Info className="h-8 w-8 text-primary" />}
                  {selectedNotif.type === "order" && <MessageSquare className="h-8 w-8 text-primary" />}
                </div>
                <h2 className="mb-2 font-serif text-2xl font-bold">{selectedNotif.title}</h2>
                <p className="mb-8 leading-relaxed text-muted-foreground">{selectedNotif.message}</p>
                <button
                  onClick={() => setSelectedId(null)}
                  className="w-full rounded-xl bg-primary py-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>,
    document.body
  );
};

export default NotificationPanel;
