"use client";

import React, {
  createContext,
  useContext,
  useSyncExternalStore,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import type { Lang } from "@/types";

import ru from "@/i18n/ru.json";
import en from "@/i18n/en.json";
import kk from "@/i18n/kk.json";
import ko from "@/i18n/ko.json";

//  Type helpers
type TranslationDict = typeof ru;

// Nested key path type — lets TypeScript catch typos in t("nav.map")
type DotPaths<T, Prefix extends string = ""> = {
  [K in keyof T]: T[K] extends Record<string, unknown>
    ? DotPaths<T[K], `${Prefix}${K & string}.`>
    : `${Prefix}${K & string}`;
}[keyof T];

export type TKey = DotPaths<TranslationDict>;

//  Dictionary map
const DICTS: Record<Lang, TranslationDict> = { ru, en, kk, ko };
const STORAGE_KEY = "gr_lang";
const DEFAULT_LANG: Lang = "en";

//  Context value
interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Translate a dot-path key. Supports {{count}} interpolation. */
  t: (key: TKey, vars?: Record<string, string | number>) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

//  Language store (localStorage, read through useSyncExternalStore so the stored
//  language is applied after hydration without setting state inside an effect)
const listeners = new Set<() => void>();
let fallback: Lang | null = null; // used only if localStorage cannot be written

function readLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && stored in DICTS) return stored as Lang;
  } catch {
    // storage blocked: use the fallback below
  }
  return fallback ?? DEFAULT_LANG;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

//  Provider
export function LangProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => DEFAULT_LANG);

  // Keep <html lang> in sync so screen readers pronounce the text correctly.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((newLang: Lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, newLang);
    } catch {
      fallback = newLang;
    }
    listeners.forEach((l) => l());
  }, []);

  /**
   * Resolve a dot-path key like "nav.map" against the current dictionary.
   * Falls back to English, then the key itself.
   */
  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>): string => {
      const parts = (key as string).split(".");
      // Walk the dict
      const resolve = (dict: Record<string, unknown>): string | undefined => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let node: any = dict;
        for (const part of parts) {
          if (node == null || typeof node !== "object") return undefined;
          node = node[part];
        }
        return typeof node === "string" ? node : undefined;
      };

      let result =
        resolve(DICTS[lang] as Record<string, unknown>) ??
        resolve(DICTS.en as Record<string, unknown>) ??
        (key as string);

      // Simple interpolation: {{varName}}
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          result = result.replace(new RegExp(`\\{\\{${k}\\}\\}`, "g"), String(v));
        }
      }

      return result;
    },
    [lang]
  );

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

//  Hook
export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside <LangProvider>");
  return ctx;
}
