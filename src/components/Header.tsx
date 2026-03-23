import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutGrid, PenLine, Package, Bell, LogOut, Flower2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import NotificationPanel from "./NotificationPanel";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";

const Header: React.FC = () => {
  const location = useLocation();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);
  const bellButtonRef = useRef<HTMLButtonElement | null>(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, "notifications"),
      where("userId", "==", user.uid),
      where("read", "==", false)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUnreadCount(snapshot.size);
    }, (err) => {
      console.error("Error listening to notifications:", err);
    });
    return () => unsubscribe();
  }, [user]);

  const updateAnchorRect = useCallback(() => {
    if (bellButtonRef.current) {
      setAnchorRect(bellButtonRef.current.getBoundingClientRect());
    }
  }, []);

  useEffect(() => {
    if (!isNotifOpen) return;

    updateAnchorRect();
    window.addEventListener("resize", updateAnchorRect);
    window.addEventListener("scroll", updateAnchorRect, true);

    return () => {
      window.removeEventListener("resize", updateAnchorRect);
      window.removeEventListener("scroll", updateAnchorRect, true);
    };
  }, [isNotifOpen, updateAnchorRect]);

  const handleToggleNotifications = () => {
    if (!isNotifOpen) {
      updateAnchorRect();
    }
    setIsNotifOpen((open) => !open);
  };

  const navItems = [
    { path: "/", label: "Shop", icon: LayoutGrid },
    { path: "/manage", label: "Manage", icon: PenLine },
    { path: "/orders", label: "Orders", icon: Package },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-background/80 backdrop-blur-md border-b border-border/50">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <Flower2 className="text-primary w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl font-bold tracking-tight">Bloom</h1>
        </Link>

        <nav className="hidden md:flex items-center bg-muted/50 p-1 rounded-xl border border-border/50">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-pill"
                    className="absolute inset-0 bg-background shadow-sm rounded-lg border border-border/50"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <item.icon className="w-4 h-4 relative z-10" />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden sm:block text-sm text-muted-foreground truncate max-w-[150px]">
              {user.displayName || user.email}
            </span>
          )}
          <div className="relative">
            <button
              ref={bellButtonRef}
              onClick={handleToggleNotifications}
              className="p-2.5 rounded-full hover:bg-muted transition-colors relative"
            >
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-4 h-4 bg-destructive text-[10px] font-bold text-destructive-foreground flex items-center justify-center rounded-full border-2 border-background">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {isNotifOpen && (
                <NotificationPanel
                  anchorRect={anchorRect}
                  onClose={() => setIsNotifOpen(false)}
                  unreadCount={unreadCount}
                  setUnreadCount={setUnreadCount}
                />
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={logout}
            className="p-2.5 rounded-full hover:bg-destructive/10 hover:text-destructive transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
