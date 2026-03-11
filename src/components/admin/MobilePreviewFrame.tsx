import { useState, useCallback, useEffect, useRef } from "react";
import { Smartphone, RotateCcw, ExternalLink, ChevronDown, X, GripVertical } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { motion } from "framer-motion";

const DEVICES = [
  { label: "iPhone SE", w: 375, h: 667 },
  { label: "iPhone 14", w: 390, h: 844 },
  { label: "iPhone 15 Pro Max", w: 430, h: 932 },
  { label: "Samsung Galaxy S24", w: 360, h: 780 },
  { label: "Pixel 8", w: 412, h: 915 },
  { label: "Galaxy Z Fold (cover)", w: 344, h: 882 },
] as const;

const FRAME_PAD = 12;
const TOOLBAR_H = 44;

interface MobilePreviewFrameProps {
  slug: string;
  onClose: () => void;
  className?: string;
}

export default function MobilePreviewFrame({ slug, onClose, className }: MobilePreviewFrameProps) {
  const [iframeKey, setIframeKey] = useState(0);
  const [scale, setScale] = useState(1);
  const [deviceIdx, setDeviceIdx] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const constraintsRef = useRef<HTMLDivElement>(null);

  const device = DEVICES[deviceIdx];
  const frameW = device.w + FRAME_PAD * 2;
  const frameH = device.h + FRAME_PAD * 2;

  const handleReload = useCallback(() => setIframeKey((k) => k + 1), []);
  const handleOpenExternal = useCallback(() => window.open(`/cardapio/${slug}`, "_blank"), [slug]);

  useEffect(() => {
    const calculate = () => {
      const maxH = window.innerHeight - 80;
      const availableH = maxH - TOOLBAR_H;
      setScale(Math.min(1, availableH / frameH));
    };
    calculate();
    window.addEventListener("resize", calculate);
    return () => window.removeEventListener("resize", calculate);
  }, [frameH]);

  return (
    <>
      {/* Invisible full-screen drag constraints */}
      <div ref={constraintsRef} className="fixed inset-0 z-[99] pointer-events-none" />

      <motion.div
        drag
        dragConstraints={constraintsRef}
        dragElastic={0.05}
        dragMomentum={false}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={() => setIsDragging(false)}
        initial={{ x: 0, opacity: 0, scale: 0.9 }}
        animate={{ x: 0, opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className={cn(
          "fixed z-[100] flex flex-col items-center gap-2",
          "top-4 right-4",
          isDragging ? "cursor-grabbing" : "cursor-grab",
          className
        )}
        style={{ touchAction: "none" }}
      >
        {/* Toolbar */}
        <div className="flex items-center gap-1 bg-card/95 backdrop-blur-md rounded-full px-2 py-1.5 shadow-lg border border-border/50">
          {/* Drag handle */}
          <div className="px-1 text-muted-foreground/50">
            <GripVertical className="size-3.5" />
          </div>

          <div className="w-px h-4 bg-border/50" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 gap-1 px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <Smartphone className="size-3.5" />
                {device.label}
                <ChevronDown className="size-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="min-w-[180px] z-[200]">
              {DEVICES.map((d, i) => (
                <DropdownMenuItem
                  key={d.label}
                  onClick={() => setDeviceIdx(i)}
                  className={cn(
                    "text-xs justify-between",
                    i === deviceIdx && "bg-primary/10 font-semibold"
                  )}
                >
                  {d.label}
                  <span className="text-muted-foreground ml-2">{d.w}×{d.h}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="w-px h-4 bg-border/50" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-6" onClick={handleReload} onPointerDown={(e) => e.stopPropagation()}>
                <RotateCcw className="size-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Recarregar</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-6" onClick={handleOpenExternal} onPointerDown={(e) => e.stopPropagation()}>
                <ExternalLink className="size-3" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Abrir em nova aba</TooltipContent>
          </Tooltip>

          <div className="w-px h-4 bg-border/50" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-6 text-muted-foreground hover:text-destructive"
                onClick={onClose}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <X className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Fechar</TooltipContent>
          </Tooltip>
        </div>

        {/* Scaled device frame */}
        <div
          style={{ width: frameW * scale, height: frameH * scale }}
          className="drop-shadow-2xl"
        >
          <div
            className="relative bg-black rounded-[3rem] p-3 origin-top-left"
            style={{ width: frameW, height: frameH, transform: `scale(${scale})` }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[120px] h-[28px] bg-black rounded-b-2xl z-10" />
            <div className="w-full h-full bg-background rounded-[2.25rem] overflow-hidden">
              <iframe
                key={`${iframeKey}-${deviceIdx}`}
                src={`/cardapio/${slug}`}
                className="border-0"
                title="Preview do Cardápio"
                style={{
                  width: device.w,
                  height: device.h,
                  pointerEvents: isDragging ? "none" : "auto",
                }}
              />
            </div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[134px] h-[5px] bg-white/20 rounded-full" />
          </div>
        </div>
      </motion.div>
    </>
  );
}
