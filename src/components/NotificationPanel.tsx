import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, MessageSquare, CheckCircle2, Info, Loader2, Bell } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, updateDoc, orderBy } from "firebase/firestore";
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
  onClose: () => void;
  unreadCount: number;
  setUnreadCount: (n: number) => void;
}> = ({ onClose, unreadCount, setUnreadCount }) => {
  const { user } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchNotifications = async () => {
      try {
        const q = query(
          collection(db, "notifications"),
          where("userId", "==", user.uid)
        );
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
  }, [user]);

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

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.95 }}
        className="absolute right-0 mt-4 w-80 md:w-96 max-h-[calc(100vh-6rem)] bg-card border border-border shadow-xl rounded-2xl z-50 overflow-hidden"
        style={{ right: 0, maxWidth: "calc(100vw - 1rem)" }}
      >
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
          <h3 className="font-serif font-semibold">Notifications</h3>
          <button onClick={onClose} className="p-1 hover:bg-muted rounded-md transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-2 space-y-1">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
              <Bell className="w-8 h-8 mb-2 opacity-20" />
              <p className="text-sm">No notifications yet</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <motion.div
                key={notif.id}
                layoutId={`notif-${notif.id}`}
                onClick={() => handleSelect(notif.id)}
                className={`p-3 rounded-xl cursor-pointer transition-colors relative group ${
                  notif.read ? "hover:bg-muted/50" : "bg-primary/5 hover:bg-primary/10"
                }`}
              >
                <div className="flex gap-3">
                  <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${notif.read ? "bg-transparent" : "bg-primary"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <p className="text-sm font-semibold truncate">{notif.title}</p>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">{formatTime(notif.createdAt)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">{notif.message}</p>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </div>
      </motion.div>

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
              className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-3xl p-8 overflow-hidden mx-auto"
              style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)", maxWidth: "min(28rem, calc(100vw - 2rem))" }}
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                  {selectedNotif.type === "success" && <CheckCircle2 className="w-8 h-8 text-primary" />}
                  {selectedNotif.type === "info" && <Info className="w-8 h-8 text-primary" />}
                  {selectedNotif.type === "order" && <MessageSquare className="w-8 h-8 text-primary" />}
                </div>
                <h2 className="font-serif text-2xl font-bold mb-2">{selectedNotif.title}</h2>
                <p className="text-muted-foreground leading-relaxed mb-8">{selectedNotif.message}</p>
                <button
                  onClick={() => setSelectedId(null)}
                  className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:opacity-90 transition-opacity"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default NotificationPanel;
