import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import ReactCrop, { Crop, PixelCrop, centerCrop, makeAspectCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "./dialog";
import { Button } from "./button";
import { Tabs, TabsList, TabsTrigger } from "./tabs";
import { Monitor, Smartphone, Loader2, Check, SlidersHorizontal, AlertCircle } from "lucide-react";
import { toast } from "sonner";

// Predefined aspect ratios for different use cases
const BANNER_RATIO = 8 / 3; // 16:6 standard

const ASPECT_RATIOS = {
  "logo-desktop": { ratio: 1, width: 400, height: 400, label: "Logo" },
  "banner-desktop": { ratio: BANNER_RATIO, width: 1600, height: 600, label: "Banner" },
  "product-desktop": { ratio: 1, width: 800, height: 800, label: "Produto" },
  "logo-mobile": { ratio: 1, width: 200, height: 200, label: "Logo" },
  "banner-mobile": { ratio: BANNER_RATIO, width: 1080, height: 405, label: "Banner" },
  "product-mobile": { ratio: 1, width: 400, height: 400, label: "Produto" },
} as const;

type CropType = "logo" | "banner" | "product";
type CropDevice = "desktop" | "mobile";

interface CropResult {
  blob: Blob;
  mimeType: string;
  fileExtension: string;
}

interface ImageCropperProps {
  open: boolean;
  onClose: () => void;
  imageSrc: string;
  sourceMimeType?: string;
  onCropComplete: (result: CropResult, device: CropDevice) => void;
  cropType?: CropType;
  loading?: boolean;
  enableMobileCrop?: boolean;
}

function centerAspectCrop(
  mediaWidth: number,
  mediaHeight: number,
  aspect: number
): Crop {
  return centerCrop(
    makeAspectCrop(
      {
        unit: "%",
        width: 90,
      },
      aspect,
      mediaWidth,
      mediaHeight
    ),
    mediaWidth,
    mediaHeight
  );
}

function getOutputMimeType(sourceMimeType?: string): string {
  if (sourceMimeType === "image/png" || sourceMimeType === "image/webp") {
    return sourceMimeType;
  }

  return "image/jpeg";
}

function getFileExtension(mimeType: string): string {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }

        reject(new Error("Falha ao gerar imagem recortada"));
      },
      mimeType,
      quality
    );
  });
}

async function getCroppedImage(
  image: HTMLImageElement,
  crop: PixelCrop,
  targetWidth: number,
  targetHeight: number,
  outputMimeType: string
): Promise<Blob> {
  if (!crop.width || !crop.height) {
    throw new Error("Área de recorte inválida");
  }

  const renderedWidth = image.width || image.naturalWidth;
  const renderedHeight = image.height || image.naturalHeight;

  if (!renderedWidth || !renderedHeight) {
    throw new Error("Não foi possível calcular as dimensões da imagem");
  }

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", {
    alpha: outputMimeType !== "image/jpeg",
    willReadFrequently: false,
  });

  if (!ctx) {
    throw new Error("No 2d context");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const scaleX = image.naturalWidth / renderedWidth;
  const scaleY = image.naturalHeight / renderedHeight;

  const sourceX = crop.x * scaleX;
  const sourceY = crop.y * scaleY;
  const sourceWidth = crop.width * scaleX;
  const sourceHeight = crop.height * scaleY;

  if (outputMimeType === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    targetWidth,
    targetHeight
  );

  try {
    return await canvasToBlob(
      canvas,
      outputMimeType,
      outputMimeType === "image/jpeg" ? 0.92 : undefined
    );
  } catch (error) {
    if (outputMimeType === "image/webp") {
      return canvasToBlob(canvas, "image/png");
    }

    throw error;
  }
}

