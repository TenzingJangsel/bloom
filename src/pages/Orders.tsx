import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Clock, CheckCircle2, Loader2, MessageSquare } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface Order {
  id: string;
  flowerName: string;
  flowerImage: string;
  buyerName: string;
  buyerEmail: string;
  buyerAddress: string;
  buyerId: string;
  price: number;
  status: "pending" | "completed";
  sellerId: string;
  createdAt: any;
}

const Orders: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "completed">("all");
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [includeMessage, setIncludeMessage] = useState(false);
  const [customerMessage, setCustomerMessage] = useState("");

  useEffect(() => {
    if (!user) return;
    const fetchOrders = async () => {
      try {
        const q = query(collection(db, "orders"), where("sellerId", "==", user.uid));
        const snapshot = await getDocs(q);
        setOrders(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Order)));
      } catch (err) {
        console.error(err);
        toast.error("Failed to load orders");
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [user]);

  const filteredOrders = orders.filter((o) => filter === "all" || o.status === filter);

  const handleCompleteOrder = async (id: string) => {
    const order = orders.find((o) => o.id === id);
    if (!order || !user) return;

    try {
      await updateDoc(doc(db, "orders", id), { status: "completed" });

      // Notify the customer
      await addDoc(collection(db, "notifications"), {
        userId: order.buyerId,
        title: "Order Completed! 🎉",
        message: includeMessage && customerMessage.trim()
          ? `Your "${order.flowerName}" order is complete! Message from seller: "${customerMessage.trim()}"`
          : `Your "${order.flowerName}" order has been completed! Thank you for your purchase.`,
        type: "success",
        read: false,
        createdAt: serverTimestamp(),
      });

      setOrders(orders.map((o) => (o.id === id ? { ...o, status: "completed" } : o)));
      toast.success("Order completed! Customer has been notified. 🎉");
      setCompletingId(null);
      setIncludeMessage(false);
      setCustomerMessage("");
    } catch (err) {
      console.error(err);
      toast.error("Failed to complete order");
    }
  };

  const handleReopenOrder = async (id: string) => {
    try {
      await updateDoc(doc(db, "orders", id), { status: "pending" });
      setOrders(orders.map((o) => (o.id === id ? { ...o, status: "pending" } : o)));
      toast.success("Order reopened");
    } catch (err) {
      console.error(err);
      toast.error("Failed to reopen order");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-5xl mx-auto px-6 py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h2 className="font-serif text-4xl font-bold mb-2">Orders</h2>
          <p className="text-muted-foreground">Track and manage your boutique's sales.</p>
        </div>

        <div className="flex items-center gap-2 bg-muted/50 p-1 rounded-xl border border-border/50">
          {(["all", "pending", "completed"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${filter === f ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {filteredOrders.map((order) => (
            <motion.div key={order.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} className="bg-card border border-border/50 rounded-2xl p-5 group hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={order.flowerImage} alt={order.flowerName} className="w-full h-full object-cover" />
                </div>

                <div className="flex-1 min-w-0 text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-muted-foreground tracking-wider">{order.id.slice(0, 8).toUpperCase()}</span>
                    <span className={`inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${order.status === "completed" ? "bg-primary/10 text-primary" : "bg-accent/20 text-accent-foreground"}`}>
                      {order.status === "completed" ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {order.status}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold truncate">{order.flowerName}</h3>
                  <p className="text-sm text-muted-foreground">
                    Customer: <span className="text-foreground font-medium">{order.buyerName}</span>
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{order.buyerAddress}</p>
                </div>

                <div className="flex flex-col items-center sm:items-end gap-2">
                  <span className="text-xl font-bold text-primary">${order.price.toFixed(2)}</span>
                </div>

                <div className="pt-4 sm:pt-0 sm:pl-4 sm:border-l border-border">
                  {order.status === "pending" ? (
                    <button
                      onClick={() => setCompletingId(completingId === order.id ? null : order.id)}
                      className="px-4 py-2 rounded-xl text-sm font-medium transition-all bg-primary text-primary-foreground hover:opacity-90"
                    >
                      Mark Complete
                    </button>
                  ) : (
                    <button
                      onClick={() => handleReopenOrder(order.id)}
                      className="px-4 py-2 rounded-xl text-sm font-medium transition-all bg-muted text-muted-foreground hover:bg-muted/80"
                    >
                      Reopen Order
                    </button>
                  )}
                </div>
              </div>

              {/* Complete order panel with optional message */}
              <AnimatePresence>
                {completingId === order.id && order.status === "pending" && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 pt-4 border-t border-border/50 space-y-3">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={includeMessage}
                          onChange={(e) => setIncludeMessage(e.target.checked)}
                          className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20"
                        />
                        <MessageSquare className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Include a message to the customer</span>
                      </label>

                      {includeMessage && (
                        <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }}>
                          <textarea
                            value={customerMessage}
                            onChange={(e) => setCustomerMessage(e.target.value)}
                            placeholder="Thank you for your order! Your bouquet was crafted with love 🌸"
                            className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none text-sm"
                            rows={3}
                          />
                        </motion.div>
                      )}

                      <div className="flex gap-2">
                        <button
                          onClick={() => handleCompleteOrder(order.id)}
                          className="px-6 py-2.5 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 transition-all"
                        >
                          ✓ Complete & Notify Customer
                        </button>
                        <button
                          onClick={() => {
                            setCompletingId(null);
                            setIncludeMessage(false);
                            setCustomerMessage("");
                          }}
                          className="px-4 py-2.5 rounded-xl text-sm font-medium bg-muted text-muted-foreground hover:bg-muted/80 transition-all"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredOrders.length === 0 && (
          <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-border">
            <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground">No {filter !== "all" ? filter : ""} orders found.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default Orders;
