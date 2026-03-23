import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Image as ImageIcon, DollarSign, FileText, Flower2, Loader2 } from "lucide-react";
import { Flower } from "@/components/FlowerCard";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const Manage: React.FC = () => {
  const { user } = useAuth();
  const [myFlowers, setMyFlowers] = useState<Flower[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newFlower, setNewFlower] = useState({
    name: "",
    description: "",
    price: "",
    image: "",
    style: "classic" as "classic" | "minimal" | "editorial",
  });

  useEffect(() => {
    if (!user) return;
    const fetchMyFlowers = async () => {
      try {
        const q = query(collection(db, "flowers"), where("ownerId", "==", user.uid));
        const snapshot = await getDocs(q);
        setMyFlowers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Flower)));
      } catch (err) {
        console.error(err);
        toast.error("Failed to load your flowers");
      } finally {
        setLoading(false);
      }
    };
    fetchMyFlowers();
  }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      const docRef = await addDoc(collection(db, "flowers"), {
        name: newFlower.name,
        description: newFlower.description,
        price: parseFloat(newFlower.price),
        image: newFlower.image || "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&q=80&w=800",
        style: newFlower.style,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      setMyFlowers([{ id: docRef.id, ...newFlower, price: parseFloat(newFlower.price), ownerId: user.uid, image: newFlower.image || "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&q=80&w=800" }, ...myFlowers]);
      setIsAdding(false);
      setNewFlower({ name: "", description: "", price: "", image: "", style: "classic" });
      toast.success("Flower listed! 🌸");
    } catch (err) {
      console.error(err);
      toast.error("Failed to add flower");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, "flowers", id));
      setMyFlowers(myFlowers.filter((f) => f.id !== id));
      toast.success("Flower removed");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete flower");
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
      <div className="flex items-center justify-between mb-12">
        <div>
          <h2 className="font-serif text-4xl font-bold mb-2">Your Boutique</h2>
          <p className="text-muted-foreground">Manage your floral listings and inventory.</p>
        </div>
        <button onClick={() => setIsAdding(true)} className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:opacity-90 transition-opacity shadow-lg shadow-primary/10">
          <Plus className="w-5 h-5" /> Add Flower
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <AnimatePresence mode="popLayout">
          {myFlowers.map((flower) => (
            <motion.div key={flower.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-card border border-border/50 rounded-2xl p-4 flex items-center gap-6 group">
              <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0">
                <img src={flower.image} alt={flower.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-serif text-xl font-bold truncate mb-1">{flower.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-1 mb-2">{flower.description}</p>
                <div className="flex items-center gap-4">
                  <span className="text-primary font-bold">${flower.price.toFixed(2)}</span>
                  <span className="px-2 py-0.5 bg-muted rounded text-[10px] uppercase font-bold tracking-wider text-muted-foreground">{flower.style}</span>
                </div>
              </div>
              <button onClick={() => handleDelete(flower.id)} className="p-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all opacity-0 group-hover:opacity-100">
                <Trash2 className="w-5 h-5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>

        {myFlowers.length === 0 && (
          <div className="text-center py-20 bg-muted/30 rounded-3xl border-2 border-dashed border-border">
            <Flower2 className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground">No flowers listed yet. Start by adding your first bloom!</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-background/80 backdrop-blur-md" onClick={() => setIsAdding(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="relative w-full max-w-lg bg-card border border-border shadow-2xl rounded-3xl p-8">
              <h3 className="font-serif text-2xl font-bold mb-6">New Listing</h3>
              <form onSubmit={handleAdd} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Flower2 className="w-4 h-4" /> Flower Name
                  </label>
                  <input required value={newFlower.name} onChange={(e) => setNewFlower({ ...newFlower, name: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="e.g. Midnight Rose" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <DollarSign className="w-4 h-4" /> Price
                    </label>
                    <input required type="number" step="0.01" value={newFlower.price} onChange={(e) => setNewFlower({ ...newFlower, price: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="0.00" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" /> Style
                    </label>
                    <select value={newFlower.style} onChange={(e) => setNewFlower({ ...newFlower, style: e.target.value as any })} className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none">
                      <option value="classic">Classic</option>
                      <option value="minimal">Minimal</option>
                      <option value="editorial">Editorial</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" /> Image URL (optional)
                  </label>
                  <input value={newFlower.image} onChange={(e) => setNewFlower({ ...newFlower, image: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="https://..." />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Description
                  </label>
                  <textarea required rows={3} value={newFlower.description} onChange={(e) => setNewFlower({ ...newFlower, description: e.target.value })} className="w-full px-4 py-3 rounded-xl border border-border bg-muted/30 focus:ring-2 focus:ring-primary/20 outline-none resize-none" placeholder="Describe the arrangement..." />
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setIsAdding(false)} className="flex-1 py-3 border border-border rounded-xl font-medium hover:bg-muted transition-colors">
                    Cancel
                  </button>
                  <button type="submit" className="flex-1 py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:opacity-90 transition-opacity">
                    Post Listing
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Manage;
