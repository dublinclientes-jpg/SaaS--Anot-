// Favorites Avatars - Circular horizontal scroll like delivery apps
import { memo } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";

interface FavoriteItem {
  id: string;
  name: string;
  image_url: string | null;
}

interface FavoritesAvatarsProps {
  items: FavoriteItem[];
  storeId?: string;
  onItemClick: (item: FavoriteItem) => void;
}

function FavoritesAvatars({ items, storeId, onItemClick }: FavoritesAvatarsProps) {
  const { isFavorite } = useFavorites(storeId);
  
  // Filter only favorites
  const favoriteItems = items.filter(item => isFavorite(item.id));
  
  if (favoriteItems.length === 0) return null;

  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-2 mb-3">
        <Heart className="w-4 h-4 text-primary fill-primary" />
        <h3 className="font-semibold text-foreground text-sm">Seus favoritos</h3>
      </div>
      
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
        {favoriteItems.map((item, index) => (
          <motion.button
            key={item.id}
            className="flex flex-col items-center gap-2 flex-shrink-0"
            onClick={() => onItemClick(item)}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            {/* Circular Avatar with shadow */}
            <div className="relative w-16 h-16 rounded-full overflow-hidden bg-card shadow-md ring-2 ring-background">
              {item.image_url ? (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-muted text-muted-foreground text-xl">
                  🍽️
                </div>
              )}
              
              {/* Heart badge */}
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-primary rounded-full flex items-center justify-center shadow-sm">
                <Heart className="w-3 h-3 text-primary-foreground fill-primary-foreground" />
              </div>
            </div>
            
            {/* Name */}
            <span className="text-[11px] text-muted-foreground font-medium max-w-[64px] truncate text-center">
              {item.name}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export default memo(FavoritesAvatars);
