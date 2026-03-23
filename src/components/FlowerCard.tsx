import React from "react";
import { motion } from "framer-motion";
import { ShoppingCart, ArrowRight } from "lucide-react";

export interface Flower {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  style: "classic" | "minimal" | "editorial";
  ownerId: string;
}

interface FlowerCardProps {
  flower: Flower;
  onOrder: (f: Flower) => void;
}

const FlowerCard: React.FC<FlowerCardProps> = ({ flower, onOrder }) => {
  if (flower.style === "editorial") {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="col-span-1 md:col-span-2 group bg-card rounded-3xl overflow-hidden border border-border/50 hover:shadow-xl transition-all duration-500 flex flex-col md:flex-row"
      >
        <div className="md:w-1/2 aspect-[4/3] md:aspect-auto overflow-hidden">
          <img src={flower.image} alt={flower.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
        </div>
        <div className="md:w-1/2 p-8 flex flex-col justify-center">
          <h3 className="font-serif text-3xl font-bold mb-4">{flower.name}</h3>
          <p className="text-muted-foreground mb-6 line-clamp-3 leading-relaxed">{flower.description}</p>
          <div className="flex items-center justify-between mt-auto">
            <span className="text-2xl font-bold text-primary">${flower.price.toFixed(2)}</span>
            <button
              onClick={() => onOrder(flower)}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-full font-medium hover:gap-4 transition-all"
            >
              Order Now <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  if (flower.style === "minimal") {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        onClick={() => onOrder(flower)}
        className="group relative aspect-[3/4] rounded-3xl overflow-hidden cursor-pointer"
      >
        <img src={flower.image} alt={flower.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <div className="absolute top-4 left-4 right-4">
          <h3 className="font-serif text-xl font-bold text-white drop-shadow-md">{flower.name}</h3>
        </div>
        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
          <span className="px-4 py-2 bg-white/90 backdrop-blur-md rounded-full text-sm font-bold text-primary shadow-lg">
            ${flower.price.toFixed(2)}
          </span>
          <div className="w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center shadow-lg">
            <ShoppingCart className="w-4 h-4" />
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group bg-card rounded-3xl overflow-hidden border border-border/50 hover:shadow-xl transition-all duration-500"
    >
      <div className="aspect-square overflow-hidden">
        <img src={flower.image} alt={flower.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
      </div>
      <div className="p-6">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-serif text-xl font-bold truncate">{flower.name}</h3>
          <span className="font-bold text-primary">${flower.price.toFixed(2)}</span>
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{flower.description}</p>
        <button
          onClick={() => onOrder(flower)}
          className="w-full py-3 border border-primary/20 text-primary rounded-xl font-medium hover:bg-primary hover:text-primary-foreground transition-all duration-300"
        >
          View Details
        </button>
      </div>
    </motion.div>
  );
};

export default FlowerCard;
