"use client";

import { MoonStar, SunMedium } from "lucide-react";
import { useTheme } from "@/components/providers/theme-provider";

export function ThemeToggleButton({
  className,
  iconClassName = "h-4 w-4",
}: {
  className: string;
  iconClassName?: string;
}) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={className}
      aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
    >
      {theme === "dark" ? (
        <SunMedium className={iconClassName} />
      ) : (
        <MoonStar className={iconClassName} />
      )}
    </button>
  );
}
