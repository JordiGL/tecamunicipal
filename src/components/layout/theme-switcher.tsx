"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";

import { Segmented } from "@/components/ui/segmented";
import { useThemePreference } from "@/hooks/useThemePreference";
import { type ThemePreference } from "@/lib/theme";

export function ThemeSwitcher({
  initialTheme,
}: {
  initialTheme: ThemePreference;
}) {
  const t = useTranslations("theme");
  const { theme, setTheme } = useThemePreference(initialTheme);

  return (
    <Segmented
      label={t("label")}
      value={theme}
      onChange={setTheme}
      className="w-full max-w-xs"
      options={[
        {
          value: "light",
          label: (
            <>
              <Sun className="size-3.5" aria-hidden />
              <span>{t("light")}</span>
            </>
          ),
        },
        {
          value: "system",
          label: (
            <>
              <Monitor className="size-3.5" aria-hidden />
              <span>{t("system")}</span>
            </>
          ),
        },
        {
          value: "dark",
          label: (
            <>
              <Moon className="size-3.5" aria-hidden />
              <span>{t("dark")}</span>
            </>
          ),
        },
      ]}
    />
  );
}
