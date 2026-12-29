"use client";

import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "error";

interface AlertBoxProps {
  variant?: AlertVariant;
  title: string;
  description?: string;
  action?: ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; icon: string; title: string; desc: string }
> = {
  info: {
    container: "border-sky-200/80 bg-sky-50/70",
    icon: "text-sky-600",
    title: "text-sky-950",
    desc: "text-sky-800",
  },
  success: {
    container: "border-emerald-200/80 bg-emerald-50/70",
    icon: "text-emerald-600",
    title: "text-emerald-950",
    desc: "text-emerald-800",
  },
  warning: {
    container: "border-amber-200/90 bg-amber-50/80",
    icon: "text-amber-600",
    title: "text-amber-950",
    desc: "text-amber-900",
  },
  error: {
    container: "border-rose-200/90 bg-rose-50/80",
    icon: "text-rose-600",
    title: "text-rose-950",
    desc: "text-rose-800",
  },
};

function AlertIcon({
  variant,
  className,
}: {
  variant: AlertVariant;
  className: string;
}) {
  switch (variant) {
    case "success":
      return <CheckCircle2 className={className} />;
    case "warning":
      return <AlertTriangle className={className} />;
    case "error":
      return <XCircle className={className} />;
    default:
      return <Info className={className} />;
  }
}

export function AlertBox({
  variant = "info",
  title,
  description,
  action,
  dismissible = false,
  onDismiss,
  className,
}: AlertBoxProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const style = VARIANT_STYLES[variant];

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
        style.container,
        className,
      )}
    >
      <AlertIcon
        variant={variant}
        className={cn("mt-0.5 h-4 w-4 shrink-0", style.icon)}
      />
      <div className="min-w-0 flex-1">
        <p className={cn("text-xs font-medium sm:text-[13px]", style.title)}>
          {title}
        </p>
        {description && (
          <p className={cn("mt-0.5 text-xs leading-relaxed", style.desc)}>
            {description}
          </p>
        )}
        {action && <div className="mt-2">{action}</div>}
      </div>
      {dismissible && (
        <button
          type="button"
          onClick={() => {
            setDismissed(true);
            onDismiss?.();
          }}
          aria-label="ปิดการแจ้งเตือน"
          className="rounded-md p-1 text-slate-500 hover:bg-black/5 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/50"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