export function ImageCropper({
  open,
  onClose,
  imageSrc,
  sourceMimeType,
  onCropComplete,
  cropType = "product",
  loading = false,
  enableMobileCrop = false,
}: ImageCropperProps) {
  const [activeDevice, setActiveDevice] = useState<CropDevice>("desktop");

  // Separate crop states for desktop and mobile
  const [desktopCrop, setDesktopCrop] = useState<Crop>();
  const [mobileCrop, setMobileCrop] = useState<Crop>();
  const [desktopCompletedCrop, setDesktopCompletedCrop] = useState<PixelCrop>();
  const [mobileCompletedCrop, setMobileCompletedCrop] = useState<PixelCrop>();

  const imgRef = useRef<HTMLImageElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // Get current crop based on active device
  const currentCrop = activeDevice === "desktop" ? desktopCrop : mobileCrop;
  const setCurrentCrop = activeDevice === "desktop" ? setDesktopCrop : setMobileCrop;
  const currentCompletedCrop = activeDevice === "desktop" ? desktopCompletedCrop : mobileCompletedCrop;
  const setCurrentCompletedCrop = activeDevice === "desktop" ? setDesktopCompletedCrop : setMobileCompletedCrop;

  const currentConfig = useMemo(() => {
    const key = `${cropType}-${activeDevice}` as keyof typeof ASPECT_RATIOS;
    return ASPECT_RATIOS[key];
  }, [cropType, activeDevice]);

  const desktopConfig = useMemo(() => {
    const key = `${cropType}-desktop` as keyof typeof ASPECT_RATIOS;
    return ASPECT_RATIOS[key];
  }, [cropType]);

  const mobileConfig = useMemo(() => {
    const key = `${cropType}-mobile` as keyof typeof ASPECT_RATIOS;
    return ASPECT_RATIOS[key];
  }, [cropType]);

  const initializeCrops = useCallback(
    (imageElement: HTMLImageElement) => {
      const renderedWidth = imageElement.width || imageElement.naturalWidth;
      const renderedHeight = imageElement.height || imageElement.naturalHeight;

      if (!renderedWidth || !renderedHeight) {
        setImageError("Não foi possível inicializar o recorte da imagem.");
        return;
      }

      // Initialize both crops with center aspect crop
      const dCrop = centerAspectCrop(renderedWidth, renderedHeight, desktopConfig.ratio);
      const mCrop = centerAspectCrop(renderedWidth, renderedHeight, mobileConfig.ratio);

      setDesktopCrop(dCrop);
      setMobileCrop(mCrop);

      // Convert percent crop to pixel crop so save button is enabled immediately
      const toPixelCrop = (crop: Crop): PixelCrop => ({
        unit: "px",
        x: (crop.x! / 100) * renderedWidth,
        y: (crop.y! / 100) * renderedHeight,
        width: (crop.width! / 100) * renderedWidth,
        height: (crop.height! / 100) * renderedHeight,
      });

      setDesktopCompletedCrop(toPixelCrop(dCrop));
      setMobileCompletedCrop(toPixelCrop(mCrop));
    },
    [desktopConfig.ratio, mobileConfig.ratio]
  );

  // Initialize crops when image loads
  const onImageLoad = useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      imgRef.current = e.currentTarget;
      setImageLoaded(true);
      setImageError(null);
      initializeCrops(e.currentTarget);
    },
    [initializeCrops]
  );

  const onImageError = useCallback(() => {
    setImageLoaded(false);
    setImageError("Não foi possível carregar a imagem selecionada. Tente um arquivo JPG, PNG ou WEBP.");
  }, []);

  // Auto-adjust function
  const handleAutoAdjust = useCallback(() => {
    if (!imgRef.current) return;

    const renderedWidth = imgRef.current.width || imgRef.current.naturalWidth;
    const renderedHeight = imgRef.current.height || imgRef.current.naturalHeight;

    if (!renderedWidth || !renderedHeight) {
      toast.error("Não foi possível ajustar a imagem automaticamente");
      return;
    }

    const newCrop = centerAspectCrop(renderedWidth, renderedHeight, currentConfig.ratio);
    setCurrentCrop(newCrop);

    // Also update completed crop so save button stays enabled
    const pixelCrop: PixelCrop = {
      unit: "px",
      x: (newCrop.x! / 100) * renderedWidth,
      y: (newCrop.y! / 100) * renderedHeight,
      width: (newCrop.width! / 100) * renderedWidth,
      height: (newCrop.height! / 100) * renderedHeight,
    };
    setCurrentCompletedCrop(pixelCrop);
  }, [currentConfig.ratio, setCurrentCrop, setCurrentCompletedCrop]);

  // Lock to desktop mode when mobile crop is disabled
  useEffect(() => {
    if (!enableMobileCrop && activeDevice !== "desktop") {
      setActiveDevice("desktop");
    }
  }, [enableMobileCrop, activeDevice]);

  // Reset states when dialog closes
  useEffect(() => {
    if (!open) {
      setDesktopCrop(undefined);
      setMobileCrop(undefined);
      setDesktopCompletedCrop(undefined);
      setMobileCompletedCrop(undefined);
      setImageLoaded(false);
      setImageError(null);
      setActiveDevice("desktop");
      imgRef.current = null;
    }
  }, [open]);

  // Reset loading state when source changes
  useEffect(() => {
    if (open && imageSrc) {
      setImageLoaded(false);
      setImageError(null);
    }
  }, [imageSrc, open]);

  // Fallback when image is already in cache and load event doesn't fire again
  useEffect(() => {
    if (!open || imageLoaded || !imgRef.current) return;

    const img = imgRef.current;
    if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImageLoaded(true);
      setImageError(null);
      initializeCrops(img);
    }
  }, [open, imageSrc, imageLoaded, initializeCrops]);

  const handleConfirm = useCallback(async () => {
    if (!imgRef.current || !currentCompletedCrop || !imageLoaded || imageError) return;

    try {
      const outputMimeType = getOutputMimeType(sourceMimeType);
      const croppedBlob = await getCroppedImage(
        imgRef.current,
        currentCompletedCrop,
        currentConfig.width,
        currentConfig.height,
        outputMimeType
      );

      onCropComplete(
        {
          blob: croppedBlob,
          mimeType: outputMimeType,
          fileExtension: getFileExtension(outputMimeType),
        },
        activeDevice
      );
    } catch (error) {
      console.error("Crop error:", error);
      toast.error("Falha ao processar a imagem. Tente novamente.");
    }
  }, [currentCompletedCrop, currentConfig, activeDevice, onCropComplete, imageLoaded, imageError, sourceMimeType]);

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold">
            Ajustar Imagem
          </DialogTitle>
          <DialogDescription className="text-xs">
            Posicione a área de recorte ou use o ajuste automático.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeDevice}
          onValueChange={(value) => setActiveDevice((enableMobileCrop ? value : "desktop") as CropDevice)}
          className="flex-1 flex flex-col min-h-0"
        >
          {enableMobileCrop && (
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="desktop" className="flex items-center gap-2">
                <Monitor className="w-4 h-4" />
                Desktop
                <span className="text-[10px] text-muted-foreground hidden sm:inline">
                  ({desktopConfig.width}x{desktopConfig.height})
                </span>
              </TabsTrigger>
              <TabsTrigger value="mobile" className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                Mobile
                <span className="text-[10px] text-muted-foreground hidden sm:inline">
                  ({mobileConfig.width}x{mobileConfig.height})
                </span>
              </TabsTrigger>
            </TabsList>
          )}

          <div className="flex-1 min-h-[220px] overflow-auto bg-muted/30 rounded-lg p-4 flex items-center justify-center relative">
            {imageError ? (
              <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <p>{imageError}</p>
              </div>
            ) : (
              <ReactCrop
                crop={currentCrop}
                onChange={(_, percentCrop) => setCurrentCrop(percentCrop)}
                onComplete={(pixelCrop) => setCurrentCompletedCrop(pixelCrop)}
                aspect={currentConfig.ratio}
                className="max-h-[50vh] w-auto"
              >
                <img
                  ref={imgRef}
                  src={imageSrc}
                  alt="Pré-visualização do recorte"
                  onLoad={onImageLoad}
                  onError={onImageError}
                  crossOrigin="anonymous"
                  className="max-h-[50vh] max-w-full object-contain"
                  style={{ display: "block", minWidth: "200px", minHeight: "200px" }}
                />
              </ReactCrop>
            )}

            {!imageError && !imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-lg">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            )}
          </div>

          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                {activeDevice === "desktop" ? (
                  <Monitor className="w-4 h-4 text-primary" />
                ) : (
                  <Smartphone className="w-4 h-4 text-primary" />
                )}
                <span className="font-medium">{currentConfig.label}</span>
                <span className="text-muted-foreground text-xs">
                  {currentConfig.width} × {currentConfig.height}px
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAutoAdjust}
                className="gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Ajustar automático
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {activeDevice === "desktop"
                ? "Essa imagem será exibida em computadores e tablets."
                : "Essa imagem será otimizada para visualização em celulares."}
            </p>
          </div>
        </Tabs>

        <DialogFooter className="mt-4 gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={loading || !currentCompletedCrop || !imageLoaded || !!imageError}
            className="gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                Salvar {activeDevice === "desktop" ? "Desktop" : "Mobile"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
