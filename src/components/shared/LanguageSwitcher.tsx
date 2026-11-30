/**
 * Language Switcher Component
 * Interactive language switcher with flag emojis and smooth animations
 */

"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/shared/Icon";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  /** "pill": the public-site 44px outline pill (redesign/26). */
  variant?: "navbar" | "sidebar" | "pill";
  /** When true, navbar trigger uses styles for a light/solid navbar background. */
  isSolid?: boolean;
}

interface Language {
  code: string;
  name: string;
  /** ISO 3166-1 alpha-2 country code for flag-icons (fi fi-XX) */
  countryCode: string;
}

const LANGUAGES: Language[] = [
  { code: "id", name: "Bahasa Indonesia", countryCode: "id" },
  { code: "en", name: "English", countryCode: "us" },
];

export function LanguageSwitcher({
  variant = "navbar",
  isSolid = true,
}: LanguageSwitcherProps) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentLanguage =
    LANGUAGES.find((lang) => lang.code === locale) ?? LANGUAGES[0];

  const handleLanguageChange = (langCode: string) => {
    if (langCode !== locale) {
      const pathWithoutLocale = pathname.replace(`/${locale}`, "");
      router.push(`/${langCode}${pathWithoutLocale || "/"}`);
    }
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  return (
    <div ref={dropdownRef} className="relative">
      {/* Trigger — flag plus code, so it reads as a language switch */}
      <motion.button
        type="button"
        whileHover={variant === "pill" ? undefined : { scale: 1.08 }}
        whileTap={variant === "pill" ? undefined : { scale: 0.93 }}
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`Current language: ${currentLanguage.name}. Click to change.`}
        aria-expanded={isOpen}
        className={cn(
          "flex items-center justify-center rounded-[16px] transition-all duration-300",
          variant === "pill"
            ? cn(
                "h-[44px] gap-2 rounded-full border px-3.5 font-ih-sans",
                isSolid
                  ? "border-ih-line bg-white text-ds-ink hover:bg-ih-gray"
                  : "border-white/40 text-white hover:bg-white/10",
              )
            : variant === "navbar"
              ? cn(
                  "h-9 gap-1.5 px-2",
                  isSolid ? "hover:bg-white/70" : "hover:bg-white/15",
                )
              : "h-10 gap-1.5 px-2.5 hover:bg-subtle",
        )}
      >
        <span className={`fi fi-${currentLanguage.countryCode} text-xl`} />
        <span className="text-xs font-medium tracking-wide">
          {currentLanguage.code.toUpperCase()}
        </span>
      </motion.button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              "absolute right-0 top-full z-[80] mt-2 w-48 overflow-hidden p-1.5",
              variant === "pill"
                ? "rounded-[18px] border border-ih-line bg-white font-ih-sans text-ds-ink shadow-[0_18px_40px_-18px_rgba(20,24,43,0.35)]"
                : "glass-overlay rounded-[16px]",
            )}
          >
            <div className="space-y-0.5">
              {LANGUAGES.map((language) => {
                const isActive = language.code === locale;
                return (
                  <button
                    key={language.code}
                    type="button"
                    onClick={() => handleLanguageChange(language.code)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-full px-3 py-2.5 text-sm font-medium transition-colors",
                      variant === "pill"
                        ? isActive
                          ? "bg-ds-ink text-white"
                          : "text-ds-ink hover:bg-ih-gray"
                        : isActive
                          ? "admin-btn-primary"
                          : "text-fg hover:bg-subtle",
                    )}
                  >
                    <span className={`fi fi-${language.countryCode} text-xl`} />
                    <span className="flex-1 text-left">{language.name}</span>
                    {isActive && (
                      <Icon name="check" size={16} className="shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
