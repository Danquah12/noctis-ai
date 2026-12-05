"use client";

import { type ReactNode, useEffect } from "react";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { readTheme, useTheme, writeTheme } from "@/lib/theme";
import { applyLang, readCountry, readLang, useLocale } from "@/lib/locale";
import { GlobalCountryLanguageShell } from "@/components/layout/GlobalCountryLanguageShell";

export function ClientChrome({ children }: { children: ReactNode }) {
  const theme = useTheme((s) => s.theme);
  const lang = useLocale((s) => s.lang);

  useEffect(() => {
    const next = readTheme();
    writeTheme(next);
    useTheme.setState({ theme: next });
    const savedLang = readLang();
    const savedCountry = readCountry();
    useLocale.setState({ lang: savedLang, country: savedCountry });
    applyLang(savedLang, savedCountry);
  }, []);

  return (
    <TooltipProvider delayDuration={250}>
      <div className="contents">
        {children}
      </div>
      <GlobalCountryLanguageShell />
      <Toaster
        theme={theme === "white" || theme === "sand" ? "light" : "dark"}
        position="top-center"
        toastOptions={{
          className: "bg-elevated text-fg border border-border shadow-float font-sans",
        }}
      />
    </TooltipProvider>
  );
}
