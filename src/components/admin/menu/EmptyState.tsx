/**
 * EmptyState - Empty state component for menu sections
 */

import { Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon = <Sparkles className="w-10 h-10 text-muted-foreground/50" />,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 border-2 border-dashed border-border rounded-xl">
      <div className="mb-4">{icon}</div>
      <h3 className="font-semibold text-base mb-1">{title}</h3>
      <p className="text-muted-foreground text-sm text-center max-w-xs mb-4">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" />
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
