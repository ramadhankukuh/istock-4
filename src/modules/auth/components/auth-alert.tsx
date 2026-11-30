import type { ReactNode } from "react";
import { MailCheck } from "lucide-react";

type Variant = "success" | "error" | "info";

const variantClasses: Record<Variant, string> = {
  success:
    "flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-500",
  error:
    "rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500",
  info: "rounded-2xl border border-(--border) bg-(--surface-strong) p-4 text-sm text-foreground",
};

export default function AuthAlert({
  variant,
  children,
}: {
  variant: Variant;
  children: ReactNode;
}) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={variantClasses[variant]}
    >
      {variant === "success" && <MailCheck className="h-4 w-4 shrink-0" />}
      {children}
    </div>
  );
}
