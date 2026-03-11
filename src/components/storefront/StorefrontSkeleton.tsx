/**
 * StorefrontSkeleton — ultra-light loading placeholder.
 * Uses pure CSS animations (no framer-motion) for fastest possible first paint.
 * Eagerly imported in App.tsx so it renders with zero delay.
 */
import anotoMascot from "@/assets/anoto-mascot.png";

export default function StorefrontSkeleton() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-muted font-storefront">
      <div className="flex flex-col items-center justify-center gap-5">
        <img
          src={anotoMascot}
          alt="Carregando cardápio"
          className="w-20 h-20 md:w-24 md:h-24 object-contain drop-shadow-lg"
          style={{ animation: "skeleton-bounce 1.1s ease-in-out infinite" }}
        />

        <div className="w-36 md:w-44 h-1.5 rounded-full overflow-hidden bg-muted">
          <div
            className="h-full w-full origin-left rounded-full bg-primary"
            style={{ animation: "skeleton-load 0.9s cubic-bezier(0.22, 1, 0.36, 1) infinite" }}
          />
        </div>

        <p
          className="text-sm font-medium text-muted-foreground"
          style={{ animation: "skeleton-pulse 1.3s ease-in-out infinite" }}
        >
          Carregando cardápio...
        </p>
      </div>

      <style>{`
        @keyframes skeleton-bounce {
          0%, 100% { transform: translateY(0) rotate(-3deg); }
          50% { transform: translateY(-10px) rotate(3deg); }
        }
        @keyframes skeleton-load {
          0% { transform: scaleX(0.06); opacity: 0.65; }
          72% { transform: scaleX(1); opacity: 1; }
          100% { transform: scaleX(1); opacity: 0; }
        }
        @keyframes skeleton-pulse {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

