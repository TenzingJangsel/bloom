import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import FlowerCard, { Flower } from "@/components/FlowerCard";
import { X, CheckCircle2, Loader2 } from "lucide-react";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const Home: React.FC = () => {
  const [flowers, setFlowers] = useState<Flower[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFlower, setSelectedFlower] = useState<Flower | null>(null);
  const [isOrdered, setIsOrdered] = useState(false);
  const [orderAddress, setOrderAddress] = useState("");
  const [orderName, setOrderName] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    const fetchFlowers = async () => {
      try {
        const snapshot = await getDocs(collection(db, "flowers"));
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Flower[];
        setFlowers(data);
      } catch (err) {
        console.error("Error fetching flowers:", err);
        toast.error("Failed to load flowers");
      } finally {
        setLoading(false);
      }
    };
    fetchFlowers();
  }, []);

  const handleOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFlower || !user) return;

    try {
      // Create the order
      await addDoc(collection(db, "orders"), {
        flowerId: selectedFlower.id,
        flowerName: selectedFlower.name,
        flowerImage: selectedFlower.image,
        price: selectedFlower.price,
        buyerEmail: user.email,
        buyerId: user.uid,
        buyerName: orderName || user.displayName || "Customer",
        buyerAddress: orderAddress,
        sellerId: selectedFlower.ownerId,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      // Notify the seller about the new order
      await addDoc(collection(db, "notifications"), {
        userId: selectedFlower.ownerId,
        title: "New Order Received! 🌸",
        message: `${orderName || user.displayName || "A customer"} ordered "${selectedFlower.name}" for $${selectedFlower.price.toFixed(2)}.`,
        type: "order",
        read: false,
        createdAt: serverTimestamp(),
      });

      setIsOrdered(true);
      toast.success("Order placed successfully!");
      setTimeout(() => {
        setIsOrdered(false);
        setSelectedFlower(null);
        setOrderAddress("");
        setOrderName("");
      }, 2000);
    } catch (err) {
      console.error("Error placing order:", err);
      toast.error("Failed to place order");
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
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-12 text-center">
        <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="font-serif text-5xl font-bold mb-4">
          Curated Blooms
        </motion.h2>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Hand-picked arrangements from local artisans, delivered fresh to your doorstep.
        </motion.p>
      </div>

      {flowers.length === 0 ? (
        <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-border">
          <p className="text-muted-foreground">No flowers listed yet. Be the first to add one!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {flowers.map((flower) => (
            <FlowerCard key={flower.id} flower={flower} onOrder={setSelectedFlower} />
          ))}
        </div>
      )}

      <AnimatePresence>
        {selectedFlower && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-background/80 backdrop-blur-md" onClick={() => setSelectedFlower(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-4xl bg-card border border-border shadow-2xl rounded-[2.5rem] overflow-hidden flex flex-col md:flex-row"
            >
              <button onClick={() => setSelectedFlower(null)} className="absolute top-6 right-6 z-10 p-2 bg-white/20 backdrop-blur-md rounded-full hover:bg-white/40 transition-colors">
                <X className="w-6 h-6" />
              </button>

              <div className="md:w-1/2 aspect-square md:aspect-auto">
                <img src={selectedFlower.image} alt={selectedFlower.name} className="w-full h-full object-cover" />
              </div>

              <div className="md:w-1/2 p-10 flex flex-col">
                {isOrdered ? (
                  <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center text-center">
                    <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6">
                      <CheckCircle2 className="w-10 h-10 text-primary" />
                    </div>
                    <h3 className="font-serif text-3xl font-bold mb-2">Order Placed!</h3>
                    <p className="text-muted-foreground">We'll notify you when your blooms are ready.</p>
                  </motion.div>
                ) : (
                  <>
                    <h3 className="font-serif text-4xl font-bold mb-4">{selectedFlower.name}</h3>
                    <p className="text-primary text-2xl font-bold mb-6">${selectedFlower.price.toFixed(2)}</p>
                    <p className="text-muted-foreground mb-8 leading-relaxed">{selectedFlower.description}</p>
                    <form onSubmit={handleOrder} className="space-y-4 mt-auto">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Your Name</label>
                        <input
                          required
                          type="text"
                          value={orderName}
                          onChange={(e) => setOrderName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Delivery Address</label>
                        <input
                          required
                          type="text"
                          value={orderAddress}
                          onChange={(e) => setOrderAddress(e.target.value)}
                          placeholder="123 Floral Lane, Bloom City"
                          className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                        />
                      </div>
                      <button type="submit" className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold text-lg hover:opacity-90 transition-opacity shadow-lg shadow-primary/20">
                        Confirm Order
                      </button>
                    </form>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Home;
